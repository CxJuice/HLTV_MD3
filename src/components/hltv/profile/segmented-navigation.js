import { createSegmentedButton } from "../../selection/segmented-button.js";
import { createElement } from "../../foundation/element.js";
import { profileSubnavSelectedIndex } from "./subnav-selected-index.js";

import { profileSubnavHasSelectionState } from "./subnav-has-selection-state.js";
import { profileSubnavSelectionOverrides } from "../../../core/page-state.js";
import { pageFrame } from "../../../core/resources.js";
function buildProfileSegmentedNavigation(sourceNav, onSelect) {
  const navigation = createElement("nav", "md3p-profile-subnav");
  navigation.setAttribute("role", "tablist");
  navigation.setAttribute("aria-label", sourceNav.getAttribute("aria-label") || "Section filters");
  const sourceItems = Array.from(sourceNav.children).filter((item) => !item.hidden && !item.classList.contains("hidden"));
  navigation.style.setProperty("--md3-profile-subnav-count", String(Math.max(1, sourceItems.length)));
  const selectedIndex = profileSubnavSelectedIndex(sourceNav);
  sourceItems.forEach((sourceItem, index) => {
    const sourceIndex = Array.from(sourceNav.children).indexOf(sourceItem);
    const button = createSegmentedButton({ className: "md3p-profile-subnav-item", label: sourceItem.textContent.replace(/\s+/g, " ").trim() });
    button.type = "button";
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(sourceIndex === selectedIndex));
    button.tabIndex = sourceIndex === selectedIndex ? 0 : -1;
    button.classList.toggle("is-active", sourceIndex === selectedIndex);
    const target = sourceItem.getAttribute("data-target") || "";
    if (target.startsWith("#")) button.setAttribute("aria-controls", "hltv-md3-subpanel-" + target.slice(1));
    button.addEventListener("click", () => {
      sourceItem.click();
      // Some profiles arrive without HLTV's sub-navigation handlers.
      if (target.startsWith("#") && sourceNav.closest(".playerProfile") && !profileSubnavHasSelectionState(sourceItem)) {
        for (const item of sourceItems) {
          const id = item.dataset.target?.slice(1);
          const panel = id && sourceNav.parentElement.querySelector("#" + CSS.escape(id));
          if (!panel) continue;
          item.classList.toggle("active", item === sourceItem);
          panel.hidden = item !== sourceItem;
          panel.classList.toggle("hidden", item !== sourceItem);
        }
      }
      const explicitIndex = Array.from(sourceNav.children).findIndex(profileSubnavHasSelectionState);
      if (explicitIndex >= 0) profileSubnavSelectionOverrides.delete(sourceNav);
      else profileSubnavSelectionOverrides.set(sourceNav, sourceIndex);
      pageFrame(() => {
        const restoreFocus = button.matches(":focus-within");
        const host = navigation.closest(".md3p-panel");
        onSelect?.();
        if (restoreFocus) host?.querySelector(".md3p-profile-subnav-item.is-active")?.focus({ preventScroll: true });
      });
    });
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const buttons = Array.from(navigation.querySelectorAll('[role="tab"]'));
      const current = buttons.indexOf(button);
      const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
      buttons[next]?.focus();
      buttons[next]?.click();
    });
    navigation.append(button);
  });
  return navigation;
}
export {
  buildProfileSegmentedNavigation
};
