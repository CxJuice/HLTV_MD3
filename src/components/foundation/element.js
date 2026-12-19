function createElement(tag, className = "", text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}
function component(element, name, variant) {
  element.dataset.md3Component = name;
  if (variant) element.dataset.md3Variant = variant;
  return element;
}
function configureControl(element, { label, ariaLabel, disabled, id, name, value, onClick } = {}) {
  if (label != null) element.textContent = label;
  if (ariaLabel) element.setAttribute("aria-label", ariaLabel);
  if (disabled != null) element.disabled = Boolean(disabled);
  if (id) element.id = id;
  if (name) element.name = name;
  if (value != null) element.value = value;
  if (onClick) element.addEventListener("click", onClick);
  return element;
}
export {
  component,
  configureControl,
  createElement
};
