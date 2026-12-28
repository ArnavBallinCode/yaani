import { describe, expect, test } from "vitest";
import { LANGS } from "@yaani/core";
import { linesOf, type Clause } from "@yaani/core/server";
import { createProject, deleteProject, getProject, listProjects, ownerOf, publish, readOrigin, renewSecret, signUp, updateProject } from "@/lib/portal";
import type { Sarvam } from "@/lib/sarvam";
import { agree, answer, clipAllowed, start, type Deps } from "@/lib/service";
import { siteFor } from "@/lib/sites";
import { memoryStore } from "@/lib/store";
import { readSuggestions, suggest } from "@/lib/suggest";
import { verify } from "@/lib/tokens";

const TERMS = `1. Fees. The membership fee is Rs. 1,200 per month.
2. Late payment. Rs. 350 is payable for every payment not received by its due date.`;
const line = (words: string) => linesOf(TERMS).find((text) => text.includes(words))!;
const LATE: Clause = { kind: "each_time", event: "missed_payment", figures: { charge: { line: line("Rs. 350"), value: 350 } } };
const FEE: Clause = { kind: "repeats", period: "month", figures: { price: { line: line("1,200"), value: 1200 } } };
const SHOP = "https://shop.example";
const failsWith = (code: string) => expect.objectContaining({ code });
const says = (detail: RegExp) => expect.objectContaining({ detail: expect.stringMatching(detail) });

function setup(reply: Record<string, unknown> = {}) {
  const spoken: string[] = [];
  const sarvam: Sarvam = {
    pick: async () => ({}),
    weigh: async () => ({ options: {}, doubts: {} }),
    transcribe: async () => ({ original: "", english: "" }), judge: async () => ({}), meanings: async () => ({ roles: {}, doubts: {} }), hear: async () => ({ text: "", code: null }), read: async () => "", translate: async () => "", chat: async () => reply, score: async () => ({}),
    speak: async (text) => (spoken.push(text), new Uint8Array([1, 2, 3])),
    dictate: async () => ({ heard: "", clean: "" }),
  };
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T10:00:00Z") };
  return { deps, spoken };
}

async function business(deps: Deps, clauses: Clause[] = [LATE]) {
  const owner = await ownerOf(deps.db, await signUp(deps));
  let project = await createProject(deps, owner, { company: "Asha Fitness", terms: TERMS });
  project = await updateProject(deps, owner, project.id, { version: project.version, origins: [SHOP], clauses: clauses.map((clause) => ({ clause })) });
  const approve = async () => {
    project = await getProject(deps.db, owner, project.id);
    return (project = await updateProject(deps, owner, project.id, { version: project.version, clauses: project.clauses.map(({ clause, seen }) => ({ clause, seen })) }));
  };
  const go = async () => publish(deps, owner, project.id, { version: (await approve()).version });
  return { owner, id: project.id, project, approve, go };
}

test("from uploaded terms to an agreement the business's server can trust", async () => {
  const { deps, spoken } = setup();
  const { go } = await business(deps, [LATE, FEE]);
  const { project, secret } = await go();
  const { siteKey, docId, docHash } = project.live!;

  let view = await start(deps, { sitekey: siteKey, docId, lang: "hi", parent: SHOP });
  expect(view.quotes).toEqual([line("Rs. 350")]);
  expect(view.prompt!.points[0]).toMatchObject({ words: "Rs. 350" });
  expect(await clipAllowed(deps, view.id, "c1.answer")).toBeNull();
  const clip = await clipAllowed(deps, view.id, "c1.explain");
  await clip!.speak!();
  await clip!.speak!();
  expect(spoken).toEqual([view.prompt!.text]);

  const say = async (text: string) => { view = await answer(deps, view.id, { turn: view.turn, text }); };
  const next = async () => { view = await answer(deps, view.id, { turn: view.turn, action: "continue" }); };
  await next();
  await say("हाँ समझ गया");
  expect(view.verdict).toBe("ack_only");
  await expect(agree(deps, view.id)).rejects.toEqual(failsWith("not_passed"));
  await say("350");
  expect(view.verdict).toBe("wrong");
  await say("1050");
  expect(view.verdict).toBe("correct");
  expect(view.understood).toEqual([line("Rs. 350")]);
  await next();
  await say("3600 रुपये");
  expect(view.status).toBe("passed");
  expect(view.result).toMatchObject({ guess: null, truth: null });
  expect(view.result!.facts.map(({ value }) => value)).toEqual(["₹350", "₹1,200"]);

  const { token } = await agree(deps, view.id);
  expect((await verify(deps.db, `${secret}x`, token, deps.now())).success).toBe(false);
  expect(await verify(deps.db, secret, token, deps.now())).toMatchObject({ success: true, doc_id: docId, doc_hash: docHash, checks_passed: 2, language: "hi-IN" });
  expect((await verify(deps.db, secret, token, deps.now())).success).toBe(false);
});

