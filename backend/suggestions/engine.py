"""ML-driven hybrid suggestion engine with counterfactual simulation, anomaly detection, and rule fallbacks."""
import numpy as np
from sklearn.ensemble import IsolationForest

from calculators.industrial_bill import calculate_industrial_bill
from calculators.residential_bill import calculate_residential_bill
from data.processor import engineer_industrial_features, engineer_residential_features
from models.trainer import compute_feature_attribution

NON_CONTROLLABLE_FEATURES = {
    'month', 'quarter', 'is_summer', 'is_winter', 'is_weekend',
    'avg_temperature', 'max_temperature', 'min_temperature', 'humidity_pct',
    'temp_squared', 'ac_count_x_temp', 'area_sqft', 'num_occupants', 'num_days',
    'prev_month_kwh', 'rolling_avg_3m', 'growth_rate',
    'kwh_consumed', 'kwh_per_day', 'kwh_per_sqft', 'per_capita_kwh',
    'load_factor', 'demand_utilization', 'peak_ratio', 'specific_energy',
    'productive_ratio', 'peak_rate', 'off_peak_rate', 'normal_rate',
    'contracted_demand_kva', 'production_units',
}


def _format_rupees(amount):
    """Format a positive rupee value cleanly."""
    return f"₹{int(round(max(amount, 0))):,}/month"


def _priority_from_savings(amount, mode):
    """Assign priority based on monthly rupee impact."""
    if mode == 'industrial':
        if amount >= 10000:
            return 'high'
        if amount >= 2500:
            return 'medium'
        return 'low'
    if amount >= 400:
        return 'high'
    if amount >= 120:
        return 'medium'
    return 'low'


def _simulate_counterfactual(raw_df, features_df, feature_cols, best_model, mode, granularity, modifier_fn):
    """Apply a raw-column transformation, re-engineer features, and compute monthly predicted savings."""
    if best_model is None or not feature_cols or len(raw_df) == 0:
        return 0.0

    eval_len = min(len(raw_df), 30 if granularity == 'daily' else 3)
    scale = (30.0 / eval_len) if granularity == 'daily' else (1.0 / eval_len)

    df_mod = modifier_fn(raw_df.copy())
    if mode == 'residential':
        mod_feat = engineer_residential_features(df_mod, granularity=granularity)
    else:
        mod_feat = engineer_industrial_features(df_mod, granularity=granularity)

    X_orig = features_df[feature_cols].astype(float).values[-eval_len:]
    X_mod = mod_feat[feature_cols].astype(float).values[-eval_len:]

    base_pred = np.maximum(0.0, best_model.predict(X_orig))
    mod_pred = np.maximum(0.0, best_model.predict(X_mod))
    delta = float(np.sum(base_pred - mod_pred) * scale)
    return round(max(0.0, delta), 2)


def _detect_anomalies(raw_df, features_df, feature_cols, best_model, imp_map):
    """Identify billing spikes where actual bill exceeds ML expectation or IsolationForest flags outliers."""
    if best_model is None or len(raw_df) < 12 or 'bill_amount' not in raw_df.columns:
        return None

    X_all = features_df[feature_cols].astype(float).values
    y_all = raw_df['bill_amount'].astype(float).values
    preds = np.maximum(0.0, best_model.predict(X_all))
    residuals = y_all - preds

    res_std = float(np.std(residuals))
    mean_bill = float(np.mean(y_all))
    threshold = max(1.5 * res_std, 0.15 * mean_bill)

    spike_mask = residuals > threshold
    if not np.any(spike_mask):
        try:
            iso = IsolationForest(contamination=0.05, random_state=42)
            labels = iso.fit_predict(X_all)
            spike_mask = (labels == -1) & (residuals > 0.08 * mean_bill)
        except Exception:
            return None

    spike_indices = np.where(spike_mask)[0]
    if len(spike_indices) == 0:
        return None

    top_spikes = spike_indices[np.argsort(residuals[spike_indices])[::-1]][:3]
    dates = [str(raw_df['date'].iloc[idx])[:10] for idx in top_spikes] if 'date' in raw_df.columns else []
    avg_excess = float(np.mean(residuals[top_spikes]))

    # Find which important features were elevated on spike rows
    elevated = []
    for col in sorted(imp_map, key=lambda c: imp_map[c], reverse=True)[:5]:
        if col in features_df.columns and col not in ('month', 'quarter'):
            median_val = float(features_df[col].median())
            spike_val = float(features_df[col].iloc[top_spikes].mean())
            if median_val > 0 and spike_val > median_val * 1.15:
                elevated.append(col.replace('_', ' '))

    driver_note = f" Elevated drivers: {', '.join(elevated[:2])}." if elevated else ''
    date_note = f" on {', '.join(dates)}" if dates else ''

    return {
        'title': f'ML Detected {len(spike_indices)} Unusual Bill Spike(s)',
        'description': (
            f"Actual bills exceeded model expectations by ~₹{int(round(avg_excess)):,} per period"
            f"{date_note}.{driver_note} Inspect equipment scheduling or meter anomalies on those dates."
        ),
        'savings': _format_rupees(avg_excess),
        'estimated_monthly_savings': round(avg_excess, 2),
        'priority': 'medium',
        'category': 'anomaly',
        'source': 'ML Anomaly Detection',
        'driver_feature': elevated[0].replace(' ', '_') if elevated else 'bill_amount',
        'importance_pct': None,
    }


