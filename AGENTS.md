# KanjiCraft — AI Agent Guidelines

Before creating or editing any lesson, example sentence, or quiz in this repository:

1. **Read the curriculum trackers first:**
   - `TAUGHT_KANJI.md` — exact list of kanji taught up to each lesson (plus removed/deferred kanji).
   - `TAUGHT_VOCABULARY.md` — exact list of vocabulary taught up to each lesson (plus removed words).
   - `QUIZ_DESIGN.md` — permanent rules for quiz syllabus scope, MCQ formats, and optional romaji toggles.
2. **Respect what the learner knows:**
   - Do **not** use any kanji in a lesson unless it is listed in `TAUGHT_KANJI.md` at or before that lesson's sequence number.
   - Quizzes for Lesson N may **only** test kanji and vocabulary taught up to Lesson N (never later lessons or removed items).
   - Writing practice is **only** for single characters or 2-character syllables — never whole words.
3. **Keep trackers in sync:**
   - Whenever you add, move, or remove a kanji or vocabulary item in any HTML page, immediately update `TAUGHT_KANJI.md` and/or `TAUGHT_VOCABULARY.md` (including the cumulative Lesson Sequence table and the Removed table if something is dropped).
