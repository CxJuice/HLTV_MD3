function fantasyMonthData(group) {
  const month = group.querySelector(".month-text");
  if (!month || month.querySelector(".hidden-month-button")) return null;
  const title = month.textContent.replace(/\s+/g, " ").trim();
  if (!/^[A-Z][a-z]+\s+20\d{2}$/.test(title)) return null;
  const summary = group.querySelector(".summary")?.textContent.replace(/\s+/g, " ").trim() || "";
  return { title, summary, games: Array.from(group.querySelectorAll(".game-container")) };
}
export {
  fantasyMonthData
};
