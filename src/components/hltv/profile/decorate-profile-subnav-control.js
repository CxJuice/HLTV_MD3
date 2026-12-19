import { profileSubnavSelectedIndex } from "./subnav-selected-index.js";
import { profileSubnavHasSelectionState } from "./subnav-has-selection-state.js";
import { profileSubnavSelectionOverrides } from "../../../core/page-state.js";
function decorateProfileSubnavControl(source, output) {
  const group = source.parentElement;
  if (!group?.matches(".sub-navigation")) return;
  const sourceIndex = Array.from(group.children).indexOf(source);
  if (sourceIndex < 0) return;
  output.classList.add("md3p-profile-subnav-item");
  output.dataset.md3ProfileSubnavIndex = String(sourceIndex);
  const selected = sourceIndex === profileSubnavSelectedIndex(group);
  output.classList.toggle("is-active", selected);
  output.setAttribute("aria-selected", String(selected));
  if (!output.hasAttribute("role")) output.setAttribute("role", "tab");
  if (!["A", "BUTTON"].includes(output.tagName)) {
    output.tabIndex = 0;
    output.addEventListener("click", () => source.click());
    output.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        output.click();
      }
    });
  }
  const syncSelection = (selectedIndex) => {
    const outputGroup = output.parentElement;
    Array.from(group.children).forEach((item, index) => {
      const control = outputGroup?.querySelector(`[data-md3-profile-subnav-index="${index}"]`);
      if (!control) return;
      const isSelected = index === selectedIndex;
      control.classList.toggle("is-active", isSelected);
      control.setAttribute("aria-selected", String(isSelected));
    });
  };
  output.addEventListener("click", () => queueMicrotask(() => {
    const explicitIndex = Array.from(group.children).findIndex(profileSubnavHasSelectionState);
    if (explicitIndex >= 0) profileSubnavSelectionOverrides.delete(group);
    else profileSubnavSelectionOverrides.set(group, sourceIndex);
    syncSelection(profileSubnavSelectedIndex(group));
  }));
  syncSelection(profileSubnavSelectedIndex(group));
}
export {
  decorateProfileSubnavControl
};
