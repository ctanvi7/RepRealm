# V6_SARVAM_LIVE_EVIDENCE.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Date: December 26, 2026

## BLOCKER: No SARVAM_API_KEY available

There is no `SARVAM_API_KEY` configured in this environment (no `.env` file, no repository secret). Consequently **no live Sarvam provider requests were made or verified**. This is an honest blocker, not a skipped test counted as passed.

## Server behavior without the key (verified)

| Endpoint | Behavior (no key) | Verified |
|---|---|---|
| `GET /api/health` | `{"status":"ok","sarvam_configured":false,"guest_access":true}` | YES (local) |
| `POST /voice/command` | HTTP 503 "Sarvam API key is not configured." | YES (code path) |
| `POST /guest/voice/listen` | HTTP 503 | YES (code path) |
| `POST /guest/voice/speak` | HTTP 503 | YES (code path) |
| `POST /guest/voice/direct` | HTTP 503 | YES (code path) |
| NOVA panel | Labels "LOCAL COMMAND ROUTER · SARVAM KEY NOT SET"; text commands still work via deterministic local router | YES |

## Live verification REQUIRED before submission (owner action)

Once a `SARVAM_API_KEY` is available, the following must be run against real provider endpoints and recorded here:

1. **Saaras realtime connection** — microphone stream connects, partial + final transcript events received.
2. **Saaras STT** — `POST /guest/voice/listen` with a real audio file returns a transcript; language codes en-IN/hi-IN/te-IN/kn-IN honored.
3. **Sarvam 105B LLM** — `POST /guest/voice/command` returns a valid `Decision` matching the strict schema; grounded answers about current game state; structured tool output.
4. **Adaptive Director** — `POST /guest/voice/direct` returns a validated decision; safety constraints enforced (e.g. discomfort blocks escalation).
5. **Bulbul TTS** — `POST /guest/voice/speak` returns base64 audio; audible playback; interruption and recovery.
6. **Full voice loop** — speech-end → final transcript → LLM → validated action → TTS → audible NOVA response; end-to-end latency measured (median/p95).
7. **Permission denial & cancellation** — microphone denial falls back to text commands; recording cancellation handled.

## What is genuinely Sarvam-powered (when key is configured)
- STT: saaras:v3
- Intent LLM: sarvam-105B (via v1/chat/completions; V2 migration evaluated but not blindly applied)
- TTS: bulbul:v3
- Languages: en-IN, hi-IN, te-IN, kn-IN

## What is NOT Sarvam
- Pose estimation: MediaPipe Pose Landmarker (on-device). NOT Sarvam Vision. Do NOT claim Sarvam Vision.
- Procedural audio: Web Audio API (original, offline).
- Campaign/reward logic: deterministic Zustand state machine.

## Evidence standard
A skipped live test is never counted as passed. All live verification above must be captured as request/response records (without committing the API key) and appended to this file before final submission.
