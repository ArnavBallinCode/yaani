const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

function offerPdf(emi, months) {
  const content = ["Loan amount: 80000", "Net disbursed amount: 76400", "EMI: " + emi, "Term: " + months + " months"]
    .map((line, i) => "BT /F1 14 Tf 40 " + (720 - 30 * i) + " Td (" + line + ") Tj ET")
    .join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 6\n0000000000 65535 f \n";
  objects.forEach((o, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + o + "\nendobj\n";
  });
  return {
    name: "fictional.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf + xref + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + pdf.length + "\n%%EOF\n"),
  };
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const width of [360, 1280]) {
      const p = await browser.newPage({ viewport: { width, height: 800 }, locale: "en-IN" });
      p.setDefaultTimeout(7000);
      const loc = (s) => p.locator(s),
        btn = (s) => p.getByRole("button", { name: s, exact: true });
      const goto = async (path) => {
        await p.goto("http://127.0.0.1:3000" + path);
        await loc(".ask-tab:enabled").waitFor();
      };
      const fits = async () => {
        const excess = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert(excess <= 1, "overflow " + excess + " on " + p.url());
      };
      p.on("pageerror", (e) => {
        console.error(e.message);
        process.exitCode = 1;
      });
      await goto("/offers");
      await fits();
      await btn("Try a made-up example").click();
      await loc("input[type=checkbox]").check();
      await btn("Compare offers").click();
      await loc("h2 mark").first().waitFor();
      assert((await loc("h2 mark").first().innerText()).includes("6,156"));
      await fits();
      const sim = loc("details.scenario").filter({ has: p.getByLabel("Question", { exact: true }) }).first();
      await sim.locator("summary").click();
      await sim.getByLabel("Question", { exact: true }).fill("What if I miss three payments?");
      await sim.getByRole("button", { name: "Use this fee", exact: true }).click();
      assert((await sim.innerText()).includes("19,744"));
      const letter = loc("details.scenario").filter({ has: loc("textarea") }).first();
      await letter.locator("summary").click();
      await letter.getByRole("button", { name: "Request a waiver", exact: true }).click();
      assert((await letter.locator("textarea").inputValue()).includes("waive"));
      const [dl] = await Promise.all([p.waitForEvent("download"), btn("Download evidence").click()]);
      assert(
        require("fs")
          .readFileSync(await dl.path(), "utf8")
          .includes("6,156"),
      );
      await btn("Keep A and replace B with a revision").click();
      assert((await loc("textarea").first().inputValue()).includes("80,000"));
      assert.equal(await loc("textarea").nth(1).inputValue(), "");
      await btn("Clear both").click();
      for (const [index, file] of [offerPdf(5258, 18), offerPdf(4200, 24)].entries()) {
        const section = loc("fieldset").nth(index);
        await section.locator("input[type=file]").setInputFiles(file);
        await section.locator("mark").nth(3).waitFor();
      }
      await loc("input[type=checkbox]").check();
      await btn("Compare offers").click();
      await loc("h2 mark").first().waitFor();
      assert((await loc("h2 mark").first().innerText()).includes("6,156"));
      await goto("/lens");
      await fits();
      const inputs = loc("article").last().locator("input");
      for (const [i, x] of ["10000", "1000", "125.25", "1500", "6"].entries()) await inputs.nth(i).fill(x);
      await btn("Save amount and date on this device").click();
      await btn("Compare another document").click();
      for (const t of await loc("textarea").all())
        await t.fill("Fictional terms. A late fee of Rs. 500 is payable after the due date.");
      await btn("Ask about these terms").click();
      await fits();
      assert.equal(await loc(".conversation").count(), 2);
      await goto("/savings");
      await fits();
      assert((await loc("main").innerText()).includes("125.25"));
      await loc("select").selectOption("refund");
      await loc("input[inputmode=decimal]").fill("42.50");
      await btn("Save locally").click();
      await p.reload();
      await loc(".ask-tab:enabled").waitFor();
      assert((await loc("main").innerText()).includes("42.5"));
      p.on("dialog", (d) => d.accept());
      await btn("Erase all").click();
      assert.equal(await p.evaluate(() => localStorage.getItem("yaani-savings-v1")), null);
      await goto("/offers");
      for (const lang of ["hi", "mr"]) {
        await loc('.tongues button[lang="' + lang + '"]').click();
        await loc(".entry .tools button").first().click();
        await loc("input[type=checkbox]").check();
        await loc(".go").click();
        await loc("h2 mark").first().waitFor();
        await fits();
      }
      console.log(width, "passed");
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
