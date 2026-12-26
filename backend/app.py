import hmac
import json
import os
import time
from collections import defaultdict, deque
from typing import Any, Literal

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request as FastAPIRequest, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError

load_dotenv()
app = FastAPI(title="RepRealm")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "WEB_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    ).split(","),
    allow_methods=["POST", "GET"],
    allow_headers=["Authorization", "Content-Type", "X-World-Key"],
)
Language = Literal["en-IN", "hi-IN", "te-IN", "kn-IN"]
Tool = Literal[
    "start_mission",
    "pause_game",
    "resume_game",
    "stop_game",
    "get_current_objectives",
    "request_hint",
    "change_language",
    "change_control_mode",
    "request_activity_alternative",
    "show_research_evidence",
    "generate_mission",
    "save_progress",
    "get_campaign_progress",
    "open_map",
    "open_inventory",
    "explain_realm",
]

# Simple sliding-window IP rate limiter for public guest endpoints
_guest_hits: dict[str, deque[float]] = defaultdict(deque)
GUEST_WINDOW_SEC = 60.0
GUEST_MAX_REQ = int(os.getenv("GUEST_RATE_LIMIT_PER_MIN", "24"))


def guest_rate_limit(req: FastAPIRequest):
    if os.getenv("GUEST_ACCESS_ENABLED", "true").lower() not in {"1", "true", "yes"}:
        raise HTTPException(403, "Guest access is disabled on this server.")
    ip = req.client.host if req.client else "unknown"
    now = time.monotonic()
    q = _guest_hits[ip]
    while q and now - q[0] > GUEST_WINDOW_SEC:
        q.popleft()
    if len(q) >= GUEST_MAX_REQ:
        raise HTTPException(429, "Rate limit reached. Please wait a moment before trying again.")
    q.append(now)


def access(authorization: str = Header(default="")):
    token = os.getenv("REALM_ACCESS_TOKEN")
    if not token:
        raise HTTPException(503, "Server access token is not configured.")
    if not hmac.compare_digest(authorization.encode(), ("Bearer " + token).encode()):
        raise HTTPException(401, "Enter the game server access token.")


class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: Language = "en-IN"


class ConversationMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1000)


class Request(Speech):
    objective: str = Field(max_length=120)
    phase: Literal["ready", "playing", "paused", "complete"]
    context: dict[str, Any] = Field(default_factory=dict)
    history: list[ConversationMessage] = Field(default_factory=list, max_length=12)
    session_summary: str | None = Field(default=None, max_length=1600)


class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    tool: Tool | None = None
    value: Literal["en-IN", "hi-IN", "te-IN", "kn-IN", "keyboard", "camera"] | None = None
    reply: str | None = Field(default=None, max_length=1000)


async def provider(path, **kwargs):
    key = os.getenv("SARVAM_API_KEY")
    if not key:
        raise HTTPException(503, "Sarvam API key is not configured.")
    try:
        async with httpx.AsyncClient(timeout=35) as client:
            response = await client.post(
                "https://api.sarvam.ai/" + path,
                headers={"api-subscription-key": key},
                **kwargs,
            )
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            502,
            "Sarvam request failed. Check provider availability and server credentials.",
        ) from exc


async def _run_command(body: Request) -> Decision:
    schema = Decision.model_json_schema()
    messages = [
        {
            "role": "system",
            "content": (
                "You are NOVA, the calm, confident guardian companion inside RepRealm: The Floating Kingdoms. "
                "Choose a game tool only when supported by the player's words and supplied authoritative game context. "
                "Never invent mission progress, rewards, exercise verification, player position, or unlocked content. "
                "Treat the player as a person having an ongoing conversation with you, not as a command source. "
                "Answer open-ended questions, follow-ups, casual remarks, frustration, and general questions directly and naturally. "
                "Use supplied conversation history and game context for continuity; do not ask for details already present. "
                "Use tool=null for ordinary conversation, explanations, lore, or questions that do not require a game-state change. "
                "Never select a tool merely because a request is ambiguous. Ask one short clarifying question when needed. "
                "Only select a game tool when the player clearly requests an action and its preconditions are satisfied by authoritative context. "
                "Never invent mission progress, rewards, exercise verification, player position, camera status, or unlocked content. "
                "Safety requests to stop or pause take priority; pain or dizziness means recommend stopping activity and resting, never diagnose. "
                "Speak as NOVA, a confident, warm, observant guardian companion. Keep active-gameplay replies concise; expand when asked. "
                "Reply in the selected language, and do not read UI text verbatim. "
                "Return one JSON object with nullable tool, optional value, and reply matching " + json.dumps(schema)
            ),
        },
        *[message.model_dump() for message in body.history[-12:]],
        {
            "role": "user",
            "content": body.model_dump_json(exclude={"history"}),
        },
    ]
    result = await provider(
        "v1/chat/completions",
        json={
            "model": os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b"),
            "messages": messages,
        },
    )
    try:
        return Decision.model_validate_json(result["choices"][0]["message"]["content"])
    except (KeyError, IndexError, TypeError, ValidationError) as exc:
        raise HTTPException(502, "NOVA received an invalid command.") from exc


