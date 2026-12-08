"""Appliance database and consumption calculator."""

APPLIANCE_DB = [
    # Cooling
    {'name': 'AC (1.5T Inverter 5-star)', 'category': 'Cooling', 'wattage': 1100, 'daily_hours': 8, 'standby': 5},
    {'name': 'AC (1.5T Non-Inverter 3-star)', 'category': 'Cooling', 'wattage': 1700, 'daily_hours': 8, 'standby': 5},
    {'name': 'AC (1T Inverter 5-star)', 'category': 'Cooling', 'wattage': 800, 'daily_hours': 8, 'standby': 5},
    {'name': 'Ceiling Fan', 'category': 'Cooling', 'wattage': 50, 'daily_hours': 14, 'standby': 0},
    {'name': 'BLDC Fan', 'category': 'Cooling', 'wattage': 28, 'daily_hours': 14, 'standby': 0},
    {'name': 'Table Fan', 'category': 'Cooling', 'wattage': 55, 'daily_hours': 6, 'standby': 0},
    {'name': 'Air Cooler', 'category': 'Cooling', 'wattage': 200, 'daily_hours': 10, 'standby': 0},
    # Kitchen
    {'name': 'Refrigerator (5-star)', 'category': 'Kitchen', 'wattage': 150, 'daily_hours': 24, 'standby': 0},
    {'name': 'Refrigerator (3-star)', 'category': 'Kitchen', 'wattage': 200, 'daily_hours': 24, 'standby': 0},
    {'name': 'Microwave Oven', 'category': 'Kitchen', 'wattage': 1200, 'daily_hours': 0.5, 'standby': 3},
    {'name': 'Induction Cooktop', 'category': 'Kitchen', 'wattage': 1800, 'daily_hours': 1.5, 'standby': 0},
    {'name': 'Mixer Grinder', 'category': 'Kitchen', 'wattage': 750, 'daily_hours': 0.25, 'standby': 0},
    {'name': 'Dishwasher', 'category': 'Kitchen', 'wattage': 1800, 'daily_hours': 1, 'standby': 2},
    {'name': 'Electric Kettle', 'category': 'Kitchen', 'wattage': 1500, 'daily_hours': 0.3, 'standby': 0},
    {'name': 'Water Purifier (RO)', 'category': 'Kitchen', 'wattage': 60, 'daily_hours': 2, 'standby': 5},
    # Heating
    {'name': 'Geyser (Instant)', 'category': 'Heating', 'wattage': 3000, 'daily_hours': 0.5, 'standby': 0},
    {'name': 'Geyser (Storage 25L)', 'category': 'Heating', 'wattage': 2000, 'daily_hours': 1, 'standby': 5},
    {'name': 'Room Heater', 'category': 'Heating', 'wattage': 2000, 'daily_hours': 4, 'standby': 0},
    {'name': 'Iron', 'category': 'Heating', 'wattage': 1100, 'daily_hours': 0.5, 'standby': 0},
    # Laundry
    {'name': 'Washing Machine (Front Load)', 'category': 'Laundry', 'wattage': 500, 'daily_hours': 1, 'standby': 3},
    {'name': 'Washing Machine (Top Load)', 'category': 'Laundry', 'wattage': 350, 'daily_hours': 1, 'standby': 3},
    {'name': 'Dryer', 'category': 'Laundry', 'wattage': 2500, 'daily_hours': 0.5, 'standby': 3},
    # Entertainment
    {'name': 'LED TV (43")', 'category': 'Entertainment', 'wattage': 60, 'daily_hours': 5, 'standby': 8},
    {'name': 'LED TV (55")', 'category': 'Entertainment', 'wattage': 100, 'daily_hours': 5, 'standby': 10},
    {'name': 'Set-Top Box', 'category': 'Entertainment', 'wattage': 25, 'daily_hours': 24, 'standby': 15},
    {'name': 'Gaming Console', 'category': 'Entertainment', 'wattage': 200, 'daily_hours': 3, 'standby': 10},
    {'name': 'Sound System', 'category': 'Entertainment', 'wattage': 50, 'daily_hours': 3, 'standby': 5},
    # IT
    {'name': 'Laptop', 'category': 'IT / Work', 'wattage': 65, 'daily_hours': 8, 'standby': 3},
    {'name': 'Desktop PC', 'category': 'IT / Work', 'wattage': 250, 'daily_hours': 6, 'standby': 5},
    {'name': 'Wi-Fi Router', 'category': 'IT / Work', 'wattage': 12, 'daily_hours': 24, 'standby': 0},
    # Lighting
    {'name': 'LED Bulb (9W)', 'category': 'Lighting', 'wattage': 9, 'daily_hours': 6, 'standby': 0},
    {'name': 'CFL Bulb (15W)', 'category': 'Lighting', 'wattage': 15, 'daily_hours': 6, 'standby': 0},
    {'name': 'Tubelight (LED 20W)', 'category': 'Lighting', 'wattage': 20, 'daily_hours': 6, 'standby': 0},
    # Other
    {'name': 'Water Pump (1 HP)', 'category': 'Other', 'wattage': 750, 'daily_hours': 1, 'standby': 0},
    {'name': 'Vacuum Cleaner', 'category': 'Other', 'wattage': 1400, 'daily_hours': 0.25, 'standby': 0},
    {'name': 'CCTV System (4 cameras)', 'category': 'Other', 'wattage': 40, 'daily_hours': 24, 'standby': 0},
]

