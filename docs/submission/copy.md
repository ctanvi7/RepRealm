# Pitch

RepRealm is a floating-island adventure where an accessible selection gesture, keyboard or voice can bring a lost settlement back to life. A crystal lights, a bridge returns and the explorer carries the discovery into the next chapter. Rest preserves progress.

## Progress post 1 · draft

Dawn Atoll now has a playable restoration sequence. The beacon, bridge and settlement respond to mission progress, and an explorer can pause and come back later. We kept the research library visible with its review status so players can see what informs the project.

## Progress post 2 · draft

We connected the voice interface to three Sarvam endpoints. Players can inspect a transcript before sending a command to NOVA. The backend validates the chosen action and the game decides whether it is available in the current state. Live-provider verification is still pending.

## Product feedback · draft

The separate speech, reasoning and narration APIs let us put player confirmation between transcription and execution. A maintained browser-recording example showing supported MediaRecorder containers, current REST field names and language parameters across all three endpoints would make this workflow easier to verify. This feedback reflects integration work. It makes no claim about measured latency or recognition accuracy.
