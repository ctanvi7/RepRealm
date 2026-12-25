# Asset Licenses & Attribution Manifest

RepRealm v2 is engineered to require **zero copyrighted, proprietary, or hotlinked external 3D/audio assets**.

## Original / Procedural Assets (MIT / Project-Owned)

| Asset Category | Implementation | License / Origin |
|---|---|---|
| 3D Floating Islands, Ruins, Bridge, Beacon, Crystals | Procedural Three.js geometry in `src/scene/WorldScene.tsx` | Original to RepRealm |
| Stylized Explorer Character & NOVA Companion | Articulated procedural Three.js rigs in `src/scene/Adventurer.tsx` | Original to RepRealm |
| Surface Textures (grass, cliff rock, carved stone, wood, waterfall, glow) | Procedural HTML5 Canvas generators in `src/scene/textures.ts` | Original to RepRealm |
| Sky Dome & Atmospheric Fog Shaders | Custom GLSL shaders in `src/scene/WorldScene.tsx` | Original to RepRealm |
| Background Music, Wind Ambience & Game SFX | Procedural Web Audio API synthesizer in `src/game/audio.ts` | Original to RepRealm |
| RepRealm Logo Crest & SVG Graphics | Inline SVG in `src/components/LoadingScreen.tsx` & `MainMenu.tsx` | Original to RepRealm |

## Open-Source Libraries & Fonts

| Package | License | Purpose |
|---|---|---|
| `three`, `@react-three/fiber`, `@react-three/drei` | MIT | WebGL 3D rendering engine |
| `react`, `react-dom`, `zustand` | MIT | UI and state management |
| `lucide-react` | ISC | Game-native vector iconography |
| `@mediapipe/tasks-vision` | Apache-2.0 | Optional local pose-pointer input |
| `Cinzel`, `Plus Jakarta Sans` (Google Fonts with system fallbacks) | SIL OFL 1.1 | Display and UI typography |
| `fastapi`, `uvicorn`, `httpx`, `pydantic`, `sqlalchemy` | MIT / BSD | Backend API & persistence |
