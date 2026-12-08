"""ML model trainer — trains and compares 6 competing ML models + OLS statistical summary."""
import numpy as np
import warnings
from sklearn.linear_model import LinearRegression
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.svm import SVR
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.inspection import permutation_importance

warnings.filterwarnings('ignore')

try:
    from xgboost import XGBRegressor
    HAS_XGBOOST = True
except Exception:
    HAS_XGBOOST = False

try:
    import statsmodels.api as sm
    HAS_STATSMODELS = True
except Exception:
    HAS_STATSMODELS = False


def get_eligible_models(n_rows):
    """Return dict of models eligible based on data size."""
    models = {}

    # Always available
    models['Linear Regression'] = LinearRegression()

    if n_rows >= 6:
        models['SVR (RBF)'] = make_pipeline(StandardScaler(), SVR(kernel='rbf', C=100, epsilon=0.1))

    if n_rows >= 10:
        models['Polynomial (deg=2)'] = make_pipeline(
            PolynomialFeatures(degree=2, include_bias=False),
            LinearRegression()
        )

    if n_rows >= 15:
        models['Random Forest'] = RandomForestRegressor(
            n_estimators=100, max_depth=10, min_samples_split=5, random_state=42
        )
        models['Gradient Boosting'] = GradientBoostingRegressor(
            n_estimators=100, learning_rate=0.1, max_depth=5,
            subsample=0.8, random_state=42
        )

    if n_rows >= 20 and HAS_XGBOOST:
        models['XGBoost'] = XGBRegressor(
            n_estimators=100, learning_rate=0.1, max_depth=6,
            subsample=0.8, colsample_bytree=0.8,
            reg_alpha=0.1, reg_lambda=1.0, random_state=42,
            verbosity=0
        )

    return models


