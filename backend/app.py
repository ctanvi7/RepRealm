import asyncio
import hmac
import json
import os
import time
from collections import defaultdict, deque
from typing import Any, Literal

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request as FastAPIRequest, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from urllib.parse import urlencode
import websockets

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
        content = result["choices"][0]["message"]["content"]
        if isinstance(content, list):
            content = "".join(
                item.get("text", "") for item in content
                if isinstance(item, dict) and isinstance(item.get("text"), str)
            )
        if not isinstance(content, str) or not content.strip():
            raise ValueError("Empty model response")
        cleaned = content.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        try:
            payload = json.loads(cleaned)
        except json.JSONDecodeError:
            # Some chat deployments return natural language despite the JSON
            # instruction. Preserve that useful answer; only structured JSON
            # is ever allowed to request a game action.
            start, end = cleaned.find("{"), cleaned.rfind("}")
            if start < 0 or end <= start:
                return Decision(tool=None, reply=cleaned[:1000])
            payload = json.loads(cleaned[start:end + 1])
        return Decision.model_validate(payload)
    except (KeyError, IndexError, TypeError, ValueError, ValidationError) as exc:
        raise HTTPException(502, "NOVA received an unreadable response. Please try again.") from exc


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
            "model": os.getenv("SARVAM_STT_MODEL", "saaras:v4"),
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
        "voice_transport": {
            "realtime_stt": "saaras:v4 websocket with interim transcripts and VAD",
            "streaming_tts": "bulbul:v3 persistent websocket with incremental audio",
            "chat": os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b") + " chat completions (turn-based)",
            "enabled": bool(os.getenv("SARVAM_API_KEY")),
        },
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


# ==================== SARVAM REALTIME VOICE PROXIES ====================
# The API key stays on the server. The browser connects only to these same-origin
# guest sockets; raw mono 16 kHz linear16 audio is relayed to Saaras v4.
def _allow_realtime_guest(websocket: WebSocket) -> bool:
    if os.getenv("GUEST_ACCESS_ENABLED", "true").lower() not in {"1", "true", "yes"}:
        return False
    if not os.getenv("SARVAM_API_KEY"):
        return False
    ip = websocket.client.host if websocket.client else "unknown"
    now = time.monotonic()
    q = _guest_hits[ip]
    while q and now - q[0] > GUEST_WINDOW_SEC:
        q.popleft()
    if len(q) >= GUEST_MAX_REQ:
        return False
    q.append(now)
    return True


@app.websocket("/guest/voice/realtime")
async def guest_realtime_stt(websocket: WebSocket, language: str = "auto"):
    if language not in {"auto", "en-IN", "hi-IN", "te-IN", "kn-IN"} or not _allow_realtime_guest(websocket):
        await websocket.close(code=1008 if os.getenv("SARVAM_API_KEY") else 1013)
        return
    await websocket.accept()
    params = urlencode({
        "model": "saaras:v4", "language_code": language, "stream_type": "fast",
        "mode": "transcribe", "endpointing": "vad", "encoding": "linear16",
        "sample_rate": "16000", "threshold": "0.3", "silence_duration_ms": "650",
        "min_speech_duration_ms": "220", "prefix_padding_ms": "250",
    })
    upstream_url = "wss://api.sarvam.ai/speech-to-text-realtime/ws?" + params
    try:
        async with websockets.connect(
            upstream_url,
            extra_headers={"api-subscription-key": os.getenv("SARVAM_API_KEY", "")},
            max_size=2**20,
            ping_interval=20,
            ping_timeout=20,
        ) as upstream:
            async def browser_to_sarvam():
                while True:
                    message = await websocket.receive()
                    if message.get("type") == "websocket.disconnect":
                        break
                    if message.get("bytes") is not None:
                        await upstream.send(message["bytes"])
                    elif message.get("text"):
                        payload = json.loads(message["text"])
                        if payload.get("event") in {"ping", "end", "config.update"}:
                            await upstream.send(json.dumps(payload))
            async def sarvam_to_browser():
                async for message in upstream:
                    if isinstance(message, bytes):
                        await websocket.send_bytes(message)
                    else:
                        await websocket.send_text(message)
            tasks = [asyncio.create_task(browser_to_sarvam()), asyncio.create_task(sarvam_to_browser())]
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        try:
            await websocket.send_json({"event": "proxy.error", "message": "Realtime transcription disconnected. Reconnect to continue."})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass


