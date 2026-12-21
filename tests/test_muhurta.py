
import json

from astrology.muhurta import search_muhurta_candidates


# DEMONSTRATION RULES ONLY.
# These are configurable example preferences,
# not universal or authoritative Vedic rules.

rules = {
    "vaara": {
        "preferred": ["Friday", "Thursday"],
        "avoided": ["Tuesday"],
        "weight": 10
    },

    "tithi": {
        "preferred": ["Dwitiya", "Tritiya", "Dwadashi"],
        "avoided": ["Amavasya"],
        "weight": 20
    },

    "nakshatra": {
        "preferred": ["Rohini", "Hasta", "Dhanishtha"],
        "avoided": [],
        "weight": 15
    },

    "yoga": {
        "preferred": ["Dhriti", "Siddhi", "Shubha"],
        "avoided": [],
        "weight": 10
    }
}


results = search_muhurta_candidates(
    start_date="2015-09-25",
    end_date="2015-09-25",
    place_name="Bangalore",
    latitude=12.972,
    longitude=77.594,
    timezone=5.5,
    rules=rules,
    start_time="09:00:00",
    end_time="17:00:00",
    interval_minutes=30,
    limit=5
)

print("\nMUHURTA SEARCH RESULTS")
print("=" * 60)

print(json.dumps(results, indent=4))
