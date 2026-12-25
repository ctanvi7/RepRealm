# Sarvam integration evidence

| Service | Server implementation | Request and result |
|---|---|---|
| Saaras | POST /voice/listen | Accepts a size-limited recorded command and language. Sends multipart audio to speech-to-text with saaras:v3 and transcribe mode. Returns a transcript for editing. |
| Sarvam 105B | POST /voice/command, /atlas and /athena | Sends game context to v1/chat/completions with sarvam-105b. Strict Pydantic schemas restrict tool, chapter, assets and game choices. Local state decides whether a requested action is valid. |
| Bulbul | POST /voice/speak | Sends text, language_code and bulbul:v3 to text-to-speech. Returns audio for cancellable playback. |

Official references checked during implementation:

- [Chat v1 authentication and models](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1)
- [Saaras multipart REST reference](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe.md)
- [Bulbul REST reference](https://docs.sarvam.ai/api-reference-docs/text-to-speech/convert.md)

## Acceptance evidence

A source integration is distinct from a successful provider request. The CI live smoke synthesizes a short English pause request, transcribes it and checks the 105B tool selection. It writes artifacts/live-sarvam.json only after all three checks pass. CI skips the live check when the repository secret is absent. Mocked provider tests only verify validation and error handling. Retain request outcomes and model IDs; never retain keys or personal recordings. Physical microphone and multilingual quality require separate acceptance.
