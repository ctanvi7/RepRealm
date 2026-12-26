# REPREALM — MASTER IMPLEMENTATION DIRECTIVE
## Autonomous Voice-Native Fitness RPG, Computer Vision, UX Overhaul and Sarvam Hackathon Optimization

Repository: https://github.com/ctanvi7/RepRealm.git

Production: https://reprealm-oe5t.onrender.com/

Event: Sarvam Year-End Hackathon 2026

The founder will be travelling from December 27–31. Complete as much reliable implementation, testing, documentation and deployment as possible before departure.

You are acting as a senior game developer, AI systems architect, computer vision engineer, conversational AI specialist, UX designer, QA engineer and release engineer.

Your objective is to transform RepRealm into an exceptionally polished, intelligent, voice-native 3D fitness adventure that can compete for the highest hackathon awards.

This is an implementation directive, not a brainstorming request.

Inspect the latest repository state, existing branches, pull requests, CI results, deployment status and implementation documentation. Continue from the latest verified code. Do not restart the project, discard working features or blindly repeat previously completed tasks.

Implement the following phases sequentially, with independently tested and deployable milestones.

# PHASE 1 — CRITICAL UI AND USABILITY FIXES

## 1. Fix the landing screen immediately

Current production issues observed by the founder:

- The landing screen cannot scroll down.
- The NOVA bar overlaps important bottom buttons.
- The bottom two buttons are inaccessible or partially hidden.
- Large headings occupy excessive screen space.
- The interface does not clearly explain what a first-time player should do.
- Important information is difficult to read from a distance.
- Too much explanatory white text is displayed.
- The experience resembles a promotional website rather than a game launch screen.

Inspect the actual CSS, viewport sizing, overflow behavior, stacking contexts, fixed positioning and responsive layout.

Fix:
- Vertical scrolling wherever content exceeds the viewport.
- Fixed HUD overlap.
- Safe-area padding.
- Dynamic viewport height.
- Responsive sizing.
- Keyboard navigation.
- Browser zoom behavior.
- Desktop, tablet and mobile layouts.

Do not solve overflow by hiding important content.

The NOVA HUD must never cover primary controls.

Test at 1366×768, 1920×1080, 1280×720 and representative mobile resolutions.

## 2. Redesign the launch experience

Replace the oversized marketing-style landing page with a cinematic game launch interface.

Use:
- Full-screen animated 3D environment.
- RepRealm logo.
- A concise welcome message.
- Language selection.
- One clearly identifiable entry action if required by browser audio policies.
- Optional settings.
- Existing player progress only when relevant.

Remove unnecessary marketing copy.

A first-time player should understand within five seconds:

“This is a fantasy adventure where my real-world exercises restore the kingdom, and NOVA guides me.”

Avoid confusing terminology before it has been explained.

Introduce concepts such as Vitalis, Guardian, Realm, elemental energy and restoration naturally through gameplay.

# PHASE 2 — FULLY AUTOMATED ONBOARDING

## 3. Implement a complete first-time player journey

The intended flow is:

Launch game
→ Select language
→ Enable audio and request microphone permission
→ NOVA automatically introduces herself
→ Fitness profile appears automatically
→ NOVA guides the player through the profile
→ Profile completion
→ Automatic transition into the 3D realm
→ Cinematic introduction
→ First mission begins automatically
→ Exercise demonstration
→ Camera permission and calibration
→ Readiness confirmation
→ Workout
→ Rewards
→ Next mission

Do not require the player to repeatedly click Next, Continue, Start Adventure, Activate NOVA, Begin Mission or Claim Reward.

Use a deterministic onboarding state machine with persistent checkpoints.

Do not use arbitrary timers to skip unfinished profile steps or consent requirements.

Returning players should resume their progress without unnecessarily repeating onboarding.

Provide an option to replay the introduction.

## 4. Language selection

Ask the player's preferred language before the main experience begins.

Support as many Indian languages as can be verified end-to-end using the available Sarvam products.

Target at least ten Indian languages if technically supported:

- Hindi
- Telugu
- Kannada
- Tamil
- Malayalam
- Marathi
- Bengali
- Gujarati
- Punjabi
- Odia

Additionally support English.

Display language names in their native scripts.