def _monthly_slice_and_scale(raw_df, granularity):
    """Return recent slice approximating 1 month and scaling factor to 30 days / 1 month."""
    if granularity == 'daily':
        eval_len = min(len(raw_df), 30)
        return raw_df.tail(eval_len).copy(), (30.0 / eval_len)
    return raw_df.tail(1).copy(), 1.0


def _build_residential_ml_tips(raw_df, features_df, feature_cols, best_model, granularity, imp_map):
    """Generate ML counterfactual + tariff tips for residential datasets."""
    tips = []
    covered_features = set()
    eval_slice, scale = _monthly_slice_and_scale(raw_df, granularity)

    # 1. AC / Cooling counterfactual
    ac_col = 'ac_used' if 'ac_used' in raw_df.columns else ('num_days_ac_used' if 'num_days_ac_used' in raw_df.columns else None)
    if ac_col and float(eval_slice[ac_col].sum()) > 0:
        covered_features.update({ac_col, 'num_acs'})

        def reduce_ac(df_mod):
            mask = df_mod[ac_col].astype(float) > 0
            if ac_col == 'ac_used':
                # Simulate thermostat +2C / 20% runtime reduction on AC days
                df_mod.loc[mask, 'kwh_consumed'] = df_mod.loc[mask, 'kwh_consumed'] * 0.90
                idx_on = df_mod.index[mask].tolist()
                drop_idx = idx_on[::5]
                df_mod.loc[drop_idx, ac_col] = 0
            else:
                df_mod.loc[mask, ac_col] = df_mod.loc[mask, ac_col] * 0.80
                df_mod.loc[mask, 'kwh_consumed'] = df_mod.loc[mask, 'kwh_consumed'] * 0.90
            return df_mod

        ac_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'residential', granularity, reduce_ac
        )
        if ac_savings >= 25:
            ac_days = int(round(float(eval_slice[ac_col].sum()) * scale))
            imp = imp_map.get(ac_col) or imp_map.get('ac_count_x_temp') or imp_map.get('kwh_consumed')
            tips.append({
                'title': 'Optimize AC Temperature & Runtime',
                'description': (
                    f"AC was active ~{ac_days} day-units/month. Raising thermostat by 2°C (to 24–25°C) "
                    f"and cutting 20% runtime is projected by the ML model to save {_format_rupees(ac_savings)}."
                ),
                'savings': _format_rupees(ac_savings),
                'estimated_monthly_savings': ac_savings,
                'priority': _priority_from_savings(ac_savings, 'residential'),
                'category': 'cooling',
                'source': 'ML Counterfactual',
                'driver_feature': ac_col,
                'importance_pct': imp,
            })

    # Non-inverter upgrade check when column exists
    if 'ac_type' in raw_df.columns and 'non-inverter' in str(raw_df['ac_type'].iloc[0]).lower():
        if ac_col and float(eval_slice[ac_col].sum()) > 0:
            def upgrade_inverter(df_mod):
                mask = df_mod[ac_col].astype(float) > 0
                df_mod.loc[mask, 'kwh_consumed'] = df_mod.loc[mask, 'kwh_consumed'] * 0.84
                return df_mod

            inv_savings = _simulate_counterfactual(
                raw_df, features_df, feature_cols, best_model, 'residential', granularity, upgrade_inverter
            )
            if inv_savings >= 50:
                tips.append({
                    'title': 'Upgrade Non-Inverter AC to 5-Star Inverter',
                    'description': (
                        f"Your dataset indicates non-inverter AC(s). Switching to a 5-star inverter unit "
                        f"reduces compressor draw by ~30–35%, saving ~{_format_rupees(inv_savings)}."
                    ),
                    'savings': _format_rupees(inv_savings),
                    'estimated_monthly_savings': inv_savings,
                    'priority': _priority_from_savings(inv_savings, 'residential'),
                    'category': 'cooling',
                    'source': 'ML Counterfactual',
                    'driver_feature': 'ac_type',
                    'importance_pct': imp_map.get('ac_count_x_temp'),
                })

    # 2. Geyser counterfactual
    if 'geyser_minutes' in raw_df.columns and float(eval_slice['geyser_minutes'].sum()) > 0:
        covered_features.add('geyser_minutes')

        def reduce_geyser(df_mod):
            delta_min = df_mod['geyser_minutes'].astype(float) * 0.30
            df_mod['geyser_minutes'] = df_mod['geyser_minutes'].astype(float) * 0.70
            # 3 kW geyser energy offset
            df_mod['kwh_consumed'] = np.maximum(0.0, df_mod['kwh_consumed'].astype(float) - (delta_min * 3.0 / 60.0))
            return df_mod

        geyser_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'residential', granularity, reduce_geyser
        )
        if geyser_savings >= 20:
            avg_min = float(eval_slice['geyser_minutes'].mean())
            tips.append({
                'title': 'Trim Geyser Heating Duration by 30%',
                'description': (
                    f"Average geyser runtime is {avg_min:.0f} min/period. Using a smart timer to cut 30% "
                    f"runtime lowers predicted bills by {_format_rupees(geyser_savings)}."
                ),
                'savings': _format_rupees(geyser_savings),
                'estimated_monthly_savings': geyser_savings,
                'priority': _priority_from_savings(geyser_savings, 'residential'),
                'category': 'heating',
                'source': 'ML Counterfactual',
                'driver_feature': 'geyser_minutes',
                'importance_pct': imp_map.get('geyser_minutes'),
            })

    # 3. Washing machine counterfactual
    if 'washing_machine_loads' in raw_df.columns and float(eval_slice['washing_machine_loads'].sum()) > 0:
        covered_features.add('washing_machine_loads')

        def reduce_wm(df_mod):
            delta_loads = df_mod['washing_machine_loads'].astype(float) * 0.25
            df_mod['washing_machine_loads'] = df_mod['washing_machine_loads'].astype(float) * 0.75
            df_mod['kwh_consumed'] = np.maximum(0.0, df_mod['kwh_consumed'].astype(float) - (delta_loads * 0.5))
            return df_mod

        wm_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'residential', granularity, reduce_wm
        )
        if wm_savings >= 15:
            tips.append({
                'title': 'Consolidate Washing Machine Loads',
                'description': (
                    f"Running full cold-water loads to cut wash cycles by 25% reduces predicted bills by "
                    f"{_format_rupees(wm_savings)}."
                ),
                'savings': _format_rupees(wm_savings),
                'estimated_monthly_savings': wm_savings,
                'priority': _priority_from_savings(wm_savings, 'residential'),
                'category': 'laundry',
                'source': 'ML Counterfactual',
                'driver_feature': 'washing_machine_loads',
                'importance_pct': imp_map.get('washing_machine_loads'),
            })

    # 4. Slab-tariff cliff check using city-aware tariff calculator
    monthly_kwh = float(eval_slice['kwh_consumed'].sum()) * scale
    city = str(raw_df['city'].iloc[-1]) if 'city' in raw_df.columns else None
    current_bill = calculate_residential_bill(monthly_kwh, city=city)['total_bill']
    for cliff in (200, 400, 800):
        if cliff < monthly_kwh <= cliff * 1.25:
            target_kwh = cliff - 5
            target_bill = calculate_residential_bill(target_kwh, city=city)['total_bill']
            slab_savings = round(max(0.0, current_bill - target_bill), 2)
            if slab_savings >= 50:
                cut_kwh = round(monthly_kwh - target_kwh, 1)
                tips.append({
                    'title': f'Drop Below {cliff} kWh Tariff Slab',
                    'description': (
                        f"Monthly usage (~{monthly_kwh:.0f} kWh) sits just above the {cliff} kWh slab threshold. "
                        f"Trimming {cut_kwh:.0f} kWh/month drops your marginal tariff tier and saves {_format_rupees(slab_savings)}."
                    ),
                    'savings': _format_rupees(slab_savings),
                    'estimated_monthly_savings': slab_savings,
                    'priority': _priority_from_savings(slab_savings, 'residential'),
                    'category': 'billing',
                    'source': 'Tariff Optimization',
                    'driver_feature': 'kwh_consumed',
                    'importance_pct': imp_map.get('kwh_consumed'),
                })
            break

    # 5. Solar / lighting / custom CSV feature sensitivity
    if 'has_solar' in raw_df.columns and not bool(raw_df['has_solar'].iloc[-1]) and monthly_kwh > 250:
        def simulate_solar(df_mod):
            daily_offset = 10.0 if granularity == 'daily' else 300.0
            df_mod['kwh_consumed'] = np.maximum(0.0, df_mod['kwh_consumed'].astype(float) - daily_offset)
            return df_mod

        solar_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'residential', granularity, simulate_solar
        )
        if solar_savings >= 300:
            tips.append({
                'title': 'Rooftop Solar Offset Opportunity',
                'description': (
                    f"At ~{monthly_kwh:.0f} kWh/month without solar, a 3 kW rooftop system (~300 kWh/month offset) "
                    f"is estimated by your trained model to save {_format_rupees(solar_savings)}."
                ),
                'savings': _format_rupees(solar_savings),
                'estimated_monthly_savings': solar_savings,
                'priority': 'high',
                'category': 'solar',
                'source': 'ML Counterfactual',
                'driver_feature': 'has_solar',
                'importance_pct': imp_map.get('has_solar'),
            })

    tips.extend(_dynamic_feature_tips(raw_df, features_df, feature_cols, best_model, 'residential', granularity, imp_map, covered_features))

    # Fallback overall reduction tip if CSV only had minimal columns
    if not tips:
        def trim_overall(df_mod):
            df_mod['kwh_consumed'] = df_mod['kwh_consumed'].astype(float) * 0.90
            return df_mod

        gen_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'residential', granularity, trim_overall
        )
        if gen_savings > 0:
            tips.append({
                'title': 'Reduce Peak Monthly Consumption by 10%',
                'description': (
                    f"Your dataset averages ~{monthly_kwh:.0f} kWh/month. A 10% load reduction "
                    f"is projected by the ML model to save {_format_rupees(gen_savings)}."
                ),
                'savings': _format_rupees(gen_savings),
                'estimated_monthly_savings': gen_savings,
                'priority': _priority_from_savings(gen_savings, 'residential'),
                'category': 'efficiency',
                'source': 'ML Counterfactual',
                'driver_feature': 'kwh_consumed',
                'importance_pct': imp_map.get('kwh_consumed'),
            })

    return tips


