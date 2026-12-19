function matchScoreboardIsExpanded(control) {
  if (!control) return false;
  const ariaExpanded = control.getAttribute("aria-expanded");
  if (ariaExpanded !== null) return ariaExpanded === "true";
  const ariaPressed = control.getAttribute("aria-pressed");
  if (ariaPressed !== null) return ariaPressed === "true";
  return control.matches('.expanded,.active,.open,.opened,.selected,[data-expanded="true"]');
}
export {
  matchScoreboardIsExpanded
};
