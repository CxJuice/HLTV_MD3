// Treat the newer section wrappers as structure, while retaining each native
// node so selectors, source controls and legacy panels keep working.
function profileContentChildren(source) {
  return Array.from(source?.children || []).flatMap(child => child.matches('.profile-section') ? profileContentChildren(child) : [child]);
}
export { profileContentChildren };
