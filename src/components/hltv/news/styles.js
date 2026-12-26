import { installPageStyles } from "../../../core/styles.js";
import css0 from "./styles/installNewsArchiveStyles.css";
import css1 from "./styles/installArticleStyles-1.css";
import brainReplyCss from "./styles/brain-reply.css";
import articleLayoutCss from "./styles/article-layout.css";
import editorialColumnsCss from "./styles/editorial-columns.css";
import matchResultCss from "./styles/match-result.css";
import articleModulesCss from "./styles/article-modules.css";

export function installNewsArchiveStyles() {
  installPageStyles("hltv-md3-news-archive-styles", css0);
}

export function installArticleStyles() {
  installPageStyles(
    "hltv-md3-article-styles",
    css1,
    articleLayoutCss,
    editorialColumnsCss,
    brainReplyCss,
    matchResultCss,
    articleModulesCss
  );
}