Verify each language individually across speech recognition, conversation, speech synthesis and essential UI localization.

Do not count English toward the hackathon's Indian-language points.

Do not advertise a language as supported merely because it appears in a dropdown.

Persist the selected language.

Allow natural language switching at any time.

## 5. NOVA introduction

Immediately after the initial user interaction permits audio playback, NOVA must introduce herself automatically.

Use a verified confident, natural female Sarvam Bulbul voice.

A consistent introductory script is acceptable.

Example:

“Welcome to RepRealm. I'm NOVA, your personal guardian and fitness companion. In this world, every movement you make restores a forgotten kingdom. I'll guide you through everything, so you don't need to figure it out alone. Before we begin, I'd like to understand your fitness preferences.”

Translate or localize this naturally into the player's selected language.

Do not wait for the player to activate NOVA.

Respect browser autoplay and microphone permission restrictions. If an initial click is unavoidable, combine it with language selection or the initial entry action.

## 6. Automatically present the fitness profile

Once NOVA completes her introduction, automatically open the fitness profile.

Make it short, friendly and visually clear.

Collect only information needed for appropriate exercise recommendations, such as:

- Age range.
- Current activity level.
- Fitness experience.
- Preferred exercise intensity.
- Fitness goals.
- Accessibility or movement preferences.
- Available equipment.
- Preferred session duration.

Allow players to skip optional questions.

NOVA should ask questions conversationally and populate profile fields from spoken answers.

Players should also be able to edit answers manually.

Do not require sensitive health disclosures.

Do not use camera footage to infer age, gender, medical conditions or other personal attributes.

Use research-informed exercise selection and conservative defaults.

Once the profile is completed or skipped, NOVA should acknowledge the result and automatically transition the player into the realm.

# PHASE 3 — NOVA AS A GENUINELY INTELLIGENT COMPANION

## 7. Continuous conversational availability

NOVA must be permanently available during gameplay after microphone consent.

Remove manual activation requirements.

No wake word.

No repeated microphone clicks.

No command-only interface.

The player should be able to speak naturally at any time, including during:

- Onboarding.
- Cinematic introductions.
- Exploration.
- Mission discovery.
- Exercise demonstrations.
- Camera calibration.
- Workouts.
- Reward animations.
- Chapter transitions.

NOVA must understand spontaneous questions and respond audibly.

Implement a persistent voice conversation controller using supported Sarvam capabilities.

Evaluate Sarvam Voice Agents as a potential primary conversational infrastructure if it provides the necessary real-time interaction, interruption handling and game tool integration.

If it is unsuitable or unavailable, implement the experience using Saaras, Sarvam 105B and Bulbul.

Do not invent API capabilities or model identifiers.

## 8. Natural conversational intelligence

NOVA must not simply read displayed UI text.

She should use Sarvam LLM reasoning to understand the player's request and generate an appropriate response.

Support:

- Open-ended questions.
- General conversation.
- Follow-up questions.
- Contextual explanations.
- Game-related questions.
- Fitness questions.
- Requests for easier exercises.
- Requests for demonstrations.
- Requests to repeat or slow down.
- Requests to pause or stop.
- Language switching.
- Expressions of confusion or frustration.
- Unrelated general questions within appropriate safety boundaries.

Example:

Player: “I don't understand why we're doing this.”

NOVA: “We're rebuilding the bridge using Earth Energy. Your squats generate that energy, and I'll show you how to do them comfortably.”

Player: “Can I do something easier?”

NOVA: “Absolutely. We can use a seated alternative. Would you like to try that instead?”

After confirmation, the game should automatically update the exercise and demonstration.

The player should not be instructed to find and click another button.

## 9. Give NOVA access to real game state

Provide structured, authoritative context:

- Current onboarding stage.
- Current mission.
- Player position and orientation.
- Nearby landmarks.
- Current exercise.
- Valid repetition count.
- Remaining repetitions.
- Tracking confidence.
- Observable form feedback.
- Current energy and XP.
- Restored structures.
- Available next missions.
- Player preferences.
- Conversation history.
- Recent gameplay events.

NOVA must never invent progress, rewards, unlocked content or computer vision observations.

Implement validated game tools that NOVA can call:

