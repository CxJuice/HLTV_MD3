import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { location } from "../../../core/navigation.js";

// The native lightbox stores only the article ID. Link to the normal article
// route so keyboard navigation and opening a story in a new tab also work.
function storyHref(box, title) {
  const link = box.matches("a[href]") ? box : box.querySelector("a[href]");
  const embed = box.getAttribute("data-major-news-lightbox");
  try {
    if (link) {
      const url = new URL(link.getAttribute("href"), location.href);
      if (url.origin === location.origin && /^\/news\/\d+(?:\/|$)/.test(url.pathname)) return url.href;
    }
    if (!embed) return "";
    const url = new URL(embed, location.href);
    const id = url.searchParams.get("newsId");
    if (url.origin !== location.origin || !/^\/util\/embeds\/news$/i.test(url.pathname) || !/^\d+$/.test(id)) return "";
    const slug = title.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f.'’]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return "/news/" + id + (slug ? "/" + slug : "");
  } catch {
    return "";
  }
}

export function buildMajorNews(source, logo) {
  const grid = createElement("div", "md3-major-news-grid");
  for (const box of source.querySelectorAll(".majorNewsBox")) {
    const title = sourceText(box, [".newsBoxHeader", "h2", "h3"]);
    if (!title) continue;
    const href = storyHref(box, title);
    const story = href ? dataAnchor(href, "md3-major-story") : createElement("article", "md3-major-story");
    if (box.classList.contains("bigBox")) story.classList.add("is-featured");
    const picture = sourceImage(box, ".newsBoxImage", box.classList.contains("bigBox") ? 800 : 420);
    const photo = appendDataImage(story, picture, "md3-major-story-photo", "");
    const fallback = () => {
      photo?.remove();
      const mark = appendDataImage(story, logo, "md3-major-story-mark", "");
      mark?.addEventListener("error", () => mark.remove(), { once: true });
    };
    if (photo) photo.addEventListener("error", fallback, { once: true });
    else fallback();
    story.append(createElement("span", "md3-major-story-title", title));
    grid.append(story);
  }
  return grid.childElementCount ? grid : null;
}
