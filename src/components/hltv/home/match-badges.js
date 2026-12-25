import { isNationalTeam } from "../../../data/national-team.js";
import { pageListen, PageIntersectionObserver } from "../../../core/resources.js";
import { createTeamLogoIndex, linkedTeamId } from "./team-logos.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { requestPageText } from "../../../core/data-client.js";

export function installMatchBadges(root) {
  let showLogos;
  const logos = createTeamLogoIndex();
  const requested = new Set();
  const failed = new Set();
  let indexed = false;
  let fetching = false;
  let nearby = !PageIntersectionObserver;
  if (!nearby) {
    const observer = new PageIntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearby = true;
      observer.disconnect();
      sync();
    }, { rootMargin: "240px 0px" });
    observer.observe(root);
  }
  function render(badge) {
    if (!showLogos || !nearby) return;
    if (!indexed) {
      logos.index(document);
      indexed = true;
    }
    const entry = logos.find(badge.dataset.teamName, badge.dataset.teamId, failed);
    if (!entry || entry.placeholder) {
      // Compact rows only have flags. Share each lookup across all rows and
      // include the results archive for teams no longer on the schedule.
      const next = ["/matches", "/results"].find(path => !requested.has(path));
      if (!fetching && next) void loadMissing(next);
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
    fetching = true;
    requested.add(path);
    try {
      const template = document.createElement("template");
      template.innerHTML = await requestPageText(path, { ttl: 30000, priority: "low" });
      if (root.isConnected) logos.index(template.content);
    } catch { /* Try the other listing if still needed. */ }
    finally {
      fetching = false;
      if (root.isConnected) sync();
    }
  }
  function sync() {
    showLogos = document.documentElement.hasAttribute("data-hltv-md3-team-logos");
    if (showLogos) root.querySelectorAll(".md3-team-badge").forEach(render);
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