def _build_industrial_ml_tips(raw_df, features_df, feature_cols, best_model, granularity, imp_map):
    """Generate ML counterfactual + tariff-aware tips for industrial datasets."""
    tips = []
    covered_features = {'pf_penalty', 'excess_demand_surcharge'}
    eval_slice, scale = _monthly_slice_and_scale(raw_df, granularity)

    # 1. Time-of-Day Peak-to-Off-Peak shifting
    if {'tod_peak_kwh', 'tod_off_peak_kwh', 'kwh_consumed'}.issubset(raw_df.columns):
        covered_features.update({'tod_peak_kwh', 'tod_off_peak_kwh', 'tod_normal_kwh'})
        total_kwh = float(eval_slice['kwh_consumed'].sum())
        peak_kwh = float(eval_slice['tod_peak_kwh'].sum())
        peak_ratio = peak_kwh / max(total_kwh, 1.0)
        if peak_ratio > 0.25:
            # Compute exact ToD tariff savings of shifting 15% of peak kWh to off-peak
            base_cost = sum(calculate_industrial_bill(row.to_dict())['total_bill'] for _, row in eval_slice.iterrows())
            mod_slice = eval_slice.copy()
            shift_kwh = mod_slice['tod_peak_kwh'].astype(float) * 0.15
            mod_slice['tod_peak_kwh'] = mod_slice['tod_peak_kwh'].astype(float) - shift_kwh
            mod_slice['tod_off_peak_kwh'] = mod_slice['tod_off_peak_kwh'].astype(float) + shift_kwh
            new_cost = sum(calculate_industrial_bill(row.to_dict())['total_bill'] for _, row in mod_slice.iterrows())
            tariff_savings = round(max(0.0, (base_cost - new_cost) * scale), 2)

            def shift_tod(df_mod):
                s = df_mod['tod_peak_kwh'].astype(float) * 0.15
                df_mod['tod_peak_kwh'] = df_mod['tod_peak_kwh'].astype(float) - s
                df_mod['tod_off_peak_kwh'] = df_mod['tod_off_peak_kwh'].astype(float) + s
                return df_mod

            ml_savings = _simulate_counterfactual(
                raw_df, features_df, feature_cols, best_model, 'industrial', granularity, shift_tod
            )
            est_savings = tariff_savings if tariff_savings > 0 else ml_savings
            if est_savings >= 200:
                tips.append({
                    'title': 'Shift 15% of Peak ToD Load to Off-Peak Hours',
                    'description': (
                        f"{peak_ratio * 100:.1f}% of facility energy is consumed during peak tariff hours. "
                        f"Moving 15% of peak load to off-peak hours saves ~{_format_rupees(est_savings)}."
                    ),
                    'savings': _format_rupees(est_savings),
                    'estimated_monthly_savings': est_savings,
                    'priority': _priority_from_savings(est_savings, 'industrial'),
                    'category': 'tod',
                    'source': 'ML + Tariff Simulation',
                    'driver_feature': 'tod_peak_kwh',
                    'importance_pct': imp_map.get('tod_peak_kwh') or imp_map.get('peak_ratio'),
                })

    # 2. Power factor correction
    if 'power_factor' in raw_df.columns:
        covered_features.add('power_factor')
        low_pf_rows = eval_slice[eval_slice['power_factor'].astype(float) < 0.95]
        if len(low_pf_rows) > 0:
            avg_pf = float(eval_slice['power_factor'].astype(float).mean())
            base_pf_bill = sum(calculate_industrial_bill(row.to_dict())['total_bill'] for _, row in eval_slice.iterrows())
            mod_pf_slice = eval_slice.copy()
            mod_pf_slice['power_factor'] = np.maximum(mod_pf_slice['power_factor'].astype(float), 0.96)
            new_pf_bill = sum(calculate_industrial_bill(row.to_dict())['total_bill'] for _, row in mod_pf_slice.iterrows())
            pf_savings = round(max(0.0, (base_pf_bill - new_pf_bill) * scale), 2)

            if pf_savings >= 150:
                tips.append({
                    'title': 'Calibrate Capacitor Bank for Power Factor Correction',
                    'description': (
                        f"Average power factor is {avg_pf:.2f} with {len(low_pf_rows)} period(s) below 0.95. "
                        f"Correcting PF to 0.96 eliminates penalties and captures PF incentives (~{_format_rupees(pf_savings)})."
                    ),
                    'savings': _format_rupees(pf_savings),
                    'estimated_monthly_savings': pf_savings,
                    'priority': _priority_from_savings(pf_savings, 'industrial'),
                    'category': 'power_factor',
                    'source': 'Tariff Optimization',
                    'driver_feature': 'power_factor',
                    'importance_pct': imp_map.get('power_factor'),
                })

    # 3. Max demand vs Contracted demand (excess surcharge OR over-contracted demand)
    if {'max_demand_kva', 'contracted_demand_kva'}.issubset(raw_df.columns):
        covered_features.update({'max_demand_kva', 'contracted_demand_kva'})
        max_d = float(eval_slice['max_demand_kva'].astype(float).max())
        contracted_d = float(eval_slice['contracted_demand_kva'].astype(float).iloc[-1])

        over_rows = eval_slice[eval_slice['max_demand_kva'].astype(float) > eval_slice['contracted_demand_kva'].astype(float)]
        if len(over_rows) > 0:
            excess_savings = round(float(
                ((over_rows['max_demand_kva'].astype(float) - over_rows['contracted_demand_kva'].astype(float)) * 100.0 * 1.5).mean()
            ), 2)
            if excess_savings >= 200:
                tips.append({
                    'title': 'Shave Peak Demand Below Contracted kVA',
                    'description': (
                        f"Peak demand reached {max_d:.1f} kVA vs. {contracted_d:.0f} kVA contracted across {len(over_rows)} period(s). "
                        f"Staggering heavy motor startups avoids excess demand surcharges (~{_format_rupees(excess_savings)})."
                    ),
                    'savings': _format_rupees(excess_savings),
                    'estimated_monthly_savings': excess_savings,
                    'priority': 'high',
                    'category': 'demand',
                    'source': 'Tariff Optimization',
                    'driver_feature': 'max_demand_kva',
                    'importance_pct': imp_map.get('max_demand_kva') or imp_map.get('demand_utilization'),
                })
        elif contracted_d > 0 and max_d < contracted_d * 0.70:
            recommended_kva = max(round(max_d * 1.2, 0), 25.0)
            demand_rate = float(raw_df['demand_rate_per_kva'].iloc[-1]) if 'demand_rate_per_kva' in raw_df.columns else 100.0
            contract_savings = round(max(0.0, (contracted_d - recommended_kva) * demand_rate), 2)
            if contract_savings >= 500:
                tips.append({
                    'title': 'Right-Size Over-Contracted Demand (kVA)',
                    'description': (
                        f"Peak demand ({max_d:.1f} kVA) uses only {(max_d / contracted_d) * 100:.0f}% of your "
                        f"{contracted_d:.0f} kVA contract. Lowering contracted demand to {recommended_kva:.0f} kVA "
                        f"saves {_format_rupees(contract_savings)} in fixed demand charges."
                    ),
                    'savings': _format_rupees(contract_savings),
                    'estimated_monthly_savings': contract_savings,
                    'priority': _priority_from_savings(contract_savings, 'industrial'),
                    'category': 'demand',
                    'source': 'Tariff Optimization',
                    'driver_feature': 'contracted_demand_kva',
                    'importance_pct': imp_map.get('demand_utilization'),
                })

    # 4. Downtime / idle load counterfactual
    if 'downtime_hours' in raw_df.columns and float(eval_slice['downtime_hours'].sum()) > 0:
        covered_features.add('downtime_hours')

        def reduce_downtime(df_mod):
            df_mod['downtime_hours'] = df_mod['downtime_hours'].astype(float) * 0.70
            return df_mod

        dt_savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, 'industrial', granularity, reduce_downtime
        )
        if dt_savings >= 150:
            avg_dt = float(eval_slice['downtime_hours'].mean())
            tips.append({
                'title': 'Cut Equipment Downtime & Idle Baseload',
                'description': (
                    f"Facility logs ~{avg_dt:.1f}h downtime/period. Reducing unscheduled downtime by 30% "
                    f"is projected by the ML model to save {_format_rupees(dt_savings)}."
                ),
                'savings': _format_rupees(dt_savings),
                'estimated_monthly_savings': dt_savings,
                'priority': _priority_from_savings(dt_savings, 'industrial'),
                'category': 'efficiency',
                'source': 'ML Counterfactual',
                'driver_feature': 'downtime_hours',
                'importance_pct': imp_map.get('downtime_hours') or imp_map.get('productive_ratio'),
            })

    # 5. Shift / weekend efficiency check
    if {'is_weekend', 'kwh_consumed', 'bill_amount'}.issubset(raw_df.columns):
        weekend = raw_df[raw_df['is_weekend'].astype(bool)]
        weekday = raw_df[~raw_df['is_weekend'].astype(bool)]
        if len(weekend) > 0 and len(weekday) > 0:
            we_bill = float(weekend['bill_amount'].mean())
            wd_bill = float(weekday['bill_amount'].mean())
            if we_bill > wd_bill * 0.75:
                weekend_days_mo = 8.0
                est_we_savings = round(max(0.0, (we_bill - wd_bill * 0.50) * weekend_days_mo), 2)
                if est_we_savings >= 250:
                    tips.append({
                        'title': 'Reduce Weekend Idle Facility Load',
                        'description': (
                            f"Weekend bills average ₹{we_bill:,.0f}/day ({(we_bill / max(wd_bill, 1)) * 100:.0f}% of weekday spend). "
                            f"Shutting down auxiliary compressors/HVAC on weekends could save ~{_format_rupees(est_we_savings)}."
                        ),
                        'savings': _format_rupees(est_we_savings),
                        'estimated_monthly_savings': est_we_savings,
                        'priority': _priority_from_savings(est_we_savings, 'industrial'),
                        'category': 'baseload',
                        'source': 'ML Feature Attribution',
                        'driver_feature': 'is_weekend',
                        'importance_pct': imp_map.get('is_weekend'),
                    })

    tips.extend(_dynamic_feature_tips(raw_df, features_df, feature_cols, best_model, 'industrial', granularity, imp_map, covered_features))
    return tips


