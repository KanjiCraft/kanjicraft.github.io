// Click any kana card to hear its Japanese pronunciation via Web Speech API
document.addEventListener("DOMContentLoaded", () => {
  const cards = document.querySelectorAll(".kana-card[data-kana]");
  if (!cards.length || !("speechSynthesis" in window)) return;

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      const kana = card.getAttribute("data-kana");
      if (!kana) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(kana);
      utter.lang = "ja-JP";
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
    });
  });
});
