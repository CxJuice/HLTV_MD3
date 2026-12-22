// Check a complete document, not intermediate markup while HLTV is parsing.
// An embedded Turnstile widget or a single similarly named div is not a challenge page.
function isSecurityChallenge(doc, hostname = doc.location?.hostname) {
  if (!doc.body || doc.readyState === "loading") return false;
  if (doc.querySelector(".colCon, .contentCol, #navBarContainerFull, #navBarSmartphone, #LiveApplication")) return false;
  const host = hostname?.toLowerCase();
  const hostHeading = host && Array.from(doc.querySelectorAll("h1, h2")).some(
    heading => heading.textContent.trim().toLowerCase() === host);
  const widget = doc.querySelector('[id^="cf-chl-widget-"][id$="_response"]');
  if (widget && hostHeading) return true;
  const script = doc.querySelector('script[src*="/cdn-cgi/challenge-platform/"][src*="/orchestrate/chl_page/"]');
  const stage = doc.querySelector("#challenge-stage, #cf-challenge-running, .cf-browser-verification");
  const form = doc.querySelector("form#challenge-form");
  const challengeTitle = /just a moment|checking your browser|attention required|请稍候|请稍等|請稍候/i.test(doc.title);
  // DOMParser does not run the bootstrap that inserts the challenge script.
  const bootstrap = (challengeTitle || hostHeading || stage || form) &&
    Array.from(doc.scripts).some(node => !node.src && /\bwindow\._cf_chl_opt\s*=/.test(node.textContent));
  return Boolean(bootstrap || (script && (stage || form || hostHeading || challengeTitle)) ||
    (form && (stage || challengeTitle)) || (stage && challengeTitle));
}

function revealSecurityChallenge() {
  const root = document.documentElement;
  if (root.dataset.hltvMd3SurfaceState === "challenge") return true;
  if (!isSecurityChallenge(document)) return false;
  root.dataset.hltvMd3SurfaceState = "challenge";
  root.dataset.hltvMd3StartupPhase = "challenge";
  delete root.dataset.hltvMd3NavigationTarget;
  delete root.dataset.hltvMd3LoaderMounted;
  root.dataset.hltvMd3Native = "true";
  root.classList.remove("hltv-md3-startup-pending");
  root.removeAttribute("data-hltv-md3-boot");
  document.getElementById("hltv-md3-startup-cover")?.remove();
  document.getElementById("hltv-md3-prepaint-error")?.remove();
  return true;
}

export { isSecurityChallenge, revealSecurityChallenge };
