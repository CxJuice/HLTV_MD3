import { createElement } from "../../foundation/element.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { createNativeButton } from "../../actions/native-button.js";
import { location } from "../../../core/navigation.js";

// The native slider's disabled readouts stay empty on parsed SPA routes.
// Use HLTV's bounds and query keys on both direct and in-app navigation.
export function addStatsAgeFilter(options, button) {
  const slider = options.querySelector(".filter-age-range[data-filter-min][data-filter-max]");
  if (!slider) return;
  const { filterMin, filterMax } = slider.dataset;
  if (!(Number(filterMin) < Number(filterMax))) return;
  const params = new URLSearchParams(location.search);
  const form = createElement("form", "md3so-age");
  form.method = "get";
  form.action = location.pathname;
  const [min, max] = ["minAge", "maxAge"].map((name, index) => {
    const label = createElement("label");
    const input = createNativeControl({ name });
    input.type = "number";
    input.inputMode = "numeric";
    input.min = filterMin;
    input.max = filterMax;
    input.placeholder = index ? filterMax : filterMin;
    input.value = params.get(name) || "";
    label.append(createElement("span", "", index ? "Max age" : "Min age"), input);
    form.append(label);
    return input;
  });
  const applied = Boolean(min.value || max.value);
  if (applied) {
    const range = min.value && max.value ? min.value + "–" + max.value : min.value ? "≥ " + min.value : "≤ " + max.value;
    button.classList.add("is-selected");
    button.append(createElement("span", "md3so-choice", range));
  }
  const apply = createNativeButton({ label: "Apply", className: "md3so-age-apply" });
  apply.type = "submit";
  const clear = createNativeButton({ label: "Clear", className: "md3so-age-clear" });
  function update() {
    max.min = min.validity.valid && min.value ? min.value : filterMin;
    clear.disabled = !applied && !min.value && !max.value;
  }
  form.addEventListener("input", update);
  clear.addEventListener("click", () => {
    min.value = max.value = "";
    update();
    if (applied) form.requestSubmit();
    else min.focus();
  });
  // The SPA GET handler also uses FormData. Preserve repeated filters and
  // reset pagination, without sending an empty age as a numeric limit.
  form.addEventListener("formdata", ({ formData }) => {
    for (const name of ["minAge", "maxAge"]) {
      if (!formData.get(name)) formData.delete(name);
    }
    for (const [key, value] of new URLSearchParams(location.search)) {
      if (!["minAge", "maxAge", "offset"].includes(key)) formData.append(key, value);
    }
  });
  update();
  form.append(apply, clear);
  options.append(form);
}
