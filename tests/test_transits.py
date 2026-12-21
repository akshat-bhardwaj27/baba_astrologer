
import json

from astrology.transits import calculate_transits


result = calculate_transits(
    date_of_birth="2015-09-25",
    time_of_birth="13:29:13",
    birth_place_name="Bangalore",
    birth_latitude=12.972,
    birth_longitude=77.594,
    birth_timezone=5.5,

    transit_date="2026-12-17",
    transit_time="12:00:00",
    transit_place_name="Bangalore",
    transit_latitude=12.972,
    transit_longitude=77.594,
    transit_timezone=5.5
)

print("\nPLANETARY TRANSIT RESULTS")
print("=" * 60)

print(json.dumps(result, indent=4))
