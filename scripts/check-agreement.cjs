// Run with the local, keyless build from docs/PHONE-QA.md. Use fictional terms only.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");
const base = "http://127.0.0.1:3000";

async function check(browser, width) {
  const phone = width < 600;
  const page = await browser.newPage({
    viewport: { width, height: phone ? 650 : 820 }, isMobile: phone, hasTouch: phone,
    reducedMotion: "reduce", serviceWorkers: "block",
  });
  page.setDefaultTimeout(8000);
  await page.route(/^https?:/, r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
  await page.addInitScript(() => {
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Microphone blocked", "NotAllowedError");
    };
  });
  await page.goto(base + "/demo/agreement");
  const sign = page.locator(".contract form > button");
  const frame = page.frameLocator(".yaani iframe");
  async function type(value) {
    await frame.locator(".dock input").fill(value);
    await frame.locator(".dock form button.primary").click();
  }
  async function clause(number) {
    await page.waitForFunction(n => {
      const panel = document.querySelector("[data-yaani-terms]").getBoundingClientRect();
      const line = document.querySelectorAll("#schedule + ol li span")[n - 1];
      const box = line.getBoundingClientRect();
      const highlight = CSS.highlights.get("yaani");
      return highlight?.size === 1 && line.contains([...highlight][0].startContainer)
        && box.top >= Math.max(panel.top, 0) - 1
        && box.bottom <= Math.min(panel.bottom, innerHeight) + 1;
    }, number);
    assert(await sign.isDisabled());
  }

  await page.locator(".seal button:enabled").waitFor();
  await page.getByRole("checkbox").check();
  assert(await sign.isDisabled());
  await page.locator(".seal button").click();
  await frame.locator("button.lang[lang=en]").click();
  await frame.locator(".dock .mic").click();
  await frame.locator(".dock input").waitFor();
  assert(!await page.evaluate(() => CSS.highlights.has("yaani")));
  await type("80000");
  for (let i = 0; i < 4; i++) await frame.locator("footer.dock > button.primary").click();
  await clause(2);
  await type("Yes, I understood");
  await frame.locator(".heard").filter({ hasText: "Yes, I understood" }).waitFor();
  await clause(2);
  await type("3600");
  await clause(5);
  await type("1000");
  await frame.locator(".choices button").first().click();
  await page.locator(".verified").waitFor();
  assert(await sign.isEnabled());
  await page.getByRole("link", { name: /Leave without signing/ }).waitFor();
  await sign.click();
  await page.getByRole("heading", { name: "Demo agreement signed" }).waitFor();
  await page.close();
  console.log("Microphone denied, relevant clauses, locked acknowledgement and signing passed at", width);
}

(async () => {
  for (const [engine, width] of [[chromium, 1280], [webkit, 320]]) {
    const browser = await engine.launch(engine === chromium ? { channel: "chrome" } : {});
    try { await check(browser, width); } finally { await browser.close(); }
  }
})();