- Start demonstration.
- Repeat demonstration.
- Change exercise.
- Offer accessible alternatives.
- Begin workout after readiness confirmation.
- Pause.
- Resume.
- Stop.
- Highlight navigation target.
- Explain objective.
- Retrieve progress.
- Change language.
- Update preferences.
- Open relevant optional settings.

Use schema validation and deterministic state guards.

The LLM must not directly mutate arbitrary game state.

## 10. Proactive guidance

NOVA should automatically initiate relevant dialogue.

Examples:

- Welcome the player.
- Explain what to do next.
- Guide the player toward objectives.
- Explain unfamiliar game concepts.
- Introduce each exercise.
- Guide camera positioning.
- Explain why a repetition did not count.
- Encourage progress.
- Celebrate completed missions.
- Introduce the next mission.

Use actual events and game state.

Avoid repetitive narration and excessive chatter.

NOVA should remain continuously available, but speak at meaningful moments.

Provide a guidance frequency preference.

# PHASE 4 — FIX AUDIO OVERLAP AND REDUCE LATENCY

## 11. Single authoritative audio controller

Multiple voices must NEVER speak simultaneously.

Audit every existing audio source:

- Intro cinematic.
- NOVA conversational replies.
- Mission narration.
- Exercise guidance.
- Form correction.
- Achievement announcements.
- Tutorial instructions.
- Browser speech synthesis.
- Cached audio.
- Background music.

Implement a centralized speech orchestration system.

All spoken audio must pass through one controller.

Requirements:

- At most one active spoken utterance.
- Speech priority queue.
- Cancellation of outdated speech.
- Event deduplication.
- Interruption handling.
- Audio playback lifecycle management.
- Cancellation on navigation or session changes.
- No duplicate narration from React effects.
- No overlapping cinematic and conversational voices.
- No stale speech after a mission has ended.

Priority order:

1. Safety and stop requests.
2. Direct player questions.
3. Important exercise corrections.
4. Mission-critical instructions.
5. Navigation guidance.
6. Achievement announcements.
7. Optional lore and encouragement.

When the player interrupts NOVA, cancel or pause the current utterance appropriately and process the new request.

Never allow queued old responses to play after the conversation has moved on.

## 12. Prevent NOVA from hearing herself

Implement:

- Browser-supported acoustic echo cancellation.
- Noise suppression.
- Voice activity detection.
- Speech segmentation.
- End-of-turn detection.
- Playback-aware microphone handling.
- Barge-in detection.
- Self-transcription prevention.

Do not disable all listening during NOVA's speech if that prevents meaningful interruption.

Implement and test a practical barge-in strategy.

Show an honest listening, thinking or speaking indicator.

## 13. Reduce conversational latency

Audit actual bottlenecks before optimizing.

Measure:

- Speech detection delay.
- End-of-turn detection delay.
- STT latency.
- LLM time to first token.
- TTS time to first playable audio.
- End-to-end time to first audible response.
- Interruption response time.

Use supported streaming interfaces wherever available.

Consider:
- Persistent connections.
- Streaming speech recognition.
- Streaming LLM output.
- Sentence-level incremental synthesis.
- Pre-generated localized onboarding audio.
- Cached deterministic mission instructions.
- Cached short exercise feedback.
- Parallel non-dependent operations.
- Smaller structured game-state context.
- Efficient audio buffering.
- Connection warm-up.
- Cancellation of stale requests.

Target a first audible response within approximately 1–2 seconds after the player finishes speaking where achievable.

Treat this as a performance target, not a guaranteed result.

Report actual median and p95 latency.

Do not fake latency measurements.

# PHASE 5 — AUTOMATIC MISSION FLOW

## 14. Remove unnecessary mission buttons

The current Broken Crossing panel still contains excessive text, readiness buttons and instructions.

Replace large mission cards with a cinematic, minimal HUD.

When a player approaches a mission:

1. The objective title briefly appears.
2. NOVA explains the objective.
3. The character automatically demonstrates the required exercise.
4. NOVA asks whether the player is ready.
5. The player can confirm naturally by voice.
6. Camera calibration begins after permission.
7. A short countdown starts.
8. The workout begins.
9. The world responds to valid repetitions.
10. The reward appears automatically.
11. The next objective becomes active.

Do not require the player to repeatedly click buttons.

