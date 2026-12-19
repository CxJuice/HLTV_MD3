import { createFilterPanel, createFilterGroup, createFilterOption, createFilterField, adoptFilterPanel } from '../../selection/filters.js';
import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { location } from "../../../core/navigation.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { pageListen } from '../../../core/resources.js';
import { installUserscriptStyle } from '../../../core/styles.js';
import prizeCss from './styles/prize-filter.css';

function eventFilterForm(action, className, params, replaced) {
  const form = createElement("form", className);
  form.method = "get";
  form.action = action;
  params.forEach((value, key) => {
    if (key === "offset" || replaced.includes(key)) return;
    const hidden = createNativeControl({ name: key, value });
    hidden.type = "hidden";
    form.append(hidden);
  });
  return form;
}

function addPrizeFields(options) {
  const slider = options.querySelector('.filter-double-range[data-filter-min][data-filter-max]');
  if (!slider) return;
  if (!document.getElementById('hltv-md3-prize-filter-styles')) {
    const style = createElement('style');
    style.id = 'hltv-md3-prize-filter-styles';
    style.textContent = prizeCss;
    installUserscriptStyle(style);
  }
  const params = new URLSearchParams(location.search);
  const form = eventFilterForm(location.pathname, 'md3e-prize-form', params, ['prizeMin', 'prizeMax']);
  const fields = ['prizeMin', 'prizeMax'].map((name, i) => {
    const field = createNativeControl({ name });
    field.type = 'number';
    field.min = '0';
    field.required = true;
    field.inputMode = 'numeric';
    field.value = params.get(name) || (i ? slider.dataset.filterMax : slider.dataset.filterMin);
    form.append(createFilterField({ label: i ? 'Maximum ($)' : 'Minimum ($)', control: field }));
    return field;
  });
  const validate = () => fields[1].setCustomValidity(fields[0].valueAsNumber > fields[1].valueAsNumber
    ? 'Maximum prize must be at least the minimum.' : '');
  form.addEventListener('input', validate);
  const apply = createNativeButton({ className: 'md3e-prize-apply', label: 'Apply prize pool' });
  apply.type = 'submit';
  form.append(apply);
  slider.after(form);
  // Keep the site's own disabled readouts for its listeners. They can show
  // zero for both ends until the first drag, even when the range is nonzero.
  options.querySelectorAll('input.filter-prize-input:disabled').forEach(node => { node.hidden = true; });
  const sync = values => {
    if (!Array.isArray(values)) return;
    fields.forEach((field, index) => {
      const amount = Number(values[index]);
      if (Number.isFinite(amount)) field.value = String(Math.round(amount));
    });
    validate();
  };
  slider.noUiSlider?.on?.('update.md3Prize', sync);
  sync(slider.noUiSlider?.get?.());
}

function buildEventsFilters(source) {
  const panelSource = source?.querySelector(".sidebar-con");
  if (!panelSource) return null;
  const panel = createFilterPanel({ className: "md3e-filter-card" });
  panel.setAttribute("aria-label", "Filter events");
  panel.append(createElement("h2", "md3e-filter-title", "Events"));
  const status = createElement("nav", "md3e-status-nav");
  status.setAttribute("aria-label", "Event status");
  Array.from(source.querySelectorAll(":scope > .event-button, :scope > .event-button-gray")).forEach((item) => {
    const link = dataAnchor(item.getAttribute("href"), "md3e-status-link", item.textContent.trim());
    if (item.classList.contains("event-button")) link.classList.add("is-current");
    status.append(link);
  });
  if (status.childElementCount) panel.append(status);
  const headers = Array.from(panelSource.querySelectorAll(".filter-column-header"));
  headers.forEach((header, index) => {
    const content = header.nextElementSibling;
    if (!content) return;
    const group = createFilterGroup({ title: header.childNodes[0]?.textContent?.replace(/\s+/g, ' ').trim() || 'Options', open: Boolean(content.querySelector('.sidebar-single-line-item.selected')) || index === 0, className: 'md3e-filter-group', optionsClassName: 'md3e-filter-options' });
    const options = group.querySelector('.md3-filter-options');
    if (content.querySelector('input:not(.filter-date),select,textarea,.filter-double-range')) {
      // Native search/range widgets own their handlers and initialization data.
      const adoptWidgets = () => {
        options.append(...Array.from(content.childNodes));
        options.querySelectorAll('a[href]').forEach(link => link.classList.add('md3e-filter-option', 'md3-filter-option'));
        options.querySelectorAll('input:not(.tt-hint)').forEach(input => {
          if (!input.hasAttribute('aria-label')) input.setAttribute('aria-label', input.getAttribute('placeholder') || header.childNodes[0]?.textContent?.trim() || 'Filter');
        });
        addPrizeFields(options);
      };
      // Native startup searches inside its original sidebar before binding.
      // Keep widgets there until load, then move the initialized nodes intact.
      if (document.readyState === 'complete') adoptWidgets();
      else pageListen(window, 'load', adoptWidgets, { once: true });
    } else Array.from(content.querySelectorAll("a.sidebar-single-line-item")).forEach((item) => {
      const link = createFilterOption({ href: item.getAttribute("href"), className: "md3e-filter-option", label: item.textContent.replace(/\s+/g, " ").trim(), selected: item.classList.contains("selected") });
      if (item.classList.contains("selected")) link.classList.add("is-selected");
      options.append(link);
    });

    panel.append(group);
  });
  const dateSources = Array.from(panelSource.querySelectorAll("input.filter-date[name]"));
  if (dateSources.length) {
    const currentParams = new URLSearchParams(location.search);
    const form = eventFilterForm('/events/archive', 'md3e-date-filter', currentParams, ['startDate', 'endDate']);
    dateSources.forEach((input) => {
      const label = document.createElement("label");
      label.className = "md3e-date-field";
      const caption = createElement("span", "", input.name === "startDate" ? "Start date" : "End date");
      const field = createNativeControl({ tag: "input", className: "", label: void 0 });
      field.type = "date";
      field.name = input.name;
      const value = currentParams.get(input.name) || input.value;
      if (value && value !== 'all') field.value = value;
      field.setAttribute("aria-label", caption.textContent);
      label.append(caption, field);
      form.append(label);
    });
    const apply = createNativeButton({ className: "", label: void 0 });
    apply.type = "submit";
    apply.className = "md3e-date-apply";
    apply.textContent = "Apply dates";
    form.append(apply);
    panel.append(form);
  }
  return adoptFilterPanel(panel);
}
export {
  buildEventsFilters
};
