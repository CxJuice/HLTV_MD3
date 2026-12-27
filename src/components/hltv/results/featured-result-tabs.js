import {createTabPanel} from "../../navigation/tab-panel.js";
import { createTabTrigger } from "../../navigation/tab-trigger.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";

import { sourceImage } from "../../../data/source.js";
import { buildResultCard } from "./result-card.js";
function buildFeaturedResultTabs(source) {
  if (!source) return null;
  const tabs = Array.from(source.querySelectorAll(".tab-holder .tab"));
  const sourcePanels = Array.from(source.querySelectorAll(".tab-content-holder .tab-content"));
  if (!tabs.length || !sourcePanels.length) return null;
  const section = createCard({ tag: "section", className: "md3r-featured-module", label: void 0 });
  section.append(createElement("h2", "md3r-section-title", "Featured results"));
  const tablist = createElement("div", "md3r-event-tabs");
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", "Featured results");
  const panelList = createElement("div", "md3r-event-panels");
  const buttons = [];
  const initial = Math.max(0, tabs.findIndex(tab => tab.classList.contains("active")));
  tabs.forEach((tab, index) => {
    const id = tab.getAttribute("data-content-id") || String(index);
    const active = index === initial;
    const button = createTabTrigger({ className: "md3r-event-tab", label: tab.querySelector("span")?.textContent?.trim() || tab.textContent.trim() });
    button.type = "button";
    button.id = "md3r-tab-" + id;
    button.tabIndex = active ? 0 : -1;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(active));
    button.setAttribute("aria-controls", "md3r-panel-" + id);
    if (active) button.classList.add("is-active");
    const eventLogo = sourceImage(tab, ".event-logo.day-only, .event-logo:not(.night-only), img:not(.night-only)");
    if (eventLogo) {
      const image = createElement("img", "md3r-tab-logo");
      image.src = eventLogo.src;
      image.alt = "";
      button.prepend(image);
    }
    buttons.push(button);
    tablist.append(button);
    const panelSource = sourcePanels.find((item) => item.id === id) || sourcePanels[index];
    const panel = createElement("div", "md3r-featured-results");
    panel.id = "md3r-panel-" + id;
    createTabPanel({element:panel});
    panel.setAttribute("aria-labelledby", button.id);
    panel.hidden = !active;
    Array.from(panelSource?.querySelectorAll(".result-con") || []).forEach((row) => {
      const card = buildResultCard(row);
      if (card) panel.append(card);
    });
    panelList.append(panel);
    button.addEventListener("click", () => {
      buttons.forEach((item) => {
        const selected = item === button;
        item.tabIndex = selected ? 0 : -1;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-selected", String(selected));
      });
      Array.from(panelList.children).forEach((item) => {
        item.hidden = item.id !== panel.id;
      });
    });
  });
  tablist.addEventListener("keydown", event => {
    const index = buttons.indexOf(event.target);
    if (index < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
      (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus();
    buttons[next].click();
  });
  section.append(tablist, panelList);
  return section;
}
export {
  buildFeaturedResultTabs
};
