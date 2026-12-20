// Keep the screen on: ask the browser not to dim or lock the screen while the
// game is open, so the iPad doesn't go to sleep in the middle of a Race.
//
// Uses the Screen Wake Lock API (Safari and iPadOS 16.4 and later). The browser
// lets the lock go whenever the page is hidden, so we ask again when the page
// is visible again. Some browsers don't have the API, and a request can be
// refused (low battery, hidden page). Either way the game carries on as before:
// nothing here is allowed to throw.

// How many times in a row we ask again after the lock is let go while the page
// is still visible. A limit stops a misbehaving browser from looping forever.
const MAX_RELEASE_RETRIES = 3;

/**
 * Start keeping the screen awake. Pass the browser's navigator and document
 * (tests pass pretend ones). Returns nothing useful; it just runs.
 */
export function keepScreenAwake(nav, doc) {
  try {
    if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== "function") return;
    if (!doc || typeof doc.addEventListener !== "function") return;
  } catch {
    return;
  }

  let held = null; // the lock we hold now, or null
  let waiting = false; // true while a request is still being answered
  let releaseRetries = 0;

  const isVisible = () => doc.visibilityState === "visible";

  async function ask() {
    if (waiting || held || !isVisible()) return;
    waiting = true;
    let sentinel;
    try {
      sentinel = await nav.wakeLock.request("screen");
    } catch {
      return; // refused: try again next time the page becomes visible
    } finally {
      waiting = false;
    }
    if (!sentinel) return;
    held = sentinel;
    try {
      sentinel.addEventListener("release", () => {
        if (held === sentinel) held = null;
        // If the page is hidden, the browser let it go on purpose. We'll ask
        // again when the page is visible (visibilitychange below).
        if (!isVisible()) return;
        if (releaseRetries >= MAX_RELEASE_RETRIES) return;
        releaseRetries += 1;
        ask();
      });
    } catch {
      // A lock we can't listen to still keeps the screen on; nothing to do.
    }
    // The lock may already have been let go before we started listening.
    if (sentinel.released && held === sentinel) {
      held = null;
      if (isVisible() && releaseRetries < MAX_RELEASE_RETRIES) {
        releaseRetries += 1;
        ask();
      }
    }
  }

  function listenForVisibility() {
    doc.addEventListener("visibilitychange", () => {
      if (!isVisible()) return;
      releaseRetries = 0; // a fresh chance after the player comes back
      ask();
    });
  }

  try {
    listenForVisibility();
  } catch {
    // Couldn't listen; the first request below still helps.
  }

  ask();
}
