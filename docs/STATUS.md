# RepRealm handoff

## Verified

The public repository contains the original research inputs. CI run [51742223623](https://github.com/ctanvi7/RepRealm/actions/runs/51742223623) passed the Vite production build, three campaign/gesture tests and Python research parity checks. The JS tests exercise all five campaigns, pause, one-time rewards, preview isolation and synthetic visibility/calibration/debounce. No clinical validation follows from these checks.

## Implemented and awaiting full release verification

- React/TypeScript app, original procedural islands, beacon, bridge, crystal and settlement restoration, character setup, adult gate, research search, inventory, autosave/reload and isolated later-chapter previews.
- Browser-local opt-in MediaPipe controller with calibration, landmark overlay, loss-of-tracking pause and a keyboard/button alternative. No raw camera upload. Physical-device acceptance is pending.
- Authenticated FastAPI routes for Saaras, Sarvam 105B and Bulbul. Editable transcript, restricted action dispatch, narration cancellation and language selection. ATLAS validates chapter, palette, companion and route. Provider errors are visible. Optional CI smoke uses generated speech through all three real endpoints if SARVAM_API_KEY is configured.
- Versioned SQLAlchemy checkpoints in addition to local progress. Server backup excludes profile and camera data. Concurrent stale updates return 409. Configure durable storage on the target host.
- CI captures desktop and mobile screenshots during a complete keyboard journey. See the latest release checklist for its outcome.

## Research and remaining scope

All 32 activity records are preview-only. No claim-level activity approval or professional review has been recorded. ACT-004 and ACT-012 stay excluded. ATHENA currently exposes a cited catalogue and closed eligibility gate; personalized LLM recommendations await approved material. The camera gesture is a selection input. Later chapters reuse the first island scene and four-action structure. The companion uses an animated crystal mesh. Live conversation is constrained to game commands.

Rest-to-Quest puzzles, full RealmBuilder editing, RepGhost and BodySync remain open. Milestone timing is narrative only. Local profile preferences are recorded; exercise personalization and automatic intensity changes are disabled.

## Resume

1. Inspect the latest Verify RepRealm job and download the browser-evidence artifact. Reproduce failures using the commands in README.
2. Set the repository or private server SARVAM_API_KEY and run the live smoke check. Confirm real microphone containers, four-language input/output quality, permission denial and cancellation on target devices. Never commit audio or keys.
3. Connect a deployment workspace, configure the game access token and durable storage, run the single-origin Docker image, and verify /api/health, a save/reload and the voice loop at the actual HTTPS URL.
4. Complete claim-by-claim source and qualified activity review before enabling any evidence-grounded recommendations. Verify calibration and accessibility with consenting participants.
5. Use the demo shot list and draft copy under docs/submission. Publish or submit only with the owner's separate authorization.
