import { attachExpansion } from "../../containment/expansion.js";
import { createElement } from "../../foundation/element.js";
import { disclosureIdentity, disclosureStorageKey, readDisclosureStates } from "../../state/disclosures.js";
function homeDisclosure(section, open, root) {
  attachExpansion(section, open);
  const header = section.querySelector(":scope > .md3-result-section-header");
  const body = section.querySelector(":scope > .md3-result-section-body");
  const title = header?.querySelector("h2");
  if (!header || !body || !title || section.dataset.md3HomePanel === "true") return section;
  section.dataset.md3HomePanel = "true";
  const actions = header.querySelector(".md3-card-header-actions");
  const navigation = Array.from(actions?.children || []).filter((node) => !node.matches(".md3-result-disclosure-toggle,.md3n-star-filter"));
  if (navigation.length) {
    const footer = createElement("div", "md3n-module-footer");
    const more = body.querySelector(".md3n-match-more");
    if (more) {
      // Keep the previous expansion preference when moving the control out of its group.
      if (root) more.dataset.md3DisclosureStorageKey = disclosureStorageKey(more, root);
      navigation.forEach(action => { action.dataset.density = "standard"; });
      footer.append(more);
    }
    footer.append(...navigation);
    body.append(footer);
  }
  const heading = createElement("div", "md3n-home-card-heading");
  title.before(heading);
  heading.append(title);
  const count = section.querySelector(".md3n-list")?.children.length || 0;
  const counted = (noun) => count + " " + noun + (count === 1 ? "" : "s");
  let description = "";
  if (section.matches(".md3n-ranking-module")) description = counted("team");
  else if (section.matches(".md3n-events-module")) description = counted("event");
  else if (section.matches(".md3n-fpl-module")) description = counted("player");
  else if (section.matches(".md3n-activity-module")) description = counted("discussion");
  else if (section.matches(".md3n-transfers")) description = counted("latest move");
  else if (section.matches(".md3n-result-module")) description = count + (count === 1 ? " recent match" : " recent matches");
  else if (section.matches(".md3n-player-module")) description = section.querySelector(".md3n-player-name")?.textContent || "";
  else if (section.matches(".md3n-gallery-module")) description = "HLTV photo archive";
  if (description) heading.append(createElement("p", "md3n-home-card-description", description));
  header.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.target.closest("button,a,[href],md-icon-button")) return;
    header.querySelector(".md3-result-disclosure-toggle")?.click();
  });
  if (root) {
    const toggle = header.querySelector(".md3-result-disclosure-toggle");
    const key = disclosureStorageKey(toggle, root);
    const states = readDisclosureStates();
    const identity = disclosureIdentity(section);
    const controlIdentity = JSON.parse(key).at(-1);
    // Rail placement changed; retain the user's previous choice for this card.
    const previousKey = typeof states[key] === "boolean" ? key : Object.keys(states).reverse().find(candidate => {
      try {
        const parts = JSON.parse(candidate);
        return parts[0] === root.id && parts.includes(identity) && parts.at(-1) === controlIdentity;
      } catch (_) {
        return false;
      }
    });
    toggle.dataset.md3DisclosureStorageKey = previousKey || key;
  }
  return section;
}
export {
  homeDisclosure
};
