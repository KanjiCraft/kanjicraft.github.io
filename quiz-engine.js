// Reusable MCQ Slideshow Quiz Engine for KanjiCraft
// Follows QUIZ_DESIGN.md:
// - Kana & Sokuon questions: show kana/word, choose romaji, NO romaji toggle.
// - Kanji questions: show English meaning, choose kanji (from taught kanji only).
// - Vocabulary & Numbers: show word (kanji form if taught), optional Show Romaji toggle, choose meaning.
(function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function speak(text) {
    if (!text || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ja-JP";
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }

  function pickUniqueOptions(pool, correctValue, getValue, count) {
    const seen = new Set([correctValue]);
    const options = [correctValue];
    const shuffled = shuffle(pool);
    for (const item of shuffled) {
      const val = getValue(item);
      if (!seen.has(val)) {
        seen.add(val);
        options.push(val);
      }
      if (options.length >= count) break;
    }
    return shuffle(options);
  }

  function buildQuestionBank(config) {
    const bank = [];

    // 1. Kana categories (Hiragana, Katakana, Dakuten, Handakuten, Yoon, Sokuon)
    (config.kanaGroups || []).forEach((group) => {
      const items = group.items || [];
      items.forEach((item) => {
        bank.push({
          type: "kana",
          category: group.category,
          display: item.kana,
          say: item.say || item.kana,
          instruction:
            group.instruction || "What is the romaji reading for this character?",
          correct: item.romaji,
          options: pickUniqueOptions(items, item.romaji, (x) => x.romaji, 4),
          allowRomajiToggle: false,
          explain: `${item.kana} = ${item.romaji}`,
        });
      });
    });

    // 2. Kanji meaning -> choose kanji, AND optional Kanji reading -> choose romaji
    const kanjiItems = config.kanji || [];
    kanjiItems.forEach((item) => {
      bank.push({
        type: "kanji",
        category: "Kanji",
        display: item.meaning,
        say: item.say || item.kanji,
        instruction: "Which of the following kanji has this meaning?",
        correct: item.kanji,
        options: pickUniqueOptions(kanjiItems, item.kanji, (x) => x.kanji, 4),
        allowRomajiToggle: false,
        explain: `${item.kanji} means "${item.meaning}" (${item.reading})`,
      });
      if (item.reading) {
        bank.push({
          type: "kanji-reading",
          category: "Kanji",
          display: item.kanji,
          say: item.say || item.kanji,
          instruction: "Which reading (romaji) matches this kanji?",
          correct: item.reading,
          options: pickUniqueOptions(
            kanjiItems,
            item.reading,
            (x) => x.reading,
            4
          ),
          allowRomajiToggle: false,
          explain: `${item.kanji} (${item.meaning}) = ${item.reading}`,
        });
      }
    });

    // 2b. Concept MCQs (e.g., Sokuon rules — never ask romaji of whole words)
    (config.concepts || []).forEach((item) => {
      bank.push({
        type: "concept",
        category: item.category || "Sound Rules",
        display: item.display,
        say: item.say || "",
        instruction: item.instruction,
        correct: item.correct,
        options: shuffle(item.options),
        allowRomajiToggle: false,
        explain: item.explain || `${item.correct}`,
      });
    });

    // 3. Vocabulary & Numbers (word -> English meaning, optional romaji toggle)
    const vocabItems = config.vocabulary || [];
    vocabItems.forEach((item) => {
      const samePool = vocabItems.filter((v) => v.category === item.category);
      const optionPool = samePool.length >= 4 ? samePool : vocabItems;
      bank.push({
        type: "vocab",
        category: item.category || "Vocabulary",
        display: item.word,
        say: item.say || item.reading || item.word,
        romaji: item.romaji,
        reading: item.reading,
        instruction: "What does this word mean?",
        correct: item.meaning,
        options: pickUniqueOptions(
          optionPool,
          item.meaning,
          (x) => x.meaning,
          4
        ),
        allowRomajiToggle: true,
        explain: `${item.word} (${item.romaji}) = ${item.meaning}`,
      });
    });

    return bank;
  }

  function selectBalancedQuestions(bank, size) {
    // Group by category so every session mixes all syllabus topics fairly
    const byCat = {};
    bank.forEach((q) => {
      if (!byCat[q.category]) byCat[q.category] = [];
      byCat[q.category].push(q);
    });
    const categories = shuffle(Object.keys(byCat));
    categories.forEach((cat) => {
      byCat[cat] = shuffle(byCat[cat]);
    });

    const chosen = [];
    const target = Math.min(size, bank.length);

    // Guarantee at least 1 from each category when possible, then round-robin
    let idx = 0;
    while (chosen.length < target) {
      let addedAny = false;
      for (const cat of categories) {
        if (byCat[cat][idx] && chosen.length < target) {
          chosen.push(byCat[cat][idx]);
          addedAny = true;
        }
      }
      if (!addedAny) break;
      idx += 1;
    }

    return shuffle(chosen);
  }

  function initQuiz() {
    const config = window.QUIZ_CONFIG;
    const root = document.getElementById("quiz-root");
    if (!config || !root) return;

    const fullBank = buildQuestionBank(config);
    const sizeChoices = (config.sizes || [10, 20, 30, 50]).filter(
      (s) => s <= fullBank.length
    );
    let selectedSize = sizeChoices.includes(20)
      ? 20
      : sizeChoices[0] || fullBank.length;

    let session = [];
    let current = 0;
    let score = 0;
    let answered = false;
    let catStats = {};
    let missed = [];

    const syllabusPills = (config.syllabus || [])
      .map((s) => `<span class="syllabus-pill">${s}</span>`)
      .join("");

    root.innerHTML = `
      <div class="quiz-shell">
        <section class="quiz-panel" id="quiz-setup">
          <h2 style="font-size:1.25rem;margin-bottom:0.25rem;">Quiz Syllabus</h2>
          <p style="color:var(--muted);font-size:0.92rem;">${config.syllabusNote || ""}</p>
          <div class="syllabus-list">${syllabusPills}</div>

          <span class="quiz-size-label">Choose number of questions</span>
          <div class="quiz-size-grid">
            ${sizeChoices
              .map(
                (n) =>
                  `<button type="button" class="size-btn${n === selectedSize ? " active" : ""}" data-size="${n}">${n}</button>`
              )
              .join("")}
          </div>
          <p class="quiz-bank-note">Randomly drawn from <strong>${fullBank.length}</strong> total questions across all topics in this syllabus.</p>
          <div class="quiz-action-row">
            <button type="button" class="practice-btn" id="quiz-start-btn" style="min-width:200px;">Start Quiz &rarr;</button>
          </div>
        </section>

        <section class="quiz-panel hidden" id="quiz-stage">
          <div class="quiz-top-meta">
            <span id="quiz-step-label">Question 1 of 20</span>
            <span class="quiz-cat-badge" id="quiz-cat-label">Category</span>
            <span id="quiz-score-label">Score: 0/0</span>
          </div>
          <div class="quiz-progress-track">
            <div class="quiz-progress-fill" id="quiz-progress-fill"></div>
          </div>

          <div class="quiz-question-card">
            <p class="quiz-instruction" id="quiz-instruction"></p>
            <span class="quiz-display jp" id="quiz-display"></span>
            <div>
              <span class="quiz-romaji-hint hidden" id="quiz-romaji-hint"></span>
            </div>
            <div class="quiz-helper-row">
              <button type="button" class="ctrl-btn" id="quiz-listen-btn">Listen</button>
              <button type="button" class="ctrl-btn hidden" id="quiz-romaji-btn">Show Romaji</button>
            </div>
          </div>

          <div class="quiz-options-grid" id="quiz-options"></div>
          <div class="quiz-feedback-line" id="quiz-feedback"></div>

          <div class="quiz-action-row">
            <button type="button" class="practice-btn hidden" id="quiz-next-btn">Next Question &rarr;</button>
          </div>
        </section>

        <section class="quiz-panel hidden" id="quiz-results">
          <div class="quiz-score-hero">
            <div class="quiz-score-num" id="res-score">0 / 0</div>
            <p class="quiz-score-pct" id="res-pct"></p>
          </div>

          <h3 style="font-size:1rem;margin-bottom:0.65rem;">Breakdown by Topic</h3>
          <div class="quiz-breakdown-grid" id="res-breakdown"></div>

          <div id="res-missed-wrap" class="hidden">
            <h3 style="font-size:1rem;">Review Missed Questions</h3>
            <div class="missed-list" id="res-missed-list"></div>
          </div>

          <div class="quiz-action-row">
            <button type="button" class="practice-btn" id="quiz-retake-btn">Retake Quiz</button>
            <button type="button" class="ctrl-btn" id="quiz-change-size-btn">Change Test Size</button>
            <a class="btn" href="index.html">Back to Home</a>
          </div>
        </section>
      </div>
    `;

    const setupEl = root.querySelector("#quiz-setup");
    const stageEl = root.querySelector("#quiz-stage");
    const resultsEl = root.querySelector("#quiz-results");
    const stepLabel = root.querySelector("#quiz-step-label");
    const catLabel = root.querySelector("#quiz-cat-label");
    const scoreLabel = root.querySelector("#quiz-score-label");
    const progressFill = root.querySelector("#quiz-progress-fill");
    const instructionEl = root.querySelector("#quiz-instruction");
    const displayEl = root.querySelector("#quiz-display");
    const romajiHintEl = root.querySelector("#quiz-romaji-hint");
    const listenBtn = root.querySelector("#quiz-listen-btn");
    const romajiBtn = root.querySelector("#quiz-romaji-btn");
    const optionsEl = root.querySelector("#quiz-options");
    const feedbackEl = root.querySelector("#quiz-feedback");
    const nextBtn = root.querySelector("#quiz-next-btn");

    root.querySelectorAll(".size-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSize = parseInt(btn.getAttribute("data-size"), 10);
        root.querySelectorAll(".size-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
      });
    });

    function startSession() {
      session = selectBalancedQuestions(fullBank, selectedSize);
      current = 0;
      score = 0;
      catStats = {};
      missed = [];
      setupEl.classList.add("hidden");
      resultsEl.classList.add("hidden");
      stageEl.classList.remove("hidden");
      renderQuestion();
    }

    function renderQuestion() {
      const q = session[current];
      if (!q) return showResults();

      answered = false;
      stepLabel.textContent = `Question ${current + 1} of ${session.length}`;
      catLabel.textContent = q.category;
      scoreLabel.textContent = `Score: ${score}/${current}`;
      progressFill.style.width = `${(current / session.length) * 100}%`;

      instructionEl.textContent = q.instruction;
      displayEl.textContent = q.display;
      displayEl.className = "quiz-display jp";
      if (q.type === "kanji" || q.type === "concept") {
        displayEl.classList.add("meaning-prompt");
        displayEl.classList.remove("jp");
      } else if (q.display.length >= 2) {
        displayEl.classList.add("word-prompt");
      }

      // Reset romaji toggle cleanly on every question
      romajiHintEl.classList.add("hidden");
      romajiHintEl.textContent = "";
      if (q.allowRomajiToggle && q.romaji) {
        romajiBtn.classList.remove("hidden");
        romajiBtn.textContent = "Show Romaji";
      } else {
        romajiBtn.classList.add("hidden");
      }

      // Hide Listen button on kanji meaning/reading prompts or silent concept questions so audio doesn't give away the answer
      listenBtn.classList.toggle("hidden", q.type === "kanji" || q.type === "kanji-reading" || !q.say);

      feedbackEl.textContent = "";
      feedbackEl.className = "quiz-feedback-line";
      nextBtn.classList.add("hidden");

      optionsEl.innerHTML = "";
      q.options.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-option-btn";
        if (q.type === "kanji") btn.classList.add("kanji-opt", "jp");
        btn.textContent = opt;
        btn.addEventListener("click", () => handleAnswer(btn, opt, q));
        optionsEl.appendChild(btn);
      });
    }

    function handleAnswer(btn, selected, q) {
      if (answered) return;
      answered = true;

      if (!catStats[q.category]) catStats[q.category] = { right: 0, total: 0 };
      catStats[q.category].total += 1;

      const allBtns = optionsEl.querySelectorAll(".quiz-option-btn");
      allBtns.forEach((b) => {
        b.disabled = true;
        if (b.textContent === q.correct) b.classList.add("correct");
      });

      if (selected === q.correct) {
        score += 1;
        catStats[q.category].right += 1;
        feedbackEl.textContent = `Correct! ${q.explain}`;
        feedbackEl.className = "quiz-feedback-line good";
      } else {
        btn.classList.add("wrong");
        feedbackEl.textContent = `Incorrect — ${q.explain}`;
        feedbackEl.className = "quiz-feedback-line bad";
        missed.push({ q, selected });
      }

      scoreLabel.textContent = `Score: ${score}/${current + 1}`;
      progressFill.style.width = `${((current + 1) / session.length) * 100}%`;
      speak(q.say);

      nextBtn.textContent =
        current + 1 === session.length ? "See Results →" : "Next Question →";
      nextBtn.classList.remove("hidden");
    }

    function showResults() {
      stageEl.classList.add("hidden");
      resultsEl.classList.remove("hidden");

      const pct = Math.round((score / session.length) * 100);
      root.querySelector("#res-score").textContent = `${score} / ${session.length}`;
      root.querySelector("#res-pct").textContent =
        pct === 100
          ? "100% — Perfect score!"
          : `${pct}% correct`;

      const breakdownEl = root.querySelector("#res-breakdown");
      breakdownEl.innerHTML = Object.keys(catStats)
        .sort()
        .map(
          (cat) => `
          <div class="breakdown-item">
            <span class="breakdown-label">${cat}</span>
            <span class="breakdown-val">${catStats[cat].right} / ${catStats[cat].total}</span>
          </div>`
        )
        .join("");

      const missedWrap = root.querySelector("#res-missed-wrap");
      const missedList = root.querySelector("#res-missed-list");
      if (missed.length) {
        missedWrap.classList.remove("hidden");
        missedList.innerHTML = missed
          .map(
            (m) => `
            <div class="missed-item">
              <span><strong class="jp">${m.q.display}</strong> &mdash; Your answer: <em>${m.selected}</em></span>
              <span>Correct: <strong>${m.q.correct}</strong></span>
            </div>`
          )
          .join("");
      } else {
        missedWrap.classList.add("hidden");
      }
    }

    listenBtn.addEventListener("click", () => {
      const q = session[current];
      if (q) speak(q.say);
    });

    romajiBtn.addEventListener("click", () => {
      const q = session[current];
      if (!q || !q.allowRomajiToggle) return;
      const isHidden = romajiHintEl.classList.contains("hidden");
      if (isHidden) {
        romajiHintEl.textContent = q.romaji;
        romajiHintEl.classList.remove("hidden");
        romajiBtn.textContent = "Hide Romaji";
      } else {
        romajiHintEl.classList.add("hidden");
        romajiBtn.textContent = "Show Romaji";
      }
    });

    nextBtn.addEventListener("click", () => {
      current += 1;
      renderQuestion();
    });

    root.querySelector("#quiz-start-btn").addEventListener("click", startSession);
    root.querySelector("#quiz-retake-btn").addEventListener("click", startSession);
    root.querySelector("#quiz-change-size-btn").addEventListener("click", () => {
      resultsEl.classList.add("hidden");
      setupEl.classList.remove("hidden");
    });

    document.addEventListener("keydown", (e) => {
      if (stageEl.classList.contains("hidden")) return;
      if (e.key === "Enter" && answered) {
        current += 1;
        renderQuestion();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", initQuiz);
})();