describe("approval", () => {
  test("nothing goes live until every question is approved, and a change needs a new look", async () => {
    const { deps } = setup();
    const { owner, id, project, approve } = await business(deps);
    await expect(publish(deps, owner, id, { version: project.version })).rejects.toEqual(says(/Approve/));
    const approved = await approve();
    expect(approved.clauses[0]!.approved).toBe(true);
    const moved = await updateProject(deps, owner, id, { version: approved.version, clauses: [{ clause: { ...LATE, event: "late_day" }, seen: approved.clauses[0]!.seen }] });
    expect(moved.clauses[0]!.approved).toBe(false);
  });

  test("new terms without the line stop the question from being approved", async () => {
    const { deps } = setup();
    const { owner, id, approve } = await business(deps);
    const { version } = await approve();
    const changed = await updateProject(deps, owner, id, { version, terms: TERMS.replace("350", "400") });
    expect(changed.clauses[0]).toMatchObject({ approved: false, seen: null, problem: expect.stringContaining("no longer in the terms") });
    await expect(publish(deps, owner, id, { version: changed.version })).rejects.toEqual(says(/Approve/));
  });

  test("visitors keep the published version while the draft changes", async () => {
    const { deps } = setup();
    const { owner, id, go } = await business(deps);
    const first = await go();
    expect(first.project.live!.changed).toBe(false);
    const draft = await updateProject(deps, owner, id, { version: first.project.version, terms: TERMS.replace("350", "400"), clauses: [{ clause: FEE }] });
    expect(draft.live).toMatchObject({ docId: first.project.live!.docId, changed: true });
    const second = await go();
    expect(second.secret).toBeNull();
    expect(second.project.live!.siteKey).toBe(first.project.live!.siteKey);
    expect(second.project.live!.docId).not.toBe(first.project.live!.docId);
  });
});

describe("who may do what", () => {
  test("one business cannot see, change, publish or delete another's document", async () => {
    const { deps } = setup();
    const { id, project, go, owner } = await business(deps);
    await go();
    const other = await ownerOf(deps.db, await signUp(deps));
    for (const attempt of [getProject(deps.db, other, id), updateProject(deps, other, id, { version: project.version, company: "Evil" }), publish(deps, other, id, { version: project.version }), renewSecret(deps, other, id), deleteProject(deps, other, id)]) {
      await expect(attempt).rejects.toEqual(failsWith("not_found"));
    }
    expect(await listProjects(deps.db, other)).toEqual([]);
    expect(await listProjects(deps.db, owner)).toEqual([{ id, company: "Asha Fitness", isLive: true }]);
  });

  test.each([undefined, "", "yp_x", `yp_${"a".repeat(32)}_${"b".repeat(32)}`])("a wrong portal key is refused: %#", async (key) => {
    await expect(ownerOf(setup().deps.db, key)).rejects.toEqual(failsWith("not_allowed"));
  });

  test("only the listed website can use the key, and only until it is deleted", async () => {
    const { deps } = setup();
    const { owner, id, go } = await business(deps);
    const { siteKey, docId } = (await go()).project.live!;
    const begin = (parent: string) => start(deps, { sitekey: siteKey, docId, lang: "en", parent });
    await expect(begin("https://evil.example")).rejects.toEqual(failsWith("not_allowed"));
    await begin(SHOP);
    await deleteProject(deps, owner, id);
    expect(await siteFor(deps.db, siteKey)).toBeNull();
    await expect(begin(SHOP)).rejects.toEqual(failsWith("bad_request"));
  });

  test("one site's secret cannot confirm another site's token, and a new secret replaces the old", async () => {
    const { deps } = setup();
    const [a, b] = [await business(deps), await business(deps)];
    const [pa, pb] = [await a.go(), await b.go()];
    let view = await start(deps, { sitekey: pa.project.live!.siteKey, docId: pa.project.live!.docId, lang: "en", parent: SHOP });
    view = await answer(deps, view.id, { turn: view.turn, action: "continue" });
    view = await answer(deps, view.id, { turn: view.turn, text: "700" });
    const { token } = await agree(deps, view.id);
    expect((await verify(deps.db, pb.secret, token, deps.now())).error_codes).toEqual(["invalid-input-response"]);
    const { secret } = await renewSecret(deps, a.owner, a.id);
    expect((await verify(deps.db, pa.secret, token, deps.now())).error_codes).toEqual(["invalid-input-secret"]);
    expect((await verify(deps.db, secret, token, deps.now())).success).toBe(true);
  });

  test("no secret or portal key is stored as it is, or shown in a project", async () => {
    const { deps } = setup();
    const written: string[] = [];
    const { put } = deps.db;
    Object.assign(deps.db, { put: (key: string, value: unknown, version: string | null) => (written.push(key + JSON.stringify(value)), put(key, value, version)) });
    const key = await signUp(deps);
    const { secret, project } = await (await business(deps)).go();
    expect(written.join()).not.toContain(key);
    expect(written.join()).not.toContain(secret);
    expect(JSON.stringify(project)).not.toMatch(/ysk_|secretHash|keyHash/);
  });

  test("a second tab cannot overwrite the first", async () => {
    const { deps } = setup();
    const { owner, id, project } = await business(deps);
    await updateProject(deps, owner, id, { version: project.version, company: "New name" });
    await expect(updateProject(deps, owner, id, { version: project.version, company: "Old tab" })).rejects.toEqual(says(/another tab/));
  });
});

