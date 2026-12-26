# RepRealm v2 Architecture

## Overview

RepRealm v2 is a **full-screen, browser-based 3D fitness RPG** built on React 18, Three.js / React Three Fiber, Zustand, and a FastAPI backend integrating Sarvam AI.

```mermaid
flowchart LR
  User["Player Browser"] --> Canvas["Persistent 3D World (R3F + Three.js)"]
  User --> UI["Frosted Glass HUD & Overlays"]
  UI --> Store["Zustand Game Store (reprealm.world.v1 + reprealm.rpg.v2)"]
  Canvas --> Bus["60fps Mutable PlayerBus"]
  Bus --> Audio["Web Audio Procedural Sound Engine"]
  UI --> API["FastAPI Backend"]
  API --> Sarvam["Sarvam AI (Saaras STT, Sarvam-105B, Bulbul TTS)"]
  API --> DB["SQLAlchemy Checkpoints (versioned)"]
```

## Key Subsystems

- **Persistent 3D World (`src/scene/WorldScene.tsx`)**: Full-viewport Three.js scene that never unmounts between loading, main menu, and gameplay. Features sculpted multi-layered floating islands, procedural PBR canvas textures (`src/scene/textures.ts`), dynamic sky-dome GLSL shader, volumetric cloud banks, animated waterfalls, instanced meadows, stone lanterns, sky-birds, and a dramatic unrestored → restored visual transition.
- **Third-Person Character & Physics (`src/scene/Adventurer.tsx`, `src/scene/worldLayout.ts`)**: Articulated stylized explorer with procedural animations (idle, walk, run, jump, land, interact, celebrate, squat, march, stretch), WASD/Arrow + mobile joystick movement, heightfield ground queries, dynamic bridge collision, obstacle collision resolution, safe cloud-current respawn, and orbiting crystalline NOVA companion.
- **Zero-Rerender Loop (`src/game/playerBus.ts`)**: Shared mutable state decouples 60fps physics/camera updates from React UI rendering.
- **Procedural Audio (`src/game/audio.ts`)**: Web Audio API Lydian harp soundtrack, wind ambience, footsteps, jump/land/collect/restore SFX, independent volume buses, and automatic music ducking while NOVA speaks.
- **Public Guest Access & Backend (`backend/app.py`)**: Preserves authenticated `/voice/*`, `/world`, `/atlas`, and `/athena` contracts while adding IP rate-limited `/guest/voice/*` routes so judges can play immediately with zero token entry. All Sarvam API keys stay strictly server-side.
- **Persistence**: Local device saves (`reprealm.world.v1` compatible with v1 + `reprealm.rpg.v2` for XP, energy, achievements, shards, and duplicate-reward prevention) plus optional versioned server checkpoint sync (`/world`).

## V6 — Adaptive AI Game Director (new)

The Sarvam LLM proposes ONE game action from a bounded, deterministic schema; the game engine authorises and executes it. The LLM never mutates game state directly, never grants rewards, never invents repetitions, and never prescribes exercise.

```mermaid
flowchart LR
  Mic["Player Microphone"] --> Saaras["Sarvam Saaras v3 STT (server)"]
  Saaras --> Transcript["Partial + final transcript (editable)"]
  Transcript --> Director["Adaptive Game Director (Sarvam 105B)"]
  Director --> Decision["Bounded Decision schema (tool + value + reasoning)"]
  Decision --> Safety["Deterministic safety constraints\n(no escalation on pain, no fabricated reps)"]
  Safety --> Engine["Zustand game engine (authorises + executes)"]
  Engine --> World["3D world restoration (visible)"]
  Engine --> Bulbul["Sarvam Bulbul v3 TTS (server)"]
  Bulbul --> Nova["NOVA spoken audio"]
  style Safety fill:#f96,stroke:#333
```

- **`backend/director.py`**: `DirectorContext` (bounded player context: chapter, step, phase, language, input_mode, xp, kingdom_restoration, fatigue/discomfort reported, tracking confidence, previous actions, completed exercises, session date), `_bound_context()` strict allowlist, `_safety_check()` guardrails, `DirectorDecision` schema.
- **`backend/app.py`**: `/voice/direct` and `/guest/voice/direct` endpoints — call Sarvam 105B, validate, safety-check, return decision + context keys used.
- **`src/game/speechScheduler.ts`**: Unified speech priority scheduler (1 safety … 7 ambient); single NOVA audio element; barge-in; `novaSpeaking` flag suppresses STT while NOVA speaks (no feedback loop).
- **`src/components/NovaPanel.tsx`**: Sends bounded context to director; executes decisions; speaks replies via scheduler; local deterministic command router fallback when Sarvam key absent.

## On-device Computer Vision (separate from Sarvam)

MediaPipe Pose Landmarker runs on-device in the browser (`src/Camera.tsx`, `src/motion.mjs`). Provides coarse pose tracking, skeleton overlay, calibration, rep counting with cooldown, and coaching feedback (distance, full-body visibility, out-of-frame). Explicitly NOT clinical joint-alignment or injury assessment. NOT Sarvam Vision — do not claim Sarvam Vision for pose estimation.

