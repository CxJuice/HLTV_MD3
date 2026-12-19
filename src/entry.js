import "./extension/prepaint.js";

// esbuild inlines this import in the same file. If the manager injected late,
// give Chrome a paint opportunity before parsing resources and building the UI.
function start() {
  import("./main.js").catch(error => {
    document.dispatchEvent(new CustomEvent("hltv-md3-boot-failed"));
    console.error("HLTV Material 3 could not start", error);
  });
}

if (document.body && !document.hidden) {
  const timer = window.setTimeout(runOnce, 100);
  let started = false;
  function runOnce() {
    if (started) return;
    started = true;
    window.clearTimeout(timer);
    start();
  }
  window.requestAnimationFrame(() => window.setTimeout(runOnce, 0));
} else {
  start();
}
