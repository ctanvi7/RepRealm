# V6_EXECUTION_PROGRESS.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Base commit (v3): `114feb9` (inner repo HEAD)
Baseline tests: 3 JS (game.test.mjs) + 6 Python (tests/) — all PASS
SARVAM_API_KEY: NOT configured (live voice = documented blocker)
Render deployment: manual from main; /api/health returns sarvam_configured=false

## PHASE 1 — Baseline (COMPLETE)
- [x] Inspected repository (inner repo with node_modules installed)
- [x] Read audit context (no REPREALM_FINAL_AUDIT.md exists; STATUS.md + SARVAM_INTEGRATION.md reviewed)
- [x] Created branch `v6/road-to-90`
- [x] Ran baseline tests: 3 JS + 6 Python PASS
- [x] Identified architecture: FastAPI backend (saaras:v3 / sarvam-105b / bulbul:v3), React+R3F frontend, Zustand store, MediaPipe camera pointer

## PHASE 2 — Adaptive AI Game Director (COMPLETE)
- [x] backend/director.py: DirectorRequest/DirectorDecision schemas, bounded context (ALLOWED_CONTEXT_KEYS, max keys/strings), deterministic safety constraints (_safety_check)
- [x] backend/app.py: /voice/direct and /guest/voice/direct endpoints calling Sarvam 105B, validating + safety-checking decisions
- [x] src/components/NovaPanel.tsx: sends full player context; executes director decisions via live Sarvam 105B; local fallback preserved
- [x] Tests: 3 JS + 6 Python PASS; production build OK
- [x] Commit: 2c13193

## PHASE 3 — NOVA Voice Companion (COMPLETE)
- [x] src/game/speechScheduler.ts: unified priority scheduler (1 safety … 7 ambient), single audio element, barge-in, novaSpeaking flag to suppress STT feedback loop
- [x] NovaPanel.tsx: registers speak/stop with scheduler; NOVA replies spoken via scheduler (priority 2); isNovaSpeaking guard prevents overlap/feedback
- [x] Commit pending with camera work
- [ ] Voice performance instrumentation (speech-end→transcript, LLM, TTS first chunk, total duration)

## PHASE 4 — Cinematic Onboarding (PENDING)
- [ ] Cinematic launch screen + single Start Adventure interaction unlocking audio
- [ ] NOVA auto-welcomes, introduces Vitalis/Floating Kingdoms
- [ ] Fitness profile auto-appears at right moment; skippable
- [ ] Fix HUD scroll, overflow, overlapping panels, NOVA HUD obscuring buttons

## PHASE 5 — CV & Exercise Experience (COMPLETE)
- [x] src/motion.mjs: exerciseAnalyzer() returns {event, confidence, reps, phase, message} with full-body visibility, distance (too_close/too_far), out_of_frame, calibration
- [x] src/Camera.tsx: confidence pill (Tracking N%), phase, rep count, permission-denied state with fallback message, specific coaching strings
- [x] Existing tracker() preserved for rep activation + existing test
- [x] Tests: 3 JS + 6 Python PASS; production build OK
- [ ] Physical-device camera acceptance (needs consenting human; not simulated)

## PHASE 6 — World Restoration (PENDING)
- [ ] Chapter I completion: cinematic restoration, NOVA congrats, stats, next-session recommendation

## PHASE 7 — Daily Restoration (PENDING)
- [ ] Daily 3–5 min session adapted to profile/energy/time
- [ ] Daily quest, persistent progress, streaks, collectibles, session history

## PHASE 8 — Security, Reliability, Performance (PENDING)
- [ ] LLM context payload bounds, WebSocket quotas, idle timeouts
- [ ] Guest rate limiting preserved, secrets server-side, no secrets in logs
- [ ] Failure recovery: Sarvam down, 429/5xx, WS disconnect, camera/mic unavailable, refresh, corrupted storage

## PHASE 9 — Automated + Playwright Tests (PENDING)
- [ ] Extend test suite: Director validation, mission progression, substitution, language switch, conversation context, duplicate reward prevention, camera regression, permission denial, save compatibility, daily quest, accessibility, guest access, security limits, production build

## PHASE 10 — Documentation, Demo, Deployment, Final Scorecard (PENDING)
- [ ] V6_IMPLEMENTATION_REPORT.md, V6_TEST_REPORT.md, V6_SARVAM_LIVE_EVIDENCE.md (blocker: no key)
- [ ] V6_FINAL_SCORECARD.md, V6_SUBMISSION_CHECKLIST.md
- [ ] Updated README, architecture diagram, demo script/storyboard
- [ ] Deploy to Render, production verification, PR

## COMMITS
- 2c13193 feat(v6): Adaptive AI Game Director with bounded context and safety constraints

## NEXT STEPS
Commit voice + camera. Then daily restoration + security + onboarding + tests + docs.
