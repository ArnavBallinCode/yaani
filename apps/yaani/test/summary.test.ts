import { readFileSync } from "node:fs";
import { publicDocs } from "@yaani/core";
import { describe, expect, test } from "vitest";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { plainPen } from "../../../scripts/extension-pen.mjs";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { MAX_PAGE, numbersHold, speakLine, summarise, translate } from "@/lib/summary";

test("the reader's fictional loan fits in full, including the final clause", () => {
  const sample = publicDocs["udaan-loan-v1"];
  expect(sample.fictional).toBe(true);
  expect(sample.terms.trim().length).toBeGreaterThan(0);
  expect(sample.terms.length).toBeLessThanOrEqual(MAX_PAGE);
});

const FEE = "A cancellation fee of Rs. 999 applies if you leave within 12 months.";
const RENEW = "Your plan renews by itself every month until you cancel it.";
const PAGE = `Welcome to the plan.\n${FEE}\n${RENEW}\nEnjoy the music.`;
const fee = { quote: FEE, title: "Fee to leave", text: "You pay Rs. 999 if you leave within 12 months.", harm: 9 };
const renew = { quote: RENEW, title: "Renews by itself", text: "You keep paying every month until you cancel.", harm: 7 };
const HINDI: Record<string, { title: string; text: string }> = {
  [fee.title]: { title: "छोड़ने की फ़ीस", text: "12 महीने से पहले छोड़ने पर आपको 999 रुपये देने होंगे।" },
  [renew.title]: { title: "अपने आप रिन्यू", text: "कैंसल करने तक हर महीने पैसे कटेंगे।" },
};

interface Setup {
  finds?: unknown[][];
  hindi?: (title: string) => unknown;
  picks?: unknown;
  supported?: (explanation: string) => number;
  same?: number;
  harmful?: (explanation: string) => number;
  /** The second try, written from the line alone. */
  again?: { title: string; text: string };
  down?: boolean;
}

function setup({ finds = [[fee, renew]], hindi = (title) => HINDI[title], picks = {}, supported = () => 0.9, same = 0.9, harmful, again, down }: Setup = {}) {
  const sent: string[] = [];
  const spoken: string[] = [];
  const sarvam: Sarvam = {
    pick: async () => ({}),
    weigh: async () => ({ options: {}, doubts: {} }),
    transcribe: async () => ({ original: "", english: "" }), hear: async () => ({ text: "", code: null }),
    judge: async () => ({}), meanings: async () => ({ roles: {}, doubts: {} }), read: async () => "", translate: async () => "",
    async chat(system, user) {
      if (down) throw new SarvamError("timeout");
      if (system.includes("nothing but the line")) return again ? { ...again } : {};
      if (system.startsWith("Translate")) return { points: (JSON.parse(user) as { points: { title: string }[] }).points.map(({ title }) => hindi(title)) };
      if (system.includes('"ids"')) return picks as Record<string, unknown>;
      sent.push(user);
      return { points: finds.shift() ?? [] };
    },
    async score(state, questions) {
      const value = state.explanation === undefined ? same : supported(state.explanation);
      return Object.fromEntries(Object.keys(questions).map((name) => [name, name === "harmful" && harmful ? harmful(state.explanation!) : value])) as never;
    },
    dictate: async () => ({ heard: "", clean: "" }),
    async speak(text) {
      spoken.push(text);
      return new Uint8Array([1]);
    },
  };
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T10:00:00Z") };
  return { deps, sent, spoken, read: (text = PAGE, kind = "page") => summarise(deps, { text, kind }) };
}

