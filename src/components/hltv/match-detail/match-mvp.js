import { setPortraitTeam } from "../../media/player-portrait.js";
import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { matchIdentity } from "./model.js";
import { resultPlot } from "../charts/plot.js";
function averageLevel(native) {
  const bottom = native.querySelector(".potm-average")?.style.bottom;
  const match = bottom?.match(/^(?:calc\()?([\d.]+)%(?:\s*\+\s*([\d.]+)px\))?$/);
  if (!match) return null;
  const fraction = Number(match[1]) / 100;
  if (!match[2]) return fraction;
  // The original line is offset from the bottom of a 150px chart, including
  // its caption. Hidden originals can report "100%" instead of a pixel height.
  const chart = native.querySelector(".potm-charts");
  const height = chart?.clientHeight || 150;
  const plotHeight = height - Number(match[2]);
  return plotHeight > 0 ? fraction * height / plotHeight : null;
}

function buildMatchMvp(source) {
  const native = source.querySelector(".potm-container");
  if (!native) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-mvp", label: void 0 });
  section.id = "hltv-md3-match-mvp";
  section.append(createElement("h2", "md3md-card-title", "Player of the match"));
  const identity = createElement("div", "md3md-mvp-identity");
  const photo = sourceImage(native, ".picture", 96);
  const id = native.querySelector('.headline a[href*="/player/"]')?.href.match(/\/player\/(\d+)/)?.[1];
  const team = id && source.querySelector('.lineups .player-image :is([data-player-id="' + id + '"],a[href*="/player/' + id + '/"],a[href$="/player/' + id + '"])')?.closest(".lineup");
  setPortraitTeam(identity, team || native, team?.querySelector(".box-headline .logo"));
  appendPlayerPortrait(identity, photo, "md3md-mvp-portrait md3-portrait-backdrop");
  const copy = createElement("div");
  const name = matchIdentity(native, '.headline a[href*="/player/"]', "md3md-mvp-name md3md-text-link");
  const country = sourceImage(native, ".headline .flag", 24);
  if (country) {
    const flag = appendDataImage(createElement("span"), country, "md3md-flag", country.alt || "");
    if (flag) name.prepend(flag);
  }
  copy.append(name);
  const scope = sourceText(native, [".header-info"]);
  if (scope) copy.append(createElement("p", "md3md-muted", scope));
  const votes = sourceText(native.closest(".spoiler"), [".headline .subtext"]);
  if (votes) copy.append(createElement("p", "md3md-muted", votes));
  identity.append(copy);
  const charts = Array.from(native.querySelectorAll(".potm-chart"));
  const values = charts.map((chart) => Number.parseFloat(chart.querySelector(".potm-chart-bar")?.style.height) / 100 || 0);
  if (!charts.length) {
    section.append(identity);
    return section;
  }
  const average = averageLevel(native);
  const model = {
    id: "match-mvp",
    title: "Player of the match metrics",
    kind: "hbar",
    compact: true,
    hideAxis: true,
    min: 0,
    max: Math.max(1, average ?? 0, ...values) * 1.1,
    labels: charts.map((chart) => sourceText(chart, [".potm-chart-stat"])),
    references: average == null ? [] : [{ value: average, label: "Average" }],
    series: [{ name: "Relative metric level", points: charts.map((chart, index) => ({ value: values[index], display: sourceText(chart, [".potm-chart-bar-value"]) })) }]
  };
  const figure = resultPlot(model);
  figure.classList.add("md3md-mvp-chart");
  if (average != null) figure.dataset.average = String(average);
  section.append(identity, figure);
  return section;
}
export {
  buildMatchMvp
};
