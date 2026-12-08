"""Flask API server for ElectroBill Predictor."""
from flask import Flask, g, request, jsonify
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
import pandas as pd
import numpy as np
import hashlib
import json
import os
import ssl
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from data.processor import (
    parse_csv, detect_mode, detect_granularity, validate_upload,
    engineer_residential_features, engineer_industrial_features,
    get_feature_columns
)


def to_month_bucket(val):
    """Normalize a date string to YYYY-MM bucket."""
    s = str(val).strip()
    if len(s) >= 7 and s[4] == '-':
        return s[:7]
    try:
        from dateutil import parser
        return parser.parse(s).strftime('%Y-%m')
    except Exception:
        return s


class NumpyJSONProvider(DefaultJSONProvider):
    """Custom JSON provider that handles numpy types."""
    def default(self, o):
        if isinstance(o, (np.integer,)):
            return int(o)
        if isinstance(o, (np.floating,)):
            return float(o)
        if isinstance(o, np.ndarray):
            return o.tolist()
        if isinstance(o, np.bool_):
            return bool(o)
        return super().default(o)
from models.trainer import (
    train_and_evaluate, predict_next, compute_feature_attribution
)
from calculators.residential_bill import calculate_residential_bill, CITY_SLABS
from calculators.industrial_bill import calculate_industrial_bill
from calculators.appliance_calc import (
    calculate_appliance_consumption, calculate_machine_consumption,
    get_appliance_db, get_machine_db, data_driven_breakdown,
    data_driven_industrial_breakdown
)
from suggestions.engine import generate_ml_suggestions

app = Flask(__name__)
app.json_provider_class = NumpyJSONProvider
app.json = NumpyJSONProvider(app)
CORS(app)

def _load_supabase_settings():
    """Load Supabase URL and anon key from env or ../frontend/.env."""
    url = os.environ.get('SUPABASE_URL') or os.environ.get('VITE_SUPABASE_URL') or ''
    key = os.environ.get('SUPABASE_ANON_KEY') or os.environ.get('VITE_SUPABASE_ANON_KEY') or ''
    if not (url and key):
        env_path = Path(__file__).resolve().parent.parent / 'frontend' / '.env'
        if env_path.exists():
            for line in env_path.read_text(encoding='utf-8').splitlines():
                line = line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                k, v = line.split('=', 1)
                k = k.strip()
                v = v.strip().strip('"').strip("'")
                if k == 'VITE_SUPABASE_URL' and not url:
                    url = v
                elif k == 'VITE_SUPABASE_ANON_KEY' and not key:
                    key = v
    valid = (
        url.startswith('https://')
        and 'your-project-id' not in url
        and len(key) > 20
        and 'your-anon-key' not in key
    )
    return (url.rstrip('/'), key) if valid else ('', '')


SUPABASE_URL, SUPABASE_ANON_KEY = _load_supabase_settings()
_token_cache = {}
_SSL_CONTEXT = (
    ssl.create_default_context(cafile='/etc/ssl/cert.pem')
    if os.path.exists('/etc/ssl/cert.pem')
    else ssl.create_default_context()
)


def _verify_supabase_token(token):
    """Verify a Supabase JWT via /auth/v1/user with a short 60s cache.

    Returns tuple: (user_id, error_status, error_message)
    """
    if not token or not SUPABASE_URL or not SUPABASE_ANON_KEY:
        return None, 401, 'Authentication required. Please sign in.'
    token_hash = hashlib.sha256(token.encode('utf-8')).hexdigest()
    now = time.time()
    cached = _token_cache.get(token_hash)
    if cached and cached[1] > now:
        return cached[0], None, None

    req = urllib.request.Request(
        f'{SUPABASE_URL}/auth/v1/user',
        headers={
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': f'Bearer {token}',
        },
        method='GET',
    )
    try:
        with urllib.request.urlopen(req, timeout=8, context=_SSL_CONTEXT) as resp:
            if resp.status == 200:
                payload = json.loads(resp.read().decode('utf-8'))
                user_id = payload.get('id')
                if user_id:
                    _token_cache[token_hash] = (user_id, now + 60)
                    return user_id, None, None
        return None, 401, 'Invalid or expired session. Please sign in again.'
    except urllib.error.HTTPError as e:
        body = ''
        try:
            body = e.read().decode('utf-8', errors='ignore')
        except Exception:
            pass
        print(f'[auth] Supabase rejected token ({e.code}): {body}')
        return None, 401, 'Invalid or expired session. Please sign in again.'
    except (urllib.error.URLError, TimeoutError, ssl.SSLError, ValueError) as e:
        print(f'[auth] Supabase verification network/SSL error: {e}')
        return None, 503, f'Auth verification service unreachable: {e}'


