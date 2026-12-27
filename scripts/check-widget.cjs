// Real local widget + sample host. See docs/PHONE-QA.md for the isolated setup.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright-core");

const base = "http://127.0.0.1:3000";
const viewport = process.argv.includes("--narrow") ? { width: 320, height: 650 } : { width: 360, height: 800 };
const replies = [
  ["en", "Maybe 76400", "Maybe 1000"],
  ["hi", "शायद ७६४००", "शायद 1000"],
  ["mr", "बहुतेक ७६४००", "बहुतेक 1000"],
];

async function check(browser, lang, uncertain, guess) {
  const context = await browser.newContext({
    viewport, isMobile: true, hasTouch: true, locale: "en-IN", serviceWorkers: "block",
  });
  await context.route(/^https?:/, route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  let errors = 0;
  page.on("pageerror", () => errors++);
  await page.goto(base + "/demo/loan");
  const host = page.locator("form.agree > button");
  const widget = page.frameLocator(".yaani iframe");
  const input = widget.locator(".dock input");
  const toggle = widget.locator(".switch-input");
  async function send(button) {
    const response = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname.endsWith("/answers"));
    await button.click();
    const result = await response;
    assert.equal(result.status(), 200);
    return result.json();
  }
  async function type(value) {
    await input.fill(value);
    return send(widget.locator(".dock form button.primary"));
  }

  async function stepInView() {
    // A long explanation can be taller than the phone. Keep its beginning
    // visible. On shorter steps both the question and controls should fit.
    await page.waitForFunction(() => {
      const rect = document.querySelector(".yaani iframe").getBoundingClientRect();
      return rect.top >= -1 && (rect.bottom <= innerHeight + 1 || rect.top <= 14);
    }, null, { timeout: 3000 });
  }
  const choice = widget.locator(`button.lang[lang=${lang}]`);
  await choice.waitFor();
  assert.equal(await page.evaluate(() => scrollY), 0);
  assert(await host.isDisabled());
  // Only mobile puts the widget above the terms. Both jumps should move keyboard focus.
  const language = await choice.boundingBox();
  assert(language && language.y + language.height <= viewport.height);
  await page.locator(".terms-link").click();
  await page.locator("#terms:focus").waitFor();
  await page.locator(".terms a").click();
  await page.locator("#check:focus").waitFor();
  await host.evaluate(button => button.scrollIntoView({ block: "end" }));
  await choice.click();
  await widget.locator(".dock .links button").first().click();
  await type("80000");
  await widget.locator("footer.dock > button.primary").waitFor();
  await stepInView();
  for (let i = 0; i < 4; i++) {
    await send(widget.locator("footer.dock > button.primary"));
    await stepInView();
  }
  assert.equal((await type(uncertain)).verdict, "unclear");
  await toggle.waitFor();
  assert(await host.isDisabled());
  assert.equal(await input.getAttribute("inputmode"), "decimal");
  assert.equal(await input.inputValue(), "");
  assert(await widget.locator(".widget").evaluate(el => el.scrollWidth <= el.clientWidth + 1));

  await input.fill("76");
  for (const mode of ["text", "decimal"]) {
    await toggle.click();
    assert.equal(await input.getAttribute("inputmode"), mode);
    assert.equal(await input.inputValue(), "76");
    assert(await input.evaluate(el => document.activeElement === el));
  }
  assert.equal((await type("76400")).verdict, "unclear");
  assert(await host.isDisabled());
  assert.equal((await type("3600")).step.id, "check2");
  await widget.locator("input[inputmode=text]").waitFor();
  assert.notEqual((await type(guess)).verdict, "correct");
  assert(await host.isDisabled());
  assert.equal((await type("1000")).status, "passed");
  await widget.locator(".choices button").first().click();
  await page.getByRole("heading", { name: "Loan agreed" }).waitFor();
  assert.equal(errors, 0);
  await context.close();
  console.log("Embedded amount retry and host verification passed in", lang);
}

(async () => {
  const browser = process.argv.includes("--webkit") ? await webkit.launch({ headless: true })
    : await chromium.launch({ channel: "chrome", headless: true, args: ["--mute-audio"] });
  try {
    for (const reply of replies) await check(browser, ...reply);
  } finally {
    await browser.close();
  }
})();