def train_and_evaluate(X, y, test_size=0.2):
    """Train all eligible models and return comparison results."""
    n_rows = len(X)
    models = get_eligible_models(n_rows)
    results = []
    trained_models = {}

    if n_rows < 5:
        # Too little data for train/test split
        X_train, X_test, y_train, y_test = X, X, y, y
    else:
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_size, random_state=42
        )

    for name, model in models.items():
        try:
            model.fit(X_train, y_train)
            y_pred = model.predict(X_test)

            r2 = float(np.clip(1 - np.sum((y_test - y_pred) ** 2) / np.sum((y_test - np.mean(y_test)) ** 2), -1, 1))
            mae = float(np.mean(np.abs(y_test - y_pred)))
            rmse = float(np.sqrt(np.mean((y_test - y_pred) ** 2)))
            mape = float(np.mean(np.abs((y_test - y_pred) / np.where(y_test == 0, 1, y_test))) * 100)

            # Cross-validation (if enough data)
            cv_r2 = 0.0
            if n_rows >= 10:
                cv_folds = min(5, n_rows // 3)
                if cv_folds >= 2:
                    try:
                        # Need to clone model for CV
                        from sklearn.base import clone
                        cv_model = clone(model)
                        cv_scores = cross_val_score(cv_model, X, y, cv=cv_folds, scoring='r2')
                        cv_r2 = float(np.mean(cv_scores))
                    except Exception:
                        cv_r2 = r2

            # Composite score
            score = 0.5 * max(r2, 0) + 0.3 * (1 - mape / 100) + 0.2 * (1 - mae / max(y.max(), 1))

            results.append({
                'name': name,
                'r2': round(r2, 4),
                'mae': round(mae, 2),
                'rmse': round(rmse, 2),
                'mape': round(mape, 2),
                'cv_r2': round(cv_r2, 4),
                'score': round(score, 4),
                'accuracy': round(max(0, 100 - mape), 1),
            })

            trained_models[name] = model

        except Exception as e:
            print(f"Error training {name}: {e}")
            continue

    # OLS statsmodels (separate — for statistical report)
    ols_summary = None
    if HAS_STATSMODELS:
        try:
            X_const = sm.add_constant(X)
            ols_model = sm.OLS(y, X_const).fit()
            ols_summary = ols_model.summary().as_text()
        except Exception:
            ols_summary = None

    # Sort by score descending
    results.sort(key=lambda x: x['score'], reverse=True)

    # Assign ranks
    for i, r in enumerate(results):
        r['rank'] = i + 1

    best_model_name = results[0]['name'] if results else None

    return {
        'results': results,
        'best_model': best_model_name,
        'trained_models': trained_models,
        'ols_summary': ols_summary,
        'n_rows': n_rows,
        'n_features': X.shape[1] if len(X.shape) > 1 else 1,
    }


def predict_next(
    trained_model,
    X_last_row,
    n_months=3,
    feature_names=None,
    recent_kwh=None,
    granularity='monthly',
    seasonal_baselines=None,
):
    """Predict next N months by advancing calendar, seasonal, and lag features per step."""
    predictions = []
    current_features = np.array(X_last_row, dtype=float).copy()
    col_idx = {name: idx for idx, name in enumerate(feature_names)} if feature_names else {}

    kwh_history = [float(v) for v in recent_kwh] if recent_kwh else []
    if not kwh_history and 'kwh_consumed' in col_idx:
        kwh_history = [float(current_features[col_idx['kwh_consumed']])]

    current_month = int(round(current_features[col_idx['month']])) if 'month' in col_idx else 1
    current_month = max(1, min(12, current_month))
    roll_window = 30 if granularity == 'daily' else 3

    for i in range(n_months):
        if col_idx:
            # Advance calendar month (wraps 12 -> 1)
            current_month = (current_month % 12) + 1
            if 'month' in col_idx:
                current_features[col_idx['month']] = current_month
            if 'quarter' in col_idx:
                current_features[col_idx['quarter']] = (current_month - 1) // 3 + 1
            if 'is_summer' in col_idx:
                current_features[col_idx['is_summer']] = 1.0 if current_month in (4, 5, 6, 7) else 0.0
            if 'is_winter' in col_idx:
                current_features[col_idx['is_winter']] = 1.0 if current_month in (11, 12, 1, 2) else 0.0

            # Update temperature features from historical monthly baseline if available
            month_stats = (seasonal_baselines or {}).get(current_month, {})
            if 'avg_temperature' in col_idx and 'avg_temperature' in month_stats:
                avg_temp = float(month_stats['avg_temperature'])
                current_features[col_idx['avg_temperature']] = avg_temp
                if 'temp_squared' in col_idx:
                    current_features[col_idx['temp_squared']] = avg_temp ** 2
                if 'ac_count_x_temp' in col_idx and 'num_acs' in col_idx:
                    current_features[col_idx['ac_count_x_temp']] = (
                        current_features[col_idx['num_acs']] * avg_temp
                    )
            if 'max_temperature' in col_idx and 'max_temperature' in month_stats:
                current_features[col_idx['max_temperature']] = float(month_stats['max_temperature'])

            # Advance consumption lag & rolling features
            if kwh_history:
                prev_kwh = kwh_history[-1]
                rolling_mean = float(np.mean(kwh_history[-roll_window:]))
                if 'kwh_consumed' in month_stats:
                    next_kwh = 0.5 * float(month_stats['kwh_consumed']) + 0.5 * rolling_mean
                else:
                    raw_growth = (kwh_history[-1] - kwh_history[-2]) / max(kwh_history[-2], 1.0) if len(kwh_history) >= 2 else 0.0
                    damped_growth = float(np.clip(raw_growth * 0.3, -0.08, 0.08))
                    next_kwh = max(0.0, 0.6 * prev_kwh * (1.0 + damped_growth) + 0.4 * rolling_mean)

                if 'prev_month_kwh' in col_idx:
                    current_features[col_idx['prev_month_kwh']] = prev_kwh
                if 'kwh_consumed' in col_idx:
                    current_features[col_idx['kwh_consumed']] = next_kwh

                kwh_history.append(next_kwh)
                updated_rolling = float(np.mean(kwh_history[-roll_window:]))
                if 'rolling_avg_3m' in col_idx:
                    current_features[col_idx['rolling_avg_3m']] = updated_rolling
                if 'growth_rate' in col_idx:
                    current_features[col_idx['growth_rate']] = (
                        (next_kwh - prev_kwh) / prev_kwh if prev_kwh > 0 else 0.0
                    )

                # Keep derived per-unit ratios consistent with updated kWh
                if 'num_occupants' in col_idx and 'per_capita_kwh' in col_idx:
                    occ = max(current_features[col_idx['num_occupants']], 1.0)
                    current_features[col_idx['per_capita_kwh']] = next_kwh / occ
                if 'area_sqft' in col_idx and 'kwh_per_sqft' in col_idx:
                    area = max(current_features[col_idx['area_sqft']], 1.0)
                    current_features[col_idx['kwh_per_sqft']] = next_kwh / area
                if 'num_days' in col_idx and 'kwh_per_day' in col_idx:
                    days = max(current_features[col_idx['num_days']], 1.0)
                    current_features[col_idx['kwh_per_day']] = next_kwh / days
                if 'production_units' in col_idx and 'specific_energy' in col_idx:
                    units = max(current_features[col_idx['production_units']], 1.0)
                    current_features[col_idx['specific_energy']] = next_kwh / units

        pred = max(0.0, float(trained_model.predict(current_features.reshape(1, -1))[0]))
        predictions.append({
            'month_ahead': i + 1,
            'predicted_bill': round(pred, 2),
        })

    return predictions


def get_feature_importance(model, feature_names):
    """Extract feature importance from tree-based models."""
    importance = None
    if hasattr(model, 'feature_importances_'):
        importance = model.feature_importances_
    elif hasattr(model, 'coef_'):
        importance = np.abs(model.coef_)
    elif hasattr(model, 'steps'):
        # Pipeline
        last_step = model.steps[-1][1]
        if hasattr(last_step, 'feature_importances_'):
            importance = last_step.feature_importances_
        elif hasattr(last_step, 'coef_'):
            importance = np.abs(last_step.coef_)

    if importance is not None:
        # Normalize
        total = importance.sum()
        if total > 0:
            importance = importance / total
        # Match with feature names (handle polynomial expansion)
        if len(importance) == len(feature_names):
            return [{'feature': name, 'importance': round(float(imp), 4)}
                    for name, imp in sorted(zip(feature_names, importance),
                                            key=lambda x: x[1], reverse=True)]
    return []


def compute_feature_attribution(model, X, y, feature_names):
    """Compute model-agnostic feature importance via permutation importance with intrinsic fallback."""
    if model is None or not feature_names or len(X) == 0:
        return []

    if len(X) >= 8 and np.std(y) > 0:
        try:
            perm = permutation_importance(
                model, X, y, n_repeats=5, random_state=42, scoring='r2'
            )
            raw = np.maximum(perm.importances_mean, 0.0)
            total = float(raw.sum())
            if total > 0:
                norm = raw / total
                return [
                    {'feature': name, 'importance': round(float(imp), 4)}
                    for name, imp in sorted(zip(feature_names, norm), key=lambda x: x[1], reverse=True)
                    if imp > 0
                ]
        except Exception:
            pass

    return get_feature_importance(model, feature_names)
