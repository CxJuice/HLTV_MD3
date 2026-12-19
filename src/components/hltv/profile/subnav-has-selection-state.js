function profileSubnavHasSelectionState(source) {
  if (!(source instanceof Element)) return false;
  if (source.matches('[aria-selected="true"],[aria-current="page"],[aria-pressed="true"],[aria-checked="true"],[data-active="true"]')) return true;
  return Array.from(source.classList).some((className) => /^(?:active|activetab|active-tab|is-active|selected|selectedtab|selected-tab|is-selected|current|current-tab|is-current)$/i.test(className));
}
export {
  profileSubnavHasSelectionState
};
