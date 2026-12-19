import { createFilterPanel, adoptFilterPanel } from '../../selection/filters.js';
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { safeProfileHref } from "../profile/model.js";
import { location } from "../../../core/navigation.js";
import { createPillAction } from "../../actions/button.js";
import { renderProfileDataNode } from "../profile/data-node.js";
function buildTransfersFilterPanel(source) {
  const filterSource = source.querySelector(".transfer-filters");
  if (!filterSource) return null;
  const panel = createFilterPanel({ tag: "section", className: "md3t-filters md3t-card" });
  panel.setAttribute("aria-label", "Filter transfers");
  panel.append(createElement("h2", "md3t-section-title", "Filter transfers"));
  const fields = createElement("div", "md3t-filter-grid");
  Array.from(filterSource.querySelectorAll(":scope > .filter")).forEach((group, index) => {
    const title = sourceText(group, [".title"]) || "Filter";
    const selectSource = group.querySelector("select");
    if (selectSource) {
      const field = createElement("label", "md3t-filter-field", title);
      const control = createNativeControl({ tag: "select", className: "md3t-control", label: void 0 });
      const destinations = [];
      Array.from(selectSource.options).forEach((option, optionIndex) => {
        const rendered = createNativeControl({ tag: "option", className: "", label: option.textContent.replace(/\s+/g, " ").trim() });
        rendered.value = String(optionIndex);
        rendered.selected = option.selected;
        rendered.disabled = option.disabled;
        destinations.push(option.getAttribute("data-link") || "");
        control.append(rendered);
      });
      control.setAttribute("aria-label", title);
      control.addEventListener("change", () => {
        const destination = safeProfileHref(destinations[Number(control.value)] || "");
        if (destination) location.assign(destination);
      });
      field.append(control);
      fields.append(field);
      return;
    }
    const countrySource = group.querySelector("input.transfer-filter-country");
    if (countrySource) {
      const field = createElement("div", "md3t-filter-field");
      const label = createElement("label", "", title);
      const controls = createElement("div", "md3t-country-controls");
      const input = createNativeControl({ tag: "input", className: "md3t-control", label: void 0 });
      input.type = "search";
      input.value = countrySource.value || new URL(location.href).searchParams.get("country") || "";
      input.placeholder = countrySource.getAttribute("placeholder") || "Choose a country";
      input.setAttribute("aria-label", title);
      const listId = "hltv-md3-transfer-countries";
      input.setAttribute("list", listId);
      const datalist = document.createElement("datalist");
      datalist.id = listId;
      let countryLinks = {};
      try {
        countryLinks = JSON.parse(countrySource.getAttribute("data-country-search-loc") || "{}");
      } catch (_) {
      }
      Object.keys(countryLinks).forEach((country) => datalist.append(createNativeControl({ tag: "option", className: "", label: country })));
      const message = createElement("span", "md3t-country-message");
      const applyCountry = () => {
        const key = Object.keys(countryLinks).find((country) => country.toLowerCase() === input.value.trim().toLowerCase());
        const destination = key ? safeProfileHref(countryLinks[key]) : "";
        if (destination) location.assign(destination);
        else message.textContent = input.value.trim() ? "Choose a country from the suggestions." : "";
      };
      const apply = createPillAction({ label: "Apply", className: "md3t-apply-filter", primary: false, compact: false });
      apply.type = "button";
      apply.addEventListener("click", applyCountry);
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applyCountry();
        }
      });
      controls.append(input, datalist, apply);
      field.append(label, controls, message);
      fields.append(field);
      return;
    }
    const freeAgentsSource = group.querySelector("input.transfer-filter-free-agents");
    if (freeAgentsSource) {
      const field = createElement("label", "md3t-filter-toggle");
      const input = createNativeControl({ tag: "input", className: "", label: void 0 });
      input.type = "checkbox";
      input.checked = freeAgentsSource.checked;
      input.addEventListener("change", () => {
        const current = new URL(location.href);
        if (input.checked) {
          const enabled = new URL(freeAgentsSource.getAttribute("data-link") || "/transfers?freeAgentsOnly=true", location.href);
          current.searchParams.set("freeAgentsOnly", enabled.searchParams.get("freeAgentsOnly") || "true");
        } else current.searchParams.delete("freeAgentsOnly");
        current.searchParams.delete("page");
        location.assign(current.href);
      });
      field.append(input, createElement("span", "", title));
      fields.append(field);
      return;
    }
    const genericControl = group.querySelector("input,textarea,button");
    if (genericControl) {
      const field = createElement("label", "md3t-filter-field", title);
      const rendered = renderProfileDataNode(genericControl, { remaining: 80, images: 0 });
      if (rendered) field.append(rendered);
      fields.append(field);
    }
  });
  panel.append(fields);
  return adoptFilterPanel(panel);
}
export {
  buildTransfersFilterPanel
};
