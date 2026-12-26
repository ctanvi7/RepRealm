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
