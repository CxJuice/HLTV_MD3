import { createNativeButton } from "../../actions/native-button.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { createElement } from "../../foundation/element.js";
import { decorateProfileSubnavControl } from "./decorate-profile-subnav-control.js";
import { preservedTypeaheadPlaceholders } from "../../../core/page-state.js";

const safeTypes = /* @__PURE__ */ new Set(["text", "search", "email", "url", "tel", "number", "date", "month", "week", "time", "datetime-local", "password", "range", "color"]);

export function preservePlayerSearch(source, searchInput) {
  if (!searchInput.hasAttribute("aria-label")) {
    const playerSide = searchInput.getAttribute("data-is-player1");
    const visibleLabel = source.closest(".player-and-filter")?.querySelector(":scope > span")?.textContent.replace(/\s+/g, " ").trim();
    const fallbackLabel = searchInput.getAttribute("placeholder")?.replace(/\s+/g, " ").trim();
    searchInput.setAttribute(
      "aria-label",
      playerSide === "true" ? "Compare player 1" : playerSide === "false" ? "Compare player 2" : visibleLabel || fallbackLabel || "Search player"
    );
  }
  if (!preservedTypeaheadPlaceholders.has(source)) {
    const placeholder = document.createComment("HLTV MD3 typeahead source position");
    source.before(placeholder);
    preservedTypeaheadPlaceholders.set(source, placeholder);
  }
  source.classList.add("md3p-preserved-typeahead");
  return source;
}

function applyFieldLabel(source, control) {
  const label = source.getAttribute("aria-label") || source.labels?.[0]?.textContent?.replace(/\s+/g, " ").trim();
  if (label) control.setAttribute("aria-label", label);
}

function syncTextField(source, control) {
  applyFieldLabel(source, control);
  for (const type of ["input", "change"]) {
    control.addEventListener(type, () => {
      source.value = control.value;
      source.dispatchEvent(new Event(type, { bubbles: true }));
    });
  }
  return control;
}

export function renderProfileButton(source, budget) {
  if (source.getAttribute("aria-haspopup") === "listbox") {
    const sourceOptions = Array.from(source.parentElement?.querySelectorAll('[role="listbox"] [role="option"]') || []);
    if (sourceOptions.length) {
      const select = createNativeControl({ tag: "select", className: "md3p-data-select md3p-data-listbox", label: void 0 });
      const accessibleName = source.getAttribute("aria-label") || source.textContent.replace(/\s+/g, " ").trim();
      if (accessibleName) select.setAttribute("aria-label", accessibleName);
      sourceOptions.forEach((sourceOption, index) => {
        const value = sourceOption.getAttribute("data-value") || String(index);
        const option = createNativeControl({ tag: "option", className: "", label: sourceOption.textContent.replace(/\s+/g, " ").trim() });
        option.value = value;
        option.selected = sourceOption.getAttribute("aria-selected") === "true" || sourceOption.classList.contains("selected");
        option.disabled = sourceOption.getAttribute("aria-disabled") === "true";
        select.append(option);
      });
      select.addEventListener("change", () => {
        const sourceOption = sourceOptions.find((option, index) => (option.getAttribute("data-value") || String(index)) === select.value);
        sourceOption?.click();
      });
      return select;
    }
  }
  const isCarouselPrevious = source.hasAttribute("data-carousel-slider-previous");
  const isCarouselNext = source.hasAttribute("data-carousel-slider-next");
  if ((isCarouselPrevious || isCarouselNext) && source.closest(".travel-calendar-carousel")) return null;
  const buttonText = source.textContent.replace(/\s+/g, " ").trim();
  const accessibleLabel = source.getAttribute("aria-label") || source.title || (isCarouselPrevious ? "Previous events" : isCarouselNext ? "Next events" : "");
  const visibleLabel = buttonText || (isCarouselPrevious ? "‹" : isCarouselNext ? "›" : accessibleLabel || "Open");
  const button = createNativeButton({ className: "md3p-data-button" + (isCarouselPrevious || isCarouselNext ? " md3p-carousel-arrow" : ""), label: visibleLabel });
  button.type = "button";
  if (accessibleLabel) button.setAttribute("aria-label", accessibleLabel);
  decorateProfileSubnavControl(source, button);
  button.addEventListener("click", () => {
    source.click();
    budget.onSourceChange?.();
  });
  return button;
}