MACHINE_DB = [
    {'name': 'Induction Motor (15HP)', 'category': 'Motors', 'kw': 11.2, 'usage_hours': 720},
    {'name': 'Air Compressor', 'category': 'Compressors', 'kw': 37.0, 'usage_hours': 480},
    {'name': 'CNC Machine', 'category': 'Manufacturing', 'kw': 15.0, 'usage_hours': 600},
    {'name': 'Welding Set', 'category': 'Manufacturing', 'kw': 25.0, 'usage_hours': 300},
    {'name': 'HVAC System', 'category': 'HVAC', 'kw': 50.0, 'usage_hours': 720},
    {'name': 'Factory Lighting', 'category': 'Lighting', 'kw': 8.0, 'usage_hours': 480},
    {'name': 'Furnace/Oven', 'category': 'Heating', 'kw': 100.0, 'usage_hours': 360},
    {'name': 'Conveyor Belt', 'category': 'Material Handling', 'kw': 5.5, 'usage_hours': 720},
    {'name': 'Hydraulic Press', 'category': 'Manufacturing', 'kw': 30.0, 'usage_hours': 360},
]


def calculate_appliance_consumption(appliances, num_days=30):
    """Calculate monthly kWh for each appliance."""
    results = []
    total_kwh = 0
    total_standby = 0

    for app in appliances:
        qty = app.get('quantity', 1)
        wattage = app.get('wattage', 0)
        hours = app.get('daily_hours', 0)
        standby = app.get('standby', 0)

        active_kwh = (wattage * hours * num_days * qty) / 1000
        standby_kwh = (standby * 24 * num_days * qty) / 1000
        monthly_kwh = round(active_kwh + standby_kwh, 1)
        total_kwh += monthly_kwh
        total_standby += standby_kwh

        results.append({
            'name': app['name'],
            'category': app.get('category', 'Other'),
            'quantity': qty,
            'wattage': wattage,
            'daily_hours': hours,
            'monthly_kwh': monthly_kwh,
            'standby_kwh': round(standby_kwh, 1),
            'percentage': 0,
        })

    # Calculate percentages
    for r in results:
        r['percentage'] = round(r['monthly_kwh'] / max(total_kwh, 1) * 100, 1)

    results.sort(key=lambda x: x['monthly_kwh'], reverse=True)

    return {
        'appliances': results,
        'total_kwh': round(total_kwh, 1),
        'total_standby_kwh': round(total_standby, 1),
        'top_consumers': results[:5],
    }


