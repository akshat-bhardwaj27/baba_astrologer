"""
Baba Astrologer web server.

Run:   uvicorn app:app --reload
Open:  http://127.0.0.1:8000
"""
import re
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from agent.openrouter_agent import run_agent

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "web" / "index.html"

app = FastAPI(title="Baba Astrologer")

DATE = r"^\d{4}-\d{2}-\d{2}$"
TIME = r"^\d{2}:\d{2}(:\d{2})?$"


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class Place(BaseModel):
    name: str = Field(max_length=80)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: float = Field(ge=-12, le=14)


class Now(BaseModel):
    date: str = Field(pattern=DATE)
    time: str = Field(pattern=TIME)


class Birth(BaseModel):
    date_of_birth: str = Field(pattern=DATE)
    time_of_birth: str = Field(pattern=TIME)
    place_name: str = Field(max_length=80)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timezone: float = Field(ge=-12, le=14)


class Session(BaseModel):
    now: Now
    place: Place
    birth: Optional[Birth] = None


class ChatRequest(BaseModel):
    messages: list[Turn] = Field(min_length=1, max_length=24)
    session: Optional[Session] = None


def render_context(s: Session) -> str:
    """Build the app-context message on the server from validated fields,
    so the browser can never inject instructions into a system message."""
    if s.birth:
        b = s.birth
        birth = (
            "The user entered birth details in the app (use them unless they "
            f"give different ones): date_of_birth {b.date_of_birth}, "
            f"time_of_birth {b.time_of_birth}, place_name {b.place_name}, "
            f"latitude {b.latitude}, longitude {b.longitude}, "
            f"timezone {b.timezone}."
        )
    else:
        birth = (
            "No birth details have been provided yet. "
            "Ask for them when a reading needs them."
        )
    p = s.place
    return (
        "SESSION CONTEXT (supplied by the app, not typed by the user)\n"
        f"- Current local date and time: {s.now.date} {s.now.time} in {p.name}.\n"
        "- Default location for panchang, muhurta and transit calls: "
        f"place_name {p.name}, latitude {p.latitude}, "
        f"longitude {p.longitude}, timezone {p.timezone}.\n"
        f"- {birth}\n"
        "- Tool arguments use YYYY-MM-DD dates and HH:MM:SS times, local to "
        "the place given. Timezone is the UTC offset in hours (India = 5.5)."
    )


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/chat")
def chat(req: ChatRequest):
    # Plain `def` on purpose: run_agent blocks, so FastAPI runs it in a thread.
    if req.messages[-1].role != "user":
        raise HTTPException(400, "The last message must be from the user.")

    history = [t.model_dump() for t in req.messages[:-1]]
    context = render_context(req.session) if req.session else None

    try:
        return run_agent(
            req.messages[-1].content,
            history=history,
            context=context,
        )
    except ValueError as error:          # e.g. OPENROUTER_API_KEY missing
        raise HTTPException(500, str(error))
    except RuntimeError as error:        # OpenRouter or tool failure
        raise HTTPException(502, str(error))


@app.get("/")
def index():
    return FileResponse(INDEX)
