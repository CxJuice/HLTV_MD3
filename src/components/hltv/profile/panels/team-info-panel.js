function decorateTeamInfoPanel({ sourcePanel, content }) {
  if (!sourcePanel?.closest(".teamProfile")) return;
  const cards = Array.from(content.querySelectorAll(".md3p-data-card"));
  const stickerCard = cards.find((candidate) => candidate.querySelector(".md3p-sticker-grid"));
  if (stickerCard) {
    stickerCard.classList.add("md3p-team-sticker-card");
    const stickerHeading = stickerCard.querySelector(".md3p-data-h2");
    const stickerToolbar = stickerHeading?.parentElement;
    stickerToolbar?.classList.add("md3p-team-sticker-toolbar");
    stickerHeading?.classList.add("md3p-team-sticker-title");
    stickerToolbar?.querySelector(".md3p-data-button")?.classList.add("md3p-team-sticker-action");
    const stickerGrid = stickerCard.querySelector(".md3p-sticker-grid");
    stickerGrid?.classList.add("md3p-team-sticker-grid");
    Array.from(stickerGrid?.children || []).forEach((sticker) => sticker.classList.add("md3p-team-sticker-item"));
  }
  const photoCard = cards.find((candidate) => /team photos of/i.test(candidate.querySelector(".md3p-data-heading")?.textContent || ""));
  if (photoCard) {
    photoCard.classList.add("md3p-team-photo-card");
    const photoGrid = photoCard.querySelector(".md3p-data-grid");
    photoGrid?.classList.add("md3p-team-photo-grid");
    Array.from(photoGrid?.children || []).forEach((photo) => {
      photo.classList.add("md3p-team-photo-cell");
      const link = photo.matches(".md3p-data-link") ? photo : photo.querySelector(".md3p-data-link");
      link?.classList.add("md3p-team-photo-link");
      link?.querySelector(".md3p-data-image")?.classList.add("md3p-team-photo-image");
    });
    Array.from(photoCard.children).find((child) => child !== photoGrid && child.querySelector(".md3p-data-link"))?.classList.add("md3p-team-photo-footer");
  }
  const faqCard = cards.find((candidate) => /^FAQ$/i.test(candidate.querySelector(".md3p-data-heading")?.textContent?.trim() || ""));
  if (faqCard) {
    faqCard.classList.add("md3p-team-faq-card");
    faqCard.querySelector(".md3p-data-heading")?.classList.add("md3p-team-faq-heading");
    const faqItems = Array.from(faqCard.querySelectorAll(".md3p-data-details"));
    const faqList = faqItems[0]?.parentElement;
    faqList?.classList.add("md3p-team-faq-list");
    faqItems.forEach((item) => {
      item.classList.add("md3p-team-faq-item");
      const question = Array.from(item.children).find((child) => child.matches(".md3p-data-summary"));
      question?.classList.add("md3p-team-faq-question");
      Array.from(item.children).find((child) => child !== question)?.classList.add("md3p-team-faq-answer");
    });
  }
}
export {
  decorateTeamInfoPanel
};
