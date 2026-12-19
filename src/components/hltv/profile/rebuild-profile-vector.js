function rebuildProfileVector(source, budget) {
  if (!source || budget.remaining <= 0) return null;
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  svg.classList.add("md3p-data-svg");
  const rawViewBox = source.getAttribute("viewBox") || "";
  const viewBoxMatch = rawViewBox.match(/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*[\s,]+([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*[\s,]+([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*[\s,]+([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*$/i);
  const viewBoxValues = viewBoxMatch ? viewBoxMatch.slice(1).map(Number) : [];
  const validViewBox = viewBoxValues.length === 4 && viewBoxValues.every((value) => Number.isFinite(value) && Math.abs(value) <= 1e6) && viewBoxValues[2] > 0 && viewBoxValues[3] > 0;
  svg.setAttribute("viewBox", validViewBox ? viewBoxValues.join(" ") : "0 0 24 24");
  svg.setAttribute("focusable", "false");
  const preserve = source.getAttribute("preserveAspectRatio");
  if (preserve && /^(?:xMin|xMid|xMax)(?:YMin|YMid|YMax)\s+(?:meet|slice)$/.test(preserve)) svg.setAttribute("preserveAspectRatio", preserve);
  const allowedShapes = /* @__PURE__ */ new Set(["g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]);
  const colorValue = /^(?:none|currentColor|transparent|#[\da-f]{3,8}|[a-z]{1,20})$/i;
  const numberValue = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%?$/i;
  const listValue = /^[\d\s,.+%-]+$/;
  const pathValue = /^[MmLlHhVvCcSsQqTtAaZz0-9eE\s,.+-]+$/;
  const attributes = /* @__PURE__ */ new Set([
    "d",
    "x",
    "y",
    "x1",
    "y1",
    "x2",
    "y2",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "width",
    "height",
    "points",
    "fill",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-dasharray",
    "fill-rule",
    "clip-rule",
    "fill-opacity",
    "stroke-opacity",
    "opacity",
    "transform",
    "vector-effect"
  ]);
  const copyShapes = (parent, container, depth = 0, state = { count: 0 }) => {
    if (depth > 8 || state.count >= 96 || budget.remaining <= 0) return;
    Array.from(parent.children).forEach((child) => {
      if (state.count >= 96 || budget.remaining <= 0) return;
      const tagName = child.tagName.toLowerCase();
      if (!allowedShapes.has(tagName)) return;
      const shape = document.createElementNS(namespace, tagName);
      Array.from(child.attributes).forEach((attribute) => {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim();
        if (!attributes.has(name) || !value || /url\s*\(|javascript:|[<>;]/i.test(value)) return;
        let valid = false;
        if (name === "d") valid = value.length <= 24e3 && pathValue.test(value);
        else if (name === "points" || name === "stroke-dasharray" || name === "transform") {
          valid = value.length <= 800 && (name === "transform" ? /^(?:(?:matrix|translate|scale|rotate|skewX|skewY)\([\d\s,.+%-]+\)\s*)+$/.test(value) : listValue.test(value));
        } else if (["fill", "stroke"].includes(name)) valid = colorValue.test(value);
        else if (name === "stroke-linecap") valid = /^(?:butt|round|square)$/.test(value);
        else if (name === "stroke-linejoin") valid = /^(?:miter|round|bevel)$/.test(value);
        else if (["fill-rule", "clip-rule"].includes(name)) valid = /^(?:nonzero|evenodd)$/.test(value);
        else if (name === "vector-effect") valid = value === "non-scaling-stroke";
        else valid = numberValue.test(value);
        if (valid) shape.setAttribute(name, value);
      });
      budget.remaining -= 1;
      state.count += 1;
      container.append(shape);
      if (tagName === "g") copyShapes(child, shape, depth + 1, state);
    });
  };
  copyShapes(source, svg);
  if (!svg.childElementCount) return null;
  const accessibleName = source.getAttribute("aria-label") || source.getAttribute("title") || source.querySelector("title")?.textContent?.trim();
  if (accessibleName) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", accessibleName.slice(0, 160));
  } else svg.setAttribute("aria-hidden", "true");
  return svg;
}
export {
  rebuildProfileVector
};
