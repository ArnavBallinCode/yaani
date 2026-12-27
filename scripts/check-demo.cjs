// Run against a local production build with the same external playwright-core driver as check-phone.cjs.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");

const port = Number(process.argv[2] || 3000);
assert(Number.isInteger(port) && port > 0 && port <= 65535, "Expected a local port");
const base = "http://127.0.0.1:" + port;

async function check(browser, width, lang) {
  const page = await browser.newPage({
    viewport: { width, height: 800 }, hasTouch: width === 360, isMobile: width === 360,
    reducedMotion: "reduce", locale: "en-IN", serviceWorkers: "block",
  });
  let errors = 0;
  page.on("pageerror", () => errors++);
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === base && request.method() === "GET" && !url.pathname.startsWith("/api/")) return route.continue();
    errors++;
    return route.abort();
  });
  const main = page.getByRole("main");
  const next = main.locator(".tour-next");
  const choose = code => page.locator(`.tongues [lang="${code}"]`).click();
  const amount = name => main.getByRole("button", { name, exact: true });
  const step = async n => {
    await main.locator(`.tour-stages li:nth-child(${n})[aria-current="step"]`).waitFor();
    assert.equal(await main.locator(".tour-stages [aria-current]").count(), 1);
    assert.equal(await main.locator(".tour-stages [data-on]").count(), n - 1);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang} ${width}px, step ${n} overflows`);
  };

  await page.goto(base + "/demo");
  await page.locator(".ask-tab:enabled").waitFor();
  await choose(lang);
  await page.evaluate(() => document.fonts.ready);
  await step(1);
  for (const href of ["/demo/loan", "/film", "/benchmarks"]) assert(await main.locator(`a[href="${href}"]`).isVisible());
  await main.locator(".opening-choices button").last().press("Enter");
  assert.equal(await main.locator(".opening-agree").getAttribute("aria-disabled"), "true");
  assert.equal(await next.count(), 0);
  await amount("₹80,000").click();
  assert.equal(await next.count(), 0);
  await main.locator(".opening-again").click();
  await amount("₹46,400").click();
  const retryAudio = width === 360 && lang === "en";
  if (retryAudio) await page.route(base + "/demo/hear/en", route => route.fulfill({ status: 503 }), { times: 1 });
  await next.click();
  await step(2);
  if (retryAudio) {
    await main.getByRole("alert").getByRole("button").click();
    await main.getByRole("alert").waitFor({ state: "detached" });
    assert(await main.locator("audio:focus").count());
  }
  await choose(lang === "en" ? "hi" : "en");
  await step(2);
  await choose(lang);
  await main.locator(`audio[src="/demo/hear/${lang}"]`).evaluate(async audio => { await audio.play(); audio.pause(); });
  assert.match(await main.locator(".tour-sum").innerText(), /₹80,000 − ₹3,600 = ₹76,400/);

  await next.click();
  await step(3);
  await main.locator(".tour-offers button").first().click();
  await main.locator(".tour-repeat").click();
  await main.locator(".tour-offers button:focus").waitFor();
  assert.equal(await next.count(), 0);
  await main.locator(".tour-offers button").last().press("Enter");
  await main.locator(".tour-verdict:focus").waitFor();
  assert.match(await main.locator(".tour-verdict").innerText(), /₹6,156/);
  await next.click();
  await step(4);
  assert(await main.locator("form button").isDisabled());
  await main.locator(".tools button").first().click();
  assert.match(await main.locator("blockquote").textContent(), /Rs\. 3,600/);
  const question = await main.locator(".tools button").last().innerText();
  await main.getByRole("textbox").fill(question);
  await main.getByRole("textbox").press("Enter");
  assert.match(await main.locator("blockquote").textContent(), /Rs\. 94,644/);

  await next.click();
  await step(5);
  assert(await main.locator('a[href="/read"]').isVisible());
  await main.locator(".tour-sheet summary").click();
  const quotes = await main.locator("blockquote").allTextContents();
  assert.equal(quotes.length, 4);
  const link = main.locator("a[download]");
  assert(await link.evaluate(a => getComputedStyle(a).color !== getComputedStyle(a).backgroundColor));
  const [download] = await Promise.all([page.waitForEvent("download"), link.click()]);
  const report = await readFile(await download.path(), "utf8");
  for (const line of [...quotes, "Fictional", "₹6,156"]) assert(report.includes(line));
  assert(!report.includes(question));
  const clips = main.locator(".tour-clips");
  const toggle = clips.locator(":scope > summary");
  await toggle.press("Enter");
  assert.equal(await clips.locator("video[preload=none]:visible").count(), 2);
  assert.equal(await clips.locator("track[kind=captions]").count(), 2);
  assert.equal(await clips.locator("a[href^='/screens/']").count(), 2);
  await clips.locator("figure button").first().press("Enter");
  await page.waitForFunction(() => document.querySelector(".tour-clips video").currentTime > 0);
  await toggle.click();
  await page.waitForFunction(() => document.querySelector(".tour-clips video").paused);
  await main.locator(".tour-actions button").first().click();
  await step(4);
  assert.match(await main.locator("blockquote").textContent(), /Rs\. 94,644/);
  await main.locator(".tour-actions button").last().click();
  await step(1);
  assert.equal(await next.count(), 0);
  if (width === 360) {
    const visibleHint = () => page.waitForFunction(() => document.getElementById("agree-hint").getBoundingClientRect().bottom <= innerHeight);
    await page.setViewportSize({ width, height: 720 });
    // Tap where the answer is already visible, without Playwright scrolling the button first.
    const yes = await main.locator(".opening-choices button").last().boundingBox();
    await page.touchscreen.tap(yes.x + yes.width / 2, yes.y + yes.height / 2);
    await visibleHint();
    await page.setViewportSize({ width, height: 640 });
    await main.locator('a[href="/demo/loan"]').focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    await main.locator(".opening-choices button:last-child:focus").waitFor();
    await page.keyboard.press("Enter");
    await visibleHint();
    await amount("₹80,000").tap();
    await main.locator(".opening-answer p:focus").waitFor();
    await visibleHint();
  }
  assert.equal(errors, 0, "Unexpected request or page error");
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio"] });
  try {
    for (const width of [360, 1280]) for (const lang of ["en", "hi", "mr"]) {
      await check(browser, width, lang);
      console.log(lang, width, "passed");
    }
  } finally { await browser.close(); }
})();
