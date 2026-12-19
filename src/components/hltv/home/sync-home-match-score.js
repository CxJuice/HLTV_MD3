import { sourceText } from "../../../data/source.js";
function syncHomeMatchScore(card, source) {
  const state = card.dataset.state;
  const scores = Array.from(source.querySelectorAll(".twoRowExtraRow")).slice(0, 2);
  const values = Array.from(card.querySelectorAll(".md3n-current-score"));
  const maps = Array.from(card.querySelectorAll(".md3n-maps-won"));
  let knownScores = 0;
  values.forEach((value, index) => {
    const scoreSource = scores[index];
    const current = scoreSource?.querySelector("[data-livescore-current-map-score]");
    const won = scoreSource?.querySelector("[data-livescore-maps-won-for]");
    const text = ((state === "finished" ? won?.textContent : current?.textContent || scoreSource?.textContent) || "").trim();
    const next = /^\d+$/.test(text) ? text : "—";
    if (next !== "—") knownScores += 1;
    if (value.textContent !== next) value.textContent = next;
    if (maps[index]) {
      const count = won?.textContent?.trim() || "";
      const mapText = /^\d+$/.test(count) ? count : "—";
      if (maps[index].textContent !== mapText) maps[index].textContent = mapText;
    }
  });
  const status = card.querySelector(".md3n-match-time");
  const label = state === "finished" ? "Final" : state === "live" ? knownScores ? "LIVE" : "Score pending" : sourceText(source, [".middleExtra", ".match-time", ".matchTime"]) || "TBD";
  if (status && status.textContent !== label) status.textContent = label;
}
export {
  syncHomeMatchScore
};
