# RepRealm — The Floating Kingdoms

**A full-screen, browser-based 3D fantasy fitness RPG powered by real-world physical activity and NOVA, a multilingual voice companion built on Sarvam AI.**

- **Live Deployment:** https://reprealm-oe5t.onrender.com/
- **Repository:** https://github.com/ctanvi7/RepRealm.git
- **Event:** Sarvam Year-End Hackathon 2026

> **Exercise → Generate Elemental Energy → Complete Quests → Transform the World → Unlock Adventures → Build Sustainable Consistency.**

---

## What Makes RepRealm v2 Different

RepRealm is **a game, not a website containing a game**:

- **Persistent Full-Screen 3D World:** Sculpted floating islands, stratified cliffs, procedural PBR textures, dynamic twilight-to-dawn sky shader, animated waterfalls, drifting cloud banks, instanced grass & wildflowers, soaring sky-birds, stone lanterns, and distant floating kingdoms.
- **Cinematic Launch & Frosted-Glass Main Menu:** Real loading progress with rotating tips, seamlessly gliding into third-person gameplay with zero scene reload.
- **Playable Third-Person Explorer:** Articulated stylized character with procedural animations (idle, walk, run, jump, land, interact, celebrate, squat, march, stretch), WASD/Arrow + mouse orbit camera, dynamic bridge collisions, obstacle collision, safe respawn, and mobile touch joystick.
- **Complete First Playable Realm — Dawn Atoll:**
  1. Awaken the **Dormant Beacon** (Marching / Seated March → Wind Energy)
  2. Rebuild the **Shattered Causeway** (Squats / Sit-to-Stand → Earth Energy — 13 slabs & golden rails rise into place!)
  3. Cross the bridge and attune the **Sky Crystal** (Shoulder Mobility & Breath → Recovery Energy)
  4. **Restore the Dawn Beacon** (Wall Press / Seated Palm Press → Strength Energy — dramatic sky & world transformation!)
- **NOVA — Sarvam AI Voice Companion:** Server-side `saaras:v3` STT, `sarvam-105b` strict structured command routing, and `bulbul:v3` TTS supporting `en-IN`, `hi-IN`, `te-IN`, and `kn-IN`. Transparently reports connection status and falls back to deterministic local command routing when `SARVAM_API_KEY` is not configured.
- **Public Guest Access:** Judges can explore immediately without entering any API key or access token. Public `/guest/voice/*` endpoints are IP rate-limited and keep all secrets strictly server-side.
- **Curated Research Library:** 32 candidate activities and 29 credible references (`WHO`, `CDC`, peer-reviewed habit science) with accessible seated alternatives and clear safety notes. Not a medical diagnostic tool.
- **Procedural Audio Engine:** Original Web Audio API Lydian harp soundtrack, wind ambience, footsteps, and restoration SFX with independent volume controls and automatic music ducking while NOVA speaks.

---

## Architecture

```mermaid
flowchart LR
  Player["Player Browser"] --> R3F["Persistent 3D World (R3F + Three.js)"]
  Player --> HUD["Frosted Glass Menu, HUD & Overlays"]
  HUD --> Store["Zustand Store (Local + Versioned Checkpoints)"]
  R3F --> Bus["60fps PlayerBus"]
  Bus --> Audio["Web Audio Procedural Engine"]
  HUD --> API["FastAPI Backend"]
  API --> Sarvam["Sarvam AI (Saaras / 105B / Bulbul)"]
```

See detailed documentation inside [`docs/`](docs/):
- [`ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`GAME_DESIGN.md`](docs/GAME_DESIGN.md)
- [`SARVAM_INTEGRATION.md`](docs/SARVAM_INTEGRATION.md)
- [`RESEARCH_SOURCES.md`](docs/RESEARCH_SOURCES.md)
- [`ASSET_LICENSES.md`](docs/ASSET_LICENSES.md)
- [`DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)
- [`DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- [`SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md)
- [`TRAVEL_HANDOVER.md`](docs/TRAVEL_HANDOVER.md)
- [`TEST_REPORT.md`](docs/TEST_REPORT.md)

---

## Local Development

```powershell
# Frontend
npm install --legacy-peer-deps
npm run dev

# Backend (single-origin production preview)
npm run build
pip install -r backend/requirements.txt
uvicorn backend.release:server --host 127.0.0.1 --port 8000
```

## Environment Variables (never commit secret values)

- `SARVAM_API_KEY` — enables live Sarvam STT, LLM intent routing, and TTS
- `REALM_ACCESS_TOKEN` — optional token protecting authenticated `/voice/*`, `/world`, `/atlas`, `/athena` endpoints
- `GUEST_ACCESS_ENABLED` — defaults to `true` for immediate judge access
- `GUEST_RATE_LIMIT_PER_MIN` — defaults to `24`
- `DATABASE_URL` — optional Postgres URL for durable remote checkpoints

## Tests

```powershell
npm test
npm run build
python -m unittest discover -s tests
```

## Known Limitations

- Chapter I (**Dawn Atoll**) is fully playable. Chapters II–V appear on the Realm Atlas as planned roadmap entries with isolated demo preview mode.
- Live Sarvam voice requires `SARVAM_API_KEY` configured on the server; without it, the app clearly indicates that live voice is unavailable and offers a local deterministic command router.
- Exercise missions are honestly labelled (`Manually confirmed`, `Timer-based self-paced`, `Local pose pointer`, or `Demo preview mode`) and do not claim clinical motion verification.
