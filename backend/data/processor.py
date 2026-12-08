"""Data processor — CSV parsing, validation, and feature engineering."""
from datetime import datetime
from io import StringIO
import numpy as np
import pandas as pd


def parse_csv(csv_content):
    """Parse CSV content string into a DataFrame."""
    df = pd.read_csv(StringIO(csv_content))
    df.columns = df.columns.str.strip().str.lower().str.replace(' ', '_')
    if 'date' in df.columns:
        df['date'] = df['date'].astype(str)
        df = df.sort_values('date').reset_index(drop=True)
    return df


def _parse_date_value(val):
    """Parse a date string in YYYY-MM, YYYY-MM-DD, or common formats."""
    s = str(val).strip()
    try:
        if len(s) == 7 and s[4] == '-':
            return datetime.strptime(s, '%Y-%m')
        return datetime.strptime(s[:10], '%Y-%m-%d')
    except Exception:
        try:
            from dateutil import parser
            return parser.parse(s)
        except Exception:
            return None


def detect_granularity(date_series):
    """Detect whether a date series is daily or monthly."""
    if len(date_series) < 3:
        return 'monthly'
    parsed = [d for d in (_parse_date_value(v) for v in date_series) if d is not None]
    if len(parsed) < 2:
        return 'monthly'
    diffs = [(parsed[i] - parsed[i - 1]).days for i in range(1, len(parsed))]
    median_gap = np.median(diffs) if diffs else 30
    return 'daily' if median_gap < 7 else 'monthly'


RESIDENTIAL_SIGNAL_COLS = {
    'bhk_type', 'ac_used', 'num_days_ac_used', 'num_acs', 'ac_type',
    'num_occupants', 'area_sqft', 'num_fans', 'num_lights',
    'has_geyser', 'has_solar', 'geyser_minutes', 'washing_machine_loads',
    'fridge_rating',
}

INDUSTRIAL_SIGNAL_COLS = {
    'max_demand_kva', 'contracted_demand_kva', 'power_factor',
    'tod_peak_kwh', 'tod_off_peak_kwh', 'tod_normal_kwh',
    'reactive_power_kvarh', 'peak_rate', 'off_peak_rate', 'normal_rate',
    'production_units', 'operating_hours', 'downtime_hours',
    'shift_count', 'num_machines', 'pf_penalty', 'excess_demand_surcharge',
}


def detect_mode(df):
    """Auto-detect residential vs industrial from columns."""
    cols = set(df.columns)
    ind_hits = cols & INDUSTRIAL_SIGNAL_COLS
    res_hits = cols & RESIDENTIAL_SIGNAL_COLS
    if ind_hits and not res_hits:
        return 'industrial'
    if res_hits and not ind_hits:
        return 'residential'
    if len(ind_hits) >= 2 and len(ind_hits) > len(res_hits):
        return 'industrial'
    if res_hits:
        return 'residential'
    return 'ambiguous'


def validate_upload(df, expected_mode):
    """Validate required columns, row count, and strict Home/Industry mode boundary."""
    if expected_mode not in ('residential', 'industrial'):
        return False, f"Invalid mode: {expected_mode}", {'code': 'INVALID_MODE'}

    required = {'date', 'kwh_consumed', 'bill_amount'}
    missing = required - set(df.columns)
    if missing:
        return False, f"Missing required columns: {', '.join(sorted(missing))}", {'code': 'MISSING_COLUMNS'}
    if len(df) < 3:
        return False, "Need at least 3 rows of data", {'code': 'TOO_FEW_ROWS'}

    for num_col in ('kwh_consumed', 'bill_amount'):
        parsed = pd.to_numeric(df[num_col], errors='coerce')
        if parsed.isna().any():
            return False, f"Column '{num_col}' must contain numeric values", {'code': 'INVALID_NUMERIC'}

    cols = set(df.columns)
    ind_hits = sorted(cols & INDUSTRIAL_SIGNAL_COLS)
    res_hits = sorted(cols & RESIDENTIAL_SIGNAL_COLS)

    if expected_mode == 'residential' and ind_hits:
        return (
            False,
            f"Industrial columns detected ({', '.join(ind_hits[:4])}). Upload blocked in Home mode.",
            {
                'code': 'MODE_MISMATCH',
                'expected_mode': 'residential',
                'detected_mode': 'industrial',
                'matched_columns': ind_hits,
            },
        )

    if expected_mode == 'industrial':
        if res_hits:
            return (
                False,
                f"Residential columns detected ({', '.join(res_hits[:4])}). Upload blocked in Industry mode.",
                {
                    'code': 'MODE_MISMATCH',
                    'expected_mode': 'industrial',
                    'detected_mode': 'residential',
                    'matched_columns': res_hits,
                },
            )
        if not ind_hits:
            return (
                False,
                "Industry mode requires at least one industrial column (e.g., max_demand_kva, contracted_demand_kva, power_factor, tod_peak_kwh, operating_hours, or production_units).",
                {
                    'code': 'MISSING_INDUSTRIAL_COLUMNS',
                    'expected_mode': 'industrial',
                    'detected_mode': 'ambiguous',
                    'matched_columns': [],
                },
            )

    return True, "Valid", {'code': 'OK'}


