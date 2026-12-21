
import json

from astrology.dasha import calculate_vimshottari_dasha


result = calculate_vimshottari_dasha(
    date_of_birth="2015-09-25",
    time_of_birth="13:29:13",
    place_name="Bangalore",
    latitude=12.972,
    longitude=77.594,
    timezone=5.5
)

print("\nVIMSHOTTARI DASHA RESULTS")
print("=" * 60)

print(json.dumps(result, indent=4, default=str))
