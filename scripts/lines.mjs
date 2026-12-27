// Every line that is recorded ahead of time, for make-audio.mjs and cues.mjs.

/** The newer languages have recordings of the lines that most people hear. These few are spoken when first needed, and then kept. */
const RARE = [
  "loan.check1_outage", "loan.check1_retry_outage",
  "loan.check1_near_miss", "loan.check1_retry_near_miss", "loan.check1_retry_mistake_fee", "loan.check1_answer", "loan.check2_mistake_instalments",
  "loan.check2_retry_mistake_one_charge", "loan.check2_retry_mistake_two_charges", "loan.check2_retry_mistake_instalments", "loan.check2_answer",
];

/** Each line with its recording's name, its language, and the words that set the pen off. */
export async function recordedLines(load) {
  const { commonScripts, loanFixture, loanIn, serverFixtures } = await load("/packages/core/src/server.ts");
  const { MORE_CHECK_LANGS } = await load("/packages/core/src/index.ts");
  const sets = [{ scripts: commonScripts, pointers: {} }, ...Object.values(serverFixtures)];
  const first = sets.flatMap(({ scripts, pointers }) => Object.entries(scripts).flatMap(([clip, { text }]) => Object.entries(text).map(([lang, said]) => ({
    clip, lang, said, starts: (pointers[clip] ?? []).map(({ at }) => (typeof at === "string" ? at : at[lang])),
  }))));
  const clips = [commonScripts, loanFixture.scripts].flatMap(Object.keys).filter((clip) => !RARE.includes(clip));
  const more = MORE_CHECK_LANGS.flatMap((lang) => {
    const { script, pen } = loanIn(lang);
    return clips.map((clip) => ({ clip, lang, said: script(clip), starts: (loanFixture.pointers[clip] ?? []).map(({ at }) => pen(at)) }));
  });
  return [...first, ...more];
}