def _dynamic_feature_tips(raw_df, features_df, feature_cols, best_model, mode, granularity, imp_map, covered_features):
    """Inspect top-attributed custom/uncovered CSV features via counterfactual perturbation."""
    tips = []
    min_threshold = 200 if mode == 'industrial' else 25
    ranked = sorted(imp_map.items(), key=lambda x: x[1], reverse=True)

    for col, imp_pct in ranked[:6]:
        if col in covered_features or col in NON_CONTROLLABLE_FEATURES:
            continue
        if col not in raw_df.columns or imp_pct < 5.0:
            continue
        if not np.issubdtype(raw_df[col].dtype, np.number):
            continue
        if float(raw_df[col].tail(10).abs().sum()) == 0:
            continue

        def reduce_custom(df_mod, target_col=col):
            df_mod[target_col] = df_mod[target_col].astype(float) * 0.85
            return df_mod

        savings = _simulate_counterfactual(
            raw_df, features_df, feature_cols, best_model, mode, granularity, reduce_custom
        )
        if savings >= min_threshold:
            readable = col.replace('_', ' ')
            tips.append({
                'title': f'Optimize High-Impact Driver: {readable.title()}',
                'description': (
                    f"ML feature attribution ranks '{col}' at {imp_pct:.1f}% importance for your bill. "
                    f"A 15% reduction in {readable} is projected to save {_format_rupees(savings)}."
                ),
                'savings': _format_rupees(savings),
                'estimated_monthly_savings': savings,
                'priority': _priority_from_savings(savings, mode),
                'category': 'ml_driver',
                'source': 'ML Feature Attribution',
                'driver_feature': col,
                'importance_pct': imp_pct,
            })
        if len(tips) >= 2:
            break

    return tips