describe("one checked retry for a numeric summary", () => {
  const hindi = HINDI[fee.title]!;
  const marathi = { title: "सोडण्याची फी", text: "12 महिन्यांच्या आत सोडल्यास तुम्हाला 999 रुपये द्यावे लागतील." };
  const missingFee = (title: string) => title === renew.title ? HINDI[title] : null;

  test("each language retries only the first missing numeric point and signs it for speech", async () => {
    const last = { ...fee, quote: "We also charge Rs. 12.", title: "Another fee", text: "You also pay Rs. 12." };
    const { read, deps, spoken } = setup({ finds: [[fee, renew, last]], hindi: missingFee });
    const calls: string[] = [];
    deps.sarvam.translate = async (field, lang, model) => {
      expect(model).toBe("sarvam-translate:v1");
      expect([fee.title, fee.text]).toContain(field);
      calls.push(lang);
      const next = lang === "hi" ? hindi : marathi;
      return field === fee.title ? next.title : next.text;
    };
    const { points } = await read(PAGE + "\n" + last.quote);
    expect(calls.sort()).toEqual(["hi", "hi", "mr", "mr"]);
    expect(points[0]!.lines).toMatchObject({ hi: hindi, mr: marathi });
    expect(points[1]!.lines).toMatchObject({ en: { title: last.title }, hi: null, mr: null });
    expect(points[2]!.lines.hi).toMatchObject(HINDI[renew.title]!);
    expect((await deps.db.get("spend/2026-12-27/summaries"))?.value).toBe(15);
    await speakLine(deps, { lang: "mr", ...points[0]!.lines.mr });
    expect(spoken).toEqual([marathi.title + ". " + marathi.text]);
  });

  test.each(["amount", "unit", "heading", "meaning", "script", "outage"])("still withholds an unsafe retry for %s", async fault => {
    const { deps, read } = setup({ hindi: missingFee, same: fault === "meaning" ? 0.1 : 0.9 });
    deps.sarvam.translate = async field => {
      if (fault === "outage") throw new SarvamError("timeout");
      if (field === fee.title) return fault === "heading" ? "फ़ीस 999" : hindi.title;
      if (fault === "script") return fee.text + "।";
      if (fault === "amount") return hindi.text.replace("999", "1999");
      if (fault === "unit") return hindi.text.replace("999 रुपये", "999%");
      return hindi.text;
    };
    const { points } = await read();
    expect(points[0]!.lines).toMatchObject({ hi: null, mr: null, en: { text: fee.text } });
    if (fault !== "meaning") expect(points[1]!.lines.hi).toMatchObject(HINDI[renew.title]!);
  });

  test("keeps other lines when the daily budget only covers the first pass", async () => {
    const { deps, read } = setup({ hindi: missingFee });
    const cap = Number(process.env.YAANI_DAILY_SUMMARY_CALLS || 3000);
    await deps.db.put("spend/2026-12-27/summaries", cap - 9, null);
    deps.sarvam.translate = async () => { throw new Error("No budget for this"); };
    const { points } = await read();
    expect(points[0]!.lines.hi).toBeNull();
    expect(points[1]!.lines.hi).toMatchObject(HINDI[renew.title]!);
  });

  test("does not retry accepted numbers, plain prose or calls without a retry budget", async () => {
    const { deps, read } = setup({ hindi: title => title === fee.title ? hindi : null });
    deps.sarvam.translate = async () => { throw new Error("Unexpected retry"); };
    expect((await read()).points[0]!.lines.hi).toMatchObject(hindi);
    const other = setup({ hindi: missingFee });
    other.deps.sarvam.translate = deps.sarvam.translate;
    expect(await translate(other.deps.sarvam, [fee], "hi")).toEqual([null]);
  });
});

