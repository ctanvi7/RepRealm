# Deployment & Rollback Guide

## Production Target

- **Live URL:** `https://reprealm-oe5t.onrender.com/`
- **Container:** Multi-stage `Dockerfile` (Node 22 Vite build → Python 3.12 FastAPI + static `dist/`)
- **Start command:** `uvicorn backend.release:server --host 0.0.0.0 --port ${PORT:-8000}`

## Required / Optional Environment Variables

Configure on Render (never commit secret values):

| Variable | Required? | Purpose |
|---|---|---|
| `SARVAM_API_KEY` | For live AI voice | Enables Sarvam Saaras STT, Sarvam-105B, and Bulbul TTS |
| `REALM_ACCESS_TOKEN` | Optional | Protects authenticated `/voice/*`, `/world`, `/atlas`, `/athena` routes |
| `GUEST_ACCESS_ENABLED` | Default `true` | Enables token-free public `/guest/voice/*` routes for judges |
| `GUEST_RATE_LIMIT_PER_MIN` | Default `24` | Sliding-window per-IP rate limit on public guest voice routes |
| `SARVAM_CHAT_MODEL` | Default `sarvam-105b` | Override chat model ID if needed |
| `SARVAM_STT_MODEL` | Default `saaras:v3` | Override STT model ID if needed |
| `SARVAM_TTS_MODEL` | Default `bulbul:v3` | Override TTS model ID if needed |
| `DATABASE_URL` | Default SQLite | Use durable Postgres URL for persistent remote checkpoints |
| `WEB_ORIGINS` | Optional | CORS allowed origins (single-origin Render release needs no change) |

## Pre-Release Verification

```powershell
npm test
npm run build
python -m unittest discover -s tests
```

## Rollback Procedure

Previous verified `main` rollback commit before `v2/immersive-game-overhaul`:

```text
2044d414483b513169d81847d46a070fe46da476
```

To roll back immediately on Render, redeploy commit `2044d414483b513169d81847d46a070fe46da476` from the Render dashboard or reset `main` to that commit and redeploy.