def calculate_machine_consumption(machines, num_days=30):
    """Calculate monthly kWh for industrial machines."""
    results = []
    total_kwh = 0

    for m in machines:
        qty = m.get('quantity', 1)
        kw = m.get('kw', 0)
        hours = m.get('usage_hours', 0)
        monthly_kwh = round(kw * hours * qty, 1)
        total_kwh += monthly_kwh

        results.append({
            'name': m['name'],
            'category': m.get('category', 'General'),
            'quantity': qty,
            'kw': kw,
            'usage_hours': hours,
            'monthly_kwh': monthly_kwh,
            'percentage': 0,
        })

    for r in results:
        r['percentage'] = round(r['monthly_kwh'] / max(total_kwh, 1) * 100, 1)

    results.sort(key=lambda x: x['monthly_kwh'], reverse=True)

    return {
        'machines': results,
        'total_kwh': round(total_kwh, 1),
        'top_consumers': results[:5],
    }


def get_appliance_db():
    """Return the full appliance database."""
    return APPLIANCE_DB


def get_machine_db():
    """Return the full machine database."""
    return MACHINE_DB


def data_driven_breakdown(df):
    """Build appliance breakdown from actual CSV data columns.

    Uses columns like ac_used, geyser_minutes, washing_machine_loads,
    num_fans, num_lights, num_acs, fridge_rating, ac_type to estimate
    per-appliance consumption from real usage patterns.
    """
    import numpy as np

    n_days = len(df)
    total_actual_kwh = float(df['kwh_consumed'].sum())

    # Wattage references (watts)
    WATTAGES = {
        'ac_inverter': 1100,
        'ac_non_inverter': 1700,
        'geyser': 3000,       # per minute = 50W equivalent
        'washing_machine': 500,
        'fan': 50,
        'light_led': 12,
        'light_cfl': 15,
        'fridge_3star': 200,
        'fridge_5star': 150,
        'fridge_default': 180,
    }

    items = []

    # --- AC ---
    if 'ac_used' in df.columns and 'num_acs' in df.columns:
        ac_days = float(df['ac_used'].sum())
        num_acs = int(df['num_acs'].iloc[0]) if df['num_acs'].iloc[0] else 1
        ac_type = str(df.get('ac_type', ['non-inverter']).iloc[0]).lower()
        ac_watt = WATTAGES['ac_inverter'] if 'inverter' in ac_type and 'non' not in ac_type else WATTAGES['ac_non_inverter']
        # Estimate 8 hours avg when AC is on
        ac_kwh = round((ac_watt * 8 * ac_days * num_acs) / 1000, 1)
        if ac_kwh > 0:
            items.append({
                'name': f'AC ({num_acs}x {ac_type})',
                'category': 'Cooling',
                'source': 'ac_used column',
                'detail': f'{int(ac_days)} days used, ~8h/day, {ac_watt}W each',
                'monthly_kwh': ac_kwh,
            })
    elif 'num_days_ac_used' in df.columns and 'num_acs' in df.columns:
        # Monthly CSV variant
        ac_days = float(df['num_days_ac_used'].sum())
        num_acs = int(df['num_acs'].iloc[0])
        ac_type = str(df.get('ac_type', ['non-inverter']).iloc[0]).lower()
        ac_watt = WATTAGES['ac_inverter'] if 'inverter' in ac_type and 'non' not in ac_type else WATTAGES['ac_non_inverter']
        ac_kwh = round((ac_watt * 8 * ac_days * num_acs) / 1000, 1)
        if ac_kwh > 0:
            items.append({
                'name': f'AC ({num_acs}x {ac_type})',
                'category': 'Cooling',
                'source': 'num_days_ac_used column',
                'detail': f'{int(ac_days)} total AC-days, ~8h/day',
                'monthly_kwh': ac_kwh,
            })

    # --- Geyser ---
    if 'geyser_minutes' in df.columns:
        total_geyser_min = float(df['geyser_minutes'].sum())
        geyser_kwh = round((WATTAGES['geyser'] * total_geyser_min / 60) / 1000, 1)
        if geyser_kwh > 0:
            items.append({
                'name': 'Geyser / Water Heater',
                'category': 'Heating',
                'source': 'geyser_minutes column',
                'detail': f'{int(total_geyser_min)} total minutes, 3000W',
                'monthly_kwh': geyser_kwh,
            })
    elif 'has_geyser' in df.columns:
        has_geyser = df['has_geyser'].iloc[0]
        if has_geyser and has_geyser != 'False':
            # Estimate: 30 min/day in winter months, 0 in summer
            winter_days = len(df[df.get('avg_temperature', df['kwh_consumed']) < 22]) if 'avg_temperature' in df.columns else n_days // 3
            geyser_kwh = round((WATTAGES['geyser'] * 30 * winter_days / 60) / 1000, 1)
            if geyser_kwh > 0:
                items.append({
                    'name': 'Geyser (estimated)',
                    'category': 'Heating',
                    'source': 'has_geyser flag + temperature',
                    'detail': f'~30min/day on {winter_days} cold days',
                    'monthly_kwh': geyser_kwh,
                })

    # --- Washing Machine ---
    if 'washing_machine_loads' in df.columns:
        total_loads = float(df['washing_machine_loads'].sum())
        wm_kwh = round((WATTAGES['washing_machine'] * 1 * total_loads) / 1000, 1)
        if wm_kwh > 0:
            items.append({
                'name': 'Washing Machine',
                'category': 'Laundry',
                'source': 'washing_machine_loads column',
                'detail': f'{int(total_loads)} loads, 500W × 1h each',
                'monthly_kwh': wm_kwh,
            })

    # --- Fans ---
    if 'num_fans' in df.columns:
        num_fans = int(df['num_fans'].iloc[0]) if df['num_fans'].iloc[0] else 0
        fan_hours = 12  # avg hours per day
        fan_kwh = round((WATTAGES['fan'] * fan_hours * n_days * num_fans) / 1000, 1)
        if fan_kwh > 0:
            items.append({
                'name': f'Ceiling Fans ({num_fans}x)',
                'category': 'Cooling',
                'source': 'num_fans column',
                'detail': f'{num_fans} fans × ~{fan_hours}h/day × {n_days} days',
                'monthly_kwh': fan_kwh,
            })

    # --- Lights ---
    if 'num_lights' in df.columns:
        num_lights = int(df['num_lights'].iloc[0]) if df['num_lights'].iloc[0] else 0
        light_hours = 6
        light_kwh = round((WATTAGES['light_led'] * light_hours * n_days * num_lights) / 1000, 1)
        if light_kwh > 0:
            items.append({
                'name': f'Lights ({num_lights}x LED)',
                'category': 'Lighting',
                'source': 'num_lights column',
                'detail': f'{num_lights} lights × ~{light_hours}h/day × {n_days} days',
                'monthly_kwh': light_kwh,
            })

    # --- Refrigerator ---
    fridge_rating = str(df.get('fridge_rating', ['3-star']).iloc[0]).lower() if 'fridge_rating' in df.columns else '3-star'
    if '5' in fridge_rating:
        fridge_w = WATTAGES['fridge_5star']
        fridge_label = '5-star'
    elif '3' in fridge_rating:
        fridge_w = WATTAGES['fridge_3star']
        fridge_label = '3-star'
    else:
        fridge_w = WATTAGES['fridge_default']
        fridge_label = 'standard'
    fridge_kwh = round((fridge_w * 24 * n_days) / 1000, 1)
    items.append({
        'name': f'Refrigerator ({fridge_label})',
        'category': 'Kitchen',
        'source': 'fridge_rating column',
        'detail': f'{fridge_w}W × 24h/day × {n_days} days',
        'monthly_kwh': fridge_kwh,
    })

    # --- Calculate estimated vs actual ---
    estimated_total = sum(i['monthly_kwh'] for i in items)
    remainder = round(total_actual_kwh - estimated_total, 1)

    if remainder > 0:
        items.append({
            'name': 'Other Appliances & Baseload',
            'category': 'Other',
            'source': 'calculated',
            'detail': f'Total actual ({total_actual_kwh:.0f}) minus identified ({estimated_total:.0f})',
            'monthly_kwh': remainder,
        })
    elif remainder < 0:
        # Estimates exceed actual — scale down proportionally
        scale = total_actual_kwh / max(estimated_total, 1)
        for item in items:
            item['monthly_kwh'] = round(item['monthly_kwh'] * scale, 1)
        estimated_total = total_actual_kwh

    # Recalculate totals and percentages
    grand_total = sum(i['monthly_kwh'] for i in items)
    for item in items:
        item['percentage'] = round(item['monthly_kwh'] / max(grand_total, 1) * 100, 1)

    items.sort(key=lambda x: x['monthly_kwh'], reverse=True)

    # Category breakdown
    categories = {}
    for item in items:
        cat = item['category']
        if cat not in categories:
            categories[cat] = 0
        categories[cat] += item['monthly_kwh']

    cat_breakdown = [
        {'category': k, 'kwh': round(v, 1), 'percentage': round(v / max(grand_total, 1) * 100, 1)}
        for k, v in sorted(categories.items(), key=lambda x: x[1], reverse=True)
    ]

    return {
        'data_driven': True,
        'appliances': items,
        'total_kwh': round(grand_total, 1),
        'total_actual_kwh': round(total_actual_kwh, 1),
        'n_days': n_days,
        'categories': cat_breakdown,
        'top_consumers': items[:5],
    }


