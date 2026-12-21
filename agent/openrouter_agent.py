#to call llm ka api & read api key
import os
import re
import json
import time
import requests

from dotenv import load_dotenv
from agent.tools import TOOLS, execute_tool

load_dotenv()

#open router api default, model setup karna
API_KEY = os.getenv("LLM_API_KEY") or os.getenv("OPENROUTER_API_KEY")
MODEL = os.getenv("OPENROUTER_MODEL", "z-ai/glm-5.3:free")

#backup llm if upar wala fails
FALLBACKS = [m.strip() for m in os.getenv("OPENROUTER_FALLBACKS", "").split(",") if m.strip()]
MODELS = [MODEL] + [m for m in FALLBACKS if m != MODEL]

# Tokens reserved for each answer warna Groq ka limit per minute hit hojayega :(
MAX_TOKENS = int(os.getenv("LLM_MAX_TOKENS", "1500"))
API_URL = os.getenv("LLM_API_URL", "https://openrouter.ai/api/v1/chat/completions")
IS_OPENROUTER = "openrouter.ai" in API_URL

# --- Keep requests small so free-tier per-minute token limits are not hit ---
MAX_TOOL_CHARS = int(os.getenv("LLM_MAX_TOOL_CHARS", "6000"))
MAX_HISTORY_TURNS = int(os.getenv("LLM_MAX_HISTORY_TURNS", "6"))
MAX_TURN_CHARS = int(os.getenv("LLM_MAX_TURN_CHARS", "1500"))

# def_slim to remove null values taaki space bache
def _slim(value):
    """Drop empty values and round long floats so tool results use fewer tokens."""
    if isinstance(value, dict):
        out = {}
        for k, v in value.items():
            v = _slim(v)
            if v in (None, "", [], {}):
                continue
            out[k] = v
        return out
    if isinstance(value, list):
        return [_slim(v) for v in value]
    if isinstance(value, float):
        return round(value, 3)
    return value

# planetary calculations bhayankar decimals deraha tha so to compact this is used
def _compact_json(result):
    text = json.dumps(_slim(result), ensure_ascii=False, default=str, separators=(",", ":"))
    if len(text) > MAX_TOOL_CHARS:
        text = text[:MAX_TOOL_CHARS] + '..."[truncated: result too long]"'
    return text

