# Overnight release log

Base d74beaf merged PR 2. No open PRs at inspection. Main CI run 51816375299 succeeded. Three existing JavaScript tests passed locally. Local Python discovery initially lacked SQLAlchemy and the npm registry returned corrupted package responses. Production health initially returned HTTP 502.

Workout regression fix in progress. Camera selections previously advanced timers and awarded credit during rest. The workout now restricts pointer input to active rep sessions, remounts calibration after rest and records camera completion only when every required rep came from camera input. Manual completion remains available. Hardware verification and exercise-specific recognition remain pending.

PR [3](https://github.com/ctanvi7/RepRealm/pull/3) adds a side-view seated knee-extension game input to The Broken Crossing alternative. A neutral hold, confidence gate and three-frame dwell in each direction gate one event on return. Four JavaScript tests passed. Physical hardware acceptance is pending. Previous Render deploy dep-dcn9qjavcj2c73d1qn8g reports live at 114feb9. Two public health checks returned 502.

## Camera release

PR #3 merged at f8df4417. Branch check 51905183695 and main check 51905455480 passed, including the desktop/mobile journey. Locally 4 JS tests, 6 Python tests and Vite build passed. Render accepted deploy dep-dcnldqnlk1mc73cgms50. A fresh health request returned HTTP 200 with guest access and Sarvam configured. Live guest voice verification used generated English audio. Speak, listen and command each returned 200 and the interpreted tool was pause_game. No personal audio retained. Real camera, microphone and other languages still require acceptance.

## Workout narration

Work on the next release cancels in-flight coach requests and playback on stop or exit and restores ambient volume. Next test is rapid cancellation followed by replay.

## Master directive phase 1

Started at bb1a5f4 after main CI 51932097399 passed. Simplified the launch screen, added a persisted voice language selector and made the entire launch menu scroll at short viewport heights. NOVA's gameplay HUD is hidden on the launch screen. The browser journey checks keyboard focus and hit testing of the last menu action at six viewport sizes. Phase 2 begins with automatic introduction and profile onboarding.

PR #10 merged at fcfbe708. CI 51937006566 passed the desktop and mobile gameplay journey and six viewport focus and overlap checks. Local verification passed 18 JavaScript tests, 15 Python tests and Vite build. Render deployment dep-dcnpojd6e07s738ocvqg is live at that exact commit and health returned HTTP 200 with guest access enabled. Previous deployed rollback commit was bb1a5f4. Live provider CI skipped because the repository secret is absent.

Phase 2 first increment preserves the launch language choice through entry and skips the repeated in-world language picker. Automated fitness profile, spoken profile answers and consent checkpoint regression testing remain open.

PR #11 passed browser CI 51937688479 and merged as cf60135. Render deploy dep-dcnprmss728c73f3i5bg is live at that commit. Fresh production Chromium confirmed the persisted English selection and no duplicate picker. Health returned 200 with guest access and voice configured. A generated English guest round trip on the preceding launch deployment returned 200 from Bulbul, Saaras and the command endpoint and selected pause_game. Streaming latency, real microphone and camera, Indian-language verification and judging points remain unmeasured. Continue with a persisted first-run flow that waits for NOVA introduction completion or an explicit skip before opening the optional profile.

## Animated story introduction

The four manual story cards are replaced by automatic shots in the live 3D world, with localized captions and Bulbul narration when available. Pause and skip remain available. Missing audio uses the same cinematic with a caption reading interval. The browser journey checks pause, resume, automatic progression and entry into the first quest. Optional voice-guided fitness profile, cross-language acceptance and microphone and camera testing remain open.

The cinematic passed GitHub Actions run 51939051229 and merged in PR #13 at d37115f. Render accepted deployment dep-dcnq1jfb9u1s73cu73o0. The next increment opens the optional fitness profile on first entry. Saving or skipping proceeds directly to the narrated story and establishes the locally saved profile checkpoint. Spoken answers and an automatic welcome before the profile remain open.

Production Chromium verified that the animated story pauses, resumes and advances automatically. PR #14 passed run 51939430327 and merged at ebd0ae5. The replay increment keeps world and RPG saves intact, hides gameplay panels during the cinematic and requests narration even if the health probe is still warming up.

PR #15 passed run 51939864889 and merged at ca712af. Render accepted deployment dep-dcnq57ks728c73f4ds60. Before that release, a fresh hosted browser recorded four English story clips starting playback after skipping the optional profile. A standalone English Bulbul sample returned HTTP 200 in 3.08 seconds and contained 6.64 seconds of audio. This was one narration request, not conversational latency.

The welcome increment adds localized NOVA narration before the optional profile. It opens the profile automatically after audio or caption playback, with a skip button and a saved welcome checkpoint. Spoken profile answers and hardware acceptance remain open.

PR #16 passed CI run 51940516149, merged as 3651484 and is live on Render deploy dep-dcnq813tqb8s73drsbtg. Public health returned HTTP 200 with guest access and voice transport enabled. Fresh production Chromium verified automatic welcome-to-profile handoff, a cinematic without gameplay HUD or toasts, and replay preserving both save records. Rollback references are ca712af for the previous replay build and cf60135 for the pre-cinematic build. Continue with voice-guided profile answers, verified on real microphone hardware. Separate acceptance remains for shared narration priority and interruption, camera accuracy, motion demonstrations, other languages and hackathon scoring.

## Rep speech and seated tracking

PR #17 merged at fab1661. Branch CI 51942422639 and main CI 51942694195 passed, including 20 JavaScript tests, 15 Python tests, the production build and the manual-rep speech request in the browser journey. Render deploy dep-dcnqg86k1f9s739oljo0 is live. Production Chromium verified a manual Broken Crossing rep moved the tally to 1 of 6, got HTTP 200 from Bulbul and started the exact returned audio with no competing clip active. Seated knee-extension detection with the opposite leg occluded passed a synthetic landmark test. Physical camera acceptance remains open. The tally coalesces pending counts when movements arrive faster than narration.
