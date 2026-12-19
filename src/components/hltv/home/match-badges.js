import { isNationalTeam } from "../../../data/national-team.js";
import { saveFlagSettings } from "../../../core/flag-settings.js";
import { pageListen } from "../../../core/resources.js";
import { createTeamLogoIndex, linkedTeamId } from "./team-logos.js";
import { createElement } from "../../foundation/element.js";
import { createNativeButton } from "../../actions/native-button.js";
import { appendDataImage } from "../../media/image.js";

export function installMatchBadges(root, module) {
  let showLogos;
  const logos = createTeamLogoIndex();
  const requested = new Set();
  const failed = new Set();
  let indexed = false;
  function render(badge) {
    if (!showLogos) return;
    if (!indexed) {
      logos.index(document);
      indexed = true;
    }
    const entry = logos.find(badge.dataset.teamName, badge.dataset.teamId, failed);
    if (!entry || entry.placeholder) {
      // Compact rows only have flags. Share each lookup across all rows and
      // include the results archive for teams no longer on the schedule.
      if (!requested.has("/matches")) void loadMissing("/matches");
      if (!requested.has("/results")) void loadMissing("/results");
      if (!entry) return;
    }
    const { logo } = entry;
    if (badge.dataset.logoSrc === logo.src) return;
    badge.replaceChildren();
    badge.dataset.logoSrc = logo.src;
    const image = appendDataImage(badge, logo, "md3n-match-team-logo", "");
    image.addEventListener("error", () => {
      if (image.parentNode !== badge) return;
      const alternate = [logo.lightSrc, logo.darkSrc].find(url => url && url !== image.src);
      if (alternate && image.dataset.md3LightSrc) {
        delete image.dataset.md3LightSrc;
        delete image.dataset.md3DarkSrc;
        image.src = alternate;
        return;
      }
      failed.add(logo.src);
      image.remove();
      delete badge.dataset.logoSrc;
      render(badge);
    });
  }
  async function loadMissing(path) {
    requested.add(path);
    try {
      const response = await fetch(path, { credentials: "same-origin" });
      if (!response.ok) return;
      const template = document.createElement("template");
      template.innerHTML = await response.text();
      logos.index(template.content);
      root.querySelectorAll(".md3-team-badge").forEach(render);
    } catch { /* Retain the initial when the listing is unavailable. */ }
  }
  const controls = module && createElement("div", "md3n-match-badges");
  function sync() {
    showLogos = document.documentElement.hasAttribute("data-hltv-md3-team-logos");
    if (module) {
      module.section.dataset.badges = showLogos ? "logos" : "flags";
      for (const button of controls.children) button.setAttribute("aria-pressed", String(button.value === module.section.dataset.badges));
    }
    if (showLogos) root.querySelectorAll(".md3-team-badge").forEach(render);
  }
  if (controls) {
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Team symbols");
    for (const [value, label] of [["logos", "Team logos"], ["flags", "Flags"]]) {
      const button = createNativeButton({ label, onClick: () => saveFlagSettings({ logos: value === "logos" }) });
      button.value = value;
      controls.append(button);
    }
    module.content.prepend(controls);
  }
  pageListen(document, "md3-team-logos", sync);
  sync();
  function addBadge(row, name, flag, teamId = linkedTeamId(row)) {
    if (!name || isNationalTeam(name, flag)) return;
    const badge = createElement("span", "md3-team-badge");
    badge.setAttribute("aria-hidden", "true");
    badge.dataset.teamName = name;
    if (teamId && teamId !== "0") badge.dataset.teamId = teamId;
    badge.dataset.initial = name.slice(0, 1).toUpperCase();
    row.prepend(badge);
    render(badge);
  }
  addBadge.refresh = scope => scope.querySelectorAll(".md3-team-badge").forEach(render);
  return addBadge;
}