def _empty_store():
    return {
        'raw_df': None,
        'features_df': None,
        'training_results': None,
        'trained_models': {},
        'feature_columns': [],
        'granularity': 'monthly',
    }


# Isolated per-user and per-mode in-memory workspaces
user_contexts = {}


def _get_user_context():
    user_id = getattr(g, 'user_id', 'anonymous')
    if user_id not in user_contexts:
        user_contexts[user_id] = {
            'active_mode': 'residential',
            'stores': {
                'residential': _empty_store(),
                'industrial': _empty_store(),
            },
        }
    return user_contexts[user_id]


def _resolve_mode(explicit_mode=None):
    """Resolve requested mode or fall back to user's active_mode; return None if invalid."""
    ctx = _get_user_context()
    m = (explicit_mode or ctx['active_mode']).strip().lower()
    return m if m in ('residential', 'industrial') else None


def _request_mode():
    """Extract optional mode from query string, form, or JSON body."""
    arg_mode = request.args.get('mode')
    if arg_mode:
        return arg_mode
    if request.form and 'mode' in request.form:
        return request.form.get('mode')
    if request.is_json and request.json and 'mode' in request.json:
        return request.json.get('mode')
    return None


@app.before_request
def enforce_authentication():
    """Require authenticated user session on all /api/* routes except /api/health."""
    if request.method == 'OPTIONS' or request.path == '/api/health':
        return None
    if not request.path.startswith('/api/'):
        return None

    if SUPABASE_URL and SUPABASE_ANON_KEY:
        auth_header = request.headers.get('Authorization', '')
        if not auth_header.lower().startswith('bearer '):
            return jsonify({'error': 'Authentication required. Please sign in.', 'code': 'AUTH_REQUIRED'}), 401
        token = auth_header.split(' ', 1)[1].strip()
        user_id, err_status, err_msg = _verify_supabase_token(token)
        if not user_id:
            code = 'AUTH_UNREACHABLE' if err_status == 503 else 'AUTH_INVALID'
            return jsonify({'error': err_msg, 'code': code}), err_status or 401
        g.user_id = user_id
    else:
        demo_id = request.headers.get('X-Demo-User-Id', '').strip()
        if not demo_id:
            return jsonify({'error': 'Authentication required. Please sign in.', 'code': 'AUTH_REQUIRED'}), 401
        g.user_id = demo_id
    return None


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'version': '1.0.0', 'auth_required': True})


@app.route('/api/config', methods=['POST', 'GET'])
def config():
    ctx = _get_user_context()
    if request.method == 'POST':
        data = request.json or {}
        mode = _resolve_mode(data.get('mode'))
        if mode is None:
            return jsonify({'error': "Mode must be 'residential' or 'industrial'"}), 400
        ctx['active_mode'] = mode
        if data.get('clear'):
            ctx['stores'][mode] = _empty_store()
        return jsonify({'mode': ctx['active_mode']})
    return jsonify({'mode': ctx['active_mode']})


