import { prepareEventSwissLayout } from "./prepare-event-swiss-layout.js";
import { nextComponentId } from "../../foundation/id.js";
import { pageFrame, PageResizeObserver } from "../../../core/resources.js";

const arrowLandingLength = 12;

function installEventSwissArrows(chart) {
  prepareEventSwissLayout(chart);
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.classList.add("md3ed-swiss-connectors");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "100%");
  const id = nextComponentId("md3ed-swiss-arrow");
  chart.append(svg);
  let pending = false, activeTarget = null;
  const draw = () => {
    pending = false;
    if (!chart.isConnected || chart.closest("[hidden]") || !chart.clientWidth) return;
    // With no viewBox the SVG uses CSS pixels. Read each box once and
    // commit all connectors together so path writes never force layout.
    const inverse = svg.getScreenCTM()?.inverse();
    if (!inverse) return;
    const boxes = new Map();
    const bounds = (element) => {
      if (boxes.has(element)) return boxes.get(element);
      const rect = element.getBoundingClientRect();
      const start = new DOMPoint(rect.left, rect.top).matrixTransform(inverse);
      const end = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse);
      const box = { left: start.x, top: start.y, right: end.x, height: end.y - start.y };
      boxes.set(element, box);
      return box;
    };
    const connectors = document.createDocumentFragment();
    const defs = document.createElementNS(ns, "defs");
    ["win", "loss"].forEach((kind) => {
      const marker = document.createElementNS(ns, "marker");
      marker.id = `${id}-${kind}`;
      marker.setAttribute("viewBox", `0 0 ${arrowLandingLength} 10`);
      marker.setAttribute("refX", String(arrowLandingLength));
      marker.setAttribute("refY", "5");
      marker.setAttribute("markerUnits", "userSpaceOnUse");
      marker.setAttribute("markerWidth", String(arrowLandingLength));
      marker.setAttribute("markerHeight", "10");
      marker.setAttribute("orient", "auto");
      const head = document.createElementNS(ns, "path");
      // The short solid stem keeps the arrowhead attached even if a loss dash
      // finishes in a gap.
      head.setAttribute("d", `M0 3.9H5V1L${arrowLandingLength} 5 5 9V6.1H0Z`);
      head.setAttribute("fill", `var(--md-sys-color-${kind === "win" ? "primary" : "error"})`);
      marker.append(head);
      defs.append(marker);
    });
    connectors.append(defs);
    const nodes = new Map(Array.from(chart.querySelectorAll("[data-swiss-record]"), (node) => [node.dataset.swissRecord, node]));
    const incoming = /* @__PURE__ */ new Map();
    nodes.forEach((node, record) => {
      const [wins, losses] = record.split(":").map(Number);
      if (!Number.isFinite(wins) || !Number.isFinite(losses) || wins >= 3 || losses >= 3) return;
      [`${wins + 1}:${losses}`, `${wins}:${losses + 1}`].forEach((key) => incoming.set(key, (incoming.get(key) || 0) + 1));
    });
    nodes.forEach((node, record) => {
      const [wins, losses] = record.split(":").map(Number);
      if (!Number.isFinite(wins) || !Number.isFinite(losses) || wins >= 3 || losses >= 3) return;
      ["win", "loss"].forEach((kind, index) => {
        const targetRecord = `${wins + (index === 0 ? 1 : 0)}:${losses + (index === 1 ? 1 : 0)}`;
        const target = nodes.get(targetRecord);
        if (!target) return;
        const a = bounds(node), b = bounds(target);
        const targetCard = bounds(target.closest(".md3ed-swiss-group"));
        const sameColumn = node.closest(".md3ed-swiss-round") === target.closest(".md3ed-swiss-round");
        const sx = a.right, sy = a.top + a.height / 2 + (index ? 8 : -8);
        const tx = sameColumn ? targetCard.right : targetCard.left;
        const ty = b.top + b.height / 2 + ((incoming.get(targetRecord) || 0) > 1 ? index ? -8 : 8 : 0);
        const path = document.createElementNS(ns, "path");
        const landing = tx + (sameColumn ? arrowLandingLength : -arrowLandingLength);
        const lane = sameColumn ? Math.max(sx, tx) + 16 + index * 5 : (sx + landing) / 2;
        const curve = sameColumn
          ? `C${lane} ${sy} ${lane} ${sy} ${lane} ${(sy + ty) / 2} S${lane} ${ty} ${landing} ${ty}`
          : `C${lane} ${sy} ${lane} ${ty} ${landing} ${ty}`;
        path.setAttribute("d", `M${sx} ${sy} ${curve} H${tx}`);
        path.dataset.from = record;
        path.dataset.to = targetRecord;
        path.dataset.outcome = kind;
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", `var(--md-sys-color-${index ? "error" : "primary"})`);
        path.setAttribute("stroke-width", "2.2");
        if (index) path.setAttribute("stroke-dasharray", "5 4");
        path.setAttribute("marker-end", `url(#${id}-${kind})`);
        const port = document.createElementNS(ns, "circle");
        port.setAttribute("cx", String(sx));
        port.setAttribute("cy", String(sy));
        port.setAttribute("r", "2.5");
        port.setAttribute("fill", `var(--md-sys-color-${index ? "error" : "primary"})`);
        connectors.append(path, port);
      });
    });
    svg.replaceChildren(connectors);
    if (activeTarget?.isConnected) highlight(activeTarget);
  };
  const repaint = () => {
    if (!pending) {
      pending = true;
      pageFrame(draw);
    }
  };
  const observer = new PageResizeObserver(() => {
    if (!chart.isConnected) observer.disconnect();
    else repaint();
  });
  observer.observe(chart);
  if (chart.parentElement) observer.observe(chart.parentElement);
  chart.querySelectorAll(".md3ed-swiss-group,.md3ed-swiss-round-head,.md3ed-swiss-outcome").forEach((node) => observer.observe(node));
  const highlight = (target) => {
    activeTarget = target;
    const group = target?.closest(".md3ed-swiss-group");
    const records = group ? [group.dataset.swissRecord, ...Array.from(group.querySelectorAll("[data-swiss-record]"), (node) => node.dataset.swissRecord)].filter(Boolean) : [];
    const related = new Set(records);
    chart.classList.toggle("has-swiss-focus", !!group);
    svg.querySelectorAll("path[data-from]").forEach((path) => {
      const active = records.includes(path.dataset.from) || records.includes(path.dataset.to);
      path.classList.toggle("is-related", active);
      if (active) {
        related.add(path.dataset.from);
        related.add(path.dataset.to);
      }
    });
    chart.querySelectorAll(".md3ed-swiss-group").forEach((card) => {
      const keys = [card.dataset.swissRecord, ...Array.from(card.querySelectorAll("[data-swiss-record]"), (node) => node.dataset.swissRecord)];
      card.classList.toggle("is-related", keys.some((key) => related.has(key)));
    });
  };
  chart.addEventListener("pointerover", (event) => highlight(event.target));
  chart.addEventListener("pointerleave", () => highlight(chart.contains(document.activeElement) ? document.activeElement : null));
  chart.addEventListener("focusin", (event) => highlight(event.target));
  chart.addEventListener("focusout", (event) => highlight(chart.contains(event.relatedTarget) ? event.relatedTarget : null));
  chart.addEventListener("md3-swiss-redraw", repaint);
  // ResizeObserver supplies the initial layout and subsequent font changes.
  return repaint;
}
export {
  installEventSwissArrows
};
