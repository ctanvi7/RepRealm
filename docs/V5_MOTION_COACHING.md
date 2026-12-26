# RepRealm V5 — Immersive Motion Coaching

## Branch and release state

- Feature branch: `v5/immersive-motion-coaching`
- Base: merged NOVA V4 `main` (PR #5)
- Production: https://reprealm-oe5t.onrender.com/
- Release status: feature-branch work only; no merge or production deploy.
- Real-camera acceptance: **pending**. CI uses synthetic landmark sequences and browser journeys; it does not establish real-world repetition accuracy.

## Gameplay flow

- The director reveals a pulsing world-space waypoint while exploration remains enabled.
- Reaching the waypoint triggers a short cinematic camera cue and a compact quest-arrival prompt.
- The prompt has one explicit readiness action; physical activity does not begin before the player confirms.
- The workout is a small, non-blocking HUD. Exercise detail and safety notes are in a collapsed disclosure; research remains in the existing library.
- Timer missions start a spoken NOVA countdown after readiness. Camera-repetition missions start their spoken countdown after pose calibration.
- Mission completion is triggered by the timer or the target number of accepted movement events. The next waypoint is introduced by the completion event, not a recovery timeout.
- Progress is saved locally by mission ID so pausing/reloading does not erase a partial session. Camera frames are never stored.
- Keyboard/manual confirmation remains available. It is explicitly recorded as player-confirmed, not camera-verified.

## Motion architecture

`src/Camera.tsx` requests camera permission only when the player enables camera mode. MediaPipe Pose Landmarker Lite runs locally in VIDEO mode, using GPU when available and falling back to CPU. Frames are sampled at an adaptive 65–150 ms interval based on measured inference latency. The tracker is isolated from the React Three Fiber frame callback, but inference still runs on the browser main thread; it can contend with rendering on slower devices.

`src/motion/engine.mjs` is a deterministic analyzer. It applies confidence gating (0.68 visibility per landmark and at least 95% of required landmarks visible), exponential temporal smoothing, joint-angle calculations, torso/shoulder-relative normalization, exercise-specific state machines, a 550 ms minimum cycle, a 6.5 s maximum cycle, and an 800 ms duplicate-repetition cooldown. Tracking loss suspends counting, preserves the accumulated count, requires eight stable frames, then recalibrates the neutral pose before counting resumes.

### Implemented movement rules

| Movement | Observable signal | Completion rule |
|---|---|---|
| Squat | Hip-midpoint drop normalized by torso length; knee angle is retained as an observable metric | ACT-009 threshold: enter at normalized drop 0.25, return below 0.08; controlled full cycle required |
| Sit-to-stand | Knee extension angle relative to seated baseline | At least 18° extension excursion, then return |
| Seated knee extension | Knee extension angle relative to seated baseline | Separate analyzer; at least 18° extension excursion, then return |
| Marching | Alternating knee lift normalized by torso length | Each leg must lift and return; duplicate side events are gated |
| Shoulder mobility / seated arm raise | Bilateral wrist elevation relative to shoulder span | Both arms rise and return; counted once per bilateral cycle |
| Wall press | Elbow extension relative to baseline | At least 18° extension excursion, then return |

The ACT-009 squat threshold is taken from the repository's research rule for hip drop relative to torso length. The remaining 18° and 0.16 normalized thresholds are configurable engineering defaults, not universal exercise prescriptions. They have not been individualized against a participant's full comfortable range.

### Form limits and feedback

- Required landmark visibility is checked before state transitions. Low confidence or missing required joints pauses counting.
- Squat and sit-to-stand include a relative torso-deviation check; rapid observable changes can mark a cycle unstable.
- Knee alignment/valgus is deliberately **not assessed** from this single camera implementation. A front or oblique view is recommended, but the system does not claim to validate knee safety.
- If the camera angle or occlusion prevents observing a criterion, the UI reports tracking limitations instead of inventing a form error.
- NOVA receives deterministic, cooldown-limited feedback events. No LLM call is made per frame; Sarvam remains for conversation and spoken feedback.
- No clinical-grade accuracy, injury prevention, or biomechanical verification is claimed.

## Character and world response

The existing articulated explorer has procedural exercise-guide states for squat, sit-to-stand, seated knee extension, seated marching, seated arm raise, shoulder mobility, and wall press. These are procedural animations over the existing character rig, not imported mocap clips. Per-movement progress emits world-space energy motes and charges the mission's beacon, bridge, crystal, or heart restoration. The Broken Crossing planks rise progressively; the final completion advances the chapter and makes the bridge traversable.

No third-party character or animation assets were added; the existing procedural character and world art are retained.

## Verification

Automated synthetic tests cover full/partial squat cycles, stationary/random motion, confidence loss, occlusion and recovery, sit-to-stand, seated knee extension, marching, shoulder mobility, wall press, duplicate gating, and the legacy pointer-versus-squat analyzer comparison. Multilingual voice-command tests cover English, Hindi, Telugu, and Kannada.

Synthetic tests do **not** establish actual-camera accuracy. The CI browser journey must verify the compact quest UI, readiness gate, timer completion, persistence, and mobile layout. Follow the [guided real-camera acceptance checklist](V5_CAMERA_ACCEPTANCE_CHECKLIST.md) with consenting adult participants for multiple camera distances, front/side views, lighting, clothing/body proportions, deliberate partial movements, camera/microphone denial, network interruption, and desktop/mobile performance.

The HUD reports measured per-inference latency when camera tracking is active. No device benchmark has yet been collected in this agent environment. The actual observed rep-counting accuracy is therefore **not measured / pending**, not 100%.

## Asset and privacy notices

See [V5 asset notices](V5_ASSET_NOTICES.md) for the MediaPipe model source, Apache-2.0 license evidence, and privacy details. The pose tracker does not upload image/video frames; the MediaPipe SDK documentation separately describes aggregate performance/utilization metrics.

## Known limitations and follow-up

- No real-camera human acceptance run was available in this environment.
- Pose inference is cadence-limited and adaptive but not yet moved into a Web Worker.
- Only the Chapter I movements listed above have exercise-specific analyzers; timer-only missions remain timer-based and are not rep-verified.
- Manual confirmation is a valid accessible completion mode, but is not represented as camera-verified movement.
- Knee alignment, foot pressure, spinal loading, joint forces, and other non-visible biomechanical properties are not assessed.
- Full localization of every game screen is outside this V5 change; supported voice commands and NOVA coaching phrases have translations for English, Hindi, Telugu, and Kannada.