Keep a small accessible readiness control and pause/stop controls for players who cannot use voice.

Never automatically initiate physical exercise without readiness confirmation.

## 15. Simplify wording

Replace confusing language with plain, immediately understandable instructions.

Examples:

Instead of:
“Begin Vitalis Workout”

Use:
“Ready to exercise?”

Instead of:
“Generate Earth Energy through functional lower-body strengthening”

Use:
“Do six squats to rebuild the bridge.”

Instead of:
“Kingdom Restoration +25%”

Use a visual restoration progress indicator with a brief celebratory notification.

Fantasy terminology can remain, but NOVA must explain it naturally.

Prioritize clarity over elaborate wording.

# PHASE 6 — INTELLIGENT COMPUTER VISION

## 16. Fully audit the existing pose tracking implementation

Determine whether current repetition counting genuinely evaluates exercise movement and form.

Identify:
- Incorrect repetition counting.
- Random movement triggering rewards.
- Partial repetitions being counted.
- Stationary poses generating progress.
- Missing landmark confidence checks.
- Camera orientation issues.
- Inconsistent frame processing.
- Poor tracking under different lighting.
- Performance bottlenecks.
- Unsupported claims about form accuracy.

Do not merely adjust a few thresholds and claim computer vision is fixed.

## 17. Implement a robust motion-analysis engine

Use an appropriate supported pose-estimation model such as MediaPipe Pose Landmarker, or improve the existing model if it is already suitable.

Implement:

- Full-body pose landmarks.
- Landmark confidence and visibility.
- Temporal smoothing.
- Body-relative normalization.
- Joint-angle analysis.
- Exercise-specific calibration.
- Movement phase detection.
- Stable repetition state machines.
- Partial movement rejection.
- Duplicate counting prevention.
- Tracking-loss detection.
- Observable form assessment.
- Corrective feedback.
- Camera positioning assistance.

Run inference independently of the main rendering loop where practical.

Use adaptive inference frequency to preserve frame rate.

Keep camera processing on-device by default.

## 18. Exercise-specific analyzers

Implement separate movement logic for every playable exercise.

Squats:
- Detect starting position, controlled descent, calibrated depth and return.
- Assess observable torso and knee alignment when camera angle permits.
- Reject incomplete cycles.

Sit-to-stand:
- Detect seated and standing phases.
- Evaluate controlled transitions.
- Support appropriate chair-based movement.

Marching:
- Detect alternating knee raises.
- Prevent stationary or repeated false counts.

Shoulder mobility:
- Track relevant shoulder, elbow and wrist movement.
- Assess observable range and controlled completion.

Wall press:
- Evaluate observable elbow movement and torso alignment.
- Provide appropriate camera positioning instructions.

Accessible alternatives:
- Implement their own exercise-specific movement rules.
- Do not reuse unrelated exercise thresholds.

Use research-informed and configurable thresholds.

Account for individual movement ranges.

Do not claim clinical-grade form assessment or complete injury prevention.

When a form criterion cannot be reliably observed, mark it as unassessable rather than inventing a result.

## 19. Camera activation and calibration

When an exercise is introduced, automatically initiate the camera setup flow.

If camera permission has already been granted, activate the camera when appropriate.

If permission has not been granted, request it transparently.

If denied, provide manual or timer-based alternatives.

Never bypass browser permissions.

Show a positioning silhouette and guide the player through calibration.

NOVA should say:

“Move back a little so I can see your full body.”

“Perfect, you're in position. Tell me when you're ready.”

Start counting only when required landmarks are sufficiently visible.

Pause counting when tracking is lost.

Preserve progress during recovery.

Stop camera capture when it is no longer needed.

## 20. Real-time coaching

Connect the motion-analysis engine to NOVA.

NOVA should provide short, useful spoken feedback based on actual detected events.

Examples:

“Return to your starting position.”

“Try slowing down a little.”

“I can't see your knees clearly. Move slightly farther from the camera.”

“Good. That's three completed repetitions.”

“Two more to restore the bridge.”

Do not invoke an LLM for every video frame.

Use deterministic events for immediate coaching and Sarvam for contextual explanation and natural conversation.

If the player asks why a repetition was rejected, explain the actual detected reason.

