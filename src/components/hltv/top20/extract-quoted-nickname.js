function extractQuotedNickname(name) {
  return String(name || "").match(/'([^']+)'/)?.[1] || String(name || "").trim() || "Player";
}
export {
  extractQuotedNickname
};