export function renderProfileSelect(source) {
  const select = createNativeControl({ tag: "select", className: "md3p-data-select", label: void 0 });
  select.multiple = source.multiple;
  select.size = source.size;
  select.name = source.name;
  select.required = source.required;
  select.disabled = source.disabled;
  applyFieldLabel(source, select);
  Array.from(source.options).forEach((option) => {
    const rendered = createNativeControl({ tag: "option", className: "", label: option.textContent.trim() });
    rendered.value = option.value;
    rendered.selected = option.selected;
    rendered.disabled = option.disabled;
    select.append(rendered);
  });
  select.addEventListener("change", () => {
    if (source.multiple) {
      Array.from(source.options).forEach((option, index) => {
        option.selected = Boolean(select.options[index]?.selected);
      });
    } else source.value = select.value;
    source.dispatchEvent(new Event("change", { bubbles: true }));
  });
  return select;
}

export function renderProfileInput(source) {
  if (["checkbox", "radio"].includes(source.type)) {
    const label = createElement("label", "md3p-data-check");
    const input = createNativeControl({ tag: "input", className: "", label: void 0 });
    input.type = source.type;
    input.checked = source.checked;
    input.addEventListener("change", () => source.click());
    label.append(input, createElement("span", "", source.getAttribute("aria-label") || source.closest("label")?.textContent || source.parentElement?.textContent || "Filter"));
    return label;
  }
  const type = (source.type || "text").toLowerCase();
  if (type === "hidden") return null;
  if (type === "file") {
    const button = createNativeButton({ className: "md3p-data-button md3p-data-file-button", label: source.files?.[0]?.name || source.getAttribute("aria-label") || source.getAttribute("placeholder") || "Choose file" });
    button.type = "button";
    button.addEventListener("click", () => source.click());
    source.addEventListener("change", () => {
      button.textContent = source.files?.[0]?.name || "Choose file";
    });
    return button;
  }
  if (["submit", "reset", "button", "image"].includes(type)) {
    const button = createNativeButton({ className: "md3p-data-button", label: source.value || source.getAttribute("aria-label") || "Continue" });
    if (type === "submit" && source.form?.matches(".forum-search-form")) {
      button.type = "submit";
      return button;
    }
    button.type = "button";
    button.addEventListener("click", () => source.click());
    return button;
  }
  const control = createNativeControl({ tag: "input", className: "md3p-data-input", label: void 0 });
  control.type = safeTypes.has(type) ? type : "text";
  control.value = source.value;
  ["placeholder", "min", "max", "step", "minlength", "maxlength", "autocomplete", "inputmode", "name"].forEach((attribute) => {
    if (source.hasAttribute(attribute)) control.setAttribute(attribute, source.getAttribute(attribute));
  });
  if (source.required) control.required = true;
  if (source.disabled) control.disabled = true;
  return syncTextField(source, control);
}

export function renderProfileTextarea(source) {
  const control = createNativeControl({ tag: "textarea", className: "md3p-data-input", label: source.value });
  control.value = source.value;
  if (source.hasAttribute("placeholder")) control.setAttribute("placeholder", source.getAttribute("placeholder"));
  if (source.maxLength >= 0) control.maxLength = source.maxLength;
  if (source.required) control.required = true;
  return syncTextField(source, control);
}

export function createProfileForm(source) {
  const output = createElement("form", "md3p-data-form");
  if (source.matches(".forum-search-form")) {
    output.classList.add("md3p-search-form");
    output.action = source.getAttribute("action") || "/forums/search";
  }
  output.method = source.method || "get";
  output.addEventListener("submit", (event) => {
    event.preventDefault();
    if (typeof source.requestSubmit === "function") source.requestSubmit();
    else HTMLFormElement.prototype.submit.call(source);
  });
  return output;
}