def data_driven_industrial_breakdown(df):
    """Build industrial consumption breakdown from actual CSV columns.

    Uses columns like tod_peak_kwh, tod_off_peak_kwh, tod_normal_kwh,
    operating_hours, shift_count, power_factor, max_demand_kva, etc.
    """
    import numpy as np

    n_days = len(df)
    total_actual_kwh = float(df['kwh_consumed'].sum())

    items = []

    # --- Time-of-Day Breakdown ---
    if 'tod_peak_kwh' in df.columns:
        peak_kwh = round(float(df['tod_peak_kwh'].sum()), 1)
        peak_rate = float(df['peak_rate'].iloc[0]) if 'peak_rate' in df.columns else 9.5
        avg_daily_peak = round(peak_kwh / n_days, 1)
        items.append({
            'name': 'Peak Hour Consumption',
            'category': 'Time-of-Day',
            'source': 'tod_peak_kwh column',
            'detail': f'{peak_kwh:,.0f} kWh total, avg {avg_daily_peak} kWh/day @ ₹{peak_rate}/kWh',
            'monthly_kwh': peak_kwh,
        })

    if 'tod_off_peak_kwh' in df.columns:
        off_peak_kwh = round(float(df['tod_off_peak_kwh'].sum()), 1)
        off_peak_rate = float(df['off_peak_rate'].iloc[0]) if 'off_peak_rate' in df.columns else 4.2
        avg_daily_off = round(off_peak_kwh / n_days, 1)
        items.append({
            'name': 'Off-Peak Consumption',
            'category': 'Time-of-Day',
            'source': 'tod_off_peak_kwh column',
            'detail': f'{off_peak_kwh:,.0f} kWh total, avg {avg_daily_off} kWh/day @ ₹{off_peak_rate}/kWh',
            'monthly_kwh': off_peak_kwh,
        })

    if 'tod_normal_kwh' in df.columns:
        normal_kwh = round(float(df['tod_normal_kwh'].sum()), 1)
        normal_rate = float(df['normal_rate'].iloc[0]) if 'normal_rate' in df.columns else 7.0
        avg_daily_norm = round(normal_kwh / n_days, 1)
        items.append({
            'name': 'Normal Hour Consumption',
            'category': 'Time-of-Day',
            'source': 'tod_normal_kwh column',
            'detail': f'{normal_kwh:,.0f} kWh total, avg {avg_daily_norm} kWh/day @ ₹{normal_rate}/kWh',
            'monthly_kwh': normal_kwh,
        })

    # --- If no ToD columns, fall back to total kWh split ---
    if not items:
        items.append({
            'name': 'Total Energy Consumption',
            'category': 'Energy',
            'source': 'kwh_consumed column',
            'detail': f'{total_actual_kwh:,.0f} kWh over {n_days} days',
            'monthly_kwh': round(total_actual_kwh, 1),
        })

    # --- Operational stats (not kWh items but useful metrics) ---
    stats = {}

    if 'operating_hours' in df.columns:
        total_op_hrs = round(float(df['operating_hours'].sum()), 1)
        avg_op_hrs = round(total_op_hrs / n_days, 1)
        stats['total_operating_hours'] = total_op_hrs
        stats['avg_daily_operating_hours'] = avg_op_hrs

    if 'downtime_hours' in df.columns:
        total_down = round(float(df['downtime_hours'].sum()), 1)
        avg_down = round(total_down / n_days, 1)
        stats['total_downtime_hours'] = total_down
        stats['avg_daily_downtime'] = avg_down
        if 'operating_hours' in df.columns:
            stats['uptime_pct'] = round((1 - total_down / max(total_op_hrs, 1)) * 100, 1)

    if 'shift_count' in df.columns:
        avg_shifts = round(float(df['shift_count'].mean()), 1)
        stats['avg_shifts_per_day'] = avg_shifts
        shift_dist = df['shift_count'].value_counts().to_dict()
        stats['shift_distribution'] = {f'{int(k)}-shift': int(v) for k, v in sorted(shift_dist.items())}

    if 'max_demand_kva' in df.columns:
        peak_demand = round(float(df['max_demand_kva'].max()), 1)
        avg_demand = round(float(df['max_demand_kva'].mean()), 1)
        stats['peak_demand_kva'] = peak_demand
        stats['avg_demand_kva'] = avg_demand
        if 'contracted_demand_kva' in df.columns:
            contracted = float(df['contracted_demand_kva'].iloc[0])
            stats['contracted_demand_kva'] = contracted
            stats['demand_utilization_pct'] = round(avg_demand / max(contracted, 1) * 100, 1)
            over_days = int((df['max_demand_kva'] > contracted).sum())
            stats['days_over_contract'] = over_days

    if 'power_factor' in df.columns:
        avg_pf = round(float(df['power_factor'].mean()), 2)
        min_pf = round(float(df['power_factor'].min()), 2)
        stats['avg_power_factor'] = avg_pf
        stats['min_power_factor'] = min_pf
        low_pf_days = int((df['power_factor'] < 0.90).sum())
        stats['days_below_090_pf'] = low_pf_days

    if 'pf_penalty' in df.columns:
        total_penalty = round(float(df['pf_penalty'].sum()), 0)
        stats['total_pf_penalty'] = total_penalty

    if 'excess_demand_surcharge' in df.columns:
        total_surcharge = round(float(df['excess_demand_surcharge'].sum()), 0)
        stats['total_excess_demand_surcharge'] = total_surcharge

    if 'production_units' in df.columns:
        total_prod = round(float(df['production_units'].sum()), 0)
        stats['total_production_units'] = total_prod
        stats['specific_energy'] = round(total_actual_kwh / max(total_prod, 1), 2)

    # --- Weekend vs Weekday analysis ---
    if 'is_weekend' in df.columns:
        weekend_df = df[df['is_weekend'] == True]
        weekday_df = df[df['is_weekend'] == False]
        if len(weekend_df) > 0 and len(weekday_df) > 0:
            stats['weekday_avg_kwh'] = round(float(weekday_df['kwh_consumed'].mean()), 1)
            stats['weekend_avg_kwh'] = round(float(weekend_df['kwh_consumed'].mean()), 1)
            stats['weekend_savings_pct'] = round(
                (1 - float(weekend_df['kwh_consumed'].mean()) / max(float(weekday_df['kwh_consumed'].mean()), 1)) * 100, 1
            )

    # --- Percentages for items ---
    grand_total = sum(i['monthly_kwh'] for i in items)
    for item in items:
        item['percentage'] = round(item['monthly_kwh'] / max(grand_total, 1) * 100, 1)

    items.sort(key=lambda x: x['monthly_kwh'], reverse=True)

    # Category breakdown
    categories = {}
    for item in items:
        cat = item['category']
        if cat not in categories:
            categories[cat] = 0
        categories[cat] += item['monthly_kwh']

    cat_breakdown = [
        {'category': k, 'kwh': round(v, 1), 'percentage': round(v / max(grand_total, 1) * 100, 1)}
        for k, v in sorted(categories.items(), key=lambda x: x[1], reverse=True)
    ]

    return {
        'data_driven': True,
        'machines': items,
        'total_kwh': round(grand_total, 1),
        'total_actual_kwh': round(total_actual_kwh, 1),
        'n_days': n_days,
        'categories': cat_breakdown,
        'top_consumers': items[:5],
        'operational_stats': stats,
    }


