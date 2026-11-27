const assert = require("node:assert/strict");
const test = require("node:test");
const { AppDeviceDetect, DeviceType, InteractionType, OrientationType } = require("../dist");

function createBrowser({ userAgent = "iPad", maxTouchPoints = 0 } = {}) {
  const browser = new EventTarget();
  const portrait = Object.assign(new EventTarget(), { matches: true });
  const landscape = Object.assign(new EventTarget(), { matches: false });
  browser.PointerEvent = Event;
  browser.navigator = { userAgent, maxTouchPoints };
  browser.matchMedia = query => query.includes("portrait") ? portrait : landscape;
  return { browser, portrait, landscape };
}

function useBrowser(t, browser) {
  globalThis.window = browser;
  t.after(() => { delete globalThis.window; });
}

function pointer(browser, pointerType) {
  browser.dispatchEvent(Object.assign(new Event("pointerdown"), { pointerType }));
}

test("can be constructed without browser globals and started later", t => {
  const detector = new AppDeviceDetect();
  assert.equal(detector.DeviceType, DeviceType.State.Unknown);
  assert.equal(detector.OrientationType, OrientationType.State.Unknown);
  useBrowser(t, createBrowser().browser);
  detector.start();
  assert.equal(detector.DeviceType, DeviceType.State.Tab);
  assert.equal(detector.OrientationType, OrientationType.State.Portrait);
});

test("preserves hybrid input after refreshing touchscreen capability", t => {
  const { browser } = createBrowser({ maxTouchPoints: 2, userAgent: "Android Mobile" });
  useBrowser(t, browser);
  const detector = new AppDeviceDetect();
  assert.equal(detector.DeviceType, DeviceType.State.Phone);
  assert.equal(detector.InteractionType, InteractionType.State.Touch);
  pointer(browser, "mouse");
  detector.defineTouchscreen();
  detector.start();
  assert.equal(detector.InteractionType, InteractionType.State.Both);
});

test("tracks orientation and releases listeners until restarted", t => {
  const { browser, portrait, landscape } = createBrowser({ userAgent: "Desktop" });
  useBrowser(t, browser);
  const detector = new AppDeviceDetect();
  assert.equal(detector.DeviceType, DeviceType.State.Desktop);
  pointer(browser, "mouse");
  pointer(browser, "touch");
  assert.equal(detector.InteractionType, InteractionType.State.Both);

  portrait.matches = false;
  landscape.matches = true;
  landscape.dispatchEvent(new Event("change"));
  assert.equal(detector.OrientationType, OrientationType.State.Landscape);

  detector.dispose();
  detector.dispose();
  portrait.matches = true;
  landscape.matches = false;
  portrait.dispatchEvent(new Event("change"));
  assert.equal(detector.OrientationType, OrientationType.State.Landscape);

  detector.start();
  assert.equal(detector.OrientationType, OrientationType.State.Portrait);
  assert.equal(detector.InteractionType, InteractionType.State.Unknown);
  detector.dispose();
  pointer(browser, "touch");
  assert.equal(detector.InteractionType, InteractionType.State.Unknown);
});
