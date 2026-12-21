
import json

from astrology.engine import calculate_birth_chart

from astrology.interpretation import (
    build_life_interpretation_context
)


# Test birth profile
birth_chart = calculate_birth_chart(
    date_of_birth="2015-09-25",
    time_of_birth="13:29:13",
    place_name="Bangalore",
    latitude=12.972,
    longitude=77.594,
    timezone=5.5
)


# Extract career, education and finance indicators
context = build_life_interpretation_context(
    birth_chart,
    requested_domains=[
        "career",
        "education",
        "finances",
        "relationships"
    ]
)


print("\nLIFE INTERPRETATION CONTEXT")
print("=" * 60)

print(json.dumps(context, indent=4))
