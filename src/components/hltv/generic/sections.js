import { location, pageHistory } from "../../../core/navigation.js";
import { pageFrame, pageListen } from "../../../core/resources.js";

// Source headings still own the public ids in the hidden document.
export function bindDocumentSections(content, sections) {
  if (!sections.size) return;
  function visit(heading) {
    if (!heading?.isConnected) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start" });
  }
  content.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!link || link.origin !== location.origin || link.pathname !== location.pathname ||
        link.search !== location.search || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const heading = sections.get(link.hash);
    if (!heading) return;
    event.preventDefault();
    pageHistory.replaceState(history.state, "", link.hash);
    visit(heading);
  });
  const followHash = () => visit(sections.get(location.hash));
  pageListen(window, "hashchange", followHash);
  if (sections.has(location.hash)) pageFrame(followHash);
}
