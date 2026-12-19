import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildCalendarEvent(source) {
  const href = source.getAttribute("href") || "";
  const title = sourceText(source, [".calendar-name"]) || source.getAttribute("title") || "";
  if (!href || !title) return null;
  const row = dataAnchor(href, "md3cal-event");
  const logo = sourceImage(source, ".calendar-logo.day-only, .calendar-logo:not(.night-only), img");
  if (logo) appendDataImage(row, logo, "md3cal-logo", "");
  const label = createElement("span", "md3cal-event-name", title);
  const dateText = sourceText(source, [".calendar-date"]);
  const date = createElement("span", "md3cal-event-date", dateText || "Dates to be announced");
  row.append(label, date);
  return row;
}
export {
  buildCalendarEvent
};
