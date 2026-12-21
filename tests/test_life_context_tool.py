import json

from agent.tools import execute_tool

result = execute_tool(
    "get_life_reading_context",
    {
        "date_of_birth": "2015-09-25",
        "time_of_birth": "13:29:13",
        "place_name": "Bangalore",
        "latitude": 12.972,
        "longitude": 77.594,
        "timezone": 5.5,
        "requested_domains": [
            "career",
            "education",
            "finances"
        ]
    }
)

print(json.dumps(result, indent=4))