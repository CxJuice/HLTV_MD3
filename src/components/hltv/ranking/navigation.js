import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { location } from "../../../core/navigation.js";
import { sourceImage } from "../../../data/source.js";

export function buildRankingNavigation(source) {
  const nav = source.querySelector(".nav");
  if (!nav) return null;
  const wrapper = createElement("nav", "md3r-navigation");
  wrapper.setAttribute("aria-label", "Ranking types");
  const tabs = createElement("div", "md3r-tabs");
  wrapper.append(tabs);
  const regions = nav.querySelector(".region-selector:not(.valve-region-selector)");
  const valve = nav.querySelector(".valve-region-selector");
  const panels = new Map();
  for (const group of [regions, valve]) {
    if (!group?.querySelector("a[href]")) continue;
    const panel = createElement("div", "md3r-region-panel");
    panel.dataset.regions = group === valve ? "valve" : "hltv";
    panel.id = "md3r-regions-" + panel.dataset.regions;
    panel.hidden = !group.classList.contains("open");
    for (const item of group.querySelectorAll("a[href]")) {
      const link = dataAnchor(item.getAttribute("href"), "md3r-region-link");
      if (item.matches(".sub-region-name,.sub-region-button")) link.classList.add("is-region");
      if (item.pathname === location.pathname || item.matches(".selected")) link.setAttribute("aria-current", "page");
      appendDataImage(link, sourceImage(item, "img"), "md3r-region-flag", "");
      link.append(createElement("span", "", item.textContent.trim()));
      panel.append(link);
    }
    panels.set(group, panel);
    wrapper.append(panel);
  }
  for (const item of nav.querySelectorAll(":scope > .navItem:not(.hidden):not([hidden])")) {
    const isValve = item.classList.contains("valve-ranking-nav");
    const panel = panels.get(isValve ? valve : regions);
    let tab;
    if (item.matches("a[href]")) {
      tab = dataAnchor(item.getAttribute("href"), "md3r-tab");
    } else if (item.matches(".ranking-open-region-selector") && panel) {
      tab = createNativeButton({ className: "md3r-tab md3r-regions" });
      tab.setAttribute("aria-controls", panel.id);
      tab.setAttribute("aria-expanded", String(!panel.hidden));
      const toggle = () => {
        panel.hidden = !panel.hidden;
        tab.setAttribute("aria-expanded", String(!panel.hidden));
        const valvePanel = panels.get(valve);
        if (panel !== valvePanel && valvePanel && valve.classList.contains("open")) valvePanel.hidden = !panel.hidden;
      };
      tab.addEventListener("click", toggle);
      wrapper.addEventListener("keydown", event => {
        if (event.key !== "Escape" || panel.hidden) return;
        toggle();
        tab.focus();
      });
    } else continue;
    if (isValve) tab.classList.add("is-valve");
    if (item.classList.contains("active")) tab.setAttribute("aria-current", "page");
    appendDataImage(tab, sourceImage(item, "img", 16), "md3r-tab-icon", "");
    tab.append(createElement("span", "", item.textContent.replace(/\s+/g, " ").trim()));
    tabs.append(tab);
  }
  return tabs.childElementCount ? wrapper : null;
}
