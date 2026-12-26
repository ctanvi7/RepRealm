# V5 third-party asset and model notices

## Pose estimation

- **Model:** MediaPipe Pose Landmarker Lite (pose_landmarker_lite.task), the 33-landmark Lite bundle.
- **Runtime:** @mediapipe/tasks-vision Web Tasks Vision package; loaded locally in the browser.
- **Model source:** Google AI Edge MediaPipe Pose Landmarker documentation and the official Google-hosted model bundle URL used by the application.
- **License evidence:** The LiteRT Community model card identifies the Lite model as Apache-2.0. A MediaPipe maintainer has also stated that the Pose Landmarker model bundle and current Web SDKs are Apache-2.0. Retain the upstream license/notice text with any future vendored copy and re-check upstream terms before redistribution.
- **Privacy:** MediaPipe documentation states that image/video input is processed on-device and not sent to Google. The documentation also describes performance/utilization metrics; do not promise that the SDK emits no telemetry. RepRealm does not upload camera frames through its pose-analysis code.

Sources:
- https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker
- https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite
- https://github.com/google-ai-edge/mediapipe/issues/6306
- https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/README.md

## Character and environment

No third-party character, rig, animation, sound, or environment asset was added for V5. Exercise demonstrations use the repository's existing procedural character rig and world assets. The new camera-positioning silhouette is inline SVG authored for this project.
