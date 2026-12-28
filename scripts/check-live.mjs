// Checks a deployed Yaani without using any Sarvam credit: node scripts/check-live.mjs [address]
const base = process.argv[2] ?? "https://yaani.angarkar.tech";
const failed = [];
/** Right after a release a connection is sometimes dropped, so that is tried again. A wrong answer never is. */
const TRIES = 3;
async function check(name, path, init, passes) {
  for (let tries = 1; ; tries++) {
    try {
      const response = await fetch(base + path, { ...init, signal: AbortSignal.timeout(20_000) });
      if (!(await passes(response))) failed.push(`${name} (status ${response.status})`);
      return;
    } catch (error) {
      if (tries === TRIES) {
        failed.push(`${name} (${error.name}, ${TRIES} times)`);
        return;
      }
      console.warn(`${name}: ${error.name}, trying again`);
      await new Promise((done) => setTimeout(done, 3000));
    }
  }
}
const json = (body) => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
const samples = [["loan", "udaan-loan-v1"], ["gym", "dumroo-gym-v1"]];

await Promise.all([
  ...["yaani-film", "yaani-story", "yaani-agreement", "yaani-community", "yaani-community-phone", "yaani-short", "yaani-field", "yaani-walkthrough", "guide-en", "guide-hi", "guide-mr"].map((film) => check(`${film} playback`, `/${film}.mp4`, { headers: { Range: "bytes=0-31" } }, async (r) => {
    if (r.status !== 206 || !r.headers.get("content-type")?.startsWith("video/mp4")) {
      await r.body?.cancel();
      return false;
    }
    return Buffer.from(await r.arrayBuffer()).toString("ascii", 4, 8) === "ftyp";
  })),
  ...["/", "/film", "/film/agreement", "/yaani-agreement.en.vtt", "/film/field", "/film/community", "/yaani-community.en.vtt", "/film/short", "/film/walkthrough", "/yaani-story.en.vtt", "/yaani-walkthrough.en.vtt",
    "/docs", "/sample", "/compare", "/loan", "/offers", "/savings", "/cancel", "/practice", "/lens", "/read", "/privacy", "/v1.js", "/pen.js", "/summary.js", "/yaani-extension.zip"].map((path) => check(path, path, {}, (r) => r.ok)),
  ...["/demo", "/learn", "/benchmarks", "/impact"].map(path => check(path, path, {}, r => r.ok)),
  ...["en", "hi", "mr"].map(lang => check(`walkthrough audio in ${lang}`, `/demo/hear/${lang}`, {}, async r =>
    r.ok && r.headers.get("content-type")?.startsWith("audio/mpeg") && (await r.arrayBuffer()).byteLength > 0)),
  check("agreement starts locked", "/demo/agreement", {}, async (r) => r.ok && /<button[^>]*disabled[^>]*>I understand and sign/.test(await r.text())),
  check("agreement refuses a missing pass", "/demo/agreement/apply", { method: "POST" }, (r) => r.status === 403),
  ...samples.flatMap(([name, docId]) => [
    check(`${name} page`, `/demo/${name}`, {}, async (r) => r.ok && (await r.text()).includes(`data-sitekey="demo_${name}"`)),
    // A made-up pass must be refused by Yaani itself. "We couldn't reach Yaani" is a failure here.
    check(`${name} refuses a made-up pass`, `/demo/${name}/apply`, { method: "POST", body: new URLSearchParams({ "yaani-response": "made-up" }) }, async (r) => r.status === 403 && (await r.text()).includes("isn't genuine")),
    ...["en", "hi", "mr"].map((lang) =>
      check(`${name} starts in ${lang}`, "/api/v1/sessions", json({ sitekey: `demo_${name}`, docId, lang, parent: base }), async (r) => {
        const view = await r.json();
        if (!r.ok || !view.prompt?.clip) return false;
        const clip = await fetch(`${base}/api/v1/audio/${view.prompt.clip}?s=${view.id}`, { signal: AbortSignal.timeout(20_000) });
        return clip.ok && (clip.headers.get("content-type") ?? "").startsWith("audio/");
      })),
  ]),
]);
if (failed.length) {
  console.error(`Failed on ${base}:\n- ${failed.join("\n- ")}`);
  process.exit(1);
}
console.log(`${base} is working.`);
