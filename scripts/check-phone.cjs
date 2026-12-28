// Run against a local production build. See docs/PHONE-QA.md for the physical checks.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const port = Number(process.argv[2] || 3000);
assert(Number.isInteger(port) && port > 0 && port <= 65535, "Expected a local port");
const base = "http://127.0.0.1:" + port;

async function check(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 800 }, locale: "en-IN", serviceWorkers: "block",
    hasTouch: width === 360, isMobile: width === 360,
  });
  let open = true;
  // What Sarvam Prism makes of the next practice line. Null is an outage.
  let reading = null;
  let unexpected = 0;
  // Never contact a provider, create a widget session or send a message.
  await context.route("**/*", route => {
    const request = route.request();
    const { origin, pathname } = new URL(request.url());
    if (origin === base) {
      if (pathname === "/widget") return route.fulfill({ status: 200, contentType: "text/html", body: "" });
      if (pathname === "/api/v1/practice" && request.method() === "GET") return route.fulfill({ json: { isOpen: open } });
      if (pathname === "/api/v1/practice/read" && request.method() === "POST") {
        return route.fulfill(reading ? { json: reading } : { status: 503, json: { error: "summary_unavailable" } });
      }
      if (pathname === "/api/v1/compare/told" && request.method() === "POST") {
        return route.fulfill({ status: 503, json: { error: "voice_unavailable" } });
      }
      if (request.method() === "GET" && !pathname.startsWith("/api/")) return route.continue();
    }
    unexpected++;
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  let errors = 0;
  page.on("pageerror", () => errors++);
  const button = name => page.getByRole("button", { name, exact: true });
  const fits = async () => {
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Horizontal overflow on " + new URL(page.url()).pathname);
  };

  await page.goto(base);
  await page.locator(".lang-pick select:enabled").waitFor();
  await fits();
  // The language choice must leave the example and the primary and secondary links usable without scrolling.
  const hero = page.locator(".hero");
  await hero.getByRole("heading", { name: "Find hidden costs in agreements." }).waitFor();
  await hero.getByText("Loans · Rent · Insurance · Subscriptions").waitFor();
  const agreement = hero.getByRole("link", { name: "Open the full loan agreement" });
  assert.equal(await agreement.getAttribute("href"), "/demo/agreement");
  assert.equal(await hero.locator("a.button").getAttribute("href"), "/demo/agreement");
  const read = hero.getByRole("link", { name: "Check my agreement" });
  assert.equal(await read.getAttribute("href"), "/read");
  const demo = hero.getByRole("link", { name: "Try the loan demo" });
  const film = hero.getByRole("link", { name: "Watch the film" });
  assert.equal(await demo.getAttribute("href"), "/demo");
  assert.equal(await film.getAttribute("href"), "/film");
  // The locked button is the idea, so it has to be seen even on a short phone.
  const height = page.viewportSize().height;
  for (const short of [640, height]) {
    await page.setViewportSize({ width, height: short });
    const end = await button("I agree").evaluate(el => el.getBoundingClientRect().bottom);
    assert(end <= short, "The locked button ends at " + end + " on a screen " + width + " by " + short);
  }
  for (const action of [agreement, read, demo, film, button("₹80,000"), button("₹76,400")]) {
    const reachable = await action.evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight && el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    });
    assert(reachable, await action.innerText() + " must be visible and reachable on first load");
  }
  await button("More languages").press("Enter");
  assert.equal(await page.locator("dialog button[lang]:visible").count(), 14);
  await fits();
  // Choosing the language already on screen must not race the next navigation.
  let refreshes = 0;
  const countRefresh = request => {
    if (new URL(request.url()).pathname === "/" && request.headers().rsc === "1") refreshes++;
  };
  page.on("request", countRefresh);
  await page.locator("dialog button[lang=en]").click();
  await button("Let's start").click();
  await page.locator("main h1:focus").waitFor();
  page.off("request", countRefresh);
  assert.equal(refreshes, 0, "Selecting English on the English homepage must not refresh it");
  await page.keyboard.press("Tab");
  // Focus goes where the eye goes next: into the sample on a phone, to the main button beside it on a wide screen.
  assert.equal(await page.locator(":focus").getAttribute("href"), width < 900 ? "/demo" : "/demo/agreement");
  const agree = page.locator(".opening-agree");
  assert(await agree.isDisabled());
  await page.locator("#agree-hint").filter({ hasText: /Try “Yes, I understood” first/ }).waitFor();
  await button("Yes, I understood").press("Enter");
  assert.equal(await page.locator("a.opening-agree").count(), 0);
  await page.locator("#agree-hint").filter({ hasText: /Still locked. Choose what reaches your bank/ }).waitFor();
  assert(await agree.isDisabled());
  await button("₹80,000").click();
  await page.locator(".opening-answer strong").filter({ hasText: "₹76,400" }).waitFor();
  assert(await agree.isDisabled());
  await button("Ask me with a different loan").click();
  await button("₹46,400").click();
  await agree.click();
  await page.getByText(/nothing was signed/).waitFor();
  const onward = page.getByRole("link", { name: "Try the spoken check", exact: true }).and(page.locator(".opening-agree"));
  await onward.waitFor();
  assert.equal(await onward.getAttribute("href"), "/demo/loan");
  assert(await onward.evaluate(element => element === document.activeElement));
  assert(await onward.evaluate(element => getComputedStyle(element).color !== getComputedStyle(element).backgroundColor));
  await fits();

  // A personal self-check reuses the panel without sending a page or signing anything.
  const preview = await context.newPage();
  const extension = hero.locator('a[href="/extension"]');
  await extension.waitFor();
  await preview.goto(base + await extension.getAttribute("href"));
  await preview.locator("button[lang=en]:enabled").waitFor();
  await preview.getByRole("button", { name: "Check I understood" }).press("Enter");
  await preview.locator("#page-choice").fill("yes");
  await preview.locator("#page-choice").press("Enter");
  await preview.locator("main [role=alert]").waitFor();
  await preview.locator(".points li").filter({ hasText: "automatically" }).locator("button").click();
  await preview.getByRole("button", { name: "Try another situation" }).click();
  await preview.locator(".points li").filter({ hasText: "non-refundable" }).locator("button").click();
  await preview.getByText("You picked the relevant term.").waitFor();
  await preview.locator("main ol mark").filter({ hasText: "non-refundable" }).waitFor();
  await preview.close();

  // Neither reading the terms nor ticking the familiar box can sign the loan.
  const contract = await context.newPage();
  await contract.goto(base + await agreement.getAttribute("href"));
  await contract.locator(".seal button:enabled").waitFor();
  assert.equal(await contract.locator("a[download]").getAttribute("href"), "/udaan-agreement.pdf");
  assert(await contract.locator("button[type=submit]").isDisabled());
  await contract.getByRole("checkbox").press("Space");
  await contract.getByText(/Still locked/).waitFor();
  assert(await contract.locator("button[type=submit]").isDisabled());
  await contract.close();

  // The main action exposes both ways to add an agreement before sending anything.
  await read.click();
  await page.locator("#terms").waitFor();
  await fits();
  const upload = page.locator('input[type=file]');
  assert(await upload.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight));
  assert((await upload.getAttribute("accept")).includes("application/pdf"));

  // Every fictional example must open the promised question and its exact source.
  await page.goto(base + "/#examples");
  const cards = page.locator("#examples a");
  assert.equal(await cards.count(), 6);
  for (const route of ["/demo", "/demo/gym"]) assert.equal(await page.locator(`#examples a[href="${route}"]`).count(), 1);
  for (const id of ["rent", "subscription", "insurance", "card"]) {
    const card = page.locator(`#examples a[href="/lens?sample=${id}"]`);
    const question = await card.locator("span").innerText();
    await card.click();
    await page.getByRole("heading", { name: question, exact: true }).waitFor();
    const quote = await page.locator("blockquote mark").textContent();
    assert((await page.locator("article details .evidence").textContent()).split("\n").includes(quote));
    assert((await page.locator("article mark").allTextContents()).includes(quote));
    await fits();
    // Suggestions must be editable and wait for the visitor to press Ask.
    const suggestion = page.locator(".conversation > button");
    const input = page.locator(".conversation input");
    await suggestion.click();
    assert(await input.evaluate(el => el.value.length > 0 && el === document.activeElement));
    await input.fill("");
    await suggestion.waitFor();
    if (id === "rent") {
      await button("Edit").click();
      await page.locator("textarea").fill("These terms have changed.");
      await button("Ask about these terms").click();
      assert.equal(await page.locator("blockquote").count(), 0, "Sample explanation persisted after editing");
      await page.goto(base + "/#examples");
    } else {
      await page.getByRole("link", { name: /All examples/ }).click();
    }
  }

  // Reviews stay still for reduced motion. Keep the controls and film in place as copy changes.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base + "/#reviews");
  const reviews = page.locator("#reviews");
  const review = reviews.locator('li[aria-current] p');
  await button("Play reviews").waitFor();
  await fits();
  const strip = reviews.locator("ul");
  assert.equal(await strip.locator("li").count(), 4);
  assert.equal(await strip.evaluate(el => el.getAnimations().length), 0);
  const avatars = await strip.locator("li img").evaluateAll(async images => {
    await Promise.all(images.map(image => image.decode()));
    return images.map(image => image.currentSrc);
  });
  assert.equal(new Set(avatars).size, 4);
  const heightBefore = (await reviews.boundingBox()).height;
  const summaries = new Set();
  for (let i = 0; i < 4; i++) {
    const current = await review.boundingBox();
    const bounds = await reviews.boundingBox();
    assert(current.x >= bounds.x && current.x + current.width <= bounds.x + bounds.width);
    summaries.add(await review.innerText());
    await button("Next review").press("Enter");
    assert.equal((await reviews.boundingBox()).height, heightBefore);
  }
  assert.equal(summaries.size, 4);
  assert.equal(await review.innerText(), [...summaries][0]);
  await button("Previous review").press("Enter");
  assert.equal(await review.innerText(), [...summaries].at(-1));
  await button("Play reviews").press("Enter");
  await button("Pause reviews").waitFor();
  await button("Pause reviews").press("Enter");
  await button("Play reviews").waitFor();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await button("Pause reviews").waitFor();
  await page.mouse.move(0, 0);
  // Drive a real animation through the seam without waiting for a whole lap.
  await strip.evaluate(el => el.getAnimations()[0].finish());
  await review.filter({ hasText: [...summaries][0] }).waitFor();
  await button("Pause reviews").click();
  await button("Play reviews").waitFor();
  assert.equal(await strip.evaluate(el => getComputedStyle(el).transform), "none");

  // Follow a bookmark on a new load, before the embedded check above it has mounted.
  await page.goto("about:blank");
  await page.goto(base + "/#guide");
  await page.locator("#try iframe").waitFor({ state: "attached" });
  await fits();
  const guideTop = await page.locator("#guide-title").evaluate(title => title.getBoundingClientRect().top);
  assert(guideTop >= 0 && guideTop < 300, "The widget pushed the guide away from its bookmark");
  const story = page.locator("#film video");
  assert.equal(await story.getAttribute("preload"), "none");
  assert.equal(await story.locator("track").count(), 3);
  assert(await page.locator("#film a[href='/film/short']").isVisible());
  assert(await page.locator("#evidence a[href='/film/field']").isVisible());
  await page.locator("#film button").press("Enter");
  await page.waitForFunction(() => document.querySelector("#film video").currentTime > 0);
  await page.locator("#guide video").evaluate(video => video.play());
  await page.waitForFunction(() => document.querySelector("#film video").paused);
  await page.locator("#guide video").evaluate(video => video.pause());

  await page.locator('a[href="/listen"]').first().click();
  await page.locator("figure button:enabled").first().waitFor();
  await button(/^Play reply A, \d+\.\ds$/).press("Enter");
  await page.waitForFunction(() => document.querySelector("audio").currentTime > 0);
  await button(/^Play reply B, \d+\.\ds$/).press("Enter");
  await page.waitForFunction(() => {
    const [a, b] = document.querySelectorAll("audio");
    return a.paused && b.currentTime > 0;
  });
  for (const choice of ["Only B", "Neither", "Both"]) {
    await button(choice).press("Enter");
    await page.locator("#outcome").filter({ hasText: "You got it." }).waitFor();
    await fits();
    if (choice !== "Both") await button("Next pair →").click();
  }
  await page.getByText("Missed a correct answer", { exact: true }).waitFor();
  await button("Start again").click();
  await page.route("**/replies/**", route => route.abort());
  await page.locator("button[lang=mr]").click();
  await page.locator("figure button").first().click();
  await page.locator('figure [role="status"]').waitFor();
  await page.locator("fieldset button").first().click();
  await page.locator("#outcome").waitFor();
  await fits();

  await page.addInitScript(() => {
    if (location.pathname === "/practice") {
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException("Denied", "NotAllowedError"); };
    }
  });
  await page.goto(base + "/practice");
  await button("Start a 1-minute call").click();
  await page.getByRole("alert").filter({ hasText: /practise by typing/ }).waitFor();
  await fits();
  // The word lists and the script are in the page, so typing works even with no connection.
  await context.setOffline(true);
  const say = async line => {
    await page.locator("#say").fill(line);
    await page.locator("#say").press("Enter");
    await page.locator(".thinking").waitFor({ state: "detached" });
  };
  for (const question of ["Is any fee cut from the loan?", "How much will reach my bank account?", "How much will I repay in total?"]) await say(question);
  await page.locator(".finds").getByText("3 of 3 found").waitFor();
  assert.equal(await page.locator(".finds li[data-found]").count(), 3);
  await fits();
  await button("Finish and see what I asked").click();
  await page.locator(".found-out").getByText("3 of 3 found").waitFor();
  assert.equal(await page.locator(".found-out li[data-asked] blockquote").count(), 3);
  await page.getByText(/only our own word lists judged/).waitFor();
  await fits();
  await context.setOffline(false);
  open = false;
  await Promise.all([page.waitForResponse(base + "/api/v1/practice"), page.reload()]);
  await page.locator(".which select:enabled").waitFor();
  assert.equal(await button("Start a 1-minute call").count(), 0);
  // The word lists don't know this one. Prism's reading finds the cost and changes what the agent says.
  reading = { asks: { fee: "close", received: "yes", total: "no" }, does: "received" };
  await say("So what am I really going to see?");
  await page.locator(".finds").getByText("1 of 3 found").waitFor();
  await page.locator(".talk").getByText(/₹76,400/).waitFor();
  assert.equal(await page.locator(".which").count(), 0);
  await button("Finish and see what I asked").click();
  await page.locator(".found-out .near").getByText("So what am I really going to see?").waitFor();
  await page.getByText(/Sarvam Prism and our own word lists judged/).waitFor();
  await fits();
  await button("Practise again").click();
  await page.locator(".which select").selectOption("gold");
  await page.locator(".finds").getByText("0 of 3 found").waitFor();
  await page.locator(".which select").selectOption("own");
  await page.locator("#own-offer").waitFor();
  await fits();

  // Chromium supplies synthetic input. No real microphone or speech service is used.
  await context.grantPermissions(["microphone"], { origin: base });
  await page.goto(base + "/compare");
  await page.locator(".mic").click();
  await page.locator(".mic[data-live]").waitFor();
  await page.waitForTimeout(350); // Give MediaRecorder time to produce a nonempty chunk.
  await Promise.all([page.waitForResponse(base + "/api/v1/compare/told"), page.locator(".mic").click()]);
  await page.getByRole("alert").filter({ hasText: /Voice isn't working/ }).waitFor();
  await page.locator("#told").fill("I was promised no fee.");
  await page.locator("#paper").fill("A fee of Rs. 500 applies.");
  assert(await button("Compare").isEnabled());
  await fits();

  await page.goto(base + "/cancel");
  await button("Try a made-up loan, paid yesterday").click();
  const link = page.getByRole("link", { name: "Open in WhatsApp" });
  const draft = new URL(await link.getAttribute("href"));
  assert.equal(draft.origin + draft.pathname, "https://wa.me/");
  assert.deepEqual([...draft.searchParams.keys()], ["text"]);
  assert(draft.searchParams.get("text") === await page.locator(".message pre").textContent(), "Draft differs from the preview");
  assert(draft.searchParams.get("text").includes(await page.locator(".window mark").innerText()), "Source line missing");
  await fits();
  assert.equal(context.pages().length, 1);
  assert.equal(unexpected, 0, "Unexpected request blocked");
  assert.equal(errors, 0, "Uncaught page error");
  await context.close();
  console.log(width, "passed");
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-fake-device-for-media-stream"] });
  try {
    for (const width of [360, 1280]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
