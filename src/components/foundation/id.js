let sequence = 0;
function nextComponentId(prefix) {
  return `${prefix}-${++sequence}`;
}
export {
  nextComponentId
};
