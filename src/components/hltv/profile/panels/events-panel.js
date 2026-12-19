function decorateEventsPanel({ isEventsPanel, content }) {
  if (!isEventsPanel) return;
  const nodes = Array.from(content.querySelectorAll("*"));
  const monthPattern = /(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*20\d{2}/gi;
  const weekdayNames = "(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)";
  const weekdayPattern = new RegExp("^" + weekdayNames + "(?:\\s+" + weekdayNames + "){6}$", "i");
  const calendarRows = [];
  nodes.forEach((node) => {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    const monthCount = (text.match(monthPattern) || []).length;
    if (monthCount === 1 && text.length <= 48) {
      const textWalker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      let textNode = textWalker.nextNode();
      while (textNode) {
        textNodes.push(textNode);
        textNode = textWalker.nextNode();
      }
      textNodes.forEach((item, index) => {
        item.nodeValue = item.nodeValue.replace(/(January|February|March|April|May|June|July|August|September|October|November|December)(?=20\d{2}\b)/gi, "$1 ");
        const nextText = textNodes[index + 1]?.nodeValue || "";
        if (/^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/i.test(item.nodeValue.trim()) && /^20\d{2}\b/.test(nextText.trim())) {
          item.nodeValue = item.nodeValue.replace(/\s*$/, " ");
        }
      });
      node.classList.add("md3p-team-calendar-heading");
    }
    const weekdayTokens = text.match(/\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi) || [];
    const dateTokens = text.match(/\b(?:[1-9]|[12]\d|3[01])\b/g) || [];
    if (monthCount === 0 && dateTokens.length === 0 && weekdayTokens.length === 7 && text.length <= 40) {
      node.classList.add("md3p-team-calendar-weekdays");
      calendarRows.push({ node, kind: "weekdays" });
    }
    if (monthCount === 0 && weekdayTokens.length === 0 && dateTokens.length >= 20 && text.length <= 120 && text.split(" ").every((token) => /^\d{1,2}$/.test(token))) {
      node.classList.add("md3p-team-calendar-dates");
      calendarRows.push({ node, kind: "dates" });
    }
    if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|[1-9]|[12]\d|3[01])$/i.test(text)) node.classList.add("md3p-team-calendar-day");
  });
  nodes.forEach((node) => {
    const directTeamLinks = Array.from(node.children).filter((child) => child.matches('.md3p-data-link[href*="/team/"]'));
    if (directTeamLinks.length >= 3) node.classList.add("md3p-event-team-list");
    if (node.matches('.md3p-data-link[href*="/events/"]')) node.classList.add("md3p-event-card");
    const directDays = Array.from(node.children).filter((child) => child.classList.contains("md3p-team-calendar-day"));
    if (directDays.length >= 7) node.classList.add("md3p-team-calendar-dates");
    const directWeekdays = directDays.filter((day) => /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/i.test(day.textContent.trim()));
    directWeekdays.forEach((day) => day.classList.add("md3p-team-calendar-weekday"));
    if (directDays.length === 7 && directWeekdays.length === 7) node.classList.add("md3p-team-calendar-weekdays");
  });
  nodes.forEach((node) => {
    const directEventCards = Array.from(node.children).filter((child) => child.classList.contains("md3p-event-card"));
    if (directEventCards.length >= 3) node.classList.add("md3p-event-card-grid");
  });
  const monthCards = nodes.filter((node) => {
    const children2 = Array.from(node.children);
    return children2.some((child) => child.classList.contains("md3p-team-calendar-heading")) && children2.some((child) => child.classList.contains("md3p-team-calendar-dates"));
  });
  monthCards.forEach((node) => node.classList.add("md3p-team-calendar-month"));
  const monthGrid = nodes.map((node) => ({ node, count: Array.from(node.children).filter((child) => child.classList.contains("md3p-team-calendar-month")).length })).filter(({ count }) => count >= 3).sort((a, b) => a.count - b.count)[0];
  monthGrid?.node.classList.add("md3p-team-calendar-month-grid");
  nodes.filter((node) => node.classList.contains("md3p-team-calendar-day") && node.textContent.trim() === "1").forEach((firstDate) => {
    const monthCard = monthCards.find((month) => month.contains(firstDate));
    const monthMatch = monthCard?.querySelector(".md3p-team-calendar-heading")?.textContent.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s*(20\d{2})\b/i);
    if (!monthMatch) return;
    const monthIndex = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].findIndex((month) => month.toLowerCase() === monthMatch[1].toLowerCase());
    const firstWeekday = (new Date(Number(monthMatch[2]), monthIndex, 1).getDay() + 6) % 7;
    const dateGroup = firstDate.parentElement;
    const earlierCells = Array.from(dateGroup.children).slice(0, Array.from(dateGroup.children).indexOf(firstDate));
    const existingLeadingBlanks = earlierCells.filter((cell) => cell.classList.contains("is-empty") || !cell.textContent.trim()).length;
    if (existingLeadingBlanks < firstWeekday) firstDate.style.gridColumnStart = String(firstWeekday + 1);
  });
  const eventVisuals = ".md3p-data-image,.md3p-data-svg,.md3p-data-background-image";
  const imageGroups = nodes.filter((node) => node.querySelectorAll(eventVisuals).length >= 3 && node.querySelectorAll('a[href*="/team/"]').length >= 3 && !nodes.some((candidate) => candidate !== node && node.contains(candidate) && candidate.querySelectorAll(eventVisuals).length >= 3));
  imageGroups.forEach((node) => node.classList.add("md3p-event-team-list"));
}
export {
  decorateEventsPanel
};
