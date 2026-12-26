import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";

function attachPhotoTag(link, tag, stage) {
  if (!tag) return;
  let values;
  try {
    values = JSON.parse(tag.dataset.inlineStyle || "{}");
  } catch {
    return;
  }
  const [left, top, width, height] = ["left", "top", "width", "height"].map(key => {
    const value = values?.[key] ?? tag.style[key];
    return /^\d+(?:\.\d+)?%$/.test(value) ? Number.parseFloat(value) : NaN;
  });
  if (!(left < 100 && top < 100 && width > 0 && height > 0)) return;
  const box = createElement("span", "md3gv-tag");
  box.setAttribute("aria-hidden", "true");
  box.hidden = true;
  box.style.left = left + "%";
  box.style.top = top + "%";
  box.style.width = Math.min(width, 100 - left) + "%";
  box.style.height = Math.min(height, 100 - top) + "%";
  stage.append(box);
  const sync = () => { box.hidden = !link.matches(":hover, :focus-visible"); };
  for (const event of ["mouseenter", "mouseleave", "focus", "blur"]) link.addEventListener(event, sync);
}
function buildPhotoToolbar(sourceRoot) {
  const toolbar = createElement("nav", "md3gv-toolbar");
  toolbar.setAttribute("aria-label", "Photo navigation and actions");
  const previous = sourceRoot.querySelector("a.fa-chevron-left[href]");
  const next = sourceRoot.querySelector("a.fa-chevron-right[href]");
  if (previous) toolbar.append(dataAnchor(previous.getAttribute("href"), "md3gv-nav-link", "‹ Previous"));
  if (next) toolbar.append(dataAnchor(next.getAttribute("href"), "md3gv-nav-link", "Next ›"));
  const download = sourceRoot.querySelector(".pictureButtonHolder a[href]");
  if (download) {
    const link = dataAnchor(download.getAttribute("href"), "md3gv-download", "Download original");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    toolbar.append(link);
  }
  return toolbar;
}

export function appendPhotoViewer(root, photo, sourceRoot, sourceImageNode) {
  const imageData = sourceImage(sourceImageNode, null, 1200);
  const album = sourceRoot.querySelector('.eventlink a[href^="/gallery/"]') || Array.from(sourceRoot.querySelectorAll("a[href]")).find((link) => /^\/gallery\/\d+\//.test(link.getAttribute("href") || ""));
  const photographer = sourceRoot.querySelector(".photographer a[href]");
  const imageDescription = sourceText(photo, [".picture-stuff .text", ".picture-description", ".caption"]).replaceAll("&amp;", "&");
  const heading = createElement("header", "md3gv-heading");
  const headingCopy = createElement("div", "md3gv-heading-copy");
  headingCopy.append(createElement("h1", "md3gv-title", album?.textContent.trim() || "Photo"));
  if (album) headingCopy.append(dataAnchor(album.getAttribute("href"), "md3gv-album-link", "Back to album"));
  heading.append(headingCopy);
  const copyrightSource = sourceRoot.querySelector(".pictureButtonHolder .tooltip-box");
  const copyrightText = sourceRoot.querySelector(".pictureButtonHolder .pictureButton span")?.textContent.replace(/\s+/g, " ").trim();
  const viewer = createElement("section", "md3gv-viewer");
  const toolbar = buildPhotoToolbar(sourceRoot);
  if (toolbar.childElementCount) heading.append(toolbar);
  viewer.append(heading);
  const frame = createElement("figure", "md3gv-image-frame");
  const stage = createElement("div", "md3gv-stage");
  frame.append(stage);
  if (imageData) {
    // currentSrc can still be empty while the native picture is loading.
    const avif = sourceImageNode.closest("picture")?.querySelector('source[type="image/avif"]');
    const candidate = avif?.srcset.trim().split(/\s+/)[0];
    const preview = candidate?.startsWith("https://img-cdn.hltv.org/gallerypicture/") ? candidate : sourceImageNode.currentSrc || imageData.src;
    const image = appendDataImage(stage, { ...imageData, src: preview }, "md3gv-image", imageData.alt || imageDescription || "Gallery photo", "eager");
    image.addEventListener("error", () => {
      if (image.src !== imageData.src) {
        image.src = imageData.src;
        return;
      }
      stage.replaceChildren(createElement("span", "md3gv-unavailable", "Photo unavailable"));
    });
  }
  if (imageDescription) frame.append(createElement("figcaption", "md3gv-caption", imageDescription));
  viewer.append(frame);
  const metadata = createElement("div", "md3gv-metadata");
  if (photographer) {
    const link = dataAnchor(photographer.getAttribute("href"), "md3gv-author", photographer.textContent.replace(/\s+/g, " ").trim());
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    metadata.append(link);
  } else {
    const credit = sourceText(photo, [".photographer"]);
    if (credit) metadata.append(createElement("span", "md3gv-author", credit));
  }
  const people = Array.from(photo.querySelectorAll(".picture-stuff a[href]")).filter((link) => link !== photographer && link !== album);
  if (people.length) {
    const tagged = createElement("div", "md3gv-tagged-people");
    tagged.setAttribute("aria-label", "People in this photo");
    tagged.append(createElement("span", "md3gv-tagged-label", "People"));
    const tags = new Map(Array.from(photo.querySelectorAll(".picture-tag[id]"), tag => [tag.id, tag]));
    for (const person of people) {
      const link = dataAnchor(person.getAttribute("href"), "md3gv-person", person.textContent.trim());
      attachPhotoTag(link, tags.get(person.dataset.onhovershow), stage);
      tagged.append(link);
    }
    metadata.append(tagged);
  }
  if (copyrightText && copyrightSource) {
    const notice = createElement("details", "md3gv-copyright");
    const text = Array.from(copyrightSource.childNodes, node => node.textContent.trim()).filter(Boolean).join(" ");
    notice.append(createElement("summary", "", copyrightText), createElement("p", "", text));
    metadata.append(notice);
  } else if (copyrightText) metadata.append(createElement("span", "md3gv-copyright", copyrightText));
  if (metadata.childElementCount) viewer.append(metadata);
  root.append(viewer);
}
