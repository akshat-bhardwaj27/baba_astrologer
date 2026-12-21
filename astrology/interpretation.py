
import json
from pathlib import Path


# Load the interpretation rulebook
PROJECT_ROOT = Path(__file__).resolve().parent.parent
RULES_PATH = PROJECT_ROOT / "data" / "interpretation_rules.json"

with RULES_PATH.open("r", encoding="utf-8") as file:
    RULES = json.load(file)


SIGNS = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces"
]


# Traditional seven-planet sign rulers
SIGN_LORDS = {
    "Aries": "Mars",
    "Taurus": "Venus",
    "Gemini": "Mercury",
    "Cancer": "Moon",
    "Leo": "Sun",
    "Virgo": "Mercury",
    "Libra": "Venus",
    "Scorpio": "Mars",
    "Sagittarius": "Jupiter",
    "Capricorn": "Saturn",
    "Aquarius": "Saturn",
    "Pisces": "Jupiter"
}


def get_house_signs(lagna_sign):
    """Determine the sign occupying each whole-sign house."""

    lagna_index = SIGNS.index(lagna_sign)

    house_signs = {}

    for house in range(1, 13):
        sign_index = (lagna_index + house - 1) % 12

        house_signs[house] = SIGNS[sign_index]

    return house_signs


def build_life_interpretation_context(
    birth_chart,
    requested_domains=None
):
    """
    Extract documented traditional chart indicators
    for the user's selected life domains.

    This function extracts evidence. It does not
    independently predict life events.
    """

    lagna_sign = birth_chart["lagna"]["sign"]

    planets = birth_chart["planets"]

    house_signs = get_house_signs(lagna_sign)

    # Identify planets occupying each house
    house_occupants = {
        house: []
        for house in range(1, 13)
    }

    for planet_name, position in planets.items():

        house = position.get("house")

        if house in house_occupants:
            house_occupants[house].append(planet_name)

    # Select requested life domains
    available_domains = RULES["life_domains"]

    if requested_domains is None:
        requested_domains = list(available_domains.keys())

    invalid_domains = [
        domain for domain in requested_domains
        if domain not in available_domains
    ]

    if invalid_domains:
        raise ValueError(
            f"Unknown life domains: {invalid_domains}"
        )

    domain_results = {}

    for domain in requested_domains:

        configuration = available_domains[domain]

        relevant_houses = configuration["relevant_houses"]

        house_factors = []

        for house in relevant_houses:

            sign = house_signs[house]

            lord = SIGN_LORDS[sign]

            lord_position = planets.get(lord)

            factor = {
                "house": house,
                "traditional_topics": RULES[
                    "house_meanings"
                ][str(house)],
                "sign": sign,
                "sign_lord": lord,
                "occupying_planets": house_occupants[house],
                "lord_position": lord_position
            }

            house_factors.append(factor)

        domain_results[domain] = {
            "description": configuration["description"],
            "relevant_house_factors": house_factors
        }

    return {
        "system": RULES["system"],
        "ayanamsa": birth_chart.get("ayanamsa", "Not specified"),
        "natal_ascendant": lagna_sign,
        "natal_moon_sign": planets["Moon"]["sign"],
        "life_domain_context": domain_results,
        "interpretation_limits": [
            "These are traditional astrological indicators.",
            "House topics alone do not establish a prediction.",
            "Planetary strength, aspects, conjunctions and timing "
            "must also be considered.",
            "Do not present future events as guaranteed."
        ]
    }
