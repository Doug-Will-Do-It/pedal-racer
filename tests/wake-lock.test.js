import { test } from "node:test";
import assert from "node:assert/strict";
import { keepScreenAwake } from "../src/wake-lock.js";

// Pretend browser pieces: a navigator with a wake lock, and a document whose
// visibility we can change, like switching apps on the iPad.

function fakeSentinel() {
  const listeners = [];
  return {
    released: false,
    addEventListener(type, fn) {
      if (type === "release") listeners.push(fn);
    },
    // The browser lets the lock go (for example the page was hidden).
    letGo() {
      this.released = true;
      for (const fn of [...listeners]) fn();
    },
  };
}

function fakeNavigator({ missing = false, reject = false, neverResolves = false } = {}) {
  const calls = [];
  const sentinels = [];
  const nav = { calls, sentinels, reject };
  if (!missing) {
    nav.wakeLock = {
      request(type) {
        calls.push(type);
        if (nav.reject) return Promise.reject(new Error("NotAllowedError"));
        if (neverResolves) return new Promise(() => {});
        const s = fakeSentinel();
        sentinels.push(s);
        return Promise.resolve(s);
      },
    };
  }
  return nav;
}

function fakeDocument(state = "visible") {
  const listeners = [];
  return {
    visibilityState: state,
    addEventListener(type, fn) {
      if (type === "visibilitychange") listeners.push(fn);
    },
    changeTo(next) {
      this.visibilityState = next;
      for (const fn of [...listeners]) fn();
    },
  };
}

// Let the pending request promises settle.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("asks to keep the screen on when the game opens", async () => {
  const nav = fakeNavigator();
  keepScreenAwake(nav, fakeDocument("visible"));
  await settle();
  assert.deepEqual(nav.calls, ["screen"]);
});

test("waits until the page is visible before asking", async () => {
  const nav = fakeNavigator();
  const doc = fakeDocument("hidden");
  keepScreenAwake(nav, doc);
  await settle();
  assert.equal(nav.calls.length, 0);
  doc.changeTo("visible");
  await settle();
  assert.deepEqual(nav.calls, ["screen"]);
});

test("asks again when the player comes back to the game", async () => {
  const nav = fakeNavigator();
  const doc = fakeDocument("visible");
  keepScreenAwake(nav, doc);
  await settle();
  // Switching away hides the page, and the browser lets the lock go.
  doc.changeTo("hidden");
  nav.sentinels[0].letGo();
  await settle();
  assert.equal(nav.calls.length, 1, "no request while hidden");
  doc.changeTo("visible");
  await settle();
  assert.equal(nav.calls.length, 2);
});

test("doesn't ask twice while it already holds the lock", async () => {
  const nav = fakeNavigator();
  const doc = fakeDocument("visible");
  keepScreenAwake(nav, doc);
  await settle();
  doc.changeTo("visible");
  await settle();
  assert.equal(nav.calls.length, 1);
});

test("asks again if the lock is let go while the page is still visible", async () => {
  const nav = fakeNavigator();
  keepScreenAwake(nav, fakeDocument("visible"));
  await settle();
  nav.sentinels[0].letGo();
  await settle();
  assert.equal(nav.calls.length, 2);
});

test("gives up re-asking if the lock keeps being let go right away, to avoid a loop", async () => {
  const nav = fakeNavigator();
  const realRequest = nav.wakeLock.request;
  nav.wakeLock.request = function (type) {
    const p = realRequest.call(this, type);
    return p.then((s) => {
      queueMicrotask(() => s.letGo());
      return s;
    });
  };
  keepScreenAwake(nav, fakeDocument("visible"));
  await settle();
  await settle();
  assert.ok(nav.calls.length <= 4, "stopped retrying, made " + nav.calls.length + " requests");
  assert.ok(nav.calls.length >= 2, "tried again at least once");
});

test("after a loop stops, coming back to the page tries again", async () => {
  const nav = fakeNavigator();
  const doc = fakeDocument("visible");
  keepScreenAwake(nav, doc);
  await settle();
  for (let i = 0; i < 10 && nav.sentinels.length > i; i++) {
    nav.sentinels[i].letGo();
    await settle();
  }
  const before = nav.calls.length;
  doc.changeTo("hidden");
  doc.changeTo("visible");
  await settle();
  assert.equal(nav.calls.length, before + 1);
});

test("does nothing, quietly, when the browser has no wake lock", async () => {
  const doc = fakeDocument("visible");
  assert.doesNotThrow(() => keepScreenAwake(fakeNavigator({ missing: true }), doc));
  assert.doesNotThrow(() => keepScreenAwake(undefined, doc));
  assert.doesNotThrow(() => keepScreenAwake({}, undefined));
  doc.changeTo("hidden");
  doc.changeTo("visible");
  await settle();
});

test("does nothing, quietly, when the request is refused", async () => {
  const nav = fakeNavigator({ reject: true });
  const doc = fakeDocument("visible");
  keepScreenAwake(nav, doc);
  await settle();
  assert.equal(nav.calls.length, 1);
  // A refused request can be tried again later, for example after coming back.
  nav.reject = false;
  doc.changeTo("hidden");
  doc.changeTo("visible");
  await settle();
  assert.equal(nav.calls.length, 2);
});

test("does nothing, quietly, when requesting throws straight away", async () => {
  const doc = fakeDocument("visible");
  const nav = {
    wakeLock: {
      request() {
        throw new Error("boom");
      },
    },
  };
  assert.doesNotThrow(() => keepScreenAwake(nav, doc));
  await settle();
});

test("doesn't pile up requests while one is still waiting", async () => {
  const nav = fakeNavigator({ neverResolves: true });
  const doc = fakeDocument("visible");
  keepScreenAwake(nav, doc);
  doc.changeTo("hidden");
  doc.changeTo("visible");
  await settle();
  assert.equal(nav.calls.length, 1);
});
