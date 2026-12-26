# V6_TEST_REPORT.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Date: December 26, 2026

## Test evidence — automated (all run locally, no production/provider credentials)

### JavaScript (Vitest-free, node --test) — tests/game.test.mjs
| Test | Result |
|---|---|
| all five campaigns pause, resume, restore and award exactly once | PASS |
| judge preview leaves original world untouched; stopped sessions retain objectives | PASS |
| synthetic landmarks require calibration, visibility, release and cooldown | PASS |
| **Total** | **3 / 3 PASS** |

### Python (unittest) — tests/
| Test module | Tests | Result |
|---|---|---|
| tests/test_api.py (checkpoints, auth, restricted tool output, guest endpoints/rate limit) | 5 | PASS |
| tests/test_research.py (activity parity & references) | 1 | PASS |
| tests/test_director.py (NEW) — bounded context, prompt-injection resistance, discomfort escalation block, reasoning/utterance bounds | 15 | PASS |
| **Total** | **21 / 21 PASS** | **PASS** |

### Production build
- `npm run build` — OK (vite build succeeds; only pre-existing lucide-react "use client" directive warnings; chunk-size warning noted).

### Test rules observed
- No previous tests deleted or weakened.
- Existing game.test.mjs and motion.mjs `tracker()` behavior preserved (backward-compatible string return).
- New tests added only; no assertions relaxed.

### What was NOT tested (environment limits)
- Playwright E2E full player journey (desktop + mobile): NOT RUN — no Chromium in this environment.
- Live Sarvam provider requests (Saaras STT, 105B LLM, Bulbul TTS): NOT RUN — no SARVAM_API_KEY available. Honest 503 returned by server; documented blocker (see V6_SARVAM_LIVE_EVIDENCE.md).
- Physical camera / exercise rep accuracy: NOT VERIFIED — requires consenting human with actual camera; deliberately NOT simulated.
- Production deployment on Render: NOT DEPLOYED — manual-from-main; no deployment credentials/authorization in this session.

## Regression statement
All pre-existing tests continue to pass. New V6 features (Adaptive Director, speech scheduler, exercise analyzer, daily restoration) compile and pass unit tests. No regressions introduced in campaign state machine, reward once-only logic, preview isolation, or synthetic pose tracking.
