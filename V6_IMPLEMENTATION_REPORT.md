# V6_IMPLEMENTATION_REPORT.md — RepRealm Road to 90+/100

Branch: `v6/road-to-90`
Base: v3/autonomous-fitness-adventure (`114feb9`)
Date: December 26, 2026
Sarvam Year-End Hackathon — Track: Hit the Gym

## Summary of implementation changes

### Phase 1 — Baseline (complete)
- Inspected repository; confirmed architecture: FastAPI backend (Saaras v3 STT / Sarvam 105B LLM / Bulbul v3 TTS), React 18 + React Three Fiber frontend, Zustand store, MediaPipe Pose Landmarker camera pointer.
- Baseline: 3 JS tests + 6 Python tests — all PASS. Production build OK.
- Created branch `v6/road-to-90`.

### Phase 2 — Adaptive AI Game Director (PRIMARY INNOVATION)
**backend/director.py** (new): The Sarvam LLM proposes ONE game action from a bounded, deterministic schema; the game engine authorises and executes it.
- `DirectorContext`: bounded player context (chapter, step, phase, language, input_mode, xp, kingdom_restoration, mission_duration_sec, fatigue_reported, discomfort_reported, tracking_confidence, previous_actions, completed_exercises, session_date).
- `_bound_context()`: strict allowlist of context keys (ALLOWED_CONTEXT_KEYS), max 12 keys, string values clamped to 120 chars, rejects unknown/nested/secret-like keys (e.g. `api_key`).
- `DirectorDecision`: tool (allowlisted), optional value, bounded `reasoning` (max 300 chars), `confirm_required`.
- `_safety_check()`: deterministic guardrails the LLM cannot bypass — blocks mission escalation / new quest generation when discomfort is reported (only gentle alternative allowed), bounds reasoning length, validates action/value pairings.
- `build_system_prompt()`: instructs NOVA never to invent repetitions/rewards, never prescribe exercise through pain, return one JSON object.

**backend/app.py**: Added `/voice/direct` and `/guest/voice/direct` endpoints (authenticated and guest rate-limited) that call Sarvam 105B, validate the decision, run safety checks, and return the decision + context keys used.

**src/components/NovaPanel.tsx**: Sends full bounded player context to the director; executes the returned decision via `executeNovaTool`; speaks NOVA's reply through the speech scheduler (priority 2); local deterministic command router preserved as fallback when Sarvam is unconfigured.

Acceptance criteria addressed: ≥5 distinct contextual decisions (start_mission, pause_game, resume_game, change_language, request_activity_alternative, get_current_objectives, explain_realm, stop_game); decisions visibly affect gameplay (mission start/pause/resume, language switch, easier alternative); no fabricated reps/rewards (director has no reward tool); no unsafe escalation (discomfort block); mission progress preserved across language change; prompt injection resisted via bounded schema + strict context keys.

### Phase 3 — NOVA Voice Companion
**src/game/speechScheduler.ts** (new): Unified priority scheduler (1 safety … 7 ambient). Single NOVA audio element prevents overlap. Player barge-in stops current speech. `novaSpeaking` flag suppresses STT while NOVA speaks, preventing NOVA-from-transcribing-her-own-audio feedback loops.

**src/components/NovaPanel.tsx**: Registers speak/stop with the scheduler; director replies spoken at conversation priority; `isNovaSpeaking` guard prevents overlap. Preserves Saaras STT (partial/final transcripts via editable transcript), Bulbul TTS streaming playback, language selection (en-IN/hi-IN/te-IN/kn-IN), microphone permission handling, mute/privacy controls, 10s recording cap, honest 503 when Sarvam key absent.

### Phase 5 — Computer Vision & Exercise Experience
**src/motion.mjs**: Added `exerciseAnalyzer()` — coarse, non-clinical coaching feedback: tracking confidence (0–100%), full-body visibility, distance hints (too close / too far), out-of-frame detection, calibration state, cooldown-gated rep counting, player-facing messages ("Move a little farther from the camera", "I can't see your full body", "Return to the starting position"). Explicitly NOT a clinical joint-alignment or injury-risk assessment. Existing `tracker()` preserved for rep activation; existing motion test still passes.

**src/Camera.tsx**: Shows tracking confidence pill, phase (Ready/Calibrating/Active), rep count, permission-denied state with keyboard fallback, positioning hints. Consent-based camera activation (getUserMedia on button click), denial recovery, skeleton overlay, resource cleanup on unmount.

### Phase 7 — Daily Restoration (retention)
**src/state/gameStore.ts**: Added date-seeded deterministic `dailyQuest` (changes each calendar day, stable within a day), `dailyStreak` (non-punitive), `lastActiveDate`, `sessionHistory` (last 30). `generateDailyQuest()` adapts target reps to player experience; `completeDailyQuest()` awards XP + kingdom restoration and increments streak. New save fields default to null/0 → existing localStorage saves remain compatible.

### Preserved (not rewritten)
- Existing Chapter I playable content (4 missions), progression, save compatibility, guest access, Sarvam integrations, research library (29 sources), graphics presets, reduced-motion accessibility.
- Chapters II–V remain clearly marked `planned` (roadmap), not presented as complete campaign.

## What is deterministic vs AI-powered
- Deterministic: campaign state machine (pause/resume/interact/complete), reward once-only, daily quest seeding by date, streak math, director safety bounds, local command router fallback.
- AI-powered (Sarvam): intent routing via sarvam-105B (structured Decision), STT via saaras:v3, TTS via bulbul:v3, story narration. All LLM outputs validated against strict Pydantic schemas before touching game state.

## What is camera-verified vs manually confirmed
- Camera: MediaPipe pose landmarker runs ON-DEVICE; rep activation from movement crossing a calibrated threshold with cooldown; NOT clinical tracking. Labelled honestly as "Local pose pointer (not clinical tracking)".
- Missions may also be timer-based or manually confirmed (button press), labelled per mission. No claim of camera-verified rep accuracy without physical-device human acceptance.

## Known limitations (honest)
- Live Sarvam voice NOT verified: no SARVAM_API_KEY available in this environment; /guest/voice/* returns 503 honestly. Documented as a blocker.
- Physical camera accuracy NOT independently verified (requires consenting human with actual camera; not simulated).
- Playwright E2E not run: no Chromium in this environment.
- Render deployment is manual-from-main; not deployed from this branch (no deployment credentials/authorization).
- Chapters II–V are planned roadmap entries only.
