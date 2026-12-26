import { createPageRoot } from "../layout/page-root.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installHallOfFameProfileStyles } from "../components/hltv/hall-of-fame-profile/styles.js";
import { createInducteeHeader } from "../components/hltv/hall-of-fame-profile/header.js";
import { createProfileSections } from "../components/hltv/hall-of-fame-profile/sections.js";
import { createNotableInfo } from "../components/hltv/hall-of-fame-profile/notable.js";
import { createVideo, createArticle, createHighlights, createPhotos } from "../components/hltv/hall-of-fame-profile/media.js";
import { createRating, createAchievements, createTrophies } from "../components/hltv/hall-of-fame-profile/career.js";

export function rebuildHallOfFameProfilePage() {
  const route = normalizeRoutePath(location.pathname);
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .playerProfile") || document.querySelector(".playerProfile");
  if (!columns || !source || columns.querySelector("#hltv-md3-hof-profile-root")) return;
  installHallOfFameProfileStyles();
  const root = createPageRoot("hof-profile", "md3hfp-root", "Hall of Fame inductee profile", route);
  const { hero, nickname } = createInducteeHeader(source);
  const { navigation, content, add } = createProfileSections();

  add("rating", "Lifetime Rating", createRating(source), { label: "Rating" });
  add("video", "Profile video", createVideo(source));
  add("article", "Article", createArticle(source, nickname));
  add("notable", "Notable info", createNotableInfo(source), { wide: true, anchor: "notableInfo" });
  add("highlights", "Committee highlights", createHighlights(source), {
    wide: true, label: "Highlights", anchor: "commiteeHighlights"
  });
  add("achievements", "Achievements", createAchievements(source));
  add("trophies", "Trophies", createTrophies(source), { anchor: "md3hfp-trophies" });
  add("photos", `Pictures of ${nickname}`, createPhotos(source, nickname), {
    wide: true, label: "Pictures", anchor: "md3hfp-photos"
  });

  root.append(hero, navigation, content);
  columns.classList.add("md3hfp-mounted");
  columns.append(root);
}
