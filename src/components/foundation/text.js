function nodeText(node) {
  return node?.textContent?.replace(/\s+/g, " ").trim() || "";
}
export {
  nodeText
};