If the player reports pain or dizziness, stop the workout and provide appropriate safety guidance.

# PHASE 7 — MOVING EXERCISE DEMONSTRATIONS

## 21. Show the player exactly how to exercise

Every exercise must include a visual demonstration.

Prefer a high-quality animated 3D character over a static image.

The existing character or a dedicated demonstration avatar should perform the exercise correctly.

Requirements:

- Anatomically plausible movement.
- Smooth skeletal animation.
- Appropriate starting and ending positions.
- Controlled movement speed.
- Looping demonstrations.
- Slow-motion option.
- Repeat demonstration through voice.
- Clear camera angle.
- Relevant props for chair-based or wall-based exercises.

Do not substitute generic bouncing animations for exercise demonstrations.

If a reliable 3D animation cannot be implemented for a specific exercise, use a properly licensed instructional animation or visual reference as a temporary fallback.

Document asset sources and licenses.

NOVA should explain the movement while the character demonstrates.

## 22. Workout screen design

During exercise, display:

- Large exercise name.
- Large repetition counter.
- Animated demonstration.
- Small camera preview.
- Clear tracking status.
- One concise form correction when needed.
- Minimal pause and stop controls.

Do not display paragraphs of white text.

Design the interface to be readable from approximately 1–3 metres away, subject to screen size.

Use:
- Large, high-contrast typography.
- Short phrases.
- Solid or sufficiently opaque backgrounds.
- Large numeric counters.
- Icons accompanied by text.
- Clear visual hierarchy.
- Consistent placement.
- Accessible contrast.

Avoid placing important text directly over bright or visually busy 3D scenery.

Use scalable typography and test the actual interface at different viewport sizes.

# PHASE 8 — MAKE EXERCISE TRANSFORM THE WORLD

## 23. Progressive restoration

Each valid repetition should visibly affect the world.

For the Broken Crossing:
- Generate Earth Energy.
- Show magical particles travelling toward the bridge.
- Restore bridge segments progressively.
- Add satisfying sound and visual effects.
- Complete the bridge on the final valid repetition.
- Enable traversal only when the authoritative restoration state allows it.

Apply equivalent mechanics to the other missions.

The player must feel that their real-world movement is directly changing the fantasy environment.

Preserve all existing reward attribution protections.

Never grant camera-verified rewards for unrelated background movement.

Manual and timer-based alternatives should remain honestly labelled.

## 24. Automatic rewards and transitions

After completing an exercise:

- Display a large, brief reward animation.
- Show earned XP and energy.
- Celebrate the achievement.
- Trigger the environmental transformation.
- NOVA acknowledges the accomplishment.
- Automatically dismiss the reward notification.
- Introduce the next objective.

Do not require a Claim Reward button.

Do not require a Next Mission button.

Provide sufficient time to recover between exercises.

Do not automatically start another physical workout without readiness confirmation.

# PHASE 9 — MAXIMIZE MEANINGFUL SARVAM PRODUCT INTEGRATION

The hackathon scoring screenshot states:

- First three genuinely used Sarvam products: 10 points each.
- Additional genuinely used products: 5 points each.
- Indian languages: 2 points each, up to 10 languages.
- Leaderboard contribution: 10% of final score.
- Remaining evaluation: judges' review.

Therefore, integrate additional products only where they provide genuine user-facing value.

Do not make meaningless API calls to inflate points.

## 25. Core Sarvam products

### Sarvam 105B

Use for:
- NOVA conversational intelligence.
- Contextual reasoning.
- Structured game tool calling.
- Adaptive coaching.
- Natural dialogue.
- Exercise explanations.

### Saaras

Use for:
- Continuous multilingual speech recognition.
- Player questions.
- Natural spoken commands.
- Conversational interaction.

### Bulbul

Use for:
- NOVA's confident female voice.
- Multilingual narration.
- Spoken coaching.
- Conversational replies.
- Achievement announcements.

These products must remain central to the application.

## 26. Additional high-value integrations

### Sarvam Prism

Evaluate and implement where supported.

Potential genuine features:

- Resolve ambiguous spoken requests.
- Select appropriate exercise alternatives from validated options.
- Decide which guidance category is relevant.
- Determine whether clarification is required.
- Rank safe, predefined next actions.

