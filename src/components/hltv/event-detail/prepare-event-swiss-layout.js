import { createElement } from "../../foundation/element.js";
function prepareEventSwissLayout(chart) {
  const rounds = chart.querySelectorAll(":scope > .md3ed-swiss-round");
  chart.style.setProperty("--md3ed-round-count", String(Math.max(1, rounds.length)));
  rounds.forEach((column) => {
    const head = createElement("div", "md3ed-swiss-round-head");
    const pools = createElement("div", "md3ed-swiss-pools");
    Array.from(column.children).forEach((node) => {
      (node.matches(".md3ed-swiss-group") ? pools : head).append(node);
    });
    ["is-advanced", "is-eliminated"].forEach((kind) => {
      const groups = Array.from(pools.querySelectorAll(":scope > ." + kind));
      groups.forEach((group) => {
        const record = group.dataset.swissRecord;
        const bucket = group.querySelector(".md3ed-swiss-outcome");
        if (bucket && record) bucket.dataset.swissRecord = record;
      });
      if (groups.length > 1) {
        groups.slice(1).forEach((group) => {
          groups[0].append(...group.querySelectorAll(".md3ed-swiss-outcome"));
          group.remove();
        });
      }
    });
    pools.querySelectorAll(":scope > .md3ed-swiss-group").forEach((group) => {
      const buckets = Array.from(group.querySelectorAll(".md3ed-swiss-outcome"));
      const title = group.querySelector(".md3ed-swiss-record");
      if (buckets.length) {
        const advanced = group.classList.contains("is-advanced");
        group.classList.toggle("has-record-buckets", buckets.length > 1);
        if (buckets.length > 1) {
          delete group.dataset.swissRecord;
          title.textContent = advanced ? "Advance · 3 wins" : "Eliminated · 3 losses";
          buckets.forEach((bucket) => {
            if (bucket.dataset.swissRecord) bucket.prepend(createElement("span", "md3ed-outcome-label", bucket.dataset.swissRecord));
          });
        } else {
          if (buckets[0].dataset.swissRecord) group.dataset.swissRecord = buckets[0].dataset.swissRecord;
          delete buckets[0].dataset.swissRecord;
        }
      } else if (/^\d+:\d+$/.test(group.dataset.swissRecord || "")) {
        const [wins, losses] = group.dataset.swissRecord.split(":").map(Number);
        const destinations = createElement("div", "md3ed-swiss-destinations");
        destinations.append(createElement("span", "is-win", `Win → ${wins + 1}:${losses}`), createElement("span", "is-loss", `Loss → ${wins}:${losses + 1}`));
        group.append(destinations);
      }
    });
    column.append(head, pools);
  });
}
export {
  prepareEventSwissLayout
};
