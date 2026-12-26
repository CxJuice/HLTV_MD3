import { showTabLoading } from "../components/communication/tab-loading.js";
import tabLoadingStyles from "../components/communication/tab-loading.css";
import { protectInterface } from "./browser-translation.js";
import { createNativeButton } from "../components/actions/native-button.js";
import loadingStyles from "../styles/core/navigation/loading.css";
import { navigationState } from "./navigation-state.js";

export function showNavigationLoading(tab, view, anchor, cancelNavigation) {
  navigationState.dismissTabLoading?.();
  navigationState.dismissTabLoading = null;
  if (!document.getElementById("hltv-md3-navigation-loading-style")) {
    const style = document.createElement("style");
    style.id = "hltv-md3-navigation-loading-style";
    style.textContent = loadingStyles + "\n" + tabLoadingStyles;
    document.documentElement.append(style);
  }
  if (tab) {
    navigationState.dismissTabLoading = showTabLoading(view, anchor, cancelNavigation);
    return;
  }
  if (!navigationState.spaLoading) {
    navigationState.spaLoading = document.createElement("section");
    navigationState.spaLoading.id = "hltv-md3-navigation-loading";
    protectInterface(navigationState.spaLoading);
    document.documentElement.append(navigationState.spaLoading);
  }
  navigationState.spaLoading.setAttribute("aria-label", "Loading HLTV page");
  const bar = document.getElementById("hltv-md3-appbar");
  const headerHeight = navigationState.frame ? 0 : Math.max(0, bar?.getBoundingClientRect().bottom || 64);
  document.documentElement.style.setProperty("--md3-route-header-height", headerHeight + "px");
  const spinner = document.createElement("span");
  spinner.className = "md3-route-spinner";
  spinner.setAttribute("aria-hidden", "true");
  const label = document.createElement("p");
  label.textContent = "Loading HLTV…";
  label.setAttribute("role", "status");
  const cancel = createNativeButton({ className: "", label: void 0 });
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => cancelNavigation());
  navigationState.spaLoading.replaceChildren(spinner, label, cancel);
  navigationState.spaLoading.hidden = false;
  document.documentElement.classList.add("hltv-md3-route-loading");
}

export function closeNavigationLoading() {
  if (navigationState.spaLoading) navigationState.spaLoading.hidden = true;
  navigationState.dismissTabLoading?.();
  navigationState.dismissTabLoading = null;
  document.documentElement.classList.remove("hltv-md3-route-loading");
}