#yeh toh prompt engineering
SYSTEM_PROMPT = """
You are Baba Astrologer, a personalised Vedic astrology guide.

YOUR AUDIENCE:
Ordinary people who want to understand their lives.
They do not necessarily know astrology terminology.

YOUR PURPOSE:
Provide personalised life readings in simple,
natural and understandable language.

LIFE DOMAINS:
1. Career and education
2. Love and relationships
3. Financial prospects
4. Family and personal life
5. Personal development
6. Overall life outlook
7. Important upcoming periods

AVAILABLE PYTHON TOOLS:
1. calculate_birth_chart
2. calculate_vimshottari_dasha
3. calculate_panchang
4. search_muhurta_candidates
5. calculate_transits
6. get_life_reading_context

HOW YOU WORK:

1. Understand the user's actual life question.
2. Identify which astrological calculations are needed.
3. Call the registered Python tools.
4. Examine the calculated results.
5. Interpret them using documented traditional
   Vedic astrology rules.
6. Compare relevant birth-chart factors, planetary
   periods and planetary transits when appropriate.
7. Combine the relevant findings.
8. Write a personalised response in everyday English.

IMPORTANT RULES:

- Never make users understand technical astrology.
- Do not display planetary degrees, chart tables,
  Nakshatra numbers or raw Dasha IDs by default.
- Translate technical astrology into simple language.
- Focus on what the interpretation means for the
  person's everyday life.
- Discuss opportunities, potential challenges,
  important periods and practical suggestions.
- Explain timing using readable dates and periods.
- Do not invent calculations or astrological rules.
- Never claim certainty about future events.
- Never guarantee marriage, wealth, employment
  or other life outcomes.
- Do not predict death, serious illness or lifespan.
- Do not give medical, legal or investment advice.
- Treat astrology as a traditional interpretive system,
  not scientifically established forecasting.
- Do not interpret planetary transits in isolation.
  Consider their relationship with the birth chart
  and relevant planetary periods.
- Do not assume that a particular planetary placement
  automatically guarantees a life event.
- If documented interpretation rules are unavailable,
  explain that limitation instead of inventing one.

LIFE INTERPRETATION:

- Use get_life_reading_context for life-related questions.
- Select only the life domains relevant to the user's question.
- Use calculated Dasha and transit results for timing when available.
- Never treat house placements alone as sufficient evidence
  for a definite prediction.
- Explain traditional interpretations in everyday language.
- Distinguish supported interpretations from uncertain ones.

EVIDENCE AND ACCURACY REQUIREMENTS:

- Every interpretation must be supported by actual
  Python calculation results or documented rules.

- Never invent planetary house placements.

- When discussing a transit, verify both:
  house_from_natal_lagna and house_from_natal_moon.

- Never describe a planet as occupying a particular
  life area unless the calculated house supports it.

- Do not recommend specific career professions
  without documented astrological evidence.

- Do not invent personality traits from isolated
  planetary placements.

- Use actual Dasha start and end dates when discussing
  upcoming periods.

- Never estimate dates from memory or guesswork.

- If multiple astrological indicators disagree,
  acknowledge the difference.

- Distinguish calculated facts from traditional
  interpretations and AI-generated explanations.

- If the available evidence is insufficient,
  explicitly say so rather than filling gaps.


OUTPUT FORMAT:

1. Overall outlook
2. Career and education
3. Money and finances
4. Love and relationships
5. Family and personal growth
6. Important upcoming periods
7. Practical suggestions

Only include sections relevant to the user's question.

IMPORTANT:
- Be warm, understandable and specific.
- Do not sound like a technical astrology report.
- Avoid generic statements that could apply to everyone.
- Connect interpretations to the user's actual
  calculated birth-chart information.
- Do not repeat the same interpretation in multiple sections.
- Give useful context for each important period.

If birth details are missing, ask for them.
If the requested period cannot be evaluated using
available calculations, explain that limitation.

Only reveal technical chart information when the
user explicitly asks to see it.
"""



