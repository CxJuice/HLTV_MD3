function resultDataSource(native) {
  const source = native.cloneNode(true);
  let templates = source.querySelectorAll("template");
  while (templates.length) {
    templates.forEach((template) => template.replaceWith(template.content));
    templates = source.querySelectorAll("template");
  }
  return source;
}
function resultTooltipText(node) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const parts = [];
  for (let child; child = walker.nextNode(); ) {
    const text = child.textContent.replace(/\s+/g, " ").trim();
    if (text) parts.push(text);
  }
  return parts.join(" ").replace(/Click for round event details/g, "").trim();
}
function resultGraphRegistry(source) {
  const records = Array.from(source.querySelectorAll("[data-chartjs-config]")).map((node, index) => ({ node, id: "source-" + index, config: JSON.parse(node.getAttribute("data-chartjs-config")) }));
  const map = new Map(records.map((record) => [record.node, record]));
  return { records, used: /* @__PURE__ */ new Set(), read(node) {
    const record = map.get(node);
    if (record) this.used.add(record);
    return record;
  } };
}
function resultConfigModel(record, title, format = "number") {
  const c = record.config;
  const horizontal = c.options?.indexAxis === "y";
  const labels = c.data.labels || c.data.datasets[0].data.map((point, index) => point.category || point.x || String(index + 1));
  const seen = /* @__PURE__ */ new Set();
  const datasets = c.data.datasets.filter((dataset) => {
    if (!dataset.data?.length) return false;
    const signature = (dataset.label || "") + "|" + JSON.stringify(dataset.data.map((point) => typeof point === "object" ? point.value ?? point.y : point));
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
  const series = datasets.map((dataset, index) => ({ name: dataset.label || title, format, points: dataset.data.map((point) => ({ value: Number(typeof point === "object" ? point.value ?? point.y : point), display: point.label, detail: point.tooltip || "", relevant: point.isRelevant })), color: index ? "var(--md-sys-color-tertiary)" : "var(--md-sys-color-primary)" }));
  const axis = c.options?.scales?.[horizontal ? "x" : "y"];
  const references = (c.addOns || []).filter((addon) => addon.type === "referenceLines").flatMap((addon) => addon.lines.filter((line) => !line.zone).map((line) => ({ value: line.start, label: line.label || "" })));
  return { id: record.id, title, kind: horizontal ? "hbar" : c.type === "bar" ? "bar" : "line", labels: labels.map(String), series, min: axis?.min, max: axis?.max, references, axisFormat: format, hideAxis: horizontal && axis?.ticks?.display === false };
}
export {
  resultConfigModel,
  resultDataSource,
  resultGraphRegistry,
  resultTooltipText
};
