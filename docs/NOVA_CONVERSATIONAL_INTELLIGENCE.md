# NOVA Conversational Intelligence

## Conversation model

NOVA now treats ordinary player speech as conversation, not as a mandatory game command. The Sarvam chat-completions response may return `tool: null` with a natural-language reply. A structured game tool is selected only when an action is clearly requested; the frontend applies it through the existing game-store action validator. Safety-critical stop, pause, and pain/dizziness handling remains deterministic on the client.

The request includes the current mission and its safe-to-share instructions, world progression, nearby landmark, player coordinates, control mode, recent verified completion records, the last 12 user/assistant turns, and a bounded earlier-session context note. The server rejects untrusted conversation roles and constrains tool names and values with Pydantic.

## Audio path today

The existing client keeps microphone access opt-in, performs local RMS voice activity detection, records a short utterance, sends it to Saaras REST transcription, sends the transcript and context to Sarvam chat completions, then requests Bulbul speech. Echo cancellation, noise suppression, barge-in interruption, stale-speech cancellation, and automatic return to listening are retained.

The current implementation is **turn-based REST**, not a persistent Sarvam realtime WebSocket session, streamed LLM response, or chunked TTS playback. Sarvam documents a Realtime STT WebSocket with interim transcripts/VAD and a persistent TTS WebSocket; those are not wired into this branch yet. Do not describe the current path as full-duplex or streaming. The UI latency label measures from the start of STT through the chat response and excludes TTS synthesis/playback.

## Safety and authority

- The LLM never directly writes arbitrary game state.
- Only enumerated tools can be returned, and the game store remains the action authority.
- Ordinary questions use `tool: null`; ambiguity does not force a navigation action.
- The model is instructed not to invent movement verification, camera state, rewards, progress, or player position.
- Pain or dizziness is handled by a deterministic stop/rest response; NOVA does not diagnose.
- Conversation context is bounded and sent only for the current request. Microphone permission remains explicit and audio is processed per turn by the game.

## Verification still required

Automated provider-mocked tests cover a natural lore question with no game action, contextual history, and a separate validated map action. These tests do not prove live Sarvam response quality or audible Bulbul output. Live multilingual conversation, code-switching, spontaneous follow-ups, interruption timing, and end-to-end latency require a configured Sarvam key and human listening tests.

For the supported realtime endpoints, see the [Sarvam Realtime STT guide](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) and [Bulbul streaming TTS guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/which-api-to-use).