Do not use probabilistic LLM decisions as a substitute for deterministic safety checks or computer vision validation.

### Mayura / Sarvam Translate

Use for:
- Localized mission content.
- Fitness instructions.
- Game terminology.
- Accessible explanations.
- Dynamic multilingual subtitles.
- Language switching.

Implement a translation cache and consistent game terminology glossary.

### Sarvam Voice Agents

Evaluate whether this product can improve:
- Persistent conversation.
- Natural turn-taking.
- Interruption handling.
- Voice session management.
- Lower latency.
- Game-aware tool calling.

If suitable, integrate it into the actual NOVA experience.

Verify whether using Voice Agents and its underlying speech products independently qualifies for separate product points.

### Token Factory

Evaluate as an optional specialized reasoning or planning component.

Potential use:
- Personalized fitness progression planning.
- Long-term exercise scheduling.
- Structured mission recommendations.

Only integrate if it provides measurable value beyond the existing Sarvam 105B implementation.

### Document AI

Potential useful feature:
- Extract exercise recommendations and structured evidence from legally accessible research documents.
- Populate the existing research library.
- Provide NOVA with grounded exercise explanations.

Validate extracted information before using it.

Do not add an unused document parser solely for points.

### Dictate

Potential feature:
- Optional post-workout spoken reflection.
- Convert the player's experience into a clean fitness journal entry.
- Allow NOVA to use relevant preferences in later sessions.

Implement only if it works reliably and improves the user experience.

### Content Studio

Evaluate for:
- Localized cinematic narration.
- Multilingual game trailers.
- Professionally produced onboarding content.

Verify whether generated content alone qualifies as a product integration under hackathon rules.

Do not clone anyone's voice without appropriate authorization.

### Cowork

Evaluate only if there is a meaningful, supported agent workflow that improves the actual product, such as maintaining an evidence-grounded fitness knowledge library.

Do not force integration if access, functionality or eligibility is uncertain.

## 27. Product verification

For every claimed Sarvam product, document:

- Exact product name.
- User-facing feature.
- API or supported integration method.
- Relevant repository files.
- Live execution evidence.
- Test results.
- Failure handling.
- Whether hackathon eligibility has been verified.

Never claim an integration is complete based solely on environment variables, placeholder code, mocked responses or README mentions.

Prioritize 5–7 strong, working integrations over 11 superficial integrations.

Verify official product documentation, availability, account access, quotas and hackathon rules before implementation.

# PHASE 10 — LONG-TERM FITNESS VALUE

## 28. Personal progression

Preserve and improve the long-term adventure structure:

- Chapter I: initial adventure.
- Month 1 progression.
- Month 3 progression.
- Month 6 progression.
- Month 9 progression.
- Month 12 progression.

Use the existing roadmap and chapter architecture.

Where time permits, implement genuinely playable additional content rather than placeholder chapter cards.

NOVA should explain how the player's fitness consistency connects to world progression.

Provide:
- Sustainable exercise schedules.
- Rest days.
- Gradual progression.
- Accessible alternatives.
- Consistency rewards.
- Fitness journal.
- Saved adventure progress.

Do not encourage excessive exercise or reward unsafe workout frequency.

Clearly distinguish fully playable chapters from future roadmap content.

# PHASE 11 — PERFORMANCE AND VISUAL QUALITY

## 29. Make the game feel like a real fantasy RPG

Improve:
- Environmental lighting.
- Terrain and vegetation.
- Character animations.
- Cinematic camera movement.
- Magical particle effects.
- Atmospheric depth.
- Sound design.
- Mission discovery.
- World restoration.
- Companion animations.
- Reward celebrations.
- HUD transitions.

Use an original fantasy visual identity inspired by high-quality open-world RPGs.

Do not copy copyrighted characters or assets.

Maintain performance on ordinary laptops and mobile devices.

Do not sacrifice stable gameplay for expensive visual effects.

## 30. Performance engineering

Audit:
- WebGL frame rate.
- GPU memory usage.
- Main-thread blocking.
- Pose inference time.
- Audio processing.
- Network requests.
- Asset loading.
- React re-renders.
- Render service cold starts.

