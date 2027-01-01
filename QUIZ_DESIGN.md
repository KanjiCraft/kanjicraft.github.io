# KanjiCraft — Quiz Design Guidelines

This document records the permanent rules for designing quizzes in **KanjiCraft**.

## 1. Syllabus Rule (Incremental Scope)

- Every quiz covers **only** the portion of the website learned **after the previous quiz, up to this quiz**.
  - **Quiz 1 (`quiz-1.html`):** Lessons 1–6 (Hiragana, Katakana, Dakuten, Handakuten, Yoon, Sokuon, Basic N5 Vocabulary — Lesson 1, N5 Kanji — Part 1, N5 Kanji-Related Vocabulary — Part 1, Numbers 1 to 10).
  - **Future Quiz 2:** Will start from Lesson 7 (everything after Quiz 1) up to Quiz 2.
- Always check `TAUGHT_KANJI.md` and `TAUGHT_VOCABULARY.md` before building a quiz. **Never** include removed/deferred items (such as `四`–`十` from Numbers 1 to 10).

## 2. Test Structure

- **All questions are Multiple Choice (MCQ)** with 4 options.
- **Randomized selection:** Each quiz session randomly samples from the full syllabus pool (mixing all categories: kana, sounds, kanji, numbers, and vocabulary).
- **User-selectable test size:** Learners can choose how many questions to take (e.g., `10`, `20`, `30`, `50` questions).
- **Slideshow flow:** Show one question at a time with progress tracking, live score, instant right/wrong feedback, audio playback, and a final score summary (with category breakdown and missed-question review).

## 3. Question Formats by Category

| Category | Prompt Shown | Options (MCQ) | Romaji Toggle? |
|----------|--------------|---------------|----------------|
| **Kana** (Hiragana, Katakana, Dakuten, Handakuten, Yoon) | Japanese character / syllable | 4 **romaji** choices | **No** (never show romaji before answering) |
| **Sokuon** | Kana-only word with small `っ` / `ッ` | 4 **romaji** choices (testing double consonant reading) | **No** (never show romaji before answering) |
| **Kanji** | English meaning (e.g., *"Which of the following kanji means **person**?"*) | 4 **kanji** choices (from taught kanji only) | **No** |
| **Vocabulary & Numbers** | Japanese word (shown in **kanji form** if taught in that form, otherwise kana) | 4 **English meaning** choices | **Yes** — optional *"Show Romaji"* button, **hidden by default**, resets each question |

## 4. Technical Reuse

- Use the shared `quiz-engine.js` script so every future quiz page only needs to define its own syllabus metadata and question bank.
- Always update this file's quiz list (and `AGENTS.md` if needed) when adding a new quiz.