def validate_data(df, mode):
    """Validate required columns and mode compatibility."""
    valid, msg, _ = validate_upload(df, mode)
    return valid, msg


def _add_calendar_and_lag_features(features, granularity=None, include_seasons=True, include_growth=True):
    """Add calendar features and granularity-aligned lag/rolling kWh features."""
    if granularity is None and 'date' in features.columns:
        granularity = detect_granularity(features['date'])
    granularity = granularity or 'monthly'

    if 'date' in features.columns:
        month_vals = []
        quarter_vals = []
        for d in features['date'].astype(str):
            dt = _parse_date_value(d)
            m = dt.month if dt is not None else 1
            month_vals.append(m)
            quarter_vals.append((m - 1) // 3 + 1)
        features['month'] = month_vals
        features['quarter'] = quarter_vals
        if include_seasons:
            features['is_summer'] = features['month'].isin([4, 5, 6, 7]).astype(int)
            features['is_winter'] = features['month'].isin([11, 12, 1, 2]).astype(int)

    if 'kwh_consumed' in features.columns:
        kwh = features['kwh_consumed'].astype(float)
        if granularity == 'daily':
            lag_steps = 30 if len(features) > 30 else 1
            roll_window = 30
        else:
            lag_steps = 1
            roll_window = 3

        prev_kwh = kwh.shift(lag_steps).bfill()
        features['prev_month_kwh'] = prev_kwh
        features['rolling_avg_3m'] = kwh.rolling(roll_window, min_periods=1).mean()
        if include_growth:
            denom = prev_kwh.replace(0, np.nan)
            growth = ((kwh - prev_kwh) / denom).replace([np.inf, -np.inf], 0).fillna(0)
            features['growth_rate'] = growth

    return features


def engineer_residential_features(df, granularity=None):
    """Create features for residential prediction."""
    features = df.copy()
    features = _add_calendar_and_lag_features(
        features, granularity=granularity, include_seasons=True, include_growth=True
    )

    if 'num_occupants' in features.columns and 'kwh_consumed' in features.columns:
        features['per_capita_kwh'] = features['kwh_consumed'] / features['num_occupants'].replace(0, 1)

    if 'area_sqft' in features.columns and 'kwh_consumed' in features.columns:
        features['kwh_per_sqft'] = features['kwh_consumed'] / features['area_sqft'].replace(0, 1)

    if 'num_days' in features.columns and 'kwh_consumed' in features.columns:
        features['kwh_per_day'] = features['kwh_consumed'] / features['num_days'].replace(0, 1)

    if 'avg_temperature' in features.columns:
        features['temp_squared'] = features['avg_temperature'] ** 2
        if 'num_acs' in features.columns:
            features['ac_count_x_temp'] = features['num_acs'] * features['avg_temperature']

    features = features.replace([np.inf, -np.inf], 0).fillna(0)
    return features


def engineer_industrial_features(df, granularity=None):
    """Create features for industrial prediction."""
    features = df.copy()
    features = _add_calendar_and_lag_features(
        features, granularity=granularity, include_seasons=False, include_growth=False
    )

    if 'max_demand_kva' in features.columns and 'num_days' in features.columns:
        avg_demand = features['kwh_consumed'] / (features['num_days'].replace(0, 1) * 24)
        features['load_factor'] = avg_demand / features['max_demand_kva'].replace(0, 1)

    if 'max_demand_kva' in features.columns and 'contracted_demand_kva' in features.columns:
        features['demand_utilization'] = (
            features['max_demand_kva'] / features['contracted_demand_kva'].replace(0, 1)
        )

    if 'tod_peak_kwh' in features.columns and 'kwh_consumed' in features.columns:
        features['peak_ratio'] = features['tod_peak_kwh'] / features['kwh_consumed'].replace(0, 1)

    if 'production_units' in features.columns and 'kwh_consumed' in features.columns:
        features['specific_energy'] = (
            features['kwh_consumed'] / features['production_units'].replace(0, 1)
        )

    if 'operating_hours' in features.columns and 'downtime_hours' in features.columns:
        total = features['operating_hours'].replace(0, 1)
        features['productive_ratio'] = (features['operating_hours'] - features['downtime_hours']) / total

    features = features.replace([np.inf, -np.inf], 0).fillna(0)
    return features


def get_feature_columns(df, mode):
    """Get list of numeric feature columns for ML, excluding target and leakage columns."""
    exclude = {
        'date', 'bill_amount', 'bhk_type', 'ac_type', 'city',
        'day_of_week', 'fridge_rating',
        # Bill-component leakage columns directly summed into bill_amount
        'pf_penalty', 'excess_demand_surcharge', 'electricity_duty',
        'fixed_charges', 'fixed_charge', 'demand_charges', 'energy_charges',
        'fuel_surcharge', 'pension_surcharge', 'meter_rent', 'subsidy',
        'pf_incentive', 'total_bill',
    }
    work_df = df.copy()
    bool_cols = work_df.select_dtypes(include='bool').columns
    for col in bool_cols:
        work_df[col] = work_df[col].astype(int)
    numeric = work_df.select_dtypes(include=[np.number]).columns.tolist()
    feature_cols = [c for c in numeric if c not in exclude]
    return feature_cols
