
SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]


def calculate_navamsa_position(longitude):
    """
    Convert a sidereal longitude into its Navamsa position.

    Returns the D9 sign and degree.
    """

    longitude = float(longitude) % 360

    sign_index = int(longitude // 30)
    degree = longitude % 30

    # Each Navamsa division is 3 degrees 20 minutes
    division_size = 30 / 9

    pada = min(int(degree // division_size), 8)

    degree_within_division = degree - pada * division_size

    # Starting sign for each modality:
    # Movable: same sign
    # Fixed: ninth sign from it
    # Dual: fifth sign from it

    if sign_index % 3 == 0:
        starting_sign = sign_index
    elif sign_index % 3 == 1:
        starting_sign = (sign_index + 8) % 12
    else:
        starting_sign = (sign_index + 4) % 12

    navamsa_sign = (starting_sign + pada) % 12

    navamsa_degree = degree_within_division * 9

    return {
        "sign": SIGNS[navamsa_sign],
        "degree": round(navamsa_degree, 4),
        "absolute_longitude": round(
            navamsa_sign * 30 + navamsa_degree, 4
        )
    }


def calculate_navamsa(d1_chart):
    """
    Generate a D9 chart from an existing D1 chart.
    """

    d1_lagna = d1_chart["lagna"]

    lagna_longitude = (
        SIGNS.index(d1_lagna["sign"]) * 30
        + d1_lagna["degrees"]
    )

    d9_lagna = calculate_navamsa_position(lagna_longitude)

    lagna_sign_index = SIGNS.index(d9_lagna["sign"])

    planets = {}

    for planet_name, position in d1_chart["planets"].items():

        d9_position = calculate_navamsa_position(
            position["absolute_longitude"]
        )

        sign_index = SIGNS.index(d9_position["sign"])

        house = (sign_index - lagna_sign_index) % 12 + 1

        planets[planet_name] = {
            **d9_position,
            "house": house
        }

    return {
        "chart_type": "Navamsa (D9)",
        "lagna": d9_lagna,
        "planets": planets
    }
