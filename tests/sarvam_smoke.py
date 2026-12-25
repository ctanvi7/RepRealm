"""Explicit live integration check. Uses generated speech, never a microphone or camera."""
import asyncio
import base64
import json
import os
from pathlib import Path
from backend.app import Request, Speech, command, provider, speak

async def verify():
    if not os.getenv("SARVAM_API_KEY"):
        raise SystemExit("SARVAM_API_KEY is required for the live check")
    result = await speak(Speech(text="Please pause the game.", language="en-IN"))
    wave = base64.b64decode(result["audio"], validate=True)
    if not wave:
        raise RuntimeError("Bulbul returned empty audio")
    transcript = await provider("speech-to-text", files={"file":("generated.wav",wave,"audio/wav")},
                                data={"model":"saaras:v3","mode":"transcribe","language_code":"en-IN"})
    if not transcript.get("transcript", "").strip():
        raise RuntimeError("Saaras returned empty transcription")
    choice = await command(Request(text=transcript["transcript"],phase="playing",objective="Wake the beacon"))
    if choice.tool != "pause_game":
        raise RuntimeError("Generated pause request did not resolve to pause_game")
    directory = Path("artifacts")
    directory.mkdir(exist_ok=True)
    (directory / "live-sarvam.json").write_text(json.dumps({"bulbul:v3":"nonempty audio","saaras:v3":"nonempty transcript",
        "sarvam-105b":"pause_game","input":"provider-generated speech","hardware_test":False},indent=2))

if __name__ == "__main__":
    asyncio.run(verify())