def generate_ml_suggestions(raw_df, features_df, feature_cols, best_model, model_name, mode, granularity='monthly'):
    """Generate ML-based saving suggestions tailored to the uploaded CSV features, with rule fallback."""
    if raw_df is None or len(raw_df) == 0:
        return {'suggestions': [], 'method': 'rule_fallback', 'model_used': None, 'estimated_total_savings': {'min': 0, 'max': 0}}

    # Use rule-based fallback for tiny datasets (< 8 rows) or missing model
    if best_model is None or features_df is None or not feature_cols or len(raw_df) < 8:
        latest = _prepare_fallback_summary(raw_df, granularity)
        tips = get_residential_suggestions(latest) if mode == 'residential' else get_industrial_suggestions(latest)
        for tip in tips:
            tip.setdefault('source', 'Rule Fallback')
            tip.setdefault('estimated_monthly_savings', 0)
        return {
            'suggestions': tips,
            'method': 'rule_fallback',
            'model_used': model_name,
            'estimated_total_savings': None,
        }

    X_all = features_df[feature_cols].astype(float).values
    y_all = features_df['bill_amount'].astype(float).values
    attribution = compute_feature_attribution(best_model, X_all, y_all, feature_cols)
    imp_map = {item['feature']: round(item['importance'] * 100.0, 1) for item in attribution}

    if mode == 'residential':
        tips = _build_residential_ml_tips(raw_df, features_df, feature_cols, best_model, granularity, imp_map)
    else:
        tips = _build_industrial_ml_tips(raw_df, features_df, feature_cols, best_model, granularity, imp_map)

    anomaly_tip = _detect_anomalies(raw_df, features_df, feature_cols, best_model, imp_map)
    if anomaly_tip is not None:
        tips.append(anomaly_tip)

    # Sort by priority then estimated savings descending
    priority_order = {'high': 0, 'medium': 1, 'low': 2}
    tips.sort(key=lambda x: (priority_order.get(x['priority'], 2), -x.get('estimated_monthly_savings', 0)))
    for idx, tip in enumerate(tips, start=1):
        tip['id'] = idx

    # Sum actionable counterfactual/tariff savings (exclude anomaly one-offs from recurring monthly total)
    recurring = [t['estimated_monthly_savings'] for t in tips if t.get('category') != 'anomaly' and t.get('estimated_monthly_savings', 0) > 0]
    total_est = round(sum(recurring), 2)

    return {
        'suggestions': tips,
        'method': 'ml_hybrid',
        'model_used': model_name,
        'top_drivers': attribution[:5],
        'estimated_total_savings': {
            'min': int(round(total_est * 0.85)),
            'max': int(round(total_est * 1.15)),
            'estimate': int(round(total_est)),
        } if total_est > 0 else None,
    }


