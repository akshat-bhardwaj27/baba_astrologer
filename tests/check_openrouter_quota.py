import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("OPENROUTER_API_KEY")

response = requests.get(
    "https://openrouter.ai/api/v1/key",
    headers={
        "Authorization": f"Bearer {api_key}"
    },
    timeout=30
)

response.raise_for_status()

data = response.json()["data"]

print("OPENROUTER FREE USAGE")
print(json.dumps({
    "is_free_tier": data.get("is_free_tier"),
    "free_model_daily_requests": data.get(
        "free_model_daily_requests"
    )
}, indent=4))