@app.websocket("/guest/voice/tts-stream")
async def guest_realtime_tts(websocket: WebSocket):
    if not _allow_realtime_guest(websocket):
        await websocket.close(code=1008 if os.getenv("SARVAM_API_KEY") else 1013)
        return
    await websocket.accept()
    model = os.getenv("SARVAM_TTS_STREAM_MODEL", "bulbul:v3")
    upstream_url = "wss://api.sarvam.ai/text-to-speech/ws?" + urlencode({
        "model": model, "send_completion_event": "true"
    })
    try:
        async with websockets.connect(
            upstream_url,
            extra_headers={"api-subscription-key": os.getenv("SARVAM_API_KEY", "")},
            max_size=2**22,
            ping_interval=20,
            ping_timeout=20,
        ) as upstream:
            language = websocket.query_params.get("language", "en-IN")
            if language not in {"en-IN", "hi-IN", "te-IN", "kn-IN"}:
                language = "en-IN"
            speaker = os.getenv("SARVAM_TTS_STREAM_SPEAKER", "ishita")
            await upstream.send(json.dumps({"type": "config", "data": {
                "language_code": language, "speaker": speaker, "pace": 0.96,
                "temperature": 0.65, "output_audio_codec": "mp3",
                "min_buffer_size": 40, "max_chunk_length": 150,
            }}))
            async def browser_to_sarvam():
                while True:
                    message = await websocket.receive_text()
                    payload = json.loads(message)
                    if payload.get("type") == "text":
                        text_value = payload.get("data", {}).get("text", "")
                        if isinstance(text_value, str) and 0 < len(text_value) <= 2500:
                            await upstream.send(json.dumps({"type": "text", "data": {"text": text_value}}))
                    elif payload.get("type") in {"flush", "ping"}:
                        await upstream.send(json.dumps({"type": payload["type"]}))
            async def sarvam_to_browser():
                async for message in upstream:
                    await websocket.send_text(message)
                    try:
                        payload = json.loads(message)
                        if payload.get("type") == "event" and payload.get("data", {}).get("event_type") == "final":
                            return
                    except (TypeError, ValueError):
                        continue
            tasks = [asyncio.create_task(browser_to_sarvam()), asyncio.create_task(sarvam_to_browser())]
            done, pending = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
    except WebSocketDisconnect:
        pass
    except Exception:
        try:
            await websocket.send_json({"type": "proxy.error", "message": "Streaming voice disconnected."})
        except Exception:
            pass
    finally:
        try:
            await websocket.close()
        except Exception:
            pass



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


from backend import director as director_mod
from backend import athena


async def _run_director(body: director_mod.DirectorRequest):
    schema = director_mod.DirectorDecision.model_json_schema()
    bounded_context = director_mod._bound_context(body.context.model_dump())
    result = await provider(
        "v1/chat/completions",
        json={
            "model": os.getenv("SARVAM_CHAT_MODEL", "sarvam-105b"),
            "messages": [
                {
                    "role": "system",
                    "content": director_mod.build_system_prompt(json.dumps(schema)),
                },
                {
                    "role": "user",
                    "content": json.dumps(
                        {
                            "context": bounded_context,
                            "utterance": body.utterance,
                            "language": body.language,
                            "schema": schema,
                        }
                    ),
                },
            ],
        },
    )
    try:
        raw = result["choices"][0]["message"]["content"]
        decision = director_mod.validate_decision(raw)
        context = director_mod.DirectorContext(**bounded_context)
        director_mod._safety_check(decision, context)
        return {"decision": decision.model_dump(), "context_used": list(bounded_context.keys())}
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise HTTPException(502, "Adaptive Director returned an invalid decision.") from exc


@app.post("/voice/direct", dependencies=[Depends(access)], response_model=dict)
async def voice_direct(body: director_mod.DirectorRequest):
    return await _run_director(body)


@app.post("/guest/voice/direct", dependencies=[Depends(guest_rate_limit)], response_model=dict)
async def guest_voice_direct(body: director_mod.DirectorRequest):
    return await _run_director(body)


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