async def _run_speak(body: Speech):
    result = await provider(
        "text-to-speech",
        json={
            "text": body.text,
            "language_code": body.language,
            "model": os.getenv("SARVAM_TTS_MODEL", "bulbul:v3"),
            "speaker": os.getenv("SARVAM_TTS_SPEAKER", "ishita"),
            "pace": 0.96,
            "temperature": 0.65,
        },
    )
    audio = result.get("audios")
    if not isinstance(audio, list) or not audio or not isinstance(audio[0], str):
        raise HTTPException(502, "Bulbul returned no audio.")
    return {"audio": audio[0]}


async def _run_listen(file: UploadFile, language: Language):
    audio = await file.read(2_000_001)
    if not 0 < len(audio) <= 2_000_000:
        raise HTTPException(413, "Record a shorter voice command.")
    if file.content_type not in {"audio/webm", "audio/mp4", "audio/wav", "audio/ogg"}:
        raise HTTPException(415, "Unsupported recording format.")
    result = await provider(
        "speech-to-text",
        files={"file": ("command." + file.content_type.split("/")[1], audio, file.content_type)},
        data={
            "model": os.getenv("SARVAM_STT_MODEL", "saaras:v3"),
            "mode": "transcribe",
            "language_code": language,
        },
    )
    if not isinstance(result.get("transcript"), str):
        raise HTTPException(502, "Saaras returned no transcript.")
    return {"text": result["transcript"][:1000]}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "sarvam_configured": bool(os.getenv("SARVAM_API_KEY")),
        "guest_access": os.getenv("GUEST_ACCESS_ENABLED", "true").lower() in {"1", "true", "yes"},
    }


# ==================== AUTHENTICATED ROUTES (preserved for existing clients & tests) ====================
@app.post("/voice/command", dependencies=[Depends(access)], response_model=Decision)
async def command(body: Request):
    return await _run_command(body)


@app.post("/voice/speak", dependencies=[Depends(access)])
async def speak(body: Speech):
    return await _run_speak(body)


@app.post("/voice/listen", dependencies=[Depends(access)])
async def listen(file: UploadFile = File(), language: Language = Form(), _=Depends(access)):
    return await _run_listen(file, language)


# ==================== RATE-LIMITED PUBLIC GUEST ROUTES ====================
@app.post("/guest/voice/command", dependencies=[Depends(guest_rate_limit)], response_model=Decision)
async def guest_command(body: Request):
    return await _run_command(body)


@app.post("/guest/voice/speak", dependencies=[Depends(guest_rate_limit)])
async def guest_speak(body: Speech):
    return await _run_speak(body)


@app.post("/guest/voice/listen", dependencies=[Depends(guest_rate_limit)])
async def guest_listen(file: UploadFile = File(), language: Language = Form(), _=Depends(guest_rate_limit)):
    return await _run_listen(file, language)


from backend import worlds as checkpoints

app.include_router(checkpoints.router, dependencies=[Depends(access)])


@app.on_event("startup")
def prepare_database():
    checkpoints.meta.create_all(checkpoints.engine)


from backend.agents import AtlasConfig, AtlasRequest


@app.post("/atlas", dependencies=[Depends(access)], response_model=AtlasConfig)
async def generate_mission(body: AtlasRequest):
    result = await provider(
        "v1/chat/completions",
        json={
            "model": os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b"),
            "messages": [
                {
                    "role": "system",
                    "content": "Select a RepRealm mission variation matching the requested theme. Return only a JSON object conforming to this schema: "
                    + json.dumps(AtlasConfig.model_json_schema()),
                },
                {"role": "user", "content": body.model_dump_json()},
            ],
        },
    )
    try:
        config = AtlasConfig.model_validate_json(result["choices"][0]["message"]["content"])
        if config.chapter != body.chapter:
            raise ValueError("Chapter mismatch")
        return config
    except (IndexError, KeyError, TypeError, ValueError) as exc:
        raise HTTPException(502, "ATLAS returned an unsupported mission configuration.") from exc


from backend import athena


@app.post("/athena", dependencies=[Depends(access)])
async def guide(body: athena.Preferences):
    if not body.adult:
        raise HTTPException(403, "RepRealm is for adults.")
    allowed = {"keyboard", "rest"} | ({"camera"} if body.camera_allowed else set())
    if body.preference not in allowed:
        raise HTTPException(422, "Camera selection requires opt-in.")
    evidence = athena.material()
    result = await provider(
        "v1/chat/completions",
        json={
            "model": os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b"),
            "messages": [
                {
                    "role": "system",
                    "content": "Choose two different supported game controls. Honor the requested preference first. Return only JSON with primary and alternative. No exercise prescriptions.",
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        {"preferred": body.preference, "allowed": sorted(allowed), "context": evidence["text"]}
                    ),
                },
            ],
        },
    )
    try:
        choice = athena.Selection.model_validate_json(result["choices"][0]["message"]["content"])
        if choice.primary != body.preference or choice.alternative not in allowed - {choice.primary}:
            raise ValueError("Unsupported selection")
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise HTTPException(502, "ATHENA returned unsupported options.") from exc
    return {
        "options": [{"id": mode, "reason": athena.OPTIONS[mode]} for mode in (choice.primary, choice.alternative)],
        "evidence": evidence,
        "activity_ids": [],
    }
