const resourcesState = {};
class PageResourceScope {
  constructor() {
    this.active = true;
    this.disposed = false;
    this.observers = /* @__PURE__ */ new Set();
    this.cleanups = /* @__PURE__ */ new Set();
    this.pending = /* @__PURE__ */ new Set();
  }
  pause() {
    this.active = false;
    this.observers.forEach((observer) => observer.pause());
  }
  resume() {
    if (this.disposed) return;
    this.active = true;
    this.observers.forEach((observer) => observer.resume());
    for (const callback of [...this.pending]) {
      if (!this.active) break;
      this.pending.delete(callback);
      callback();
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.pause();
    this.observers.forEach((observer) => observer.disconnect());
    this.observers.clear();
    this.cleanups.forEach((cleanup) => cleanup());
    this.cleanups.clear();
    this.pending.clear();
  }
}
resourcesState.activePageScope = new PageResourceScope();
function scopedObserverClass(NativeObserver) {
  return class {
    constructor(callback, options) {
      this.scope = resourcesState.activePageScope;
      this.targets = /* @__PURE__ */ new Map();
      this.native = new NativeObserver((...args) => {
        if (this.scope.active) callback(args[0], this);
      }, options);
      this.scope.observers.add(this);
    }
    observe(target, options) {
      if (this.scope.disposed) return;
      this.scope.observers.add(this);
      this.targets.set(target, options);
      if (this.scope.active) this.native.observe(target, options);
    }
    unobserve(target) {
      this.targets.delete(target);
      if (this.native.unobserve) this.native.unobserve(target);
      else {
        this.native.disconnect();
        if (this.scope.active) this.resume();
      }
    }
    disconnect() {
      this.targets.clear();
      this.native.disconnect();
      this.scope.observers.delete(this);
    }
    takeRecords() {
      return this.native.takeRecords?.() || [];
    }
    pause() {
      this.native.disconnect();
    }
    resume() {
      this.targets.forEach((options, target) => this.native.observe(target, options));
    }
  };
}
const PageIntersectionObserver = window.IntersectionObserver && scopedObserverClass(window.IntersectionObserver);
const PageMutationObserver = scopedObserverClass(window.MutationObserver);
const PageResizeObserver = typeof window.ResizeObserver === "function" ? scopedObserverClass(window.ResizeObserver) : void 0;
function pageListen(target, type, listener, options) {
  const scope = resourcesState.activePageScope;
  if (scope.disposed) return () => {
  };
  const once = typeof options === "object" && options?.once;
  const nativeOptions = once ? { ...options, once: false } : options;
  const cleanup = () => {
    target.removeEventListener(type, guarded, nativeOptions);
    scope.cleanups.delete(cleanup);
  };
  const guarded = (event) => {
    if (!scope.active) return;
    if (once) cleanup();
    listener(event);
  };
  target.addEventListener(type, guarded, nativeOptions);
  scope.cleanups.add(cleanup);
  return cleanup;
}
const timeoutTasks = /* @__PURE__ */ new Map();
const frameTasks = /* @__PURE__ */ new Map();
function pageTask(kind, callback, delay = 0) {
  const scope = resourcesState.activePageScope;
  if (scope.disposed) return 0;
  const tasks = kind === "timeout" ? timeoutTasks : frameTasks;
  const cancel = kind === "timeout" ? window.clearTimeout.bind(window) : window.cancelAnimationFrame.bind(window);
  const cleanup = () => {
    cancel(id);
    tasks.delete(id);
    scope.cleanups.delete(cleanup);
    scope.pending.delete(run);
  };
  const run = () => {
    cleanup();
    if (!scope.disposed) callback();
  };
  const dispatch = () => {
    if (scope.disposed) cleanup();
    else if (scope.active) run();
    else scope.pending.add(run);
  };
  const id = kind === "timeout" ? window.setTimeout(dispatch, delay) : window.requestAnimationFrame(dispatch);
  tasks.set(id, cleanup);
  scope.cleanups.add(cleanup);
  return id;
}
function pageTimeout(callback, delay, ...args) {
  return pageTask("timeout", () => callback(...args), delay);
}
function pageFrame(callback) {
  return pageTask("frame", () => callback(performance.now()));
}
function pageClearTimeout(id) {
  const cleanup = timeoutTasks.get(id);
  if (cleanup) cleanup();
  else window.clearTimeout(id);
}
function pageCancelFrame(id) {
  const cleanup = frameTasks.get(id);
  if (cleanup) cleanup();
  else window.cancelAnimationFrame(id);
}
export {
  PageIntersectionObserver,
  PageMutationObserver,
  PageResizeObserver,
  PageResourceScope,
  pageCancelFrame,
  pageClearTimeout,
  pageFrame,
  pageListen,
  pageTimeout,
  resourcesState,
  scopedObserverClass
};