def _prepare_fallback_summary(df, granularity):
    """Aggregate daily data to monthly before running fallback rules."""
    if granularity == 'daily' and len(df) >= 3:
        slice_df = df.tail(min(len(df), 30))
        scale = 30.0 / len(slice_df)
        latest = slice_df.iloc[-1].to_dict()
        latest['kwh_consumed'] = float(slice_df['kwh_consumed'].sum()) * scale
        if 'tod_peak_kwh' in slice_df.columns:
            latest['tod_peak_kwh'] = float(slice_df['tod_peak_kwh'].sum()) * scale
        latest['num_days'] = 30
        if 'production_units' in slice_df.columns:
            latest['production_units'] = float(slice_df['production_units'].sum()) * scale
    else:
        latest = df.iloc[-1].to_dict()

    if len(df) >= 3:
        latest['rolling_avg_3m'] = df['kwh_consumed'].rolling(3, min_periods=1).mean().iloc[-1]
        latest['prev_month_kwh'] = df['kwh_consumed'].iloc[-2] if len(df) > 1 else 0
        latest['baseload_kwh'] = df['kwh_consumed'].min()
        if 'avg_temperature' in df.columns:
            summer = df[df['avg_temperature'] > 32]
            winter = df[df['avg_temperature'] < 22]
            latest['summer_avg_kwh'] = summer['kwh_consumed'].mean() if len(summer) > 0 else 0
            latest['winter_avg_kwh'] = winter['kwh_consumed'].mean() if len(winter) > 0 else 0
    return latest


