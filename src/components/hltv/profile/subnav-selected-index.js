import { profileSubnavHasSelectionState } from "./subnav-has-selection-state.js";
import { profileSubnavSelectionOverrides } from "../../../core/page-state.js";
function profileSubnavSelectedIndex(group) {
  const items = Array.from(group?.children || []);
  const visibleItems = items.filter((item) => !item.hidden && !item.classList.contains("hidden"));
  const explicitItem = visibleItems.find(profileSubnavHasSelectionState);
  if (explicitItem) return items.indexOf(explicitItem);
  const rememberedIndex = profileSubnavSelectionOverrides.get(group);
  if (Number.isInteger(rememberedIndex) && visibleItems.includes(items[rememberedIndex])) return rememberedIndex;
  return visibleItems.length ? items.indexOf(visibleItems[0]) : -1;
}
export {
  profileSubnavSelectedIndex
};
