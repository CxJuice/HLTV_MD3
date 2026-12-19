import { sourceRowData, sourceText } from "../../../data/source.js";
import { buildDataRow } from "../feed/row.js";
function buildHomeEvent(source) {
  const data = sourceRowData(source, {
    imageSelector: ".eventlogo.day-only, .event-logo, img:not(.night-only)",
    imageWidth: 64,
    titleSelectors: [".eventname", ".upcomingeventname", ".event-name", ".event-title", ".event-name-short", ".event-title-short"],
    metaSelectors: [".eventcountdown", ".days-left", ".event-countdown", ".event-date", ".date", ".over", ".live"]
  });
  const anchor = source.matches("a[href]") ? source : source.querySelector("a[href]");
  if (!data.href && anchor) data.href = anchor.getAttribute("href") || "";
  if (!data.title) data.title = anchor?.textContent?.replace(/\s+/g, " ").trim() || "";
  if (!data.meta) {
    data.meta = sourceText(source, [".live", ".over", ".eventcountdown", ".days-left", ".event-countdown", ".event-date", ".date"]);
  }
  return data.title ? buildDataRow(data, "event") : null;
}
export {
  buildHomeEvent
};
