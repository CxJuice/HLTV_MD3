function createSvgElement(tag, attributes = {}, text) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  if (text != null) element.textContent = text;
  return element;
}
function createIcon(path, { className, label } = {}) {
  const svg = createSvgElement("svg", { viewBox: "0 0 24 24" });
  if (className) svg.setAttribute("class", className);
  if (label) {
    svg.setAttribute("role", "img");
    svg.append(createSvgElement("title", {}, label));
  } else svg.setAttribute("aria-hidden", "true");
  svg.append(createSvgElement("path", { d: path }));
  return svg;
}
export {
  createIcon,
  createSvgElement
};
