// Exercise only the fictional, uncounted loan. The public site uses provider quota.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const target = process.argv[2];
if (target !== "--live" && !/^https?:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(target)) {
  throw new Error("Supply a local URL with its port, or --live to use 12 fictional production sessions.");
}
const site = target === "--live" ? "https://yaani.angarkar.tech" : target;
const data = name => JSON.parse(readFileSync("tests/audio-audit/" + name + ".json", "utf8"));
const targets = data("clarifications");
const ids = new Set(Object.values(targets).flat());
const replies = data("unseen").filter(c => ids.has(c.id));
assert.equal(replies.length, ids.size);
assert(replies.every(c => c.kind === "correct" && targets[c.question].includes(c.id)));
const api = "/api/v1/sessions";
async function post(path, value, status = 200) {
  const form = value instanceof URLSearchParams;
  const response = await fetch(site + path, {
    method: "POST", headers: form ? { Origin: site } : { Origin: site, "Content-Type": "application/json" },
    body: form ? value : JSON.stringify(value), signal: AbortSignal.timeout(35000), redirect: "error",
  });
  assert.equal(response.status, status, "Unexpected response status " + response.status);
  if (form) return (await response.text()).includes("Loan agreed");
  return response.json();
}

const counters = { checked: 0, guessesHeld: 0, receipts: 0, verified: 0, reuseRefused: 0 };
for (const lang of ["en", "hi", "mr"]) {
  const cases = replies.filter(c => c.lang === lang);
  const fees = cases.filter(c => c.question === "fee");
  const penalties = cases.filter(c => c.question !== "fee");
  assert(fees.length <= penalties.length);
  for (const [i, penalty] of penalties.entries()) {
    const fee = fees[i];
    let state = await post(api, { sitekey: "demo_loan", docId: "udaan-loan-v1", parent: site, lang, sampleTest: true });
    assert.equal(state.sampleTest, true, "No sample marker. Stopped before sending any reply.");
    const path = api + "/" + state.id;
    const send = async input => { state = await post(path + "/answers", { turn: state.turn, ...input }); };
    const locked = async () => assert.equal((await post(path + "/agree", {}, 403)).error, "not_passed");
    await send({ text: "80000" });
    for (let j = 0; j < 4; j++) await send({ action: "continue" });
    assert.equal(state.step.id, "check1");
    await locked();
    await send({ text: fee?.text ?? "3600" });
    assert.equal(state.verdict, "correct", fee?.id ?? "fee setup");
    if (fee) counters.checked++;
    assert.equal(state.step.id, "check2");
    await locked();
    if (penalty.question === "three") {
      await send({ text: "500" });
      assert.equal(state.verdict, "wrong");
      assert.equal(state.step.id, "check2");
    } else {
      await send({ text: { en: "Maybe 1000", hi: "शायद 1000", mr: "बहुतेक 1000" }[lang] });
      assert.notEqual(state.verdict, "correct");
      counters.guessesHeld++;
    }
    await locked();
    await send({ text: penalty.text });
    assert.equal(state.verdict, "correct", penalty.id);
    assert.equal(state.status, "passed");
    counters.checked++;
    const receipt = await post(path + "/receipt", {});
    assert(receipt.path?.startsWith("/r/"));
    counters.receipts++;
    const { token } = await post(path + "/agree", {});
    const form = new URLSearchParams({ "yaani-response": token });
    assert.equal(await post("/demo/loan/apply", form), true);
    counters.verified++;
    assert.equal(await post("/demo/loan/apply", form, 403), false);
    counters.reuseRefused++;
    console.log(lang, fee?.id ?? "-", penalty.id, "passed, receipt issued, reuse refused");
  }
}
assert.equal(counters.checked, ids.size);
assert.equal(counters.guessesHeld, targets.two.length);
for (const key of ["receipts", "verified", "reuseRefused"]) {
  assert.equal(counters[key], targets.two.length + targets.three.length);
}
console.log(counters);
