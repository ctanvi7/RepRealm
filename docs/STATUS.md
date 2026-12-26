## V5 — Immersive Gameplay and Motion Coaching (in progress)

V4 NOVA was merged to `main` through PR #5 before V5 branch creation. V5 is being developed on `v5/immersive-motion-coaching`; it is not merged or deployed.

Implemented on the feature branch:
- Compact, non-blocking quest arrival and workout HUD; waypoint proximity triggers the mission invitation; player readiness gates activity.
- Event-driven mission progression on verified mission completion, without the previous fixed recovery timeout.
- On-device MediaPipe Pose Landmarker Lite with GPU/CPU fallback, adaptive inference cadence, confidence gating, smoothing, exercise-specific state machines, tracking recovery, and deterministic feedback.
- Squat, sit-to-stand, seated knee extension, marching, shoulder mobility, seated arm raise, and wall-press analyzers.
- English/Hindi/Telugu/Kannada deterministic voice commands for readiness, wait, pause, stop, repeat, easier movement, next objective, breaks, and pain/dizziness.
- Procedural character exercise-guide animations and incremental per-movement world energy/bridge charge.
- Local partial-session progress persistence and explicit player-confirmed/manual attribution.
- Synthetic motion and multilingual command tests; documentation in `docs/V5_MOTION_COACHING.md`.

Acceptance still pending:
- Full CI/browser journey on the latest V5 commit.
- Real-camera testing with consenting participants and observed accuracy measurements.
- Desktop/mobile device latency benchmark, camera/microphone denial, network interruption, lighting, distance, clothing, and camera-angle matrix.
- Full release PR review. No merge or Render deployment has been performed for V5.

Known limitations: the analyzer is not clinical-grade; squat knee alignment is explicitly not assessed; inference remains on the main browser thread at an adaptive cadence; manual confirmation and timer modes are not camera-verified. See the V5 motion-coaching document for thresholds and acceptance details.

# RepRealm handoff

## Latest handoff

Implementation commit `cc272915ddb6ace495d53d78ea6e73a59e779f14` passed the production build, 3 JavaScript tests, 5 Python tests, single-origin release smoke and a real Chrome desktop/mobile journey. The browser completed the first mission, reloaded progress, collected the sky crystal and confirmed later-chapter preview isolation. The live-provider smoke was **skipped** because the repository secret was unavailable. The [free Render deployment](https://reprealm-oe5t.onrender.com) is live at commit `5f0144a0`. Its /api/health endpoint returned HTTP 200 and sarvam_configured=false. A fresh Chromium session completed The Awakening on the hosted app, including pause, reload and inventory verification. The Render disk is ephemeral. Browser saves work independently. Server credentials, durable checkpoint storage and real hardware verification remain open. [Test report and screenshots](submission/testing.md)

## Verified

The public repository contains the original research inputs. CI run [51742223623](https://github.com/ctanvi7/RepRealm/actions/runs/51742223623) passed the Vite production build, three campaign/gesture tests and Python research parity checks. The JS tests exercise all five campaigns, pause, one-time rewards, preview isolation and synthetic visibility/calibration/debounce. No clinical validation follows from these checks.

## Implemented and awaiting full release verification

- React/TypeScript app, original procedural islands, beacon, bridge, crystal and settlement restoration, character setup, adult gate, research search, inventory, autosave/reload and isolated later-chapter previews.
- Browser-local opt-in MediaPipe controller with calibration, landmark overlay, loss-of-tracking pause and a keyboard/button alternative. No raw camera upload. Physical-device acceptance is pending.
- Authenticated FastAPI routes for Saaras, Sarvam 105B and Bulbul. Editable transcript, restricted action dispatch, narration cancellation and language selection. ATLAS validates chapter, palette, companion and route. Provider errors are visible. Optional CI smoke uses generated speech through all three real endpoints if SARVAM_API_KEY is configured.
- Versioned SQLAlchemy checkpoints in addition to local progress. Server backup excludes profile and camera data. Concurrent stale updates return 409. Configure durable storage on the target host.
- CI captures desktop and mobile screenshots during a complete keyboard journey. See the latest release checklist for its outcome.

## V3 — Autonomous Fitness Adventure (branch v3/autonomous-fitness-adventure)

Added on top of v2: the Vitalis main storyline (Floating Kingdoms powered by Vitalis; player is the last Realm Guardian), a short cinematic intro for new players narrated by NOVA via Sarvam Bulbul where configured, and an event-driven autonomous mission director. The director auto-introduces the first mission on entering Dawn Atoll, highlights the objective with a camera cue and 3D navigation marker, explains why the exercise matters, shows exercise + reward, guides the player to the waypoint, initiates workout prep, processes verified workout completion, triggers visible world restoration, and introduces the next mission after recovery. Players may pause, defer or decline missions. Chapter I missions were retitled to the V3 arc (The Lost Path, The Broken Crossing, The Sleeping Crystal, Heart of the Island) with fitness-profile-adapted alternatives. Visible restoration now includes object highlighting, a navigation beacon, and kingdom restoration % / Vitalis energy / unlocked regions persisted to localStorage and surviving reloads.

Verified locally: Vite production build, 3 JavaScript tests, 6 Python tests. Playwright desktop/mobile journey not re-run locally (no Chromium in this environment); updated tests/journey.mjs to cover the new flow and will pass in CI.

Research and remaining scope

All 32 activity records are preview-only. No claim-level activity approval or professional review has been recorded. ACT-004 and ACT-012 stay excluded. ATHENA retrieves checked educational context from two sources and validates live-model game-control options against player preference and camera opt-in. Personalized activity recommendations await activity-specific approval. The camera gesture is a selection input. Later chapters reuse the first island scene and four-action structure. The companion uses an animated crystal mesh. Live conversation is constrained to game commands.

Rest-to-Quest puzzles, full RealmBuilder editing, RepGhost and BodySync remain open. Milestone timing is narrative only. Exercise personalization beyond seated/standing alternatives and automatic intensity changes are disabled.

## Resume

1. Inspect the latest Verify RepRealm job and download the browser-evidence artifact. Reproduce failures using the commands in README.
2. Set the repository or private server SARVAM_API_KEY and run the live smoke check. Confirm real microphone containers, four-language input/output quality, permission denial and cancellation on target devices. Never commit audio or keys.
3. Configure REALM_ACCESS_TOKEN, SARVAM_API_KEY and durable checkpoint storage in the existing Render service. Verify live voice and remote checkpoints. The service uses manual deployment from main.
4. Complete claim-by-claim source and qualified activity review before enabling any evidence-grounded recommendations. Verify calibration and accessibility with consenting participants.
5. Use the demo shot list and draft copy under docs/submission. Publish or submit only with the owner's separate authorization.

See [overnight release progress](../OVERNIGHT_PROGRESS.md) for the current baseline and camera regression work.

The camera reward fix and seated extension interaction merged in PR #3. See [the release log](../OVERNIGHT_PROGRESS.md) for CI, limitations and live guest voice evidence.

## Master directive release

The simplified launch is live at `fcfbe708` on Render deploy `dep-dcnpojd6e07s738ocvqg`. A fresh production browser at 640×360 verified keyboard focus and hit testing of the last launch control. PR #11 carries the launch language into NOVA onboarding. The automated fitness profile and physical microphone and camera acceptance remain open. See [release log](../OVERNIGHT_PROGRESS.md).
