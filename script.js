// Renders KanjiVG progressive stroke-order diagrams, pronunciation audio,
// and an interactive drawing practice modal for each kana group.
(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function parseStartPoint(d) {
    const m = d.match(/M\s*(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)/i);
    if (!m) return null;
    return { x: parseFloat(m[1]), y: parseFloat(m[2]) };
  }

  function createEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function buildGridSvg(viewSize) {
    const svg = createEl("svg", {
      viewBox: `0 0 ${viewSize} ${viewSize}`,
      "aria-hidden": "true",
    });
    svg.appendChild(
      createEl("line", {
        x1: 0,
        y1: viewSize / 2,
        x2: viewSize,
        y2: viewSize / 2,
        stroke: "#ddd",
        "stroke-width": 1,
        "stroke-dasharray": "8,4",
      })
    );
    svg.appendChild(
      createEl("line", {
        x1: viewSize / 2,
        y1: 0,
        x2: viewSize / 2,
        y2: viewSize,
        stroke: "#ddd",
        "stroke-width": 1,
        "stroke-dasharray": "8,4",
      })
    );
    return svg;
  }

  function buildStepSvg(paths, stepIndex) {
    const svg = buildGridSvg(109);
    const g = createEl("g", {
      fill: "none",
      "stroke-width": 3.2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });

    for (let i = 0; i <= stepIndex; i++) {
      const isCurrent = i === stepIndex;
      g.appendChild(
        createEl("path", {
          d: paths[i],
          stroke: isCurrent ? "#1f2937" : "#c7c7c7",
          fill: "none",
        })
      );
    }

    const start = parseStartPoint(paths[stepIndex]);
    if (start) {
      g.appendChild(
        createEl("circle", {
          cx: start.x,
          cy: start.y,
          r: 4.5,
          fill: "#ef4444",
          opacity: "0.88",
        })
      );
    }

    svg.appendChild(g);
    return svg;
  }

  function speakKana(kana) {
    if (!kana || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(kana);
    utter.lang = "ja-JP";
    utter.rate = 0.85;
    window.speechSynthesis.speak(utter);
  }

  function renderStrokeCards() {
    const strokeData = window.KANA_STROKES || {};
    const cards = document.querySelectorAll(".kana-stroke-card[data-kana]");

    cards.forEach((card) => {
      const kana = card.getAttribute("data-kana");
      const paths = strokeData[kana] || [];
      const stepsEl = card.querySelector(".stroke-steps");
      const countEl = card.querySelector(".stroke-count");

      if (stepsEl && paths.length) {
        stepsEl.innerHTML = "";
        paths.forEach((_, idx) => {
          const box = document.createElement("div");
          box.className = "stroke-box";
          box.setAttribute("title", `Stroke ${idx + 1} of ${paths.length}`);
          box.appendChild(buildStepSvg(paths, idx));
          stepsEl.appendChild(box);
        });
      }

      if (countEl && paths.length) {
        countEl.textContent = paths.length === 1 ? "1 stroke" : `${paths.length} strokes`;
      }

      const head = card.querySelector(".kana-head");
      if (head) {
        head.setAttribute("title", "Click to hear pronunciation");
        head.addEventListener("click", () => speakKana(kana));
      }
    });
  }

  function setupPracticeModal() {
    const buttons = document.querySelectorAll(".practice-btn[data-group]");
    if (!buttons.length) return;

    const strokeData = window.KANA_STROKES || {};

    // Build modal once
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Practice Group</div>
          <button type="button" class="modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="practice-tabs"></div>
        <div class="practice-meta"></div>
        <div class="canvas-wrap">
          <div class="canvas-guide"></div>
          <canvas width="260" height="260"></canvas>
        </div>
        <div class="practice-controls">
          <button type="button" class="ctrl-btn" data-action="listen">Listen</button>
          <button type="button" class="ctrl-btn" data-action="guide">Hide guide</button>
          <button type="button" class="ctrl-btn" data-action="clear">Clear</button>
          <button type="button" class="ctrl-btn primary" data-action="next">Next &rarr;</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const tabsEl = backdrop.querySelector(".practice-tabs");
    const metaEl = backdrop.querySelector(".practice-meta");
    const guideEl = backdrop.querySelector(".canvas-guide");
    const canvas = backdrop.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const guideBtn = backdrop.querySelector('[data-action="guide"]');
    const titleEl = backdrop.querySelector(".modal-title");

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#111827";

    let items = [];
    let currentIndex = 0;
    let showGuide = true;
    let drawing = false;

    function renderGuide(kana) {
      guideEl.innerHTML = "";
      const svg = buildGridSvg(109);
      const paths = strokeData[kana] || [];
      if (showGuide && paths.length) {
        const g = createEl("g", {
          fill: "none",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
        paths.forEach((d, idx) => {
          g.appendChild(createEl("path", { d, stroke: "#e5e7eb", fill: "none" }));
          if (idx === 0) {
            const st = parseStartPoint(d);
            if (st) {
              g.appendChild(
                createEl("circle", { cx: st.x, cy: st.y, r: 4, fill: "#ef4444", opacity: "0.7" })
              );
            }
          }
        });
        svg.appendChild(g);
      }
      guideEl.appendChild(svg);
    }

    function clearCanvas() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    function selectItem(idx) {
      currentIndex = idx;
      const item = items[idx];
      if (!item) return;

      tabsEl.querySelectorAll(".practice-tab").forEach((b, i) => {
        b.classList.toggle("active", i === idx);
      });

      const strokeCount = (strokeData[item.kana] || []).length;
      const strokeLabel = strokeCount === 1 ? "1 stroke" : `${strokeCount} strokes`;
      metaEl.innerHTML = `<strong class="jp" style="font-size:1.2rem">${item.kana}</strong> &middot; ${item.romaji} &middot; ${strokeLabel}`;
      renderGuide(item.kana);
      clearCanvas();
    }

    function openGroup(groupName, groupItems) {
      items = groupItems;
      titleEl.textContent = groupName ? `Practice: ${groupName}` : "Practice Group";
      tabsEl.innerHTML = "";
      items.forEach((item, idx) => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "practice-tab jp";
        tab.textContent = item.kana;
        tab.addEventListener("click", () => selectItem(idx));
        tabsEl.appendChild(tab);
      });
      selectItem(0);
      backdrop.classList.add("open");
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    }

    canvas.addEventListener("pointerdown", (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 0.01, p.y + 0.01);
      ctx.stroke();
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });

    function endDraw() {
      drawing = false;
    }
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);

    backdrop.querySelector(".modal-close").addEventListener("click", () => {
      backdrop.classList.remove("open");
    });

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.classList.remove("open");
    });

    backdrop.querySelector('[data-action="listen"]').addEventListener("click", () => {
      if (items[currentIndex]) speakKana(items[currentIndex].kana);
    });

    guideBtn.addEventListener("click", () => {
      showGuide = !showGuide;
      guideBtn.textContent = showGuide ? "Hide guide" : "Show guide";
      if (items[currentIndex]) renderGuide(items[currentIndex].kana);
    });

    backdrop.querySelector('[data-action="clear"]').addEventListener("click", clearCanvas);

    backdrop.querySelector('[data-action="next"]').addEventListener("click", () => {
      selectItem((currentIndex + 1) % items.length);
    });

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const groupName = btn.getAttribute("data-group-name") || "";
        const card = btn.closest(".kana-group-card");
        const groupItems = Array.from(card.querySelectorAll(".kana-stroke-card[data-kana]")).map(
          (el) => ({
            kana: el.getAttribute("data-kana"),
            romaji: el.querySelector(".kana-romaji")?.textContent || "",
          })
        );
        openGroup(groupName, groupItems);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") backdrop.classList.remove("open");
    });
  }

  function setupAudioCards() {
    const audioCards = document.querySelectorAll(".audio-card[data-kana]");
    audioCards.forEach((card) => {
      card.setAttribute("title", "Click to hear pronunciation");
      card.addEventListener("click", () => {
        speakKana(card.getAttribute("data-kana"));
      });
    });
  }

  function setupScriptFilter() {
    const pills = document.querySelectorAll(".filter-pill[data-filter]");
    const blocks = document.querySelectorAll(".sound-block[data-script]");
    if (!pills.length || !blocks.length) return;

    pills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const filter = pill.getAttribute("data-filter");
        pills.forEach((p) => p.classList.toggle("active", p === pill));
        blocks.forEach((block) => {
          const script = block.getAttribute("data-script");
          block.classList.toggle("hidden", filter !== "all" && script !== filter);
        });
      });
    });
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function setupQuizModal() {
    const buttons = document.querySelectorAll(".quiz-btn");
    if (!buttons.length) return;

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <div class="modal-title">Practice Quiz</div>
          <button type="button" class="modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="quiz-body">
          <div class="quiz-progress">
            <span class="quiz-step"></span>
            <span class="quiz-score"></span>
          </div>
          <div class="quiz-bar"><div class="quiz-bar-fill"></div></div>
          <div class="quiz-prompt-box">
            <span class="quiz-kana jp"></span>
            <button type="button" class="ctrl-btn" data-quiz="listen">Listen</button>
          </div>
          <div class="quiz-options"></div>
          <div class="quiz-feedback"></div>
          <div class="practice-controls">
            <button type="button" class="ctrl-btn primary" data-quiz="next" style="display:none">Next &rarr;</button>
          </div>
        </div>
        <div class="quiz-summary" style="display:none">
          <div class="quiz-score-big"></div>
          <p class="quiz-summary-text"></p>
          <div class="practice-controls">
            <button type="button" class="ctrl-btn primary" data-quiz="restart">Practice Again</button>
            <button type="button" class="ctrl-btn" data-quiz="close">Done</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const titleEl = backdrop.querySelector(".modal-title");
    const bodyEl = backdrop.querySelector(".quiz-body");
    const summaryEl = backdrop.querySelector(".quiz-summary");
    const stepEl = backdrop.querySelector(".quiz-step");
    const scoreEl = backdrop.querySelector(".quiz-score");
    const barFill = backdrop.querySelector(".quiz-bar-fill");
    const kanaEl = backdrop.querySelector(".quiz-kana");
    const optionsEl = backdrop.querySelector(".quiz-options");
    const feedbackEl = backdrop.querySelector(".quiz-feedback");
    const nextBtn = backdrop.querySelector('[data-quiz="next"]');
    const scoreBigEl = backdrop.querySelector(".quiz-score-big");
    const summaryTextEl = backdrop.querySelector(".quiz-summary-text");

    let pool = [];
    let questions = [];
    let currentIdx = 0;
    let score = 0;
    let answered = false;

    function buildQuestions(items) {
      const shuffled = shuffle(items);
      return shuffled.slice(0, Math.min(10, shuffled.length));
    }

    function renderQuestion() {
      const q = questions[currentIdx];
      if (!q) return showSummary();

      answered = false;
      nextBtn.style.display = "none";
      feedbackEl.textContent = "";
      feedbackEl.className = "quiz-feedback";

      stepEl.textContent = `Question ${currentIdx + 1} of ${questions.length}`;
      scoreEl.textContent = `Score: ${score}/${currentIdx}`;
      barFill.style.width = `${(currentIdx / questions.length) * 100}%`;

      kanaEl.textContent = q.kana;
      kanaEl.classList.toggle("word", q.kana.length > 2);

      // Build up to 4 unique romaji choices
      const distractors = shuffle(
        pool.filter((item) => item.romaji !== q.romaji)
      );
      const uniqueDistractors = [];
      const seen = new Set([q.romaji]);
      for (const d of distractors) {
        if (!seen.has(d.romaji)) {
          seen.add(d.romaji);
          uniqueDistractors.push(d);
        }
        if (uniqueDistractors.length === 3) break;
      }

      const choices = shuffle([q, ...uniqueDistractors]);
      optionsEl.innerHTML = "";
      choices.forEach((choice) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-opt";
        btn.textContent = choice.romaji;
        btn.addEventListener("click", () => handleAnswer(btn, choice, q));
        optionsEl.appendChild(btn);
      });
    }

    function handleAnswer(btn, choice, q) {
      if (answered) return;
      answered = true;

      const allBtns = optionsEl.querySelectorAll(".quiz-opt");
      allBtns.forEach((b) => {
        b.disabled = true;
        if (b.textContent === q.romaji) {
          b.classList.add("correct");
        }
      });

      const meaningNote = q.meaning ? ` (${q.meaning})` : "";
      if (choice.romaji === q.romaji) {
        score += 1;
        feedbackEl.textContent = `Correct! ${q.kana} = ${q.romaji}${meaningNote}`;
        feedbackEl.className = "quiz-feedback good";
      } else {
        btn.classList.add("wrong");
        feedbackEl.textContent = `Answer: ${q.kana} = ${q.romaji}${meaningNote}`;
        feedbackEl.className = "quiz-feedback bad";
      }

      scoreEl.textContent = `Score: ${score}/${currentIdx + 1}`;
      barFill.style.width = `${((currentIdx + 1) / questions.length) * 100}%`;
      speakKana(q.kana);

      nextBtn.textContent =
        currentIdx + 1 === questions.length ? "See Results →" : "Next →";
      nextBtn.style.display = "inline-flex";
    }

    function showSummary() {
      bodyEl.style.display = "none";
      summaryEl.style.display = "block";
      const pct = Math.round((score / questions.length) * 100);
      scoreBigEl.textContent = `${score} / ${questions.length}`;
      summaryTextEl.textContent =
        pct === 100
          ? "Perfect score! Great job."
          : `You got ${pct}% right. Keep practicing to master them all!`;
    }

    function startQuiz(title, items) {
      pool = items;
      questions = buildQuestions(pool);
      currentIdx = 0;
      score = 0;
      titleEl.textContent = title ? `Practice: ${title}` : "Practice Quiz";
      bodyEl.style.display = "block";
      summaryEl.style.display = "none";
      renderQuestion();
      backdrop.classList.add("open");
    }

    function closeQuiz() {
      backdrop.classList.remove("open");
    }

    backdrop.querySelector(".modal-close").addEventListener("click", closeQuiz);
    backdrop.querySelector('[data-quiz="close"]').addEventListener("click", closeQuiz);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeQuiz();
    });

    backdrop.querySelector('[data-quiz="listen"]').addEventListener("click", () => {
      const q = questions[currentIdx];
      if (q) speakKana(q.kana);
    });

    nextBtn.addEventListener("click", () => {
      currentIdx += 1;
      renderQuestion();
    });

    backdrop.querySelector('[data-quiz="restart"]').addEventListener("click", () => {
      questions = buildQuestions(pool);
      currentIdx = 0;
      score = 0;
      bodyEl.style.display = "block";
      summaryEl.style.display = "none";
      renderQuestion();
    });

    document.addEventListener("keydown", (e) => {
      if (!backdrop.classList.contains("open")) return;
      if (e.key === "Escape") closeQuiz();
      if (e.key === "Enter" && answered && bodyEl.style.display !== "none") {
        currentIdx += 1;
        renderQuestion();
      }
    });

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const block = btn.closest(".sound-block");
        if (!block) return;
        const headingEl = block.querySelector(".sound-block-title");
        const title = headingEl
          ? headingEl.childNodes[0].textContent.trim()
          : "Practice Quiz";

        const items = Array.from(
          block.querySelectorAll(".sound-card[data-kana], .example-card[data-kana]")
        ).map((el) => {
          const romajiEl = el.querySelector(".sound-romaji, .example-romaji");
          const meaningEl = el.querySelector(".example-meaning");
          return {
            kana: el.getAttribute("data-kana"),
            romaji: romajiEl ? romajiEl.textContent.trim() : "",
            meaning: meaningEl ? meaningEl.textContent.trim() : "",
          };
        });

        if (items.length >= 2) {
          startQuiz(title, items);
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderStrokeCards();
    setupPracticeModal();
    setupAudioCards();
    setupScriptFilter();
    setupQuizModal();
  });
})();
