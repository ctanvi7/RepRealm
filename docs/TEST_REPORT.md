# RepRealm v2 Test Report

## Automated Verification (Branch: `v2/immersive-game-overhaul`)

| Suite | Command | Result |
|---|---|---|
| JS Campaign & Motion Tests | `npm test` | **3/3 PASS** |
| Python API, Guest Rate-Limit & Research Parity Tests | `python -m unittest discover -s tests` | **6/6 PASS** |
| Frontend Production Build | `npm run build` | **PASS** (Vite 6.4.1, 2300 modules, ~7.4s) |
| Bundle Secret Scan | `Select-String dist/assets/*.js` | **PASS** (0 secrets leaked) |

## Real Browser Verification (`http://127.0.0.1:8000`, 1440×900)

Verified via live browser QA session on the built single-origin FastAPI server:
- Loading screen transitioned cleanly into the frosted-glass **Main Menu** over the live 3D floating kingdom (no website navbar or footer).
- **Enter Dawn Atoll** dismissed the menu smoothly without reloading the 3D scene and revealed the desktop HUD (`Skylark`, Level/XP, active quest card, live minimap, action bar, NOVA orb).
- **Workout Mission Modal** displayed the seated accessible alternative toggle, honest verification badge (`Timer-based self-paced`), safety warning, and verified WHO/CDC/Garber source chips.
- Completed **Step 0** (Beacon awakens → LVL 2, +40 Wind Energy), **Step 1** (manual rep tracking `0/6` → `1/6`, completed → bridge visibly reconstructed across chasm in both 3D world and minimap, +65 Earth Energy), **Step 2** (Sky Crystal attained), and **Step 3** (Dawn Beacon restored → Celebration modal with `Sky Crystal`, `Wayfarer’s Dawn Cloak`, `+85 Strength Energy`, `+260 XP`).
- Transformed sunlit **Dawn Atoll** verified after dismissing celebration (sky brightened, beacon beam active, restored bridge intact).
- **NOVA Companion** executed `"What is my current quest?"` transparently via the local command router (`SARVAM_API_KEY` absent on local test server).
- **Realm Atlas** rendered all 5 kingdoms with Dawn Atoll playable and Chapters II–V marked as planned roadmap previews.

## Polish Fixes Applied Post-QA

1. Added `src/game/apiBase.ts` and expanded default `WEB_ORIGINS` so single-origin `http://127.0.0.1:8000` has zero CORS errors.
2. Fixed Realm Atlas SVG route `viewBox="0 0 100 100"` and centered `.atlas-node` on the circular orb so golden routes pass directly through every node center.
3. Positioned `.game-toast` below the top-left player card on mobile viewports (`max-width: 760px`).
4. Added soft cloud-sea upward bounce lighting, warmer stratified sandstone cliff textures, harmonious aqua-sky horizon blending, and a more ethereal translucent beacon beam.
5. Note: Live Sarvam API round-trip test (`tests/sarvam_smoke.py`) remains pending `SARVAM_API_KEY` on the server environment.
