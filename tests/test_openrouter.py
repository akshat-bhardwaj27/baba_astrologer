
import os
import requests
import json

from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("OPENROUTER_API_KEY")
model = os.getenv("OPENROUTER_MODEL", "z-ai/glm-5.3:free")

if not api_key:
    raise ValueError("OpenRouter API key missing!")

response = requests.post(
    "https://openrouter.ai/api/v1/chat/completions",
    headers={
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    },
    json={
        "model": model,
        "messages": [
            {
                "role": "user",
                "content": "Reply exactly: MuhurtaAI connected successfully!"
            }
        ],
        "reasoning": {
            "effort": "low"
        },
        "max_tokens": 1500
    },
    timeout=120
)

if response.status_code != 200:
    print("STATUS:", response.status_code)
    print("ERROR:", response.text)

    print(
        "RETRY AFTER:",
        response.headers.get("Retry-After")
    )

    print(
        "RATE LIMIT:",
        response.headers.get("X-RateLimit-Limit")
    )

    print(
        "REMAINING:",
        response.headers.get("X-RateLimit-Remaining")
    )

    raise SystemExit("OpenRouter request failed.")

data = response.json()

data = response.json()

print("\nMODEL:", model)

choice = data["choices"][0]
message = choice["message"]

print("FINISH REASON:", choice.get("finish_reason"))
print("MESSAGE KEYS:", list(message.keys()))
print("USAGE:", json.dumps(data.get("usage"), indent=2))

content = message.get("content")

if content:
    print("\nMODEL RESPONSE:")
    print(content)
else:
    print("\nNo visible response received.")
    print("Tool calls:", message.get("tool_calls"))
    print("Refusal:", message.get("refusal"))
