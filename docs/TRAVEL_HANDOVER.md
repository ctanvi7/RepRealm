# Travel Handover Guide (Dec 27–31, 2026)

## Current State

- **Development branch:** `v5/immersive-motion-coaching` (feature branch; not merged)
- **V5 base / rollback commit (`main`):** `b2c71ec0042eabe6dbe4ea62701faf64431c1253` (NOVA V4 merged via PR #5)
- **Production dependency:** Zero dependency on your local laptop — the app is self-contained inside the Render Docker image (procedural 3D world, textures, shaders, and Web Audio sound engine).

## Current V5 handoff\n\nV5 adds compact cinematic quest UI, explicit readiness gating, waypoint-driven mission discovery, exercise-specific on-device motion analysis, multilingual deterministic voice commands, character exercise animations, and incremental world energy. See [V5 motion-coaching notes](V5_MOTION_COACHING.md) and [current status](STATUS.md). The branch is not merged or deployed. Real-camera acceptance is pending; do not treat synthetic CI as real-world accuracy evidence.\n\n## Safe Maintenance Tasks While Travelling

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
