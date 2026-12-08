"""Residential bill calculator — slab-based tariff system."""

# Default slab rates (Delhi BSES-like)
DEFAULT_RESIDENTIAL_SLABS = [
    {'min': 0, 'max': 100, 'rate': 2.00, 'label': 'Lifeline (0-100)'},
    {'min': 101, 'max': 200, 'rate': 3.00, 'label': 'Low Use (101-200)'},
    {'min': 201, 'max': 400, 'rate': 4.50, 'label': 'Medium Use (201-400)'},
    {'min': 401, 'max': 800, 'rate': 6.50, 'label': 'High Use (401-800)'},
    {'min': 801, 'max': 999999, 'rate': 8.00, 'label': 'Very High (800+)'},
]

# City-specific presets
CITY_SLABS = {
    'delhi': DEFAULT_RESIDENTIAL_SLABS,
    'mumbai': [
        {'min': 0, 'max': 100, 'rate': 2.90, 'label': '0-100'},
        {'min': 101, 'max': 300, 'rate': 4.50, 'label': '101-300'},
        {'min': 301, 'max': 500, 'rate': 7.00, 'label': '301-500'},
        {'min': 501, 'max': 999999, 'rate': 9.50, 'label': '500+'},
    ],
    'bangalore': [
        {'min': 0, 'max': 50, 'rate': 3.75, 'label': '0-50'},
        {'min': 51, 'max': 100, 'rate': 4.70, 'label': '51-100'},
        {'min': 101, 'max': 200, 'rate': 5.90, 'label': '101-200'},
        {'min': 201, 'max': 999999, 'rate': 7.20, 'label': '200+'},
    ],
    'jaipur': [
        {'min': 0, 'max': 50, 'rate': 4.75, 'label': '0-50'},
        {'min': 51, 'max': 150, 'rate': 6.50, 'label': '51-150'},
        {'min': 151, 'max': 300, 'rate': 7.50, 'label': '151-300'},
        {'min': 301, 'max': 999999, 'rate': 8.50, 'label': '300+'},
    ],
}


def calculate_residential_bill(kwh, slabs=None, city=None):
    """Calculate residential bill with slab breakdown."""
    if city and city.lower() in CITY_SLABS:
        slabs = CITY_SLABS[city.lower()]
    elif not slabs:
        slabs = DEFAULT_RESIDENTIAL_SLABS

    remaining = kwh
    slab_breakdown = []
    total_energy = 0

    for slab in slabs:
        slab_range = slab['max'] - slab['min'] + 1
        if slab['min'] == 0:
            slab_range = slab['max']

        units_in_slab = min(remaining, slab_range)
        if units_in_slab <= 0:
            break

        cost = units_in_slab * slab['rate']
        total_energy += cost
        slab_breakdown.append({
            'label': slab['label'],
            'units': round(units_in_slab, 1),
            'rate': slab['rate'],
            'cost': round(cost, 2),
        })
        remaining -= units_in_slab

    # Fixed charges
    fixed_charge = 125
    meter_rent = 25
    fuel_surcharge = round(total_energy * 0.05, 2)

    # Taxes
    electricity_duty = round(total_energy * 0.05, 2)
    pension_surcharge = round(total_energy * 0.01, 2)

    # Subsidy (if eligible — kWh <= 200)
    subsidy = 200 if kwh <= 200 else 0

    total = total_energy + fixed_charge + meter_rent + fuel_surcharge + electricity_duty + pension_surcharge - subsidy
    effective_rate = round(total / max(kwh, 1), 2)

    return {
        'kwh': kwh,
        'slab_breakdown': slab_breakdown,
        'energy_charges': round(total_energy, 2),
        'fixed_charge': fixed_charge,
        'meter_rent': meter_rent,
        'fuel_surcharge': fuel_surcharge,
        'electricity_duty': electricity_duty,
        'pension_surcharge': pension_surcharge,
        'subsidy': subsidy,
        'total_bill': round(total, 2),
        'effective_rate': effective_rate,
    }