def get_residential_suggestions(data, bill_breakdown=None):
    """Generate residential saving suggestions based on data patterns (fallback)."""
    suggestions = []
    kwh = data.get('kwh_consumed', 0)
    avg_temp = data.get('avg_temperature', 0)
    num_acs = data.get('num_acs', 0)
    ac_type = str(data.get('ac_type', '')).lower()
    has_solar = data.get('has_solar', False)
    area = data.get('area_sqft', 0)
    has_geyser = data.get('has_geyser', False)
    num_lights = data.get('num_lights', 0)

    summer_avg = data.get('summer_avg_kwh', 0)
    winter_avg = data.get('winter_avg_kwh', 0)
    prev_kwh = data.get('prev_month_kwh', 0)
    standby_kwh = data.get('standby_kwh', 0)
    baseload = data.get('baseload_kwh', 0)

    if summer_avg > 0 and winter_avg > 0 and summer_avg > 1.5 * winter_avg:
        suggestions.append({
            'id': 1,
            'title': 'Summer AC Spike Detected',
            'description': f'Your summer usage ({summer_avg:.0f} kWh) is {summer_avg / winter_avg:.1f}x your winter usage. Set AC to 24°C — each degree saves ~6% energy.',
            'savings': '₹300–₹800/month',
            'priority': 'high',
            'category': 'cooling',
        })

    if num_acs > 0 and 'non-inverter' in ac_type:
        suggestions.append({
            'id': 2,
            'title': 'Upgrade to Inverter AC',
            'description': f'Your {num_acs} non-inverter AC(s) use 30-50% more power. A 5-star inverter AC saves significantly.',
            'savings': '₹500–₹1,500/month',
            'priority': 'high',
            'category': 'cooling',
        })

    if kwh > 400:
        suggestions.append({
            'id': 3,
            'title': 'Slab 4 Breach — High Rate Zone',
            'description': f"At {kwh:.0f} kWh, you're in the high-rate slab. Reducing 25 kWh drops your marginal rate.",
            'savings': '₹50–₹200/month',
            'priority': 'medium',
            'category': 'billing',
        })

    if standby_kwh > 40:
        suggestions.append({
            'id': 4,
            'title': 'High Phantom Load',
            'description': f'Standby consumption: {standby_kwh:.0f} kWh/month. Use smart power strips to cut standby waste.',
            'savings': '₹100–₹250/month',
            'priority': 'medium',
            'category': 'standby',
        })

    if num_lights > 8:
        suggestions.append({
            'id': 5,
            'title': 'Switch to LED Lighting',
            'description': f'With {num_lights} lights, switching from CFL/incandescent to LED saves 60-80% on lighting.',
            'savings': '₹150–₹400/month',
            'priority': 'medium',
            'category': 'lighting',
        })

    if has_geyser and avg_temp < 25:
        suggestions.append({
            'id': 6,
            'title': 'Optimize Geyser Usage',
            'description': 'Use a timer for your geyser. 30 minutes is sufficient — not 2 hours. Consider instant geyser.',
            'savings': '₹200–₹500/month',
            'priority': 'medium',
            'category': 'heating',
        })

    if not has_solar and area > 800:
        suggestions.append({
            'id': 7,
            'title': 'Install Solar Panels',
            'description': f'Your {area:.0f} sqft area can support a 3kW solar system, offsetting 350+ kWh/month.',
            'savings': '₹1,500–₹2,500/month',
            'priority': 'high',
            'category': 'solar',
        })

    if baseload > 200:
        suggestions.append({
            'id': 8,
            'title': 'High Always-On Consumption',
            'description': f'Baseload: {baseload:.0f} kWh. Audit fridge, router, CCTV, and set-top box efficiency.',
            'savings': '₹100–₹300/month',
            'priority': 'low',
            'category': 'baseload',
        })

    if prev_kwh > 0 and kwh > prev_kwh * 1.1:
        suggestions.append({
            'id': 9,
            'title': 'Rising Usage Trend',
            'description': f'Usage up {((kwh - prev_kwh) / prev_kwh * 100):.0f}% from last period. Check for degraded AC efficiency or new appliances.',
            'savings': 'Varies',
            'priority': 'medium',
            'category': 'trend',
        })

    if kwh > 250:
        suggestions.append({
            'id': 10,
            'title': 'Above National Average',
            'description': f"At {kwh:.0f} kWh, you use {((kwh - 150) / 150 * 100):.0f}% more than India's average (150 kWh). Focus on your top 3 consumers.",
            'savings': 'Varies',
            'priority': 'low',
            'category': 'benchmark',
        })

    suggestions.sort(key=lambda x: {'high': 0, 'medium': 1, 'low': 2}[x['priority']])
    return suggestions


