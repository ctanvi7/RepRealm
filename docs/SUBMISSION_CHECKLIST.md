# RepRealm Hackathon Submission Checklist

## Product & Technical Readiness
- [x] Full-screen persistent 3D fantasy RPG (website navbar/footer removed)
- [x] Cinematic loading screen with real progress & tips
- [x] Translucent frosted-glass main menu over live 3D floating kingdom
- [x] Seamless camera transition into third-person gameplay
- [x] Articulated explorer character with procedural animations & physics
- [x] Dynamic bridge reconstruction & dramatic Dawn Atoll restoration
- [x] Honest exercise verification badges & seated accessible alternatives
- [x] One-time reward issuance (duplicate reward prevention)
- [x] Public guest access without manual token entry
- [x] Rate-limited `/guest/voice/*` backend endpoints keeping secrets server-side
- [x] No secrets present in frontend production bundles
- [x] Procedural Web Audio music, ambience, SFX & voice ducking
- [x] Graphics presets (Low / Medium / High), mobile touch controls, Reduced Motion
- [x] Realm Atlas, Inventory, Achievements, Fitness Profile, Research Library (32 activities, 29 sources)
- [x] All automated tests & production build passing

## Live Sarvam Verification & External Steps (Owner Action Required)
- [ ] Configure `SARVAM_API_KEY` on the Render production service environment variables (never commit to git)
- [ ] Run `tests/sarvam_smoke.py` with the real key and verify `artifacts/live-sarvam.json`
- [ ] Verify live microphone transcription & Hindi/Telugu/Kannada narration on real hardware
- [ ] Record 90–120 second demo video following `docs/DEMO_SCRIPT.md`
- [ ] Submit final entry on the official Sarvam Year-End Hackathon page before the deadline