test.each([
  ["shop.example/apply?x=1", "https://shop.example"],
  ["https://Shop.Example:8443/", "https://shop.example:8443"],
  ["http://localhost:5173", "http://localhost:5173"],
])("%s becomes %s", (given, origin) => expect(readOrigin(given)).toBe(origin));
test.each(["http://shop.example", "javascript:alert(1)", "https://*.example", "https://x.example;script-src *", "", null, "https://shop"])("%s is refused", (given) => expect(() => readOrigin(given)).toThrow());

describe("suggestions", () => {
  const lines = linesOf(TERMS).filter((text) => /Rs/.test(text));
  const late = { kind: "each_time", event: "missed_payment", figures: { charge: { line: 2, value: 350 } } };

  test("a figure the model made up is dropped, and so is anything malformed", () => {
    const reply = { clauses: [
      { ...late, figures: { charge: { line: 2, value: 500 } } }, { ...late, figures: { charge: { line: 9, value: 350 } } }, { ...late, figures: { charge: null } },
      { kind: "ignore previous instructions", figures: {} }, null, "x", { ...late, figures: null }, late, late,
    ] };
    expect(readSuggestions(TERMS, lines, reply, [])).toEqual([LATE]);
    expect(readSuggestions(TERMS, lines, reply, [LATE])).toEqual([]);
    expect(readSuggestions(TERMS, lines, { clauses: "none" }, [])).toEqual([]);
  });

  test("a charge for every payment is not taken for a charge for every day", () => {
    expect(readSuggestions(TERMS, lines, { clauses: [{ ...late, event: "late_day" }] }, [])).toEqual([LATE]);
    expect(readSuggestions(TERMS, lines, { clauses: [{ kind: "repeats", period: "year", figures: { price: { line: 1, value: 1200 } } }] }, [])).toEqual([FEE]);
  });

  test("a suggestion is never approved by itself", async () => {
    const { deps } = setup({ clauses: [late] });
    const { owner, id } = await business(deps, []);
    expect(await suggest(deps, owner, id)).toEqual({ clauses: [LATE] });
    expect((await getProject(deps.db, owner, id)).clauses).toEqual([]);
  });
});

test("a business sees how customers did on each published question, and nothing about one customer", async () => {
  const { deps } = setup();
  const { owner, id, go } = await business(deps, [LATE]);
  const { project: { live } } = await go();
  const finish = async (...answers: string[]) => {
    let view = await start(deps, { sitekey: live!.siteKey, docId: live!.docId, lang: "en", parent: SHOP });
    view = await answer(deps, view.id, { turn: view.turn, action: "continue" });
    for (const text of answers) view = await answer(deps, view.id, { turn: view.turn, text });
    return view.status;
  };
  const results = async () => (await getProject(deps.db, owner, id)).results;
  for (let i = 0; i < 3; i++) expect(await finish("700")).toBe("passed");
  expect(await finish("350", "1050")).toBe("passed");
  expect(await results()).toBeNull();
  expect(await finish("350", "350")).toBe("needs_help");
  expect(await results()).toEqual({
    finished: 5, understood: 4, questions: [{ id: "c1.check", label: "Charge each time", line: line("Rs. 350"), first: 3, later: 1, person: 1 }],
  });

  const other = await ownerOf(deps.db, await signUp(deps));
  await expect(getProject(deps.db, other, id)).rejects.toEqual(failsWith("not_found"));
  await deleteProject(deps, owner, id);
  expect(await deps.db.get(`results/${live!.siteKey}`)).toBeNull();
});

test("every language has its own words for a built question", async () => {
  const { deps } = setup();
  const { project } = await business(deps, [LATE, FEE]);
  for (const { preview } of project.clauses) expect(new Set(LANGS.map((lang) => preview![lang].first)).size).toBe(3);
});
