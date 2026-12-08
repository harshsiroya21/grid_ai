"""Industrial bill calculator — ToD tariffs, demand charges, PF penalties."""


def calculate_industrial_bill(data):
    """Calculate industrial bill with ToD, demand, and PF components."""
    kwh = data.get('kwh_consumed', 0)
    peak_kwh = data.get('tod_peak_kwh', kwh * 0.4)
    off_peak_kwh = data.get('tod_off_peak_kwh', kwh * 0.45)
    normal_kwh = data.get('tod_normal_kwh', kwh * 0.15)

    peak_rate = data.get('peak_rate', 9.50)
    off_peak_rate = data.get('off_peak_rate', 4.20)
    normal_rate = data.get('normal_rate', 7.00)

    max_demand = data.get('max_demand_kva', 0)
    contracted_demand = data.get('contracted_demand_kva', max_demand)
    power_factor = data.get('power_factor', 0.90)

    # Energy charges (ToD)
    peak_cost = peak_kwh * peak_rate
    off_peak_cost = off_peak_kwh * off_peak_rate
    normal_cost = normal_kwh * normal_rate
    total_energy = peak_cost + off_peak_cost + normal_cost

    # Demand charges (₹100/kVA)
    demand_rate = data.get('demand_rate_per_kva', 100)
    demand_charges = contracted_demand * demand_rate

    # Power factor penalty/incentive
    pf_penalty = 0
    pf_incentive = 0
    if power_factor < 0.90:
        pf_penalty = total_energy * (0.90 - power_factor) * 2
    elif power_factor > 0.95:
        pf_incentive = total_energy * (power_factor - 0.95) * 0.5

    # Excess demand surcharge
    excess_demand = 0
    if max_demand > contracted_demand:
        excess_units = max_demand - contracted_demand
        excess_demand = excess_units * demand_rate * 1.5

    # Fixed charges
    fixed_charges = 8000

    # Electricity duty (6%)
    electricity_duty = round(total_energy * 0.06, 2)

    total = (total_energy + demand_charges + pf_penalty - pf_incentive
             + excess_demand + fixed_charges + electricity_duty)

    production = data.get('production_units', 1)
    cost_per_unit = round(total / max(production, 1), 2)

    # Metrics
    num_days = data.get('num_days', 30)
    load_factor = 0
    if max_demand > 0 and num_days > 0:
        avg_demand = kwh / (num_days * 24)
        load_factor = round(avg_demand / max_demand * 100, 1)

    return {
        'kwh': kwh,
        'tod_breakdown': {
            'peak': {'kwh': peak_kwh, 'rate': peak_rate, 'cost': round(peak_cost, 2)},
            'off_peak': {'kwh': off_peak_kwh, 'rate': off_peak_rate, 'cost': round(off_peak_cost, 2)},
            'normal': {'kwh': normal_kwh, 'rate': normal_rate, 'cost': round(normal_cost, 2)},
        },
        'energy_charges': round(total_energy, 2),
        'demand_charges': round(demand_charges, 2),
        'max_demand': max_demand,
        'contracted_demand': contracted_demand,
        'power_factor': power_factor,
        'pf_penalty': round(pf_penalty, 2),
        'pf_incentive': round(pf_incentive, 2),
        'excess_demand_surcharge': round(excess_demand, 2),
        'fixed_charges': fixed_charges,
        'electricity_duty': electricity_duty,
        'total_bill': round(total, 2),
        'cost_per_production_unit': cost_per_unit,
        'load_factor': load_factor,
    }
