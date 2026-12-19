import { createTabs } from "../../navigation/tabs.js";
import { createIcon } from "../../foundation/svg.js";

const icons = {
  info: "M11 17h2v-6h-2v6Zm1-15a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm-1-11h2V7h-2v2Z",
  roster: "M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-3 0-6 1.5-6 4v2h12v-2c0-2.5-3-4-6-4Zm8 0-1.3.1A5 5 0 0 1 16 17v2h6v-2c0-2.5-3-4-6-4Z",
  matches: "M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM5 5h14v14H5V5Zm6 2h2v10h-2V7ZM7 9h2v6H7V9Zm8 0h2v6h-2V9Z",
  events: "M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2ZM5 6h14v3H5V6Zm14 14H5v-9h14v9Zm-12-7h4v4H7v-4Z",
  achievements: "M18 2H6v3H2v3a5 5 0 0 0 5 5h.5a6 6 0 0 0 3.5 2.9V19H7v2h10v-2h-4v-3.1a6 6 0 0 0 3.5-2.9h.5a5 5 0 0 0 5-5V5h-4V2ZM4 8V7h2v4a3 3 0 0 1-2-3Zm16 0a3 3 0 0 1-2 3V7h2v1ZM8 4h8v6a4 4 0 0 1-8 0V4Z",
  news: "M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM5 5h14v14H5V5Zm2 2h10v4H7V7Zm0 6h10v2H7v-2Zm0 4h7v1H7v-1Z",
  stats: "M4 13h4v8H4v-8Zm6-10h4v18h-4V3Zm6 6h4v12h-4V9Z"
};

function buildProfileTabs({ sourceTabs, selectedSource, panelId, label, onSelect }) {
  const tabs = createTabs({
    primary: true,
    className: "md3p-tabs",
    label,
    items: sourceTabs.map((source, index) => ({
      id: "hltv-md3-profile-tab-" + index,
      label: source.textContent.replace(/\s+/g, " ").trim(),
      value: source,
      panel: panelId,
      selected: source === selectedSource
    })),
    onSelect: (source, index) => onSelect?.(source, tabs.children[index])
  });
  tabs.autoActivate = true;
  Array.from(tabs.children).forEach((tab, index) => {
    tab.classList.add("md3p-tab");
    tab.inlineIcon = true;
    const key = (sourceTabs[index].dataset.contentId || "").replace(/^retired/i, "").replace(/Box$/i, "").toLowerCase();
    const iconKey = key === "teams" ? "roster" : /^(achievement|trophies)$/.test(key) ? "achievements" : key;
    const icon = createIcon(icons[iconKey] || icons.info, { className: "md3p-tab-icon" });
    icon.slot = "icon";
    tab.prepend(icon);
  });
  return tabs;
}
export { buildProfileTabs };
