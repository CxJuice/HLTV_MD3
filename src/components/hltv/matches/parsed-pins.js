// Fetched HTML has no site listeners. Adapt only the known match pin contract.
// Unknown markup must keep HLTV's own controller.
const pinSelector = ".matches-v4 [data-match-pin-btn]";
function matchId(button) {
  return button.closest(".match-wrapper")?.dataset.matchId;
}
export function supportsParsedPins(body) {
  return Array.from(body.querySelectorAll(pinSelector)).every(button => {
    const id = matchId(button);
    return /^\d+$/.test(id) && button.dataset.pinnedUrl === "/pinned-matches-toggle/" + id + "/PINNED" &&
      button.dataset.unpinnedUrl === "/pinned-matches-toggle/" + id + "/UNPINNED";
  });
}
function pinCookie() {
  const config = document.querySelector('[pinned-match-cookie-in-use="true"]');
  const key = config?.getAttribute("pinned-match-cookie-key");
  const days = Number(config?.getAttribute("pinned-match-cookie-expire-key"));
  if (!key || !/^[\w-]+$/.test(key) || !Number.isFinite(days) || days <= 0) return null;
  const prefix = "pinnedMatches_" + key + "=";
  try {
    const raw = document.cookie.split(/;\s*/).find(part => part.startsWith(prefix));
    const data = raw ? JSON.parse(decodeURIComponent(raw.slice(prefix.length))) : { pinnedMatches: [], forYouUnpinnedMatches: [] };
    if (!Array.isArray(data.pinnedMatches) || !Array.isArray(data.forYouUnpinnedMatches)) return null;
    return { data, save() {
      document.cookie = prefix + encodeURIComponent(JSON.stringify(data)) + "; Path=/; Max-Age=" + Math.round(days * 86400) + "; Secure";
    } };
  } catch { return null; }
}
export function installParsedPins() {
  const buttons = document.querySelectorAll(pinSelector);
  if (!buttons.length) return;
  for (const button of buttons) button.closest(".matches-v4").dataset.md3ParsedPins = "true";
  const pending = new Set();
  const saved = pinCookie()?.data;
  function paint(id, pinned) {
    document.querySelectorAll('.matches-v4 .match-wrapper[data-match-id="' + id + '"]').forEach(row => {
      row.dataset.pinned = String(pinned);
      if (pinned) delete row.dataset.md3Unpinned;
      else row.dataset.md3Unpinned = "true";
      row.querySelectorAll("[data-match-pin-btn] .fa-thumb-tack").forEach(icon => icon.classList.toggle("fa-thumb-tack-filled", pinned));
    });
  }
  for (const button of buttons) {
    const id = matchId(button);
    if (saved?.pinnedMatches.some(value => String(value) === id)) paint(id, true);
    else if (saved?.forYouUnpinnedMatches.some(value => String(value) === id)) paint(id, false);
    button.addEventListener("click", async event => {
      event.preventDefault();
      event.stopPropagation();
      if (pending.has(id) || !button.isConnected) return;
      const pinned = button.closest(".match-wrapper").dataset.pinned !== "true";
      const path = "/pinned-matches-toggle/" + id + (pinned ? "/PINNED" : "/UNPINNED");
      pending.add(id);
      paint(id, pinned);
      try {
        const result = await fetch(new URL(path, window.location.origin), {
          method: "POST", credentials: "same-origin", redirect: "error",
          headers: { "X-Requested-With": "XMLHttpRequest" }, body: new URLSearchParams()
        });
        if (!result.ok) throw new Error("Pin update failed");
        const cookie = pinCookie();
        if (cookie) {
          for (const key of ["pinnedMatches", "forYouUnpinnedMatches"]) {
            cookie.data[key] = cookie.data[key].filter(value => String(value) !== id);
          }
          cookie.data[pinned ? "pinnedMatches" : "forYouUnpinnedMatches"].push(Number(id));
          cookie.save();
        }
      } catch {
        if (button.isConnected) {
          paint(id, !pinned);
          const note = document.createElement("p");
          note.setAttribute("role", "alert");
          note.textContent = "Could not update pinned matches. Please try again.";
          document.querySelector("#hltv-md3-matches-root")?.prepend(note);
          window.setTimeout(() => note.remove(), 5000);
        }
      } finally {
        pending.delete(id);
      }
    });
  }
}
