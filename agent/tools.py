#brifge between LLMs and python planetory calculations
from astrology.transits import calculate_transits
from astrology.engine import calculate_birth_chart
from astrology.dasha import calculate_vimshottari_dasha
from astrology.panchang import calculate_panchang
from astrology.muhurta import search_muhurta_candidates
from astrology.interpretation import build_life_interpretation_context

BIRTH_PROPERTIES = {
    "date_of_birth": {"type": "string"},
    "time_of_birth": {"type": "string"},
    "place_name": {"type": "string"},
    "latitude": {"type": "number"},
    "longitude": {"type": "number"},
    "timezone": {"type": "number"}
}
INTERPRETATION_PROPERTIES = {
    **BIRTH_PROPERTIES,
    "requested_domains": {
        "type": "array",
        "items": {
            "type": "string",
            "enum": [
                "career",
                "education",
                "finances",
                "relationships",
                "family",
                "personal_growth",
                "overall_life"
            ]
        }
    }
}

# Tool implementations
# passes them straight to the real function
def life_context_tool(**kwargs):
    requested_domains = kwargs.pop(
        "requested_domains", None
    )

    birth_chart = calculate_birth_chart(**kwargs)

    return build_life_interpretation_context(
        birth_chart,
        requested_domains
    )

def transit_tool(**kwargs):
    return calculate_transits(**kwargs)

def birth_chart_tool(**kwargs):
    return calculate_birth_chart(**kwargs)


def dasha_tool(**kwargs):
    return calculate_vimshottari_dasha(**kwargs)


def panchang_tool(**kwargs):
    return calculate_panchang(**kwargs)


def muhurta_search_tool(**kwargs):
    return search_muhurta_candidates(**kwargs)


# Shared location and birth details schema
#what arguments a tool accepts
BIRTH_PROPERTIES = {
    "date_of_birth": {"type": "string"},
    "time_of_birth": {"type": "string"},
    "place_name": {"type": "string"},
    "latitude": {"type": "number"},
    "longitude": {"type": "number"},
    "timezone": {"type": "number"}
}

LOCATION_PROPERTIES = {
    "place_name": {"type": "string"},
    "latitude": {"type": "number"},
    "longitude": {"type": "number"},
    "timezone": {"type": "number"}
}
TRANSIT_PROPERTIES = {
    "date_of_birth": {"type": "string"},
    "time_of_birth": {"type": "string"},

    "birth_place_name": {"type": "string"},
    "birth_latitude": {"type": "number"},
    "birth_longitude": {"type": "number"},
    "birth_timezone": {"type": "number"},

    "transit_date": {"type": "string"},
    "transit_time": {"type": "string"},

    "transit_place_name": {"type": "string"},
    "transit_latitude": {"type": "number"},
    "transit_longitude": {"type": "number"},
    "transit_timezone": {"type": "number"}
}


def function_tool(name, description, properties, required):
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {
                "type": "object",
                "properties": properties,
                "required": required,
                "additionalProperties": False
            }
        }
    }


TOOLS = [
    function_tool(
    "get_life_reading_context",
    "Retrieve traditional astrological factors relevant to "
    "the user's requested life domains. This returns calculation "
    "evidence, not a guaranteed prediction.",
    INTERPRETATION_PROPERTIES,
    list(BIRTH_PROPERTIES)
    ),
    function_tool(
    "calculate_transits",
    "Calculate current or future planetary positions relative "
    "to a person's natal Ascendant and Moon sign.",
    TRANSIT_PROPERTIES,
    list(TRANSIT_PROPERTIES)
    ),

    function_tool(
        "calculate_birth_chart",
        "Calculate a Vedic D1 birth chart and planetary positions.",
        BIRTH_PROPERTIES,
        list(BIRTH_PROPERTIES)
    ),

    function_tool(
        "calculate_vimshottari_dasha",
        "Calculate Vimshottari Mahadasha and Antardasha periods.",
        BIRTH_PROPERTIES,
        list(BIRTH_PROPERTIES)
    ),

    function_tool(
        "calculate_panchang",
        "Calculate Tithi, Nakshatra, Yoga, Karana, Vaara, sunrise and sunset for a specific moment.",
        {
            "date": {"type": "string"},
            "time": {"type": "string"},
            **LOCATION_PROPERTIES
        },
        ["date", "time", *LOCATION_PROPERTIES]
    ),

    function_tool(
        
        "search_muhurta_candidates",
        "Search and rank sampled Muhurta time slots using configurable Panchang preferences.",
        {
            "start_date": {"type": "string"},
            "end_date": {"type": "string"},
            **LOCATION_PROPERTIES,
            "rules": {"type": "object"},
            "start_time": {"type": "string"},
            "end_time": {"type": "string"},
            "interval_minutes": {"type": "integer"},
            "limit": {"type": "integer"}
        },
        [
            "start_date",
            "end_date",
            *LOCATION_PROPERTIES,
            "rules"
        ]
    )
]


# Whitelisted executable functions

TOOL_FUNCTIONS = {
    "get_life_reading_context": life_context_tool,
    "calculate_transits": transit_tool,
    "calculate_birth_chart": birth_chart_tool,
    "calculate_vimshottari_dasha": dasha_tool,
    "calculate_panchang": panchang_tool,
    "search_muhurta_candidates": muhurta_search_tool
}

#A dictionary mapping the name the LLM sends to the Python function to run.
def execute_tool(name, arguments):

    if name not in TOOL_FUNCTIONS:
        raise ValueError(f"Unknown tool: {name}")

    if not isinstance(arguments, dict):
        raise ValueError("Arguments must be a dictionary.")

    result = TOOL_FUNCTIONS[name](**arguments)

    return result
