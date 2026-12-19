import { sourceImage } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { dataAnchor } from "../../navigation/link.js";
function renderEventDataNode(source) {
  if (source.nodeType === Node.TEXT_NODE) {
    const value = source.nodeValue?.replace(/\s+/g, " ") || "";
    return value ? document.createTextNode(value) : null;
  }
  if (!(source instanceof Element)) return null;
  const tag = source.tagName.toLowerCase();
  if (["script", "style", "noscript", "iframe", "canvas", "svg", "source"].includes(tag)) return null;
  if (source.classList.contains("iframe-height-listener") || source.classList.contains("dynamic-placement-wrapper")) return null;
  if (tag === "img") {
    const data = sourceImage(source, null, 300);
    if (!data) return null;
    const image = createElement("img", "md3ed-content-image");
    image.src = data.src;
    image.alt = data.alt;
    image.loading = "lazy";
    image.decoding = "async";
    return image;
  }
  if (tag === "picture") {
    const image = source.querySelector("img");
    return image ? renderEventDataNode(image) : null;
  }
  let output;
  if (tag === "a") {
    const href = source.getAttribute("href") || "";
    let safeHref = "";
    try {
      const parsed = new URL(href, location.href);
      if (["http:", "https:", "mailto:"].includes(parsed.protocol)) safeHref = parsed.href;
    } catch (_) {
    }
    output = safeHref ? dataAnchor(safeHref, "md3ed-content-link") : createElement("span", "md3ed-content-inline");
    if (source.getAttribute("target") === "_blank" && output instanceof HTMLAnchorElement) output.rel = "noopener noreferrer";
  } else if (["br", "hr", "img"].includes(tag)) {
    output = createElement(tag, "md3ed-content-" + tag);
  } else {
    const safeTag = ["p", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "blockquote", "ul", "ol", "li", "figure", "figcaption", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "time", "small"].includes(tag) ? tag : "div";
    output = createElement(safeTag, "md3ed-content-node md3ed-" + safeTag);
    if (safeTag === "table") output.classList.add("md3ed-content-table");
  }
  Array.from(source.childNodes).forEach((child) => {
    const rendered = renderEventDataNode(child);
    if (rendered) output.append(rendered);
  });
  return output;
}
export {
  renderEventDataNode
};
