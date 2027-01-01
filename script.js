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
    const buttons = document.querySelectorAll(
      ".practice-btn[data-group], .practice-btn[data-writing], .practice-btn[data-single-kana]"
    );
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
    const canvasWrap = backdrop.querySelector(".canvas-wrap");
    const guideEl = backdrop.querySelector(".canvas-guide");
    const canvas = backdrop.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const guideBtn = backdrop.querySelector('[data-action="guide"]');
    const nextBtn = backdrop.querySelector('[data-action="next"]');
    const titleEl = backdrop.querySelector(".modal-title");

    function applyCanvasStyle() {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = canvasWrap.classList.contains("wide") ? 8 : 10;
      ctx.strokeStyle = "#111827";
    }
    applyCanvasStyle();

    let items = [];
    let currentIndex = 0;
    let showGuide = true;
    let drawing = false;

    function renderGuide(kana) {
      guideEl.innerHTML = "";
      const paths = strokeData[kana] || [];
      const isWide = kana.length > 1;

      if (paths.length && !isWide) {
        const svg = buildGridSvg(109);
        if (showGuide) {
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
      } else {
        // Dashed crosshair grid background
        const gridSvg = createEl("svg", {
          viewBox: "0 0 100 100",
          preserveAspectRatio: "none",
          style: "position:absolute;inset:0;width:100%;height:100%",
          "aria-hidden": "true",
        });
        gridSvg.appendChild(
          createEl("line", {
            x1: 0, y1: 50, x2: 100, y2: 50,
            stroke: "#e5e7eb", "stroke-width": 0.6, "stroke-dasharray": "4,3",
          })
        );
        gridSvg.appendChild(
          createEl("line", {
            x1: 50, y1: 0, x2: 50, y2: 100,
            stroke: "#e5e7eb", "stroke-width": 0.6, "stroke-dasharray": "4,3",
          })
        );
        guideEl.appendChild(gridSvg);

        if (showGuide) {
          const span = document.createElement("span");
          span.className = "canvas-guide-text jp";
          span.textContent = kana;
          guideEl.appendChild(span);
        }
      }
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
        if (i === idx) {
          b.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });

      const isWide = item.kana.length > 1;
      canvasWrap.classList.toggle("wide", isWide);
      const targetW = isWide ? 340 : 260;
      const targetH = isWide ? 220 : 260;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      applyCanvasStyle();

      const strokeCount = (strokeData[item.kana] || []).length;
      const parts = [
        `<strong class="jp" style="font-size:1.2rem">${item.kana}</strong>`,
        item.romaji,
      ];
      if (strokeCount) {
        parts.push(strokeCount === 1 ? "1 stroke" : `${strokeCount} strokes`);
      }
      metaEl.innerHTML = parts.filter(Boolean).join(" &middot; ");

      renderGuide(item.kana);
      clearCanvas();
    }

    function openGroup(groupName, groupItems) {
      items = groupItems;
      titleEl.textContent = groupName ? `Practice: ${groupName}` : "Practice Writing";
      tabsEl.classList.toggle("centered", items.length <= 6);
      tabsEl.style.display = items.length === 1 ? "none" : "flex";
      if (nextBtn) nextBtn.style.display = items.length === 1 ? "none" : "inline-flex";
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
        const single = (btn.getAttribute("data-single-kana") || "").trim();
        if (single && single.length <= 2) {
          const singleCard = btn.closest(".kana-stroke-card, .sound-card");
          const romaji =
            btn.getAttribute("data-single-romaji") ||
            singleCard?.querySelector(".kana-romaji, .sound-romaji")?.textContent.trim() ||
            "";
          openGroup(single, [{ kana: single, romaji }]);
          return;
        }

        const groupName = btn.getAttribute("data-group-name") || "";
        const card = btn.closest(".kana-group-card");
        if (!card) return;

        const headingEl = card.querySelector(".sound-block-title");
        const resolvedName =
          groupName || (headingEl ? headingEl.childNodes[0].textContent.trim() : "");

        // Only include single characters or 2-character syllables (never whole words)
        const groupItems = Array.from(
          card.querySelectorAll(".kana-stroke-card[data-kana], .sound-card[data-kana]")
        )
          .map((el) => ({
            kana: (el.getAttribute("data-kana") || "").trim(),
            romaji:
              el.querySelector(".kana-romaji, .sound-romaji")?.textContent.trim() || "",
          }))
          .filter((item) => item.kana.length > 0 && item.kana.length <= 2);

        if (groupItems.length) {
          openGroup(resolvedName, groupItems);
        }
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") backdrop.classList.remove("open");
    });
  }

  function setupAudioCards() {
    const audioCards = document.querySelectorAll(".audio-card[data-kana], [data-say]");
    audioCards.forEach((card) => {
      card.setAttribute("title", "Click to hear pronunciation");
      card.addEventListener("click", () => {
        speakKana(card.getAttribute("data-say") || card.getAttribute("data-kana"));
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

  document.addEventListener("DOMContentLoaded", () => {
    renderStrokeCards();
    setupPracticeModal();
    setupAudioCards();
    setupScriptFilter();
  });
})();
