import { attachExpansion } from '../../containment/expansion.js';
import { pageListen } from '../../../core/resources.js';

function attachDiscussionDisclosure(section, cleanups) {
  attachExpansion(section);
  const header = section.querySelector(':scope > header');
  const body = section.querySelector(':scope > .md3-result-section-body');
  const toggle = header.querySelector('.md3-result-disclosure-toggle');
  cleanups.push(pageListen(header, 'click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.target.closest('a,button,md-icon-button')) return;
    toggle.click();
  }));
  cleanups.push(pageListen(section, 'md3-section-toggle', event => {
    if (!event.detail.open && body.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  }));
  return () => {
    if (body.hidden) section.dispatchEvent(new CustomEvent('md3-section-open'));
  };
}
export { attachDiscussionDisclosure };