Implement:
- Adaptive graphics quality.
- Lazy asset loading.
- Efficient instancing.
- Appropriate texture compression.
- Model caching.
- Worker-based processing where practical.
- Independent audio and vision pipelines.
- Resource cleanup.

Measure actual performance.

Target smooth gameplay on ordinary hardware, with graceful quality reduction when necessary.

# PHASE 12 — MANDATORY END-TO-END TESTING

## 31. Fresh guest journey

Test in a genuinely fresh browser session.

The following must work:

1. Open production URL.
2. Select language.
3. Hear NOVA introduce herself.
4. Complete fitness profile through speech or accessible controls.
5. Automatically enter the realm.
6. Hear the cinematic introduction.
7. Receive the first mission automatically.
8. See the exercise demonstration.
9. Confirm readiness verbally.
10. Enable and calibrate camera.
11. Perform valid exercise movements.
12. Receive accurate observable form feedback.
13. See repetitions counted.
14. See progressive world restoration.
15. Receive automatic rewards.
16. Move to the next mission.
17. Ask NOVA spontaneous questions at any stage.
18. Complete all four Chapter I missions.

The entire journey should require minimal interface interaction after initial permissions.

## 32. Voice testing

Test:
- Female voice consistency.
- Simultaneous audio prevention.
- Natural interruptions.
- Continuous conversational availability.
- Unexpected questions.
- Follow-up questions.
- Language switching.
- Microphone mute.
- Echo cancellation.
- Permission denial.
- Network interruption.
- Sarvam provider failure.
- Response latency.

Verify actual audible replies, not just successful API responses.

## 33. Computer vision testing

Use automated synthetic landmark sequences and real-camera validation where available.

Test:
- Correct repetitions.
- Partial repetitions.
- Stationary poses.
- Random movement.
- Incorrect movement phases.
- Occluded joints.
- Low tracking confidence.
- Tracking loss and recovery.
- Different camera distances.
- Appropriate front and side camera angles.
- Accessible exercise alternatives.
- Duplicate reward prevention.

Report observed results.

Do not claim real-camera accuracy based only on synthetic tests.

If physical camera testing is unavailable in the agent environment, create a guided manual test mode and mark those tests pending.

## 34. UI testing

Verify:
- All buttons are accessible.
- No NOVA HUD overlap.
- Landing screen scrolls correctly.
- Text remains readable.
- No clipped panels.
- Mobile controls work.
- Camera preview does not cover instructions.
- Reward notifications dismiss automatically.
- Pause and stop remain accessible.
- Browser refresh restores appropriate state.

Capture screenshots and browser test evidence.

## 35. Multilingual testing

Test each claimed Indian language individually.

Verify:
- Speech recognition.
- Natural conversational response.
- Female speech synthesis.
- Mission guidance.
- Exercise instructions.
- Important UI localization.
- Language switching.

Create a language support matrix.

Only count verified working languages toward the hackathon score.

# PHASE 13 — HACKATHON SCORING AND SUBMISSION

## 36. Maintain a scoring tracker

Based on the supplied hackathon scoring screenshot, track:

- Shipped stage: 50 points.
- First three Sarvam products: 30 points total.
- Additional Sarvam products: 5 points each.
- Build streak: 5 points per eligible day.
- Five-day streak bonus: 15 points.
- Project score: up to 50 points.
- Indian languages: up to 20 points.
- Public live link: 10 points.
- Demo video: 10 points.
- Clear README setup steps: 5 additional points.
- Social sharing: 4 points per qualifying post, up to five posts per day.
- Product feedback: 10 points.

Verify the official current rules, dates, qualifying activities and eligibility.

Do not fabricate submissions, social posts, commit activity or awarded points.

Do not backdate commits or create meaningless activity.

Prepare authentic development updates and evidence for the founder to review.

## 37. Optimize for the five project evaluation criteria

### Does it work? — 10/10 target

Complete a reliable end-to-end guest journey.

### Sarvam depth — 10/10 target

Make Sarvam central to the actual intelligence, conversation, coaching and multilingual experience.

### Usefulness — 10/10 target

Address sustainable fitness consistency, exercise accessibility and understandable coaching.

### Originality — 10/10 target

Demonstrate real-world physical activity transforming a persistent fantasy world through an intelligent multilingual companion.

### Polish — 10/10 target

