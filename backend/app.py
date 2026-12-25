import hmac
import json
import os
from typing import Literal

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field, ValidationError

load_dotenv()
app = FastAPI(title="RepRealm")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("WEB_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["POST", "GET"], allow_headers=["Authorization", "Content-Type", "X-World-Key"])
Language = Literal["en-IN", "hi-IN", "te-IN", "kn-IN"]
Tool = Literal["start_mission", "pause_game", "resume_game", "stop_game", "get_current_objectives",
               "request_hint", "change_language", "change_control_mode", "request_activity_alternative",
               "show_research_evidence", "generate_mission", "save_progress", "get_campaign_progress"]

def access(authorization: str = Header(default="")):
    token = os.getenv("REALM_ACCESS_TOKEN")
    if not token:
        raise HTTPException(503, "Server access token is not configured.")
    if not hmac.compare_digest(authorization.encode(), ("Bearer " + token).encode()):
        raise HTTPException(401, "Enter the game server access token.")

class Speech(BaseModel):
    text: str = Field(min_length=1, max_length=1000)
    language: Language = "en-IN"

class Request(Speech):
    objective: str = Field(max_length=120)
    phase: Literal["ready", "playing", "paused", "complete"]

class Decision(BaseModel):
    model_config = ConfigDict(extra="forbid")
    tool: Tool
    value: Literal["en-IN", "hi-IN", "te-IN", "kn-IN", "keyboard", "camera"] | None = None

async def provider(path, **kwargs):
    key = os.getenv("SARVAM_API_KEY")
    if not key:
        raise HTTPException(503, "Sarvam API key is not configured.")
    try:
        async with httpx.AsyncClient(timeout=35) as client:
            response = await client.post("https://api.sarvam.ai/" + path, headers={"api-subscription-key": key}, **kwargs)
            response.raise_for_status()
            return response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(502, "Sarvam request failed. Check provider availability and server credentials.") from exc

@app.get("/health")
def health():
    return {"status": "ok", "sarvam_configured": bool(os.getenv("SARVAM_API_KEY"))}

@app.post("/voice/command", dependencies=[Depends(access)], response_model=Decision)
async def command(body: Request):
    schema = Decision.model_json_schema()
    result = await provider("v1/chat/completions", json={"model":"sarvam-105b","messages":[
        {"role":"system","content":"Choose a game tool only for an explicit request. For ambiguous input use get_current_objectives. Return a single JSON object matching " + json.dumps(schema)},
        {"role":"user","content":body.model_dump_json()}]})
    try:
        return Decision.model_validate_json(result["choices"][0]["message"]["content"])
    except (KeyError, IndexError, TypeError, ValidationError) as exc:
        raise HTTPException(502, "NOVA received an invalid command.") from exc

@app.post("/voice/speak", dependencies=[Depends(access)])
async def speak(body: Speech):
    result = await provider("text-to-speech", json={"text":body.text,"language_code":body.language,"model":"bulbul:v3"})
    audio = result.get("audios")
    if not isinstance(audio, list) or not audio or not isinstance(audio[0], str):
        raise HTTPException(502, "Bulbul returned no audio.")
    return {"audio":audio[0]}

@app.post("/voice/listen", dependencies=[Depends(access)])
async def listen(file: UploadFile = File(), language: Language = Form(), _=Depends(access)):
    audio = await file.read(2_000_001)
    if not 0 < len(audio) <= 2_000_000:
        raise HTTPException(413, "Record a shorter voice command.")
    if file.content_type not in {"audio/webm","audio/mp4","audio/wav","audio/ogg"}:
        raise HTTPException(415, "Unsupported recording format.")
    result = await provider("speech-to-text", files={"file":("command."+file.content_type.split("/")[1],audio,file.content_type)},
                            data={"model":"saaras:v3","mode":"transcribe","language_code":language})
    if not isinstance(result.get("transcript"),str):
        raise HTTPException(502, "Saaras returned no transcript.")
    return {"text":result["transcript"][:1000]}

from backend import worlds as checkpoints
app.include_router(checkpoints.router, dependencies=[Depends(access)])

@app.on_event("startup")
def prepare_database():
    checkpoints.meta.create_all(checkpoints.engine)

from backend.agents import AtlasConfig, AtlasRequest

@app.post("/atlas", dependencies=[Depends(access)], response_model=AtlasConfig)
async def generate_mission(body: AtlasRequest):
    result = await provider("v1/chat/completions", json={"model":"sarvam-105b","messages":[
        {"role":"system","content":"Select a RepRealm mission variation matching the requested theme. Return only a JSON object conforming to this schema: " + json.dumps(AtlasConfig.model_json_schema())},
        {"role":"user","content":body.model_dump_json()}]})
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
    result = await provider("v1/chat/completions", json={"model":"sarvam-105b","messages":[
        {"role":"system","content":"Choose two different supported game controls. Honor the requested preference first. Return only JSON with primary and alternative. No exercise prescriptions."},
        {"role":"user","content":json.dumps({"preferred":body.preference,"allowed":sorted(allowed),"context":evidence["text"]})}]})
    try:
        choice = athena.Selection.model_validate_json(result["choices"][0]["message"]["content"])
        if choice.primary != body.preference or choice.alternative not in allowed - {choice.primary}:
            raise ValueError("Unsupported selection")
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise HTTPException(502, "ATHENA returned unsupported options.") from exc
    return {"options":[{"id":mode,"reason":athena.OPTIONS[mode]} for mode in (choice.primary,choice.alternative)],
            "evidence":evidence,"activity_ids":[]}