def get_industrial_suggestions(data):
    """Generate industrial saving suggestions (fallback)."""
    suggestions = []
    pf = data.get('power_factor', 1.0)
    peak_kwh = data.get('tod_peak_kwh', 0)
    kwh = data.get('kwh_consumed', 1)
    max_demand = data.get('max_demand_kva', 0)
    contracted = data.get('contracted_demand_kva', max_demand)
    production = data.get('production_units', 1)
    num_days = data.get('num_days', 30)

    load_factor = 0
    if max_demand > 0 and num_days > 0:
        load_factor = (kwh / (num_days * 24)) / max_demand * 100

    if pf < 0.90:
        suggestions.append({
            'id': 1,
            'title': 'Install Capacitor Bank',
            'description': f'Power factor at {pf:.2f} — below 0.90 threshold. Install capacitor bank to eliminate PF penalty.',
            'savings': '₹8,000–₹18,000/month',
            'priority': 'high',
            'category': 'power_factor',
        })

    peak_ratio = peak_kwh / max(kwh, 1)
    if peak_ratio > 0.40:
        suggestions.append({
            'id': 2,
            'title': 'Shift Load to Off-Peak Hours',
            'description': f'{peak_ratio * 100:.0f}% of usage in peak hours. Shift heavy loads to off-peak (10PM–6AM) for lower rates.',
            'savings': '₹15,000–₹40,000/month',
            'priority': 'high',
            'category': 'tod',
        })

    if max_demand > contracted:
        excess = max_demand - contracted
        suggestions.append({
            'id': 3,
            'title': 'Excess Demand Surcharge',
            'description': f'Max demand ({max_demand:.0f} kVA) exceeds contract ({contracted:.0f} kVA) by {excess:.0f} kVA. Stagger startups or increase contract.',
            'savings': '₹15,000–₹30,000/month',
            'priority': 'high',
            'category': 'demand',
        })

    if load_factor < 50:
        suggestions.append({
            'id': 4,
            'title': 'Improve Load Factor',
            'description': f'Load factor at {load_factor:.0f}% (target: 70%+). Stagger machine startups and reduce peak demand spikes.',
            'savings': '₹10,000–₹25,000/month',
            'priority': 'medium',
            'category': 'load_factor',
        })

    if production > 0:
        specific_energy = kwh / production
        if specific_energy > 8:
            suggestions.append({
                'id': 5,
                'title': 'High Specific Energy Consumption',
                'description': f'Energy per unit: {specific_energy:.1f} kWh vs industry avg ~6.2 kWh. Audit motor efficiency and processes.',
                'savings': '15–25% reduction',
                'priority': 'medium',
                'category': 'efficiency',
            })

    suggestions.sort(key=lambda x: {'high': 0, 'medium': 1, 'low': 2}[x['priority']])
    return suggestions
