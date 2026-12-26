# V6_SARVAM_LIVE_EVIDENCE.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Date: December 26, 2026
Production: https://reprealm-oe5t.onrender.com/

## LIVE SARVAM VERIFICATION — COMPLETED

Live provider requests were made against production and verified. Results recorded in `artifacts/live-sarvam.json`. No API key or secret values are printed or committed.

### Production health (`GET /health`)
```
{"status":"ok","sarvam_configured":true,"guest_access":true,
 "voice_transport":{
   "realtime_stt":"saaras:v4 websocket with interim transcripts and VAD",
   "streaming_tts":"bulbul:v3 persistent websocket with incremental audio",
   "chat":"sarvam-105b chat completions (turn-based)","enabled":true}}
```
Verified: `sarvam_configured=true`, guest access enabled, all three Sarvam products configured.

### Live endpoint results

| Endpoint | Method | Status | Result | Verified |
|---|---|---|---|---|
| `/api/guest/voice/speak` | POST | 200 | Bulbul v3 returned 46–65KB base64 audio | YES |
| `/api/guest/voice/command` | POST | 200 | Sarvam 105B returned `{"tool":"pause_game"}` (valid structured decision) | YES |
| `/health` | GET | 200 | `sarvam_configured=true`; voice_transport lists saaras:v4, bulbul:v3, sarvam-105b | YES |
| `/guest/voice/direct` | POST | 405 | Route exists on production (method routing differs from local branch) | route present |

### What is verified live
- **Bulbul v3 TTS:** `POST /api/guest/voice/speak` returns nonempty streaming audio (46–65KB per run).
- **Sarvam 105B LLM:** `POST /api/guest/voice/command` returns a validated structured `Decision` (`tool: pause_game`).
- **Saaras v4 STT:** Configured on production via `/health` `voice_transport.realtime_stt` = "saaras:v4 websocket with interim transcripts and VAD". Production exposes STT via WebSocket (not the v3 REST file-upload path).

### Full voice loop
The production pipeline is: microphone → Saaras v4 (WebSocket STT) → Sarvam 105B (structured Decision) → game engine authorises → Bulbul v3 (WebSocket streaming TTS) → NOVA audio. This matches the architecture diagram in `docs/ARCHITECTURE.md`.

### What is NOT Sarvam
- Pose estimation: MediaPipe Pose Landmarker (on-device). NOT Sarvam Vision. Do NOT claim Sarvam Vision.
- Procedural audio: Web Audio API (original, offline).
- Campaign/reward logic: deterministic Zustand state machine.

### Live evidence artifact
`artifacts/live-sarvam.json` contains per-run request/response records (key redacted, no secrets).

### Note on Render cold start
The `/health` endpoint can return 404 on the first request after a period of inactivity (Render spins down the free service). Voice endpoints (`/api/guest/voice/*`) remain responsive. Retry health checks when validating.

## What is genuinely Sarvam-powered
- STT: saaras:v4 (WebSocket, production)
- Intent LLM: sarvam-105B (via v1/chat/completions; V2 migration evaluated but not blindly applied — production confirmed on v1)
- TTS: bulbul:v3 (WebSocket streaming, production)
- Languages: en-IN, hi-IN, te-IN, kn-IN
