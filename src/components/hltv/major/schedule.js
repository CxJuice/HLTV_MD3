import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "../profile/model.js";
import { sourceText } from "../../../data/source.js";

function buildMajorPanels(label, entries) {
  const wrap = createElement("div", "md3-major-panels");
  const controls = createElement("div", "md3-major-choices");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", label);
  wrap.append(controls);
  const select = (index) => {
    entries.forEach(({ panel }, i) => {
      controls.children[i].setAttribute("aria-pressed", String(i === index));
      panel.hidden = i !== index;
    });
  };
  entries.forEach(({ title, panel }, i) => {
    const button = createNativeButton({ className: "md3p-data-button md3-major-selector", label: title });
    button.addEventListener("click", () => select(i));
    controls.append(button);
    wrap.append(panel);
  });
  select(Math.max(0, entries.findIndex((entry) => entry.active)));
  return wrap;
}

function buildMajorSchedule(source) {
  const stages = [];
  for (const stage of source.querySelectorAll(".majorMatchesDays > .majorPageMatches[data-stage]")) {
    const sameStage = (el) => el.dataset.stage === stage.dataset.stage;
    const control = Array.from(source.querySelectorAll(".majorPageStage")).find(sameStage);
    const dates = Array.from(source.querySelectorAll(".majorPageDays")).find(sameStage);
    const days = [];
    for (const day of stage.querySelectorAll(".majorPageMatchDay[data-day]")) {
      const date = Array.from(dates?.querySelectorAll(".majorPageDay") || []).find((el) => el.dataset.day === day.dataset.day);
      const panel = createElement("div", "md3-major-fixtures");
      const heading = sourceText(day, ["h3"]);
      if (heading) panel.append(createElement("h3", "", heading));
      for (const match of day.querySelectorAll(".majorPageMatch")) {
        const href = match.getAttribute("href") && safeProfileHref(match.getAttribute("href"));
        const row = href ? dataAnchor(href, "md3-major-fixture") : createElement("div", "md3-major-fixture");
        const left = sourceText(match, [".matchBoxLeft .matchBoxTeamName"]);
        const right = sourceText(match, [".matchBoxRight .matchBoxTeamName"]);
        if (left && right) {
          row.append(createElement("span", "", left), createElement("strong", "", sourceText(match, [".matchBoxCenter"])), createElement("span", "", right));
        } else row.textContent = match.textContent.trim();
        panel.append(row);
      }
      if (!panel.querySelector(".md3-major-fixture")) return null;
      days.push({ title: date?.textContent.trim() || "Day " + day.dataset.day, active: !day.classList.contains("hidden"), panel });
    }
    if (!days.length) return null;
    stages.push({ title: control?.textContent.trim() || "Stage " + stage.dataset.stage, active: !stage.classList.contains("hidden"), panel: buildMajorPanels("Day", days) });
  }
  return stages.length ? buildMajorPanels("Stage", stages) : null;
}

export { buildMajorPanels, buildMajorSchedule };
