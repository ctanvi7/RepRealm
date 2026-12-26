# RepRealm: Voice-first landing and Sarvam realtime pipeline

## Player-facing landing

The landing screen now identifies RepRealm immediately as a **voice-led fitness RPG**: real-world movement powers quests and restores a fantasy world. The primary action is entering/continuing the adventure; the remaining game systems are secondary navigation. Text uses larger, high-contrast type and responsive layouts. Camera use remains optional. Microphone access is requested only after the player enters gameplay and explicitly enables NOVA.

## Sarvam architecture

The browser never receives the Sarvam API key. It connects to same-origin FastAPI WebSocket proxies:

- `/api/guest/voice/realtime?language=auto` proxies mono 16 kHz linear16 microphone frames to Sarvam Realtime STT (`saaras:v4`, `stream_type=fast`, server VAD). Interim `transcript.partial`, `vad.speech_start`, and `transcript.final` events are relayed to NOVA. Partial text is shown as live captions; final text is sent to the existing contextual Sarvam chat reasoning and validated game-action path.
- `/api/guest/voice/tts-stream?language=<selected>` proxies a persistent Bulbul v3 WebSocket. The server configures the existing `ishita` speaker, accepts text/flush messages, and relays incremental MP3 chunks. The browser appends chunks to MediaSource for playback as they arrive.
- Chat reasoning remains Sarvam chat completions (`sarvam-105b`) on a turn-by-turn REST call. It is not advertised as a streaming LLM.

Both sockets are guest-rate-limited and use the server-held `SARVAM_API_KEY`; no provider credential is sent to the browser. STT language auto-detection supports code-switching better than pinning every utterance to one language, while NOVA's response language remains the player's selected preference. Existing REST STT/TTS endpoints remain as fallback paths.

## Voice behavior

- Server VAD supplies speech start/end signals; a speech-start event interrupts current audio and closes the TTS socket to discard stale generation.
- The browser resamples microphone input to 16 kHz mono signed 16-bit PCM.
- If realtime STT cannot connect, the existing local VAD + MediaRecorder + REST transcription path remains available.
- If streamed TTS cannot play, NOVA falls back to the existing Bulbul REST response.
- The player must grant microphone permission explicitly. Mute closes the microphone stream and both sockets.
- This is a responsive turn-based conversational agent, not a single full-duplex speech-to-speech model. Chat reasoning is still one REST request per finalized utterance.

## Test and acceptance boundaries

Automated tests validate backend health capability reporting, ordinary voice-command behavior, the existing REST fallback and frontend build. Provider-mocked CI does not prove the Sarvam credentials, WebSocket handshakes, actual interim transcription, MP3 chunk playback, language quality, or live interruption timing. Those require a configured production/staging Sarvam key and human browser testing. No latency numbers are claimed until those measurements are run.

## Sarvam references

- [Realtime STT guide](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming)
- [Realtime STT API reference](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws?explorer=true)
- [Bulbul WebSocket streaming guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/web-socket)
- [Bulbul WebSocket API reference](https://docs.sarvam.ai/api-reference/text-to-speech/stream?explorer=true)
