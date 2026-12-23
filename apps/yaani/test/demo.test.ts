import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { checkAgreement, clauses, outcomePage } from "@/lib/demo";

const hash = `sha256:${createHash("sha256").update(publicDocs["udaan-loan-v1"].terms).digest("hex")}`;
const good = { success: true, doc_id: "udaan-loan-v1", doc_hash: hash, checks_passed: 2 };
const replies = (body: unknown, status = 200) => (async () => Response.json(body, { status })) as unknown as typeof fetch;
const check = (token: unknown, send: typeof fetch) => checkAgreement(token, "demo_loan", send);

test("only a confirmed token for these exact terms is accepted", async () => {
  expect(await check("t", replies(good))).toEqual({ ok: true, checks: 2 });
  expect(await check("", replies(good))).toEqual({ ok: false, reason: "missing" });
  expect(await check("t", replies({ success: false }))).toEqual({ ok: false, reason: "refused" });
  expect(await check("t", replies({ ...good, doc_hash: "sha256:0" }))).toEqual({ ok: false, reason: "changed" });
  expect(await check("t", replies({ ...good, doc_id: "dumroo-gym-v1" }))).toEqual({ ok: false, reason: "changed" });
  expect(await check("t", replies(good, 500))).toEqual({ ok: false, reason: "down" });
  expect(await check("t", (async () => { throw new Error("offline"); }) as unknown as typeof fetch)).toEqual({ ok: false, reason: "down" });
});

test("a refusal is a 403 page", () => {
  const look = { company: "A", back: "/demo", accent: "#000", font: "serif", accepted: "Yes", next: "Next." };
  expect(outcomePage({ ok: false, reason: "missing" }, look).status).toBe(403);
  expect(outcomePage({ ok: true, checks: 1 }, look).status).toBe(200);
});

test("every clause splits", () => {
  expect(clauses("udaan-loan-v1")).toHaveLength(7);
  expect(clauses("dumroo-gym-v1")).toHaveLength(4);
});