describe("summary of a page", () => {
  test("gives each point with the page's own line, in three languages", async () => {
    const { points, partial } = await setup().read();
    expect(partial).toBe(false);
    expect(points.map(({ quote }) => quote)).toEqual([FEE, RENEW]);
    expect(points[0]!.lines.en).toMatchObject({ title: fee.title, text: fee.text });
    expect(points[0]!.lines.hi).toMatchObject(HINDI[fee.title]!);
  });

  test("a line that is not on the page is dropped", async () => {
    const { points } = await setup({ finds: [[{ ...fee, quote: "You must sell your house to leave this plan." }, renew]] }).read();
    expect(points.map(({ quote }) => quote)).toEqual([RENEW]);
  });

  test("line breaks, capitals and curly quotes do not hide a real line, and the page's words are shown", async () => {
    const page = "Terms.\nYou can’t  get\na REFUND after day 7.\nThanks.";
    const { points } = await setup({ finds: [[{ quote: "You can't get a refund after day 7.", title: "No refund", text: "No refund after day 7." }]], hindi: () => null }).read(page);
    expect(points[0]!.quote).toBe("You can’t get a REFUND after day 7.");
  });

  test.each(["You pay Rs. 9,999 if you leave.", "You pay 999% if you leave within 12 months.", "You lose Rs. 999 every month, Rs. 11,988 a year."])("a number the line does not hold drops the point: %s", async (text) => {
    expect((await setup({ finds: [[{ ...fee, text }]] }).read()).points).toEqual([]);
  });

  test("a point Prism does not support is dropped", async () => {
    const { points } = await setup({ supported: (text) => (text === fee.text ? 0.1 : 0.9) }).read();
    expect(points.map(({ quote }) => quote)).toEqual([RENEW]);
  });

  test("Prism can reject a misleading heading even if the sentence itself is fine", async () => {
    const { read, deps } = setup({ finds: [[{ ...fee, title: "Leave for free" }, renew]] });
    const score = deps.sarvam.score;
    deps.sarvam.score = async (state, questions) => state.heading === "Leave for free"
      ? { supported: 0.1, harmful: 0.9 } as never
      : score(state, questions);
    expect((await read()).points.map(p => p.quote)).toEqual([RENEW]);
  });

  test.each([
    ["changes a number", { title: "छोड़ने की फ़ीस", text: "छोड़ने पर आपको 9,999 रुपये देने होंगे।" }],
    ["moves the fee into the heading", { title: "छोड़ने की फ़ीस 999", text: "12 महीने से पहले छोड़ने पर आपको रुपये देने होंगे।" }],
    ["omits the deadline", { title: "छोड़ने की फ़ीस", text: "छोड़ने पर आपको 999 रुपये देने होंगे।" }],
    ["was left in English", { title: fee.title, text: fee.text }],
    ["is missing", null],
  ])("a translation that %s is not shown, and English still is", async (_, line) => {
    const { points } = await setup({ hindi: () => line }).read();
    expect(points[0]!.lines).toMatchObject({ hi: null, mr: null, en: { text: fee.text } });
  });

  test("an explanation that borrowed from the next line is written again from its own", async () => {
    const plain = { title: "Fee to leave", text: "You pay Rs. 999 if you leave within 12 months." };
    const borrowed = { ...fee, text: "You pay Rs. 999 and get nothing back." };
    // The line was already judged to matter, so the plainer words do not have to prove it again.
    const kept = await setup({ finds: [[borrowed]], again: plain, supported: (said) => (said === borrowed.text ? 0.1 : 0.9), harmful: (said) => (said === borrowed.text ? 0.9 : 0.3) }).read();
    expect(kept.points).toMatchObject([{ quote: FEE, lines: { en: plain } }]);
    const wrongNumber = { ...fee, text: "You pay Rs. 999 after 30 days." };
    expect((await setup({ finds: [[wrongNumber]], again: plain }).read()).points).toMatchObject([{ lines: { en: plain } }]);
  });

  test("an explanation that gives more time than the grace period is written again, or its line is dropped", async () => {
    const quote = "If any premium remains unpaid after the grace period of 30 days, the policy will lapse.";
    const finds = () => [[{ quote, title: "Paying late", text: "Pay within 30 days after the grace period, or the policy ends.", harm: 9 }]];
    const again = { title: "Paying late", text: "Pay within the grace period of 30 days, or the policy ends." };
    expect((await setup({ finds: finds(), again }).read(`Welcome.\n${quote}`)).points).toMatchObject([{ quote, lines: { en: again } }]);
    expect((await setup({ finds: finds(), again: { title: "Paying late", text: "You get 30 days after the grace period." } }).read(`Welcome.\n${quote}`)).points).toEqual([]);
  });

  test("the second try has to pass the same checks, and there is no third", async () => {
    const borrowed = { ...fee, text: "You pay Rs. 999 and get nothing back." };
    expect((await setup({ finds: [[borrowed]], again: { title: "Fee", text: "You pay Rs. 9,999." }, supported: () => 0.1 }).read()).points).toEqual([]);
    expect((await setup({ finds: [[borrowed]], again: { title: "Fee", text: "You pay Rs. 999 always." }, supported: () => 0.1, harmful: () => 0.9 }).read()).points).toEqual([]);
  });

  test("a translation that changes the meaning is not shown", async () => {
    expect((await setup({ same: 0.1 }).read()).points[0]!.lines.hi).toBeNull();
  });

  test("never more than five points, chosen by the model or else by harm", async () => {
    const lines = Array.from({ length: 7 }, (_, i) => `Clause ${"abcdefg"[i]} lets us keep whatever you paid us before.`);
    const many = lines.map((quote, i) => ({ quote, title: `Point ${"abcdefg"[i]}`, text: "You may lose what you paid.", harm: i + 1 }));
    const page = lines.join("\n");
    expect((await setup({ finds: [many], picks: { ids: [6, 6, 99, "x", 0] } }).read(page)).points.map(({ quote }) => quote)).toEqual([lines[0], lines[6]]);
    expect((await setup({ finds: [many] }).read(page)).points.map(({ quote }) => quote)).toEqual(lines.slice(2).reverse());
  });

  test("a long page is read in parts, and says so when it was cut", async () => {
    const { read, sent } = setup({ finds: [[], [], [], [], [], [], [], []] });
    const { partial } = await read("This is one plain line of terms.\n".repeat(6_000));
    expect(partial).toBe(true);
    expect(sent.join("").length).toBe(MAX_PAGE);
    expect(Math.max(...sent.map((part) => part.length))).toBeLessThanOrEqual(25_000);
  });

  test("broken replies give no points instead of an error", async () => {
    expect((await setup({ finds: [[null, 4, { quote: 1 }, "x"]] }).read()).points).toEqual([]);
  });

  test("bad input, an empty page and an outage each say what went wrong", async () => {
    await expect(setup().read(PAGE, "check")).rejects.toMatchObject({ code: "bad_request" });
    await expect(setup().read("  hi  ")).rejects.toMatchObject({ code: "nothing_to_read" });
    await expect(setup({ down: true }).read()).rejects.toMatchObject({ code: "summary_unavailable" });
  });

  test("the day's cap for summaries does not touch the calls that checks use", async () => {
    const { deps, read } = setup();
    await deps.db.put("spend/2026-12-27/summaries", 1_000_000, null);
    await expect(read()).rejects.toMatchObject({ code: "summary_paused" });
    expect(await deps.db.get("spend/2026-12-27")).toBeNull();
  });

  test("the page's text is never stored", async () => {
    const { deps, read } = setup();
    const keys: string[] = [];
    const { put } = deps.db;
    deps.db.put = (key, value, version) => { keys.push(`${key} ${JSON.stringify(value)}`); return put(key, value, version); };
    await read();
    expect(keys.join()).not.toContain("999");
    expect(keys).toHaveLength(1);
  });
});

