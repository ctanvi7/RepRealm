# V5 camera acceptance checklist

This is a manual acceptance guide, not a clinical exercise protocol. Use consenting adult participants, ordinary comfortable movement, and stop immediately if a participant reports pain, dizziness, or discomfort. Do not ask anyone to push beyond their comfortable range. A clinician's assessment is outside this test.

## Setup

- Use a clean browser profile and record browser, OS, device model, camera resolution, and whether GPU or CPU inference was selected.
- Test desktop and mobile browsers separately.
- Confirm the camera permission prompt appears only after the participant chooses **Enable camera**.
- Confirm the positioning silhouette and camera-placement instructions are visible.
- Confirm camera frames remain on-device and no image/video request is made to RepRealm servers.
- Record the participant's chosen language and movement alternative.

## Camera conditions

Run each movement in:
- Bright, even indoor light.
- Dim indoor light.
- Backlit conditions.
- Full-body framing at approximately 1.5 m, 2.5 m, and 3.5 m.
- Front, slight-oblique, and side views where appropriate.
- Typical comfortable clothing and loose clothing that may obscure landmarks.

Do not infer knee alignment from a side view. The current implementation explicitly reports that criterion as not assessed.

## Movement scenarios

For each supported analyzer, record:
- Correct completed cycles.
- Deliberately incomplete cycles.
- Stationary pose.
- Unrelated/random arm or leg movement.
- One required joint briefly occluded.
- Tracking lost and restored.
- Slow controlled movement and a deliberately abrupt movement.

Supported camera analyzers: squat, sit-to-stand, seated knee extension, marching, seated marching, shoulder mobility, seated arm raise, and wall press.

For every scenario, write down the expected count and observed count. Record false positives and missed repetitions separately. Do not calculate or publish a single accuracy percentage unless the complete test set, participant count, and scoring method are documented.

## Access and interruption scenarios

- Deny camera permission and verify the manual completion option remains available.
- Deny microphone permission and verify keyboard/buttons still work.
- Disconnect the network during a workout; verify local motion tracking and saved progress continue, while NOVA clearly reports voice-service unavailability.
- Pause and resume a partial session; verify its progress is restored.
- Minimize the camera preview; verify tracking continues.
- Test a phone in portrait and landscape orientation.

## Performance record

For each device, record:
- Median and 95th-percentile pose inference latency.
- Observed render FPS.
- CPU/GPU delegate selected.
- Thermal or frame-rate degradation over a 5-minute session.
- Browser errors and tracking-loss frequency.

The HUD reports individual inference latency; use browser performance tools for the rest. A CI software-rendered screenshot is not a substitute for a physical-device benchmark.

## Acceptance status

Mark each item as pass, fail, or not tested. Keep actual counts and device observations. Until this checklist is completed with real cameras, V5 real-camera accuracy and form-feedback acceptance remain **pending**.
