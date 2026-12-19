function decoratePlayerTrophiesPanel({ isPlayerTrophiesPanel, content }) {
  if (!isPlayerTrophiesPanel) return;
  const cards = Array.from(content.querySelectorAll(".md3p-panel-batch > .md3p-data-card"));
  const summary = cards.find((card) => /(?:trophy|MVP|EVP) overview for/i.test(card.querySelector(".md3p-data-heading")?.textContent || ""));
  if (summary) {
    summary.classList.add("md3p-player-trophy-summary");
    const metrics = summary.querySelector(".md3p-data-grid");
    metrics?.classList.add("md3p-player-trophy-metrics");
    Array.from(metrics?.children || []).forEach((metric) => {
      metric.classList.add("md3p-player-trophy-metric");
      metric.children[0]?.classList.add("md3p-player-trophy-value");
      metric.children[1]?.classList.add("md3p-player-trophy-label");
    });
  }
  const collection = cards.find((card) => /^all .* trophies$/i.test(card.querySelector(".md3p-data-heading")?.textContent.trim() || ""));
  const table = collection?.querySelector(".md3p-data-semantic-table");
  const tableWrap = table?.closest(".md3p-data-table-wrap");
  if (collection && table && tableWrap) {
    collection.classList.add("md3p-player-trophy-collection");
    tableWrap.classList.add("md3p-player-trophies-table-component");
    table.classList.add("md3p-player-trophies-table");
    tableWrap.setAttribute("aria-label", "Player trophy collection");
    const headerRow = table.tHead?.rows?.[0];
    headerRow?.classList.add("md3p-player-trophies-heading-row");
    table.tBodies?.[0]?.classList.add("md3p-player-trophies-grid");
    Array.from(table.tBodies?.[0]?.rows || []).forEach((row) => {
      const cell = row.cells[0];
      const item = cell?.firstElementChild;
      const image = cell?.querySelector("img");
      const link = cell?.querySelector("a.md3p-data-link[href]");
      if (!cell || !item || !image || !link) return;
      row.classList.add("md3p-player-trophy-row");
      cell.classList.add("md3p-player-trophy-cell");
      item.classList.add("md3p-player-trophy-item");
      image.classList.add("md3p-player-trophy-image");
      // Newer trophies wrap both the cup and an optional MVP badge.
      const art = image.parentElement;
      if (art !== item) art.classList.add("md3p-player-trophy-art");
      link.parentElement.classList.add("md3p-player-trophy-details");
      link.classList.add("md3p-player-trophy-link");
      if (!image.alt.trim()) image.alt = link.textContent.replace(/\s+/g, " ").trim();
    });
  }
  const honorCards = cards.filter((card) => {
    const heading = card.querySelector(":scope > .md3p-data-heading")?.textContent.replace(/\s+/g, " ").trim() || "";
    return /^all events where .+ was an? (?:MVP|EVP)$/i.test(heading) || /^all .+['’]s MVP medals$/i.test(heading) || /^(?:Top 20|HLTV awards) overview for\b/i.test(heading);
  });
  honorCards.forEach((card) => {
    const heading = card.querySelector(":scope > .md3p-data-heading")?.textContent.replace(/\s+/g, " ").trim() || "";
    const isEventList = /^all events where /i.test(heading) || /^all .+['’]s MVP medals$/i.test(heading);
    const table2 = card.querySelector(".md3p-data-semantic-table");
    const tableWrap2 = table2?.closest(".md3p-data-table-wrap");
    if (!table2 || !tableWrap2) return;
    card.classList.add("md3p-player-honor-list", isEventList ? "md3p-player-honor-events" : "md3p-player-honor-years");
    tableWrap2.classList.add("md3p-player-honor-table-component");
    tableWrap2.setAttribute("aria-label", heading);
    table2.classList.add("md3p-player-honor-table");
    table2.tHead?.rows?.[0]?.classList.add("md3p-player-honor-heading-row");
    table2.tBodies?.[0]?.classList.add(isEventList ? "md3p-player-honor-event-grid" : "md3p-player-honor-year-grid");
    Array.from(table2.tBodies?.[0]?.rows || []).forEach((row) => {
      const cells = Array.from(row.cells || []);
      const cell = cells[0];
      if (!cell) return;
      const moreButton = row.querySelector('.md3p-data-more, button, md-filled-tonal-button, [role="button"]');
      if (moreButton) {
        row.classList.add("md3p-player-honor-more-row");
        moreButton.classList.add("md3p-player-honor-more-button");
        return;
      }
      const image = cell.querySelector("img.md3p-data-image");
      const link = cell.querySelector("a.md3p-data-link[href]");
      row.classList.add("md3p-player-honor-row", isEventList ? "md3p-player-honor-event-row" : "md3p-player-honor-year-row");
      cell.classList.add("md3p-player-honor-cell");
      cell.firstElementChild?.classList.add("md3p-player-honor-item");
      image?.classList.add("md3p-player-honor-image");
      link?.classList.add("md3p-player-honor-link");
      if (image && link && !image.alt.trim()) image.alt = link.textContent.replace(/\s+/g, " ").trim();
      if (cells[1]) cells[1].classList.add("md3p-player-honor-year");
    });
  });
}
export {
  decoratePlayerTrophiesPanel
};
