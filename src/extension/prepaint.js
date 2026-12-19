(() => {
  'use strict';
  function start() {
    const root = document.documentElement;
    if (!root) return false;
    if (new URLSearchParams(location.search).get('hltv-md3-source') === '1') {
      root.dataset.hltvMd3Native = 'true';
      return true;
    }
    root.dataset.hltvMd3Prepaint = '1.0.0';
    if (!root.hasAttribute('data-hltv-md3-theme')) {
      root.dataset.hltvMd3Theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    // This watchdog reports a missing main script. It never reveals source DOM.
    setTimeout(() => {
      if (root.dataset.hltvMd3SurfaceState === 'ready' || root.dataset.hltvMd3Native === 'true'
        || root.hasAttribute('data-hltv-md3-boot')) return;
      const panel = document.createElement('div');
      panel.id = 'hltv-md3-prepaint-error';
      panel.setAttribute('role', 'alert');
      const message = document.createElement('p');
      message.className = 'md3-load-error';
      message.textContent = '插件启动失败';
      const detail = document.createElement('p');
      detail.className = 'md3-load-hint';
      detail.textContent = '你可以重试，或确认后在本标签页查看原始内容。';
      const reload = document.createElement('button');
      reload.textContent = '重试';
      reload.addEventListener('click', () => location.reload());
      const original = document.createElement('button');
      original.textContent = '查看原始页面';
      original.addEventListener('click', () => {
        if (!window.confirm('将在当前标签页打开 HLTV 原始页面。插件样式和内容过滤将不生效，可能显示广告或菠菜内容。确定继续吗？')) return;
        const url = new URL(location.href);
        url.searchParams.set('hltv-md3-source', '1');
        location.assign(url.href);
      });
      const actions = document.createElement('div');
      actions.className = 'md3-load-actions';
      actions.append(reload, original);
      panel.append(message, detail, actions);
      root.append(panel);
      root.dataset.hltvMd3LoaderMounted = 'true';
    }, 10000);
    return true;
  }
  if (!start()) {
    const observer = new MutationObserver(() => {
      if (start()) observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  }
})();