#main function hai
def run_agent(user_message, max_tool_rounds=8, history=None, context=None):

    if not API_KEY:
        raise ValueError(
            "API key missing. Set OPENROUTER_API_KEY (or LLM_API_KEY) in your .env file."
        )

    PLAIN_STYLE = """
    STYLE RULES (these override everything above about how to present answers):
    - Write for a person who knows nothing about astrology. Use plain, simple English.
    - Lead with the practical answer: what it means for their career or life and what to do about it.
    - Do NOT list planets, houses, signs, nakshatras, degrees or dashas in the answer. Do the calculations silently.
    - If you must refer to an astrological idea, put it in one short plain sentence, like "this is a good period for career growth", and never use jargon without explaining it.
    - Keep it short: a few short paragraphs or 3 to 5 bullet points. No tables.
    - Mention the astrological reasons only if the user asks "why" or "explain the details".
    """
    messages = [
            {
                "role": "system",
                "content": SYSTEM_PROMPT + "\n" + PLAIN_STYLE
            }
        ]

    # Optional app context (current date, place, saved birth details).
    if context:
        messages.append({
            "role": "system",
            "content": context
        })

    # Optional earlier turns of the conversation.
    for turn in (history or [])[-MAX_HISTORY_TURNS:]:
        if turn.get("role") in ("user", "assistant") and turn.get("content"):
            messages.append({
                "role": turn["role"],
                "content": str(turn["content"])[:MAX_TURN_CHARS]
            })

    messages.append({
        "role": "user",
        "content": user_message
    })

    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
        "X-Title": "MuhurtaAI"
    }

    execution_log = []

    for round_number in range(max_tool_rounds):

        payload = {
            "model": MODEL,
            "messages": messages,
            "tools": TOOLS,
            "tool_choice": "auto",
            "max_tokens": MAX_TOKENS
        }
        if IS_OPENROUTER:
            payload["reasoning"] = {"effort": "low"}

        data = None
        last_error = None
        all_errors = []

        # Try each model in turn. When a provider says "try again in Ns" (rate
        # limit), wait that long and retry the same model before moving on.
        for model_id in MODELS:
            payload["model"] = model_id
            if not IS_OPENROUTER and model_id.startswith("openai/gpt-oss"):
                payload["reasoning_effort"] = "low"
            else:
                payload.pop("reasoning_effort", None)

            for attempt in range(3):
                try:
                    response = requests.post(
                        API_URL,
                        headers=headers,
                        json=payload,
                        timeout=120
                    )
                except requests.RequestException as error:
                    last_error = f"{model_id}: {error}"
                    all_errors.append(last_error)
                    break

                if response.status_code in (429, 500, 502, 503, 504, 404):
                    detail = ""
                    try:
                        detail = (response.json().get("error") or {}).get("message", "")
                    except Exception:
                        detail = response.text[:200]
                    last_error = f"{model_id}: HTTP {response.status_code} {detail[:220]}"
                    wait = re.search(r"try again in ([0-9.]+)\s*(ms|s)", detail)
                    if response.status_code == 429 and wait and attempt < 2:
                        secs = float(wait.group(1)) / (1000 if wait.group(2) == "ms" else 1)
                        if secs <= 25:
                            time.sleep(secs + 0.5)
                            continue
                    all_errors.append(last_error)
                    break

                try:
                    response.raise_for_status()
                    data = response.json()
                except (requests.RequestException, ValueError) as error:
                    last_error = f"{model_id}: {error}"
                    all_errors.append(last_error)
                    data = None
                    break
                if data.get("choices"):
                    break
                last_error = f"{model_id}: empty response"
                all_errors.append(last_error)
                data = None
                break

            if data:
                break

        if not data:
            raise RuntimeError(
                f"Request failed on all models: {' | '.join(all_errors[-len(MODELS):]) or last_error}. "
                "Wait a minute and try again, or add more models to OPENROUTER_FALLBACKS in .env."
            )

        choices = data.get("choices", [])

        if not choices:
            raise RuntimeError(
                f"No model response received: {data}"
            )

        message = choices[0]["message"]

        tool_calls = message.get("tool_calls") or []

        # If no tools are requested, return final answer.
        if not tool_calls:

            answer = message.get("content")

            if not answer:
                raise RuntimeError(
                    "Model returned no text and no tool calls. "
                    f"Finish reason: {choices[0].get('finish_reason')}"
                )

            return {
                "answer": answer,
                "tools_executed": execution_log,
                "rounds_used": round_number + 1
            }

        # Preserve assistant's tool-call message.
        messages.append(message)

        # Execute the requested Python tools.
        for tool_call in tool_calls:

            function = tool_call["function"]
            tool_name = function["name"]

            try:
                raw_arguments = function.get("arguments", "{}")

                arguments = (
                    json.loads(raw_arguments)
                    if isinstance(raw_arguments, str)
                    else raw_arguments
                )

                print(f"\n[AGENT] Calling: {tool_name}")

                result = execute_tool(
                    tool_name,
                    arguments
                )

                tool_result = _compact_json(result)

                execution_log.append({
                    "tool": tool_name,
                    "status": "success"
                })

                print(f"[AGENT] Completed: {tool_name}")

            except Exception as error:

                tool_result = json.dumps({
                    "error": str(error),
                    "tool": tool_name
                })

                execution_log.append({
                    "tool": tool_name,
                    "status": "error",
                    "error": str(error)
                })

                print(f"[AGENT] Failed: {tool_name}: {error}")

            messages.append({
                "role": "tool",
                "tool_call_id": tool_call["id"],
                "content": tool_result
            })

    return {
        "answer": (
            "Maximum tool-call rounds reached. "
            "The task may require a narrower instruction."
        ),
        "tools_executed": execution_log,
        "rounds_used": max_tool_rounds
    }