Deliver excellent onboarding, readable interfaces, natural speech, responsive controls, smooth animations, clear documentation and a compelling demo.

These are target scores, not guaranteed judging outcomes.

## 38. Documentation and demo preparation

Update:

- README.
- Architecture documentation.
- Sarvam integration documentation.
- Computer vision methodology.
- Supported language matrix.
- Research sources.
- Test report.
- Performance measurements.
- Asset licenses.
- Known limitations.
- Demo script.
- Submission checklist.
- Travel handover.

Prepare a concise demo storyboard showing:

1. Language selection.
2. NOVA's introduction.
3. Automatic fitness profile.
4. Entry into the 3D world.
5. Natural conversation.
6. Animated exercise demonstration.
7. Computer vision form assessment.
8. Valid repetition counting.
9. Progressive world restoration.
10. Automatic reward and next mission.
11. Live language switching.

If demo recording is supported, record the actual working application.

Do not fabricate gameplay footage or imply that mockups are implemented features.

# PHASE 14 — AUTONOMOUS IMPLEMENTATION AND RELEASE PROTOCOL

Work through the phases in this priority order:

P0 — Critical:
- Landing screen scrolling.
- NOVA HUD overlap.
- Readable UI.
- Audio overlap prevention.
- Automatic onboarding.
- Natural conversation.
- Reliable camera tracking.
- Animated exercise demonstrations.
- Automatic mission and reward transitions.

P1 — High:
- Reduced conversational latency.
- Verified Indian-language expansion.
- Meaningful additional Sarvam products.
- Improved visual effects.
- Full Chapter I regression testing.

P2 — Expansion:
- Additional playable chapters.
- Long-term progression.
- Optional fitness journal.
- Further meaningful Sarvam integrations.

Do not spend excessive time on lower-priority features while the core journey remains broken.

For each independently deployable milestone:

1. Inspect existing implementation.
2. Implement the improvement.
3. Run relevant automated tests.
4. Run regression tests.
5. Build the production frontend.
6. Commit meaningful changes.
7. Push a dedicated branch.
8. Open a pull request.
9. Wait for required CI checks.
10. Fix failures without weakening tests.
11. Merge only after required checks pass.
12. Deploy to Render.
13. Verify the exact deployed commit.
14. Perform production smoke tests.
15. Update the implementation handover.

Preserve a known-good rollback commit.

Never deploy knowingly broken code.

Do not expose API credentials.

Do not make unapproved paid purchases or exceed configured service budgets.

If blocked by missing permissions, credentials, quotas or unsupported APIs, document the blocker and continue with independent tasks.

Do not repeatedly request founder approval for routine implementation decisions already authorized by this directive.

Do not claim background work will continue after the execution environment stops.

Maintain an implementation progress file in the repository so another coding agent can resume without repeating discovery.

# FINAL REPORT

Provide:

- Completed phases.
- Remaining phases.
- Actual production status.
- Latest commit SHA.
- Pull request links.
- Deployment URL.
- Verified Sarvam products.
- Verified Indian languages.
- Actual conversational latency.
- Computer vision validation results.
- Gameplay performance.
- UI testing results.
- Known limitations.
- Estimated hackathon points with supporting evidence.
- Remaining submission tasks.
- Travel handover instructions.

Do not mark anything complete without supporting implementation and test evidence.

The final goal is a polished, voice-native, multilingual fantasy fitness RPG in which NOVA leads the entire adventure, understands natural conversation, coaches real physical movement and automatically transforms the world as the player progresses.

Begin implementation immediately. Do not return only a plan.

## Follow-up clarification — all eleven Sarvam products

Evaluate all eleven products, aiming for meaningful, independently verifiable integrations without compromising the core experience. In addition to 105B, Saaras, Bulbul, Prism, Translate, Voice Agents, Document AI and Dictate, evaluate Token Factory as a long-term fitness strategist, Content Studio for actual localized in-game cutscenes and story recaps, and Cowork for a human-reviewed research and knowledge-library maintenance workflow. Potential product points for eleven qualifying integrations are 70, plus up to 20 for ten eligible Indian languages, subject to verified official rules. Never claim unverified points or unsupported integrations. Prioritize core voice and gameplay first; document blockers and use validated, safe defaults.
