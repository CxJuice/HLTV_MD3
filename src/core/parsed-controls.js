import { VM_SPA } from "./config.js";
import { installParsedPins } from "../components/hltv/matches/parsed-pins.js";
import { navigationState, nativeLocation, pageHistory } from "./navigation-state.js";

export function installParsedSourceAdapters() {
  if (VM_SPA) installParsedPins();
  document.querySelectorAll(".tab[data-content-id]").forEach((tab) => tab.addEventListener("click", () => {
    const tabs = Array.from(tab.parentElement.querySelectorAll(".tab[data-content-id]"));
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      const panel = document.getElementById(item.dataset.contentId);
      if (panel) {
        panel.classList.toggle("hidden", !selected);
        panel.hidden = !selected;
      }
    });
    // Material tabs can emit change after popstate finishes. Re-pushing the
    // restored hash at that point would discard the browser's forward entry.
    const hash = "#tab-" + tab.dataset.contentId;
    if (navigationState.spaNavigation?.phase !== "render" && !navigationState.spaSyncingHash && nativeLocation.hash !== hash) {
      pageHistory.pushState(window.history.state, "", hash);
    }
  }));
  document.querySelectorAll('[data-target^="#"]').forEach((item) => item.addEventListener("click", () => {
    const target = document.querySelector(item.getAttribute("data-target"));
    if (!target) return;
    Array.from(item.parentElement.children).filter((node) => node.hasAttribute("data-target")).forEach((node) => {
      const selected = node === item;
      node.classList.toggle("selected", selected);
      node.classList.toggle("active", selected);
      const panel = document.querySelector(node.getAttribute("data-target"));
      if (panel) {
        panel.hidden = !selected;
        panel.classList.toggle("hidden", !selected);
      }
    });
  }));
  document.querySelectorAll("#clear-all,.matches-sidebar-filter-clear-all").forEach((clear) => clear.addEventListener("click", () => {
    const section = clear.id === "clear-all" ? document.querySelector(".matches-v4") : clear.closest(".matches-filter-section");
    section?.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.checked = false;
    });
    section?.dispatchEvent(new Event("change", { bubbles: true }));
  }));
  document.querySelectorAll("[matches-sort-by-toggle]").forEach((toggle) => toggle.addEventListener("click", () => {
    document.querySelectorAll("[matches-sort-by-toggle]").forEach((item) => item.classList.toggle("active", item === toggle));
  }));
  document.querySelectorAll("[star-filter-icon]").forEach((icon) => icon.addEventListener("click", () => {
    const enabled = icon.getAttribute("star-filter-icon") !== "enable";
    document.querySelectorAll("[star-filter-icon]").forEach((item) => {
      item.style.display = item.getAttribute("star-filter-icon") === "enable" === enabled ? "" : "none";
    });
    const input = document.querySelector("#star-selected");
    if (input) {
      input.checked = enabled;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }));
}

export function syncProfileNavigationHash(hash) {
  const sourceTab = document.querySelector('.tab[data-content-id="' + CSS.escape(hash.replace(/^#tab-/, "") || "infoBox") + '"]');
  const index = sourceTab ? Array.from(sourceTab.parentElement.querySelectorAll(".tab[data-content-id]")).indexOf(sourceTab) : -1;
  const button = index >= 0 ? document.querySelectorAll('.md3p-tabs [role="tab"]')[index] : null;
  if (!button || button.getAttribute("aria-selected") === "true") return;
  navigationState.spaSyncingHash = true;
  try {
    button.click();
  } finally {
    navigationState.spaSyncingHash = false;
  }
}
