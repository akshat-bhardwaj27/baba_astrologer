import json

from astrology.engine import calculate_birth_chart
from astrology.navamsa import calculate_navamsa


d1_chart = calculate_birth_chart(
    date_of_birth="2015-09-25",
    time_of_birth="13:29:13",
    place_name="Bangalore",
    latitude=12.972,
    longitude=77.594,
    timezone=5.5
)

d9_chart = calculate_navamsa(d1_chart)

print(json.dumps(d9_chart, indent=4))