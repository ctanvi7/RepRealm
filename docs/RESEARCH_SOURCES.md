# Research Sources & Methodology

RepRealm's Research Library preserves the full curated dataset under `research/raw/` (32 candidate activities, 29 credible references, verified by `tests/test_research.py` for JSON/CSV parity).

## Primary Guideline Sources

- **WHO (2020)** — `SRC-001`, `SRC-002`: World Health Organization 2020 guidelines on physical activity and sedentary behaviour (Bull et al., *BJSM* 2020; ISBN 9789240015128).
- **CDC Physical Activity Basics** — `SRC-003` (Adults), `SRC-004` (Older Adults), `SRC-005` (Disability & Chronic Conditions).
- **Habit Science Basis** — Lally et al. (2010) & Singh et al. (2024) median habit formation windows (59–66 days), supporting non-punitive consistency design (missing a day does not reset progress).

## Safety & Transparency Boundaries

- RepRealm is **not a medical diagnostic tool**.
- All movement guidance uses conservative, self-paced recommendations with accessible seated alternatives.
- Players are instructed to stop immediately for pain, dizziness, chest tightness, or undue shortness of breath.
- Every Dawn Atoll mission links directly to verified source IDs (`SRC-001`, `SRC-003`, `SRC-006`) inside both the workout overlay and the Ancient Research Library.
- No citations are fabricated; unreviewed activities retain their transparent preview metadata in `research/raw/exercise_library.json`.