describe("speech", () => {
  test("speaks a line this server wrote", async () => {
    const { deps, read, spoken } = setup();
    const { points } = await read();
    await speakLine(deps, { lang: "hi", ...points[0]!.lines.hi });
    expect(spoken).toEqual([`${HINDI[fee.title]!.title}. ${HINDI[fee.title]!.text}`]);
  });

  test("refuses changed words, another language or no signature", async () => {
    const { deps, read, spoken } = setup();
    const line = (await read()).points[0]!.lines.en!;
    for (const body of [{ lang: "en", ...line, text: "Send me money." }, { lang: "hi", ...line }, { lang: "en", ...line, signature: "" }]) {
      await expect(speakLine(deps, body)).rejects.toMatchObject({ code: "not_allowed" });
    }
    await expect(speakLine(deps, { lang: "en", title: "Hi", text: "there" })).rejects.toMatchObject({ code: "bad_request" });
    expect(spoken).toEqual([]);
  });
});

test.each([
  ["2% हर महीने कटेगा।", "hi", "A charge of 2% each month applies.", true],
  ["₹2 हर महीने कटेंगे।", "hi", "A charge of 2% each month applies.", false],
  ["तुम्हाला दोन महिने थांबावे लागेल.", "mr", "You must wait 3 months.", false],
  ["You have 1 year to complain.", "en", "Any claim must be made within one (1) year.", true],
  ["You lose your money.", "en", "Payments are non-refundable.", true],
] as const)("numbers in %j against its line", (said, lang, source, ok) => {
  expect(numbersHold(said, lang, source)).toBe(ok);
});

test("the extension's copy of the pen is up to date (run node scripts/extension-pen.mjs)", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
  expect(read("../../extension/pen.js")).toBe(plainPen(read("../embed/paper.js"), read("../embed/pen.js")));
});
