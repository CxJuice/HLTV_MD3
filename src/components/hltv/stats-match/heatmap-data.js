import { rememberFocus } from "../../state/refresh-focus.js";
import { createStatus } from "../../communication/status.js";
import { createMetricCard } from "../charts/metric-card.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { createSvgElement } from "../../foundation/svg.js";
import { createFilterSet, createChipSet, createFilterChip } from "../../selection/chips.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";
import { fetchResultData } from "./fetch-result-data.js";
import { createButton } from "../../actions/button.js";
import { location } from "../../../core/navigation.js";
import { createSelect } from "../../inputs/select.js";
import { radarPanels, radarWidth, densityStops, eventOpacity } from "./heatmap-geometry.js";

function renderRadar(panel, radar, config, stops) {
  const { top, label, points } = panel;
  const figure = createElement("figure", "md3c-heat-panel");
  figure.dataset.level = panel.key;
  if (label) {
    const caption = createElement("figcaption");
    caption.append(createElement("strong", "", label), createElement("span", "", eventCount(points.length)));
    figure.append(caption);
  }
  const stage = createElement("div", "md3c-heat-stage");
  stage.dataset.pointCount = String(points.length);
  const image = appendDataImage(stage, radar, "md3c-radar", label || "Map radar", "eager");
  const canvas = createElement("canvas", "md3c-density");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", (label || "Map") + " density, " + eventCount(points.length));
  const scatter = createSvgElement("svg", { class: "md3c-scatter", role: "img", "aria-label": "Individual event locations" });
  for (const point of points) {
    const dot = createSvgElement("circle", { cx: point.x, cy: point.y, r: 3.6, class: "md3c-heat-point" });
    dot.dataset.index = String(point.index);
    dot.dataset.x = String(point.x);
    dot.dataset.y = String(point.y);
    dot.append(createSvgElement("title", {}, "Event " + (point.index + 1) + " · " + point.x + ", " + point.y + " · weight " + point.value));
    scatter.append(dot);
  }
  stage.append(canvas, scatter);
  figure.append(stage);
  const draw = () => {
    const imageHeight = radarWidth * (image?.naturalHeight || 714) / (image?.naturalWidth || 1024);
    const h = panel.height || Math.max(Math.ceil(imageHeight), points.reduce((height, p) => Math.max(height, p.y + 1), 0));
    stage.style.aspectRatio = radarWidth + " / " + h;
    if (image) image.style.top = (-100 * top / h) + "%";
    scatter.setAttribute("viewBox", [0, top, radarWidth, h].join(" "));
    // Render at double resolution, keeping radar, density and SVG in the same coordinate space.
    const scale = 2;
    canvas.width = radarWidth * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.scale(scale, scale);
    ctx.translate(0, -top);
    const radius = config.radius || config.heatmapData.radius || 10;
    for (const point of points) {
      const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
      const alpha = eventOpacity(point.value, config.heatmapData.max);
      gradient.addColorStop(0, "rgba(0,0,0," + alpha + ")");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
    }
    const palette = document.createElement("canvas");
    palette.width = 256;
    palette.height = 1;
    const pc = palette.getContext("2d");
    const gradient = pc.createLinearGradient(0, 0, 256, 0);
    for (const [stop, color] of stops) gradient.addColorStop(stop, color);
    pc.fillStyle = gradient;
    pc.fillRect(0, 0, 256, 1);
    const colors = pc.getImageData(0, 0, 256, 1).data;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const alpha = pixels.data[i + 3];
      if (!alpha) continue;
      pixels.data[i] = colors[alpha * 4];
      pixels.data[i + 1] = colors[alpha * 4 + 1];
      pixels.data[i + 2] = colors[alpha * 4 + 2];
      pixels.data[i + 3] = Math.min(alpha, 220);
    }
    ctx.putImageData(pixels, 0, 0);
  };
  if (panel.height || !image || image.complete) draw();
  else {
    stage.style.aspectRatio = "638 / 452";
    image.addEventListener("load", draw, { once: true });
    image.addEventListener("error", draw, { once: true });
  }
  return figure;
}
const eventCount = count => count + (count === 1 ? " event point" : " event points");

