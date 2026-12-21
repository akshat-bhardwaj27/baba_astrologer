
from astrology.engine import calculate_birth_chart
import json


chart = calculate_birth_chart(
    date_of_birth="2015-09-25",
    time_of_birth="13:29:13",
    place_name="Bangalore",
    latitude=12.972,
    longitude=77.594,
    timezone=5.5
)

print(json.dumps(chart, indent=4))
