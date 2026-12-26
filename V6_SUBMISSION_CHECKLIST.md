# V6_SUBMISSION_CHECKLIST.md — RepRealm Sarvam Year-End Hackathon

Branch: `v6/road-to-90`
Track: Hit the Gym
Date: December 26, 2026
Event: https://www.sarvam.ai/year-end-hackathon

## Pre-submission verification (owner to complete)

### Repository
- [ ] Branch `v6/road-to-90` pushed to https://github.com/ctanvi7/RepRealm
- [ ] All commits on `v6/road-to-90` (not `main`)
- [ ] CI passes: `npm test` (3/3 JS) and `python -m unittest discover -s tests` (21/21 Python)
- [ ] `npm run build` production build succeeds
- [ ] No API keys or secrets committed (SARVAM_API_KEY, REALM_ACCESS_TOKEN absent)
- [ ] `.env` not committed; `.env.example` present with placeholder names only

### Documentation
- [ ] README updated: live deployment link, Sarvam integration matrix, Adaptive Director architecture, voice pipeline, CV architecture, privacy/security, setup, test results, playable scope, known limitations, roadmap
- [ ] Stale Saaras v3 references removed/clarified (implementation uses saaras:v3 consistently)
- [ ] No claim of Sarvam Vision for MediaPipe pose estimation
- [ ] V6_IMPLEMENTATION_REPORT.md, V6_TEST_REPORT.md, V6_SARVAM_LIVE_EVIDENCE.md, V6_FINAL_SCORECARD.md present
- [ ] Architecture diagram: mic → Saaras → 105B → Adaptive Director → engine → Bulbul → NOVA; separate on-device MediaPipe pipeline
- [ ] Demo narration script + storyboard (90–120 s) drafted under docs/
- [ ] Production screenshots in docs/submission/screenshots/ or artifacts/

### Sarvam integration (requires SARVAM_API_KEY — BLOCKER)
- [ ] Live Saaras STT verified (partial + final transcripts)
- [ ] Live Sarvam 105B structured command verified (valid Decision schema)
- [ ] Live Bulbul TTS verified (audible playback, interruption)
- [ ] Full voice loop latency measured (median/p95)
- [ ] V6_SARVAM_LIVE_EVIDENCE.md populated with real request/response records (key redacted)
- [ ] Sarvam product list: Saaras, sarvam-105B, Bulbul (no unsupported products claimed)

### Hackathon compliance
- [ ] Track selected: Hit the Gym
- [ ] Project description written (fitness adventure, not dashboard)
- [ ] No mandatory login/access tokens; public guest access preserved
- [ ] Repository link + live deployment link ready
- [ ] Demo video link ready (when recorded)
- [ ] Technical architecture documented
- [ ] Progress update + social post drafts prepared
- [ ] Product feedback draft prepared
- [ ] Final submission checklist reviewed against latest official rules

### Deployment (Render — manual from main)
- [ ] Render service configuration verified (automatic deployment status confirmed)
- [ ] `/api/health` returns HTTP 200 on deployed commit
- [ ] Fresh guest session opens and completes Chapter I mission
- [ ] Production smoke tests pass
- [ ] Previous stable deployment retained as rollback option
- [ ] Deployment commit SHA recorded

### Final PR
- [ ] Pull request opened from `v6/road-to-90`
- [ ] PR summary: improvements, screenshots, test results, Sarvam runtime evidence, known limitations, rollback instructions
- [ ] Required checks pass OR developer explicitly authorizes autonomous merge

## Honest status at branch creation
- Live Sarvam: UNVERIFIED (no key) — must be completed before claiming runtime evidence.
- Production deploy: NOT performed (manual from main; no deploy credentials in this session).
- Physical camera accuracy: NOT verified (requires consenting human; not simulated).
- Playwright E2E: NOT run (no Chromium in this environment).
