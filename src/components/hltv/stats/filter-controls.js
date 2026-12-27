import { pageListen } from "../../../core/resources.js";
import { createElement } from "../../foundation/element.js";
import { materialControl } from "../../foundation/material.js";
import { createIcon } from "../../foundation/svg.js";

export function installToolsToggle(tools) {
  const toggle = createElement("button", "md3ts-toggle");
  toggle.append(createIcon("M3 6h18M3 12h18M3 18h18M15 3v6M8 9v6M16 15v6"),
    createElement("span", "", "Stats tools"), createElement("span", "md3ts-tool-summary"));
  toggle.id = "md3ts-tools-trigger";
  tools.setAttribute("aria-labelledby", toggle.id);
  tools.setAttribute("role", "region");
  toggle.type = "button";
  toggle.setAttribute("aria-controls", tools.id);
  toggle.setAttribute("aria-expanded", String(!tools.hidden));
  toggle.addEventListener("click", () => {
    const opening = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(opening));
    const height = tools.getBoundingClientRect().height;
    const opacity = tools.hidden ? 0 : Number(getComputedStyle(tools).opacity);
    tools.getAnimations().forEach(animation => animation.cancel());
    if (toggle.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tools.hidden = toggle.hidden || !opening;
      return;
    }
    tools.hidden = false;
    const frames = [{ height: height + "px", opacity, overflow: "clip" },
      { height: (opening ? tools.scrollHeight : 0) + "px", opacity: opening ? 1 : 0, overflow: "clip" }];
    const animation = tools.animate(frames, {
      duration: opening ? 250 : 150,
      easing: opening ? "cubic-bezier(.05,.7,.1,1)" : "cubic-bezier(.3,0,.8,.15)"
    });
    animation.onfinish = () => { tools.hidden = toggle.hidden || toggle.getAttribute("aria-expanded") !== "true"; };
  });
  tools.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || tools.hidden) return;
    toggle.click();
    toggle.focus();
  });
  tools.before(toggle);
}

// Keep native menu nodes in place so source filter updates still work.
function installCompactFilters(menu, index) {
  const title = menu.previousElementSibling?.querySelector(".standard-headline");
  if (!title || title.parentElement.querySelector(".md3ts-filter-toggle")) return;
  const button = createElement("button", "md3ts-filter-toggle", title.textContent.trim());
  button.type = "button";
  button.append(createIcon("M6 9l6 6 6-6"));
  menu.id ||= "md3ts-filter-menu-" + index;
  button.setAttribute("aria-controls", menu.id);
  const expanded = menu.matches(":focus-within") || Boolean(menu.querySelector(
    ".stats-filter-chip.active:not(:has(> .stats-filter-chip-toggle .role-pill--everyone)), .stats-filter-chip-option.selected[data-chip-active]"
  ));
  button.setAttribute("aria-expanded", String(expanded));
  button.addEventListener("click", () => {
    button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
  });
  title.after(button);
}

export function decorateFilterControls(root) {
  root.querySelectorAll(".stats-filters > .stats-filter-menu").forEach(installCompactFilters);
  for (const option of root.querySelectorAll(".stats-filter-chip-option.disabled:not([href])")) {
    option.setAttribute("aria-disabled", "true");
  }
  const preview = root.querySelector(".md3ts-tool-summary");
  if (preview) {
    const selected = root.querySelectorAll(".md3ts-tools .md3so-filter-group.is-selected:not([hidden])");
    preview.replaceChildren(...Array.from(selected, button => {
      const item = createElement("span");
      for (const part of button.querySelectorAll(":scope > span")) item.append(createElement("span",
        part.classList.contains("md3-country-name") ? "md3-country-name" : "", part.textContent));
      return item;
    }));
  }
  for (const field of root.querySelectorAll(".md3so-search .search-input-con,.md3sl-search")) {
    if (!field.querySelector(".md3ts-search-icon")) {
      field.prepend(createIcon("M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0", { className: "md3ts-search-icon" }));
    }
  }
  for (const control of root.querySelectorAll(".md3ts-toggle,.md3so-filter-group,.stats-filter-chip-toggle,.md3ts-advanced summary,.md3so-nav-link,.stats-table-padding-button")) {
    if (!control.querySelector("md-ripple")) control.append(materialControl("md-ripple", "ripple"));
  }
}

// Both sets of triggers share one menu controller and retain the original option URLs.
export function supportFilterMenus(root) {
  let opened;
  function position(button, menu) {
    const anchor = button.getBoundingClientRect();
    const below = window.innerHeight - anchor.bottom - 16;
    const above = anchor.top - 88;
    const up = below < Math.min(menu.scrollHeight, 430) && above > below;
    const wrapper = button.parentElement.getBoundingClientRect();
    menu.style.top = up ? "auto" : (anchor.bottom - wrapper.top + 4) + "px";
    menu.style.bottom = up ? (wrapper.bottom - anchor.top + 4) + "px" : "auto";
    menu.style.maxHeight = Math.min(430, Math.max(100, up ? above : below)) + "px";
    align(menu);
    menu.style.transformOrigin = (anchor.left + anchor.width / 2 - wrapper.left - menu.offsetLeft) + "px " + (up ? "bottom" : "top");
  }
  function align(menu) {
    menu.style.left = "0";
    const left = menu.parentElement.getBoundingClientRect().left;
    const shift = Math.min(0, document.documentElement.clientWidth - 12 - left - menu.offsetWidth);
    menu.style.left = Math.max(12 - left, shift) + "px";
  }
  function close() {
    if (!opened) return;
    if (opened.menu.classList.contains("md3so-options")) opened.menu.hidden = true;
    else opened.menu.classList.add("hidden");
    opened.button.setAttribute("aria-expanded", "false");
    opened = null;
  }
  pageListen(document, "keydown", event => {
    if (event.key !== "Escape") return;
    if (!opened) return;
    event.preventDefault();
    opened.button.focus();
    close();
  }, true);
  pageListen(window, "resize", close);
  pageListen(document, "focusin", event => {
    if (opened && !opened.button.contains(event.target) && !opened.menu.contains(event.target)) close();
  });
  pageListen(document, "click", event => {
    const button = event.target.closest?.(".stats-filter-chip-toggle,.md3so-filter-group");
    if (opened?.menu.contains(event.target)) return;
    const own = button && root.contains(button);
    const local = own && button.classList.contains("md3so-filter-group");
    const menu = own && (local ? button.nextElementSibling : button.parentElement.querySelector(".stats-filter-chip-options"));
    const closing = button && button === opened?.button && button.getAttribute("aria-expanded") === "true";
    close();
    if (!menu) return;
    // Own only the trigger. Keep links, form input and native option handlers intact.
    event.preventDefault();
    event.stopPropagation();
    if (closing) return;
    opened = { button, menu };
    button.setAttribute("aria-expanded", "true");
    if (local) menu.hidden = false;
    else menu.classList.remove("hidden");
    if (window.innerWidth > 1000 || local) position(button, menu);
    else align(menu);
  }, true);
}
