# Taught Kanji Tracker

> **AI Agent Rule:** Always read this file (and `TAUGHT_VOCABULARY.md`) before creating or editing any lesson, example sentence, or quiz. **Never** use a kanji in a lesson unless it was introduced in that lesson or an earlier one in the **Lesson Sequence** below.

## Lesson Sequence & Cumulative Known Kanji

| # | Lesson | File | New Kanji | Cumulative Known Kanji | Total |
|---|--------|------|-----------|------------------------|-------|
| 1 | Hiragana & Katakana | `hiragana.html`, `katakana.html` | *(none)* | *(none)* | 0 |
| 2 | Dakuten, Handakuten, Yoon, Sokuon | `dakuten.html`, `handakuten.html`, `yoon.html`, `sokuon.html` | *(none)* | *(none)* | 0 |
| 3 | Basic N5 Vocabulary — Lesson 1 | `n5-basic-vocab.html` | *(none — kana only)* | *(none)* | 0 |
| 4 | N5 Kanji — Part 1 | `n5-kanji-1.html` | 一, 二, 三, 人, 日 | 一, 二, 三, 人, 日 | 5 |
| 5 | N5 Kanji-Related Vocabulary — Part 1 | `n5-vocab-1.html` | *(none — uses Lesson 4)* | 一, 二, 三, 人, 日 | 5 |
| 6 | Numbers 1 to 10 | `numbers-1-10.html` | *(none — kana only)* | 一, 二, 三, 人, 日 | 5 |

## Currently Taught Kanji (5 total)

| Kanji | Meaning | Introduced In (Lesson #) | File | Status |
|-------|---------|--------------------------|------|--------|
| 一 | one | Lesson 4: N5 Kanji — Part 1 | `n5-kanji-1.html` | Taught |
| 二 | two | Lesson 4: N5 Kanji — Part 1 | `n5-kanji-1.html` | Taught |
| 三 | three | Lesson 4: N5 Kanji — Part 1 | `n5-kanji-1.html` | Taught |
| 人 | person | Lesson 4: N5 Kanji — Part 1 | `n5-kanji-1.html` | Taught |
| 日 | day / sun | Lesson 4: N5 Kanji — Part 1 | `n5-kanji-1.html` | Taught |

## Removed / Deferred Kanji (7 total)

| Kanji | Meaning | Previously In | Removed On | Reason / Note |
|-------|---------|---------------|------------|---------------|
| 四 | four | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 五 | five | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 六 | six | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 七 | seven | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 八 | eight | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 九 | nine | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |
| 十 | ten | Lesson 6: `numbers-1-10.html` | 2027-01-01 | Numbers 1 to 10 was made kanji-free. Do not use until reintroduced. |

## Notes

- Stroke path data for `四`–`十` stays cached in `stroke-data.js` so it is ready if reintroduced later, but they count as **not known** until moved back into **Currently Taught Kanji**.
- When adding, modifying, or removing a kanji in any lesson, update both the **Lesson Sequence** table and the **Currently Taught / Removed** tables in this file.
