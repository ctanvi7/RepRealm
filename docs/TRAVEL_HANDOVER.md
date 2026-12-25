# Travel Handover Guide (Dec 27–31, 2026)

## Current State

- **Development branch:** `v2/immersive-game-overhaul`
- **Rollback commit (`main`):** `2044d414483b513169d81847d46a070fe46da476`
- **Production dependency:** Zero dependency on your local laptop — the app is self-contained inside the Render Docker image (procedural 3D world, textures, shaders, and Web Audio sound engine).

## Safe Maintenance Tasks While Travelling

If you wish to ship small, safe daily updates remotely:
1. Tune Dawn Atoll mission copy or loading tips in `src/game/data.ts`.
2. Add screenshots or update demo notes inside `docs/`.
3. Flip `SARVAM_API_KEY` inside the Render dashboard when ready to enable live voice for judges.
4. Keep `main` frozen to verified builds; test any code change on a feature branch before merging.

## What NOT to Change While Travelling

- Do not alter `research/raw/` without maintaining exact CSV/JSON parity (checked by `tests/test_research.py`).
- Do not migrate 3D rendering engines or introduce uncached external GLB/audio hotlinks.
- Do not commit `.env`, API keys, or audio recordings.

## Quick Health Check

Open `https://reprealm-oe5t.onrender.com/api/health` from any phone browser. Confirm HTTP `200`, `"status": "ok"`, and `"guest_access": true`.
