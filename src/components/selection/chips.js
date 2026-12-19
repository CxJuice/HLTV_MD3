import { materialControl } from "../foundation/material.js";
function createChipSet({ ariaLabel, className = "" } = {}) {
  return materialControl("md-chip-set", "chip-set", { ariaLabel, className });
}
function createFilterChip({ label, selected = false, removable, ...options } = {}) {
  const chip = materialControl("md-filter-chip", "chip", options, "filter");
  if (label != null) chip.label = label;
  chip.selected = Boolean(selected);
  if (removable != null) chip.removable = Boolean(removable);
  return chip;
}
function createFilterSet({ label, items, onSelect, className = "md3-result-filter-set" } = {}) {
  const set = createChipSet({ ariaLabel: label, className });
  for (const item of items) {
    const chip = createFilterChip({ label: item.label, selected: item.selected, disabled: item.disabled });
    chip.dataset.value = item.value;
    chip.addEventListener("click", () => {
      if (chip.disabled) return;
      for (const other of set.children) other.selected = other === chip;
      onSelect?.(item.value);
    });
    set.append(chip);
  }
  return set;
}
export {
  createChipSet,
  createFilterChip,
  createFilterSet
};
