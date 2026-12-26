import { createElement } from "../components/foundation/element.js";

// Leave route assignment to the router when the builder has no explicit route.
export function createPageRoot(name, className, label, route) {
  const root = createElement("main", className);
  root.id = "hltv-md3-" + name + "-root";
  if (route !== undefined) root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", label);
  return root;
}

export function createPageLayout(prefix) {
  const layout = createElement("div", prefix + "-layout");
  const main = createElement("div", prefix + "-main");
  layout.append(main);
  return { layout, main };
}
