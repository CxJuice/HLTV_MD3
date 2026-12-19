function isSecurityChallenge(doc) {
  if (doc.querySelector('#challenge-form, #challenge-stage, #cf-challenge-running, .cf-browser-verification, script[src*="/cdn-cgi/challenge-platform/"][src*="/orchestrate/chl_page/"]')) return true;
  const widget = doc.querySelector('[id^="cf-chl-widget-"][id$="_response"]');
  if (!widget) return false;
  const host = doc.location?.hostname?.toLowerCase();
  return Array.from(doc.querySelectorAll('h1, h2')).some(heading => heading.textContent.trim().toLowerCase() === host);
}

export { isSecurityChallenge };
