# V6_EXECUTION_PROGRESS.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Base commit (v3): `114feb9` (inner repo HEAD)
Baseline tests: 3 JS (game.test.mjs) + 6 Python (tests/) — all PASS
SARVAM_API_KEY: NOT configured (live voice = blocker to document)
Render deployment: manual from main; /api/health returns sarvam_configured=false

## PHASE 1 — Baseline (COMPLETE)
- [x] Inspected repository (inner repo with node_modules installed)
- [x] Read audit context (no REPREALM_FINAL_AUDIT.md exists; STATUS.md + SARVAM_INTEGRATION.md reviewed)
- [x] Created branch `v6/road-to-90`
- [x] Ran baseline tests: 3 JS + 6 Python PASS
- [x] Identified architecture: FastAPI backend (saaras:v3 / sarvam-105b / bulbul:v3), React+R3F frontend, Zustand store, MediaPipe camera pointer

## PHASE 2 — Adaptive AI Game Director (IN PROGRESS)
- [ ] Expand backend action schema with full player context + deterministic safety constraints
- [ ] Add Adaptive Director endpoint proposing validated actions (no arbitrary state mutation)
- [ ] Frontend: NOVA converses, director adapts mission, no fabricated reps/rewards
- [ ] Test: structured LLM output validation, safety constraints, prompt injection resistance

## PHASE 3 — NOVA Voice Companion
- [ ] Voice priority scheduler (safety > conversation > mission > coaching > rewards > story > ambient)
- [ ] Prevent NOVA self-transcription feedback loops; support barge-in
- [ ] Multilingual verification (en/hi/te/kn) across onboarding, missions, errors
- [ ] Instrument voice performance metrics

## PHASE 4 — Cinematic Onboarding
- [ ] Cinematic launch screen + single Start Adventure interaction
- [ ] NOVA auto-welcomes, introduces Vitalis/Floating Kingdoms
- [ ] Fitness profile auto-appears at right moment; skippable
- [ ] Fix HUD scroll, overflow, overlapping panels, NOVA HUD obscuring buttons

## PHASE 5 — CV & Exercise Experience
- [ ] Consent-based camera activation, denial recovery, positioning instructions
- [ ] Tracking confidence indicator, calibration feedback, occlusion recovery
- [ ] Specific feedback strings (distance, full body, start position, out of frame)
- [ ] Moving exercise demonstration per playable exercise
- [ ] Camera-counted first mission early in journey

## PHASE 6 — World Restoration
- [ ] Exercise → visible environmental transformation (particles, audio, camera focus)
- [ ] Chapter I completion: cinematic restoration, NOVA congrats, stats, next-session recommendation

## PHASE 7 — Daily Restoration
- [ ] Daily 3–5 min session adapted to profile/energy/time
- [ ] Daily quest, persistent progress, streaks, collectibles, session history

## PHASE 8 — Security, Reliability, Performance
- [ ] LLM context payload bounds (size/depth/keys), WebSocket quotas, idle timeouts
- [ ] Guest rate limiting preserved, secrets server-side, no secrets in logs
- [ ] Loading time, bundle size, lazy load, resource disposal
- [ ] Failure recovery: Sarvam down, 429/5xx, WS disconnect, camera/mic unavailable, refresh, corrupted storage

## PHASE 9 — Automated + Playwright Acceptance Tests
- [ ] Extend test suite (no deletions/weakening): Director validation, mission progression, substitution, language switch, conversation context, speech scheduling, duplicate reward prevention, camera regression, permission denial, save compatibility, daily quest, accessibility, guest access, security limits, production build
- [ ] Playwright full journey desktop + mobile with screenshots

## PHASE 10 — Documentation, Demo, Deployment, Final Scorecard
- [ ] V6_EXECUTION_PROGRESS.md (this file)
- [ ] V6_IMPLEMENTATION_REPORT.md
- [ ] V6_TEST_REPORT.md
- [ ] V6_SARVAM_LIVE_EVIDENCE.md (blocker: no key)
- [ ] V6_FINAL_SCORECARD.md
- [ ] V6_SUBMISSION_CHECKLIST.md
- [ ] Updated README, architecture diagram, demo script/storyboard
- [ ] Deploy to Render, production verification, PR

## COMMITS
(none yet on v6/road-to-90)

## NEXT STEPS
Implement Adaptive Game Director backend schema + safety constraints.
