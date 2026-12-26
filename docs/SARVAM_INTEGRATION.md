# Sarvam AI Integration (NOVA)

## Server-Side Architecture

All Sarvam credentials (`SARVAM_API_KEY`) stay exclusively on the backend server. No API keys exist in frontend bundles, local storage, or public repository files.

## Supported Sarvam Models & Endpoints

Models are configurable via environment variables and default to the repository's verified baseline contracts:

| Capability | Default Model | Env Override | Backend Routes |
|---|---|---|---|
| Speech-to-Text (STT) | `saaras:v3` | `SARVAM_STT_MODEL` | `POST /voice/listen`, `POST /guest/voice/listen` |
| Structured Intent LLM | `sarvam-105b` | `SARVAM_CHAT_MODEL` | `POST /voice/command`, `POST /guest/voice/command`, `POST /atlas`, `POST /athena` |
| Text-to-Speech (TTS) | `bulbul:v3` | `SARVAM_TTS_MODEL` | `POST /voice/speak`, `POST /guest/voice/speak` |

## NOVA voice identity

Bulbul v3 female speaker `ishita` is the default guardian voice (`SARVAM_TTS_SPEAKER` can override it). Sarvam documents it as a Tier 1 speaker and lists it as a recommended female voice for English and Kannada; Bulbul v3 accepts the short speaker name `ishita`. The same configured identity is used for every selected language. Voice quality is not represented as auditioned or independently verified in this repository.

## Supported Languages

- `en-IN` — English (India)
- `hi-IN` — Hindi
- `te-IN` — Telugu
- `kn-IN` — Kannada

## Conversation transport and privacy

The browser performs local energy-based voice activity detection and segments speech after approximately 1.05 seconds of silence. Each turn uses the existing Saaras REST transcription, Sarvam chat-completions command/reply, and Bulbul REST synthesis endpoints sequentially. This is turn-based REST orchestration, not native full-duplex streaming. Browser capture requests echo cancellation and noise suppression, stops on mute or component teardown, and raw audio is sent only for the active turn; no raw audio is persisted by this application. The client reports the measured Saaras + LLM round-trip before TTS synthesis; this is not a full end-to-end audible latency measurement.

## Strict Action Validation

LLM outputs are validated against a strict Pydantic schema (`Decision`, `extra="forbid"`) restricting actions to allowlisted game tools:

`start_mission`, `pause_game`, `resume_game`, `stop_game`, `get_current_objectives`, `request_hint`, `change_language`, `change_control_mode`, `request_activity_alternative`, `show_research_evidence`, `generate_mission`, `save_progress`, `get_campaign_progress`, `open_map`, `open_inventory`, `explain_realm`.

Arbitrary AI-generated commands can never execute directly.

## Honest Fallback Behavior

When `SARVAM_API_KEY` is unavailable on the server:
- `/health` explicitly returns `"sarvam_configured": false`.
- The NOVA panel transparently labels the connection as `LOCAL COMMAND ROUTER · SARVAM KEY NOT SET`.
- Text commands still control the game locally via deterministic keyword routing without claiming to be live Sarvam API calls.
- Voice endpoints return HTTP `503` instead of fabricating responses.
