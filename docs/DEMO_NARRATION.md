# RepRealm Demo Narration Script (90–120 seconds)

Branch: `v6/road-to-90`
Track: Hit the Gym — Sarvam Year-End Hackathon 2026

## Speaker notes
- All demonstrated features are implemented in the `v6/road-to-90` branch.
- Live Sarvam voice requires `SARVAM_API_KEY`; if unavailable during the demo, fall back to the local command router and narrate that live voice is configured on the submitted deployment.
- Do NOT fabricate camera accuracy, reps, rewards, or AI responses. Label honestly.

---

## 0:00–0:10 — The problem
**Narrator:** "Most fitness apps feel like chores. You log a workout, get a number, and quit after two weeks. RepRealm makes your real-world movement the magical power that restores a fantasy kingdom."

**(Visual: full-screen 3D Dawn Atoll — floating islands, misty twilight, dormant beacon, shattered bridge.)**

---

## 0:10–0:25 — Enter the world
**Narrator:** "No login, no token. Just start. NOVA, your multilingual companion, welcomes you to Dawn Atoll — the last floating kingdom — and introduces Vitalis, the energy that binds the realms."

**(Visual: Launch screen → Start Adventure → menu fades into third-person gameplay, zero reload. Minimap, quest tracker, energy pips visible.)**

---

## 0:25–0:45 — Real camera-tracked exercise
**Narrator:** "Your first quest: awaken the dormant beacon. You march in place — or choose the seated alternative if you prefer. The camera tracks you on-device, privately."

**(Visual: Player performs marching/squats. Confidence pill shows tracking %. Reps counted with cooldown. Bridge slabs rise and golden rails lock into place as the player completes reps.)**

**On-screen label:** "Local pose pointer — not clinical tracking."

---

## 0:45–0:65 — The world transforms
**Narrator:** "Every rep generates energy. The bridge rebuilds. The sky crystal recharges. Dawn Atoll shifts from misty twilight to radiant dawn — lanterns ignite, flora blooms, a beacon beam pierces the clouds."

**(Visual: Dramatic world restoration VFX + audio. Celebration overlay: XP, energy, restoration %, rewards.)**

---

## 0:65–0:85 — Genuine adaptation (V6 director)
**Narrator:** "Here's the difference. The player says: 'I'm getting tired.' NOVA acknowledges, offers a rest or gentler alternative — and preserves all mission progress. 'My knee hurts?' NOVA pauses, never diagnoses, offers a safe exit. 'Continue in Telugu?' Language switches mid-mission without resetting anything."

**(Visual: NOVA panel open. Player types/speaks each phrase. Director returns a validated action; the engine executes it. NOVA replies in the chosen language.)**

**On-screen label:** "LLM proposes; engine authorises. No fabricated reps or rewards."

---

## 0:85–1:05 — Return tomorrow
**Narrator:** "Daily Restoration: a fresh, 3–5 minute session each day, adapted to your energy and experience, with streaks and collectibles. A reason to come back — not a dashboard, an adventure."

**(Visual: Daily quest overlay with date-seeded objective, streak counter, restoration reward.)**

---

## 1:05–1:20 — Sarvam at the center
**Narrator:** "Three Sarvam products power NOVA: Saaras speech-to-text, Sarvam 105B for structured, validated game actions, and Bulbul text-to-speech. All keys stay server-side. Public guest access is rate-limited and free."

**(Visual: Architecture diagram: mic → Saaras → 105B → Adaptive Director → engine → Bulbul → NOVA. Separate on-device MediaPipe pipeline.)**

---

## 1:20–close — The ask
**Narrator:** "RepRealm: movement as magic. Playable Chapter I, honest labeling, adaptive AI, and a reason to return. https://reprealm-oe5t.onrender.com/ — github.com/ctanvi7/RepRealm"

**(Visual: Live deployment URL + repository QR/link. Fade to logo.)**

---

## Timing check
- Sections 1–6 total ≈ 80 seconds; buffer 10–40 seconds for pacing, audience reaction, or a live-language switch demo.
