// Check a complete document, not intermediate markup while HLTV is parsing.
// An embedded Turnstile widget or a single similarly named div is not a challenge page.
function isSecurityChallenge(doc) {
  if (!doc.body || doc.readyState === "loading") return false;
  if (doc.querySelector(".colCon, .contentCol, #navBarContainerFull, #navBarSmartphone, #LiveApplication")) return false;
  const host = doc.location?.hostname?.toLowerCase();
  const hostHeading = host && Array.from(doc.querySelectorAll("h1, h2")).some(
    heading => heading.textContent.trim().toLowerCase() === host);
  const widget = doc.querySelector('[id^="cf-chl-widget-"][id$="_response"]');
  if (widget && hostHeading) return true;
  const script = doc.querySelector('script[src*="/cdn-cgi/challenge-platform/"][src*="/orchestrate/chl_page/"]');
  const stage = doc.querySelector("#challenge-stage, #cf-challenge-running, .cf-browser-verification");
  const form = doc.querySelector("form#challenge-form");
  const challengeTitle = /just a moment|checking your browser|attention required|请稍候/i.test(doc.title);
  return Boolean((script && (stage || form || hostHeading || challengeTitle)) ||
    (form && (stage || challengeTitle)) || (stage && challengeTitle));
}

export { isSecurityChallenge };
