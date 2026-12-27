import { createElement } from '../../foundation/element.js';
import { createPillAction } from '../../actions/button.js';
import { resourcesState, pageListen } from '../../../core/resources.js';
import { location } from '../../../core/navigation.js';

// Keep HLTV's own mounted components and its simulator engine intact.
function installEventSwissNativeControls(overview, source) {
  const predict = source.querySelector('[data-toggle-group-predict]');
  const detailed = source.querySelector('[data-swiss-toggle-display]');
  if (!predict && !detailed) return;

  const controls = createElement('div', 'md3ed-native-swiss-controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Swiss stage tools');
  const column = source.closest('.contentCol');
  const columns = source.closest('.colCon');
  const close = createPillAction({ label: 'Close Swiss stage', compact: true, className: 'md3ed-native-swiss-close' });
  close.addEventListener('click', () => restore());
  column?.append(close);
  const originalUiMarker = column?.getAttribute('data-hltv-md3-ui');
  const buttons = new Map();
  let opener;
  const restore = () => {
    const target = opener;
    opener = null;
    columns?.classList.remove('md3ed-native-swiss-open');
    if (column) {
      if (originalUiMarker === null) column.removeAttribute('data-hltv-md3-ui');
      else if (originalUiMarker !== undefined) column.setAttribute('data-hltv-md3-ui', originalUiMarker);
    }
    buttons.forEach(button => button.setAttribute('aria-pressed', 'false'));
    if (target?.isConnected) target.focus();
  };
  if (column) pageListen(column, 'keydown', event => {
    if (opener && event.key === 'Escape' && !event.defaultPrevented) {
      event.preventDefault();
      restore();
    }
  });
  const switchMode = (next, trigger) => {
    if (!column || !columns) return;
    // A parsed overview has no mounted HLTV prediction controller.
    if (source.ownerDocument !== document) {
      const url = new URL(location.href);
      url.searchParams.set('hltv-md3-source', '1');
      url.hash = next === 'predict' ? 'md3-group-picks' : 'md3-swiss-detail';
      location.assign(url.href);
      return;
    }
    column.dataset.hltvMd3Ui = 'true';
    columns.classList.add('md3ed-native-swiss-open');
    buttons.forEach((button, name) => button.setAttribute('aria-pressed', String(name === next)));
    if (!trigger.classList.contains('enabled')) trigger.click();
    opener = buttons.get(next);
    close.focus();
  };
  if (detailed) {
    const button = createPillAction({ label: 'Detailed view', compact: true, className: 'md3ed-native-swiss-action' });
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => switchMode('detailed', detailed));
    buttons.set('detailed', button); controls.append(button);
  }
  if (predict) {
    const button = createPillAction({ label: "Pick’Em", compact: true, className: 'md3ed-native-swiss-action' });
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => switchMode('predict', predict));
    buttons.set('predict', button); controls.append(button);
  }
  resourcesState.activePageScope.cleanups.add(() => { opener = null; restore(); close.remove(); });
  overview.prepend(controls);
}

export { installEventSwissNativeControls };