// Maps are cached per statistics tab. Only update this heatmap's own links
// once the requested data has successfully rendered, including repeated keys.
function updateHeatmapLinks(links, params) {
  // With allowEmpty=true the absence of players explicitly excludes both
  // teams, even when weapons lists every player. Preserve both lists.
  const keys = ["players", "weapons", "showKills", "showDeaths", "sides", "firstKillsOnly", "allowEmpty", "showKillDataset", "showDeathDataset"];
  if (!links || !keys.some(key => params.has(key))) return;
  for (const link of links.querySelectorAll("a.md3ms-map[href]")) {
    const url = new URL(link.href);
    if (url.origin !== location.origin || !url.pathname.startsWith("/stats/matches/heatmap/mapstatsid/")) continue;
    for (const key of keys) {
      url.searchParams.delete(key);
      for (const value of params.getAll(key)) url.searchParams.append(key, value);
    }
    link.setAttribute("href", url.pathname + url.search + url.hash);
  }
}

function renderHeatmapData(initialSource, container, mapLinks) {
  let generation = 0;
  let mode = "density";
  let level = "both";
  const render = (source) => {
    const raw = source.querySelector(".heatmap-data");
    if (!raw) throw new Error("Heatmap data is unavailable");
    const config = JSON.parse(raw.textContent);
    const params = new URL(source.dataset.md3DataUrl || location.href).searchParams;
    const data = config.heatmapData.data;
    const points = [];
    for (let i = 0; i + 2 < data.length; i += 3) {
      points.push({ x: data[i], y: data[i + 1], value: data[i + 2], index: i / 3 });
    }
    const radar = sourceImage(source, ".heatmap-picture", 1024);
    const panels = radarPanels(radar?.src, points);
    const stops = densityStops(config);
    const surface = createMetricCard({ title: "Map heatmap", className: "md3c-heatmap-card" });
    const heading = surface.querySelector(".md3c-card-heading");
    const count = createElement("span", "md3c-heat-count", eventCount(points.length));
    heading.append(count);
    const layout = createElement("div", "md3c-heatmap-layout");
    const filters = createElement("aside", "md3c-heatmap-filters");
    const visual = createElement("div", "md3c-heatmap-visual");
    const maps = createElement("div", "md3c-heat-maps");
    for (const panel of panels) maps.append(renderRadar(panel, radar, config, stops));
    const legend = createElement("div", "md3c-heat-legend");
    const scale = createElement("span", "md3c-heat-scale");
    scale.style.backgroundImage = "linear-gradient(90deg," + stops.map(([stop, color]) => color + " " + (stop * 100) + "%").join(",") + ")";
    legend.append(createElement("span", "", "Low density"), scale, createElement("span", "", "High density"));
    const syncMode = () => {
      maps.querySelectorAll("canvas").forEach(canvas => canvas.hidden = mode !== "density");
      maps.querySelectorAll("svg").forEach(svg => svg.toggleAttribute("hidden", mode !== "points"));
      legend.hidden = mode !== "density";
    };
    const controls = createElement("div", "md3c-heat-controls");
    controls.append(createFilterSet({ label: "Heatmap display", items: [
      { label: "Density", value: "density", selected: mode === "density" },
      { label: "Event points", value: "points", selected: mode === "points" }
    ], onSelect: value => { mode = value; syncMode(); } }));
    if (panels.length > 1) {
      layout.classList.add("md3c-multi-level");
      const syncLevel = () => {
        maps.dataset.level = level;
        const selected = panels.find(panel => panel.key === level);
        count.textContent = (selected ? selected.points.length + " of " : "") + eventCount(points.length);
        for (const figure of maps.children) figure.hidden = level !== "both" && level !== figure.dataset.level;
      };
      controls.append(createFilterSet({ label: "Map levels", items: [
        { label: "Both levels", value: "both", selected: level === "both" },
        { label: "Lower level", value: "lower", selected: level === "lower" },
        { label: "Upper level", value: "upper", selected: level === "upper" }
      ], onSelect: value => { level = value; syncLevel(); } }));
      syncLevel();
    }
    heading.append(controls);
    syncMode();
    const footer = createElement("div", "md3c-heat-footer");
    footer.append(legend);
    const attribution = source.querySelector(".legendSection a[href]");
    if (attribution) footer.append(dataAnchor(attribution.getAttribute("href"), "md3c-caption", nodeText(attribution)));
    else footer.append(createElement("span", "md3c-caption", sourceText(source, [".legendSection"])));
    visual.append(maps, footer);
    if (!points.length) visual.prepend(createElement("p", "md3c-caption", "No events match these filters."));
    // Keep controls consistent with the last successfully rendered map.
    // A failed request may supersede several earlier filter changes.
    const restoreFilters = [];
    const load = async (href) => {
      const request = ++generation;
      filters.querySelector(".md3c-error")?.remove();
      container.setAttribute("aria-busy", "true");
      try {
        const next = await fetchResultData(href);
        if (request === generation) render(next);
      } catch (error) {
        if (request === generation) {
          restoreFilters.forEach(restore => restore());
          const message = createStatus({tag:"p",className:"md3c-error",label:"Unable to load this filter.",kind:"error"});
          message.append(createButton({ variant: "text", label: "Retry", className: "md3-result-action ", onClick: () => load(href), href: void 0 }));
          filters.prepend(message);
        }
      } finally {
        if (request === generation) container.removeAttribute("aria-busy");
      }
    };
    source.querySelectorAll(".settings .settingHeader").forEach((header) => {
      const group = createElement("div", "md3c-filter-group");
      group.append(createElement("h3", "", nodeText(header)));
      const set = createChipSet({ className: "md3-result-filter-set", label: void 0 });
      set.setAttribute("aria-label", nodeText(header));
      header.parentElement.querySelectorAll(".button").forEach((native) => {
        const chip = createFilterChip({ className: "", label: void 0 });
        chip.label = nodeText(native);
        chip.dataset.focusKey = nodeText(header) + "/" + chip.label;
        const selected = native.classList.contains("active");
        chip.selected = selected;
        restoreFilters.push(() => { chip.selected = selected; });
        const href = native.getAttribute("href");
        chip.addEventListener("click", () => {
          if (href) load(href);
          else chip.selected = native.classList.contains("active");
        });
        set.append(chip);
      });
      group.append(set);
      filters.append(group);
    });
    layout.append(filters, visual);
    surface.append(layout);
    const playerCard = createMetricCard({ title: "Players & weapons", description: "Changes update the heatmap without leaving this tab." });
    const teams = createElement("div", "md3c-heat-players");
    source.querySelectorAll(".playerSection .players").forEach((nativeTeam) => {
      const group = createElement("section", "md3c-heat-team");
      const cell = nativeTeam.closest("td"), head = cell?.closest("table")?.rows[0]?.cells[cell.cellIndex];
      const teamHeading = createElement("header", "md3c-player-heading");
      teamHeading.append(createElement("h3", "", head?.querySelector("img")?.alt || "Team"));
      const teamAction = head?.querySelector(".markAll[href]");
      if (teamAction) teamHeading.append(createButton({ variant: "text", label: nodeText(teamAction), className: "md3-result-action ", onClick: () => load(teamAction.getAttribute("href")), href: void 0 }));
      group.append(teamHeading);
      nativeTeam.querySelectorAll(".player").forEach((native) => {
        const row = createElement("article", "md3c-heat-player");
        const heading = createElement("div", "md3c-player-heading");
        const portrait = sourceImage(native, ".player-picture img", 48);
        if (portrait) appendDataImage(heading, portrait, "md3c-avatar", "");
        const nameNode = native.querySelector(".player-nick");
        const nick = Array.from(nameNode?.childNodes || []).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join("").trim();
        heading.append(createElement("strong", "", nick));
        const action = nameNode?.querySelector("a[href]");
        if (action) heading.append(createButton({ variant: "text", label: nodeText(action), className: "md3-result-action ", onClick: () => load(action.getAttribute("href")), href: void 0 }));
        row.append(heading);
        const options = Array.from(native.querySelectorAll("select option")).map((option, index) => ({ value: index, label: nodeText(option), href: option.getAttribute("data-select-action") }));
        if (options.length) {
          const signature = (values) => values.filter((value) => !value.endsWith("-All")).sort().join("|");
          const active = signature(params.getAll("weapons"));
          const initial = options.find((option) => signature(new URL(option.href, location.href).searchParams.getAll("weapons")) === active)?.value ?? options.find((option) => /^All\b/.test(option.label))?.value ?? 0;
          const select = createSelect({ className: "md3c-select", label: nick + " weapon", items: options, value: initial, onChange: (value) => load(options[Number(value)].href) });
          select.dataset.focusKey = "weapon-" + nick;
          restoreFilters.push(() => { select.value = String(initial); });
          row.append(select);
        }
        group.append(row);
      });
      teams.append(group);
    });
    playerCard.append(teams);
    const restoreFocus = rememberFocus(container);
    container.replaceChildren(surface, playerCard);
    restoreFocus(container, filters.querySelector("md-filter-chip"));
    container.dataset.sourcePoints = String(points.length);
    container.dataset.renderedPoints = String(points.length);
    updateHeatmapLinks(mapLinks, params);
  };
  render(initialSource);
}
export {
  renderHeatmapData
};
