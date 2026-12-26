// Older event calendars have no semantic grid markup. Mark the smallest
// matching groups before the profile renderer walks their children.
function smallestGroup(nodes, selector, minimum, maxLength) {
  let best;
  let shortest = maxLength + 1;
  for (const node of nodes) {
    const length = node.textContent.length;
    if (length >= shortest || node.querySelectorAll(selector).length < minimum) continue;
    best = node;
    shortest = length;
  }
  return best;
}

export function prepareEventCalendar(sourcePanel) {
  const sourceNodes = Array.from(sourcePanel.querySelectorAll("*"));
  const monthPattern = /(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*20\d{2}/gi;
  const weekdayPattern = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi;
  const datePattern = /\b(?:[1-9]|[12]\d|3[01])\b/g;
  const count = (text, pattern) => (text.match(pattern) || []).length;
  const normalizedText = (node) => node.textContent.replace(/\s+/g, " ").trim();
  const monthSources = sourceNodes.map((node) => {
    const text = normalizedText(node);
    return { node, text, monthCount: count(text, monthPattern), weekdayCount: count(text, weekdayPattern), dateCount: count(text, datePattern) };
  }).filter(({ monthCount, weekdayCount, dateCount, text }) => monthCount === 1 && weekdayCount >= 5 && dateCount >= 20 && text.length <= 600);
  const calendarMonths = monthSources.filter(({ node }) => !monthSources.some((candidate) => candidate.node !== node && node.contains(candidate.node)));
  calendarMonths.forEach(({ node }) => {
    node.classList.add("calendar-month");
    const monthWalker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const monthTextNodes = [];
    let monthTextNode = monthWalker.nextNode();
    while (monthTextNode) {
      monthTextNodes.push(monthTextNode);
      monthTextNode = monthWalker.nextNode();
    }
    monthTextNodes.forEach((item, index) => {
      item.nodeValue = item.nodeValue.replace(/(January|February|March|April|May|June|July|August|September|October|November|December)(?=20\d{2}\b)/gi, "$1 ");
      const nextText = monthTextNodes[index + 1]?.nodeValue || "";
      if (/^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/i.test(item.nodeValue.trim()) && /^20\d{2}\b/.test(nextText.trim())) item.nodeValue = item.nodeValue.replace(/\s*$/, " ");
    });
    const descendants = [node, ...node.querySelectorAll("*")];
    descendants.forEach((item) => {
      const text = normalizedText(item);
      const weekdays = count(text, weekdayPattern);
      const dates = count(text, datePattern);
      const tokens = text ? text.split(" ") : [];
      const hasMonth = count(text, monthPattern) > 0;
      if (!hasMonth && weekdays === 7 && dates === 0 && text.length <= 40) item.classList.add("calendar-weekdays");
      if (!hasMonth && weekdays === 0 && dates >= 20 && dates <= 31 && tokens.every((token) => /^\d{1,2}$/.test(token))) item.classList.add("calendar-dates");
      if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|[1-9]|[12]\d|3[01])$/i.test(text)) item.classList.add("calendar-day");
    });
  });
  smallestGroup(sourceNodes, ".calendar-month", 3, 4000)?.classList.add("calendar-months");
  smallestGroup(sourceNodes, 'a[href*="/team/"]', 6, 420)?.classList.add("md3p-source-event-team-list");
}