@app.route('/api/upload', methods=['POST'])
def upload_data():
    """Upload CSV data strictly validated against the active/requested mode."""
    try:
        ctx = _get_user_context()
        expected_mode = _resolve_mode(_request_mode())
        if expected_mode is None:
            return jsonify({'error': "Invalid mode. Expected 'residential' or 'industrial'."}), 400

        if 'file' in request.files:
            file = request.files['file']
            content = file.read().decode('utf-8')
        elif request.json and 'csv' in request.json:
            content = request.json['csv']
        else:
            return jsonify({'error': 'No data provided'}), 400

        df = parse_csv(content)
        valid, msg, meta = validate_upload(df, expected_mode)

        if not valid:
            return jsonify({'error': msg, **meta}), 400

        ctx['active_mode'] = expected_mode
        mode_store = ctx['stores'][expected_mode]
        mode_store['raw_df'] = df
        mode_store['training_results'] = None
        mode_store['trained_models'] = {}

        granularity = detect_granularity(df['date']) if 'date' in df.columns else 'monthly'
        mode_store['granularity'] = granularity

        # Feature engineering
        if expected_mode == 'residential':
            mode_store['features_df'] = engineer_residential_features(df, granularity=granularity)
        else:
            mode_store['features_df'] = engineer_industrial_features(df, granularity=granularity)

        mode_store['feature_columns'] = get_feature_columns(mode_store['features_df'], expected_mode)

        return jsonify({
            'success': True,
            'mode': expected_mode,
            'detected_mode': detect_mode(df),
            'rows': len(df),
            'columns': list(df.columns),
            'preview': df.head(5).fillna('').to_dict(orient='records'),
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/data', methods=['GET'])
def get_data():
    """Get current data for the active or requested mode."""
    ctx = _get_user_context()
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    mode_store = ctx['stores'][mode]

    if mode_store['raw_df'] is None:
        return jsonify({'error': 'No data uploaded'}), 404

    df = mode_store['raw_df'].copy()
    if 'date' in df.columns:
        df['date'] = df['date'].astype(str)

    return jsonify({
        'mode': mode,
        'rows': len(df),
        'columns': list(df.columns),
        'data': df.fillna('').to_dict(orient='records'),
    })


@app.route('/api/data/clear', methods=['POST'])
def clear_data():
    """Clear currently loaded dataset for the active or requested mode."""
    ctx = _get_user_context()
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx['stores'][mode] = _empty_store()
    return jsonify({'success': True, 'mode': mode, 'message': f'{mode} dataset cleared from memory'})


@app.route('/api/data/sample', methods=['GET'])
def get_sample_data():
    """Return sample CSV data for demo."""
    mode = request.args.get('mode', 'residential')

    if mode == 'residential':
        sample = """date,kwh_consumed,bill_amount,num_days,num_occupants,avg_temperature,max_temperature,bhk_type,area_sqft,num_acs,num_fans,num_lights,has_geyser,has_solar
2024-01,220,1210,31,4,18.5,24.0,3BHK,1200,2,5,12,True,False
2024-02,210,1155,29,4,21.3,27.5,3BHK,1200,2,5,12,True,False
2024-03,265,1457,31,4,28.7,35.0,3BHK,1200,2,5,12,True,False
2024-04,340,1870,30,4,34.2,41.0,3BHK,1200,2,5,12,True,False
2024-05,420,2520,31,4,38.5,45.0,3BHK,1200,2,5,12,True,False
2024-06,480,3120,30,4,42.1,47.0,3BHK,1200,2,5,12,True,False
2024-07,510,3420,31,4,40.8,44.0,3BHK,1200,2,5,12,True,False
2024-08,460,2940,31,4,36.4,40.0,3BHK,1200,2,5,12,True,False
2024-09,370,2035,30,4,33.1,38.0,3BHK,1200,2,5,12,True,False
2024-10,280,1540,31,4,28.5,33.0,3BHK,1200,2,5,12,True,False
2024-11,230,1265,30,4,22.0,28.0,3BHK,1200,2,5,12,True,False
2024-12,215,1182,31,4,17.8,23.0,3BHK,1200,2,5,12,True,False"""
    else:
        sample = """date,kwh_consumed,bill_amount,num_days,max_demand_kva,contracted_demand_kva,power_factor,tod_peak_kwh,tod_off_peak_kwh,tod_normal_kwh,peak_rate,off_peak_rate,normal_rate,production_units,pf_penalty,excess_demand_surcharge
2024-01,42000,385000,31,420,500,0.94,16800,18900,6300,9.5,4.2,7.0,4800,0,0
2024-02,38500,352000,29,390,500,0.91,15400,17300,5800,9.5,4.2,7.0,4500,5200,0
2024-03,45000,418000,31,460,500,0.88,18000,20200,6800,9.5,4.2,7.0,5200,12000,0
2024-04,52000,510000,30,530,500,0.85,20800,23400,7800,9.5,4.2,7.0,5800,18000,15000
2024-05,55000,548000,31,540,500,0.87,22000,24700,8300,9.5,4.2,7.0,6000,14000,20000
2024-06,58000,575000,30,560,500,0.90,23200,26100,8700,9.5,4.2,7.0,6200,7500,30000"""

    return jsonify({'csv': sample, 'mode': mode})


@app.route('/api/predict', methods=['POST'])
def predict():
    """Train models and predict next bill for the active or requested mode."""
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx = _get_user_context()
    mode_store = ctx['stores'][mode]

    if mode_store['features_df'] is None:
        return jsonify({'error': f'No {mode} data uploaded. Upload CSV first.'}), 400

    try:
        df = mode_store['features_df']
        raw_df = mode_store['raw_df']
        feature_cols = mode_store['feature_columns']

        if 'bill_amount' not in df.columns:
            return jsonify({'error': 'bill_amount column required for prediction'}), 400

        # --- Detect granularity ---
        granularity = 'monthly'
        if 'date' in raw_df.columns:
            granularity = detect_granularity(raw_df['date'])

        X = df[feature_cols].astype(float).values
        y = df['bill_amount'].astype(float).values

        # Train all models
        results = train_and_evaluate(X, y)
        mode_store['training_results'] = results
        mode_store['trained_models'] = results['trained_models']

        # Build historical monthly baselines when available for seasonal forecasting
        seasonal_baselines = {}
        if 'month' in df.columns:
            baseline_cols = [c for c in ('kwh_consumed', 'avg_temperature', 'max_temperature') if c in df.columns]
            if baseline_cols:
                grouped = df.groupby('month')[baseline_cols].mean()
                seasonal_baselines = {
                    int(m): row.to_dict() for m, row in grouped.iterrows()
                }

        # Predict next period
        best_name = results['best_model']
        best_model = results['trained_models'].get(best_name)
        predictions = []
        if best_model is not None:
            recent_kwh = df['kwh_consumed'].astype(float).tolist() if 'kwh_consumed' in df.columns else None
            raw_predictions = predict_next(
                best_model,
                X[-1],
                n_months=3,
                feature_names=feature_cols,
                recent_kwh=recent_kwh,
                granularity=granularity,
                seasonal_baselines=seasonal_baselines,
            )

            if granularity == 'daily':
                # Model predicts daily bills — scale to monthly estimates
                for p in raw_predictions:
                    predictions.append({
                        'month_ahead': p['month_ahead'],
                        'predicted_bill': round(p['predicted_bill'] * 30, 2),
                        'predicted_daily': round(p['predicted_bill'], 2),
                    })
            else:
                predictions = raw_predictions

        # Feature importance (model-agnostic permutation with intrinsic fallback)
        importance = []
        if best_model is not None:
            importance = compute_feature_attribution(best_model, X, y, feature_cols)

        # Bill breakdown for latest prediction
        bill_breakdown = None
        if predictions:
            if granularity == 'daily':
                # Use monthly aggregated kWh for bill breakdown
                pred_kwh = float(raw_df['kwh_consumed'].tail(30).sum())
            else:
                pred_kwh = float(df['kwh_consumed'].iloc[-1])

            if mode == 'residential':
                city = str(raw_df['city'].iloc[-1]) if 'city' in raw_df.columns else None
                bill_breakdown = calculate_residential_bill(pred_kwh, city=city)
            else:
                last_row = df.iloc[-1].to_dict()
                bill_breakdown = calculate_industrial_bill(last_row)

        return jsonify({
            'success': True,
            'mode': mode,
            'granularity': granularity,
            'model_comparison': results['results'],
            'best_model': best_name,
            'best_accuracy': results['results'][0]['accuracy'] if results['results'] else 0,
            'predictions': predictions,
            'feature_importance': importance,
            'ols_summary': results.get('ols_summary'),
            'bill_breakdown': bill_breakdown,
            'n_rows': results['n_rows'],
            'n_features': results['n_features'],
        })
    except Exception as e:
        import traceback
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500


@app.route('/api/models/compare', methods=['GET'])
def compare_models():
    """Return model comparison results."""
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx = _get_user_context()
    mode_store = ctx['stores'][mode]

    if mode_store['training_results'] is None:
        return jsonify({'error': 'No models trained yet. Run prediction first.'}), 404
    return jsonify({
        'mode': mode,
        'results': mode_store['training_results']['results'],
        'best_model': mode_store['training_results']['best_model'],
        'ols_summary': mode_store['training_results'].get('ols_summary'),
    })


@app.route('/api/suggestions', methods=['GET'])
def suggestions():
    """Get ML-based saving suggestions tailored to the uploaded CSV features."""
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx = _get_user_context()
    mode_store = ctx['stores'][mode]

    if mode_store['raw_df'] is None:
        return jsonify({'error': 'No data uploaded'}), 404

    raw_df = mode_store['raw_df']
    features_df = mode_store['features_df']
    feature_cols = mode_store['feature_columns']
    granularity = mode_store.get('granularity') or (
        detect_granularity(raw_df['date']) if 'date' in raw_df.columns else 'monthly'
    )

    # Auto-train models if user opened Tips before running Prediction
    if (
        mode_store['training_results'] is None
        and features_df is not None
        and feature_cols
        and 'bill_amount' in features_df.columns
        and len(features_df) >= 3
    ):
        X = features_df[feature_cols].astype(float).values
        y = features_df['bill_amount'].astype(float).values
        results = train_and_evaluate(X, y)
        mode_store['training_results'] = results
        mode_store['trained_models'] = results['trained_models']

    training_results = mode_store.get('training_results') or {}
    best_name = training_results.get('best_model')
    best_model = mode_store.get('trained_models', {}).get(best_name)

    result = generate_ml_suggestions(
        raw_df=raw_df,
        features_df=features_df,
        feature_cols=feature_cols,
        best_model=best_model,
        model_name=best_name,
        mode=mode,
        granularity=granularity,
    )

    return jsonify({'mode': mode, 'granularity': granularity, **result})


@app.route('/api/breakdown', methods=['GET'])
def breakdown():
    """Get appliance/machine breakdown — data-driven if data loaded."""
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx = _get_user_context()
    mode_store = ctx['stores'][mode]

    if mode == 'residential' and mode_store['raw_df'] is not None:
        result = data_driven_breakdown(mode_store['raw_df'])
        return jsonify({'mode': 'residential', **result})
    elif mode == 'residential':
        db = get_appliance_db()
        result = calculate_appliance_consumption(db)
        return jsonify({'mode': 'residential', **result})
    else:
        if mode_store['raw_df'] is not None:
            result = data_driven_industrial_breakdown(mode_store['raw_df'])
            return jsonify({'mode': 'industrial', **result})
        db = get_machine_db()
        result = calculate_machine_consumption(db)
        return jsonify({'mode': 'industrial', **result})


@app.route('/api/equipment/calculate', methods=['POST'])
def equipment_calc():
    """Calculate consumption for user-provided equipment list."""
    data = request.json
    items = data.get('items', [])
    num_days = data.get('num_days', 30)
    mode = data.get('mode', 'residential')

    if mode == 'residential':
        result = calculate_appliance_consumption(items, num_days)
    else:
        result = calculate_machine_consumption(items, num_days)

    return jsonify(result)


@app.route('/api/bill/breakdown', methods=['POST'])
def bill_breakdown():
    """Calculate bill breakdown from kWh."""
    data = request.json
    mode = data.get('mode', 'residential')

    if mode == 'residential':
        kwh = data.get('kwh', 0)
        city = data.get('city', None)
        result = calculate_residential_bill(kwh, city=city)
    else:
        result = calculate_industrial_bill(data)

    return jsonify(result)


@app.route('/api/appliance-db', methods=['GET'])
def appliance_db():
    """Return full appliance/machine database."""
    mode = request.args.get('mode', 'residential')
    if mode == 'residential':
        return jsonify({'appliances': get_appliance_db()})
    else:
        return jsonify({'machines': get_machine_db()})


@app.route('/api/metrics', methods=['GET'])
def metrics():
    """Get computed metrics from the data — auto-detects daily vs monthly."""
    mode = _resolve_mode(_request_mode())
    if mode is None:
        return jsonify({'error': 'Invalid mode'}), 400
    ctx = _get_user_context()
    mode_store = ctx['stores'][mode]

    if mode_store['raw_df'] is None:
        return jsonify({'error': 'No data uploaded'}), 404

    df = mode_store['raw_df'].copy()

    # --- Detect granularity ---
    granularity = 'monthly'
    if 'date' in df.columns:
        granularity = detect_granularity(df['date'])

    if granularity == 'daily':
        # Aggregate daily data into monthly buckets
        df['_month'] = df['date'].apply(to_month_bucket)
        monthly = df.groupby('_month').agg(
            kwh_consumed=('kwh_consumed', 'sum'),
            bill_amount=('bill_amount', 'sum'),
            avg_temperature=('avg_temperature', 'mean') if 'avg_temperature' in df.columns else ('kwh_consumed', 'count'),
        ).reset_index()
        monthly['date'] = monthly['_month'].astype(str)

        kwh = monthly['kwh_consumed']
        bills = monthly['bill_amount']
        n_months = len(monthly)
        n_days = len(df)

        base_metrics = {
            'granularity': 'daily',
            'total_days': n_days,
            'total_months': n_months,
            'avg_kwh': round(kwh.mean(), 1),
            'max_kwh': round(kwh.max(), 1),
            'min_kwh': round(kwh.min(), 1),
            'avg_bill': round(bills.mean(), 2),
            'max_bill': round(bills.max(), 2),
            'min_bill': round(bills.min(), 2),
            'total_kwh': round(kwh.sum(), 1),
            'total_spent': round(bills.sum(), 2),
            'effective_rate': round(bills.sum() / max(kwh.sum(), 1), 2),
            'trend': 'up' if len(monthly) > 1 and kwh.iloc[-1] > kwh.iloc[-2] else 'down',
            'trend_pct': round(((kwh.iloc[-1] - kwh.iloc[-2]) / max(kwh.iloc[-2], 1)) * 100, 1) if len(monthly) > 1 else 0,
        }

        # Monthly aggregated chart data
        chart_data = []
        for _, row in monthly.iterrows():
            entry = {
                'date': str(row['date']),
                'kwh': round(float(row['kwh_consumed']), 1),
                'bill': round(float(row['bill_amount']), 2),
            }
            if 'avg_temperature' in monthly.columns:
                entry['temperature'] = round(float(row['avg_temperature']), 1)
            chart_data.append(entry)
    else:
        # Original monthly logic
        kwh = df['kwh_consumed']
        bills = df['bill_amount']

        base_metrics = {
            'granularity': 'monthly',
            'total_months': len(df),
            'avg_kwh': round(kwh.mean(), 1),
            'max_kwh': round(kwh.max(), 1),
            'min_kwh': round(kwh.min(), 1),
            'avg_bill': round(bills.mean(), 2),
            'max_bill': round(bills.max(), 2),
            'min_bill': round(bills.min(), 2),
            'total_kwh': round(kwh.sum(), 1),
            'total_spent': round(bills.sum(), 2),
            'effective_rate': round(bills.sum() / max(kwh.sum(), 1), 2),
            'trend': 'up' if len(df) > 1 and kwh.iloc[-1] > kwh.iloc[-2] else 'down',
            'trend_pct': round(((kwh.iloc[-1] - kwh.iloc[-2]) / max(kwh.iloc[-2], 1)) * 100, 1) if len(df) > 1 else 0,
        }

        chart_data = []
        for _, row in df.iterrows():
            entry = {
                'date': str(row.get('date', '')),
                'kwh': round(float(row.get('kwh_consumed', 0)), 1),
                'bill': round(float(row.get('bill_amount', 0)), 2),
            }
            if 'avg_temperature' in row:
                entry['temperature'] = float(row.get('avg_temperature', 0))
            chart_data.append(entry)

    return jsonify({
        'mode': mode,
        'metrics': base_metrics,
        'chart_data': chart_data,
    })


# Init data dirs
for d in ['data', 'saved_models']:
    os.makedirs(os.path.join(os.path.dirname(__file__), d), exist_ok=True)

# Create __init__.py files
for d in ['data', 'models', 'calculators', 'suggestions']:
    init_path = os.path.join(os.path.dirname(__file__), d, '__init__.py')
    if not os.path.exists(init_path):
        with open(init_path, 'w') as f:
            f.write('')

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5001))
    app.run(debug=True, port=port)
