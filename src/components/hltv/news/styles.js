import css0 from "./styles/installNewsArchiveStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
import css1 from "./styles/installArticleStyles-1.css";
import brainReplyCss from "./styles/brain-reply.css";
import articleLayoutCss from "./styles/article-layout.css";
import editorialColumnsCss from "./styles/editorial-columns.css";
import matchResultCss from "./styles/match-result.css";
import articleModulesCss from "./styles/article-modules.css";
function installNewsArchiveStyles() {
  if (document.getElementById("hltv-md3-news-archive-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-news-archive-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
function installArticleStyles() {
  if (document.getElementById("hltv-md3-article-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-article-styles";
  style.textContent = [css1, articleLayoutCss, editorialColumnsCss, brainReplyCss, matchResultCss, articleModulesCss].join('\n');
  installUserscriptStyle(style);
}
export {
  installArticleStyles,
  installNewsArchiveStyles
};
