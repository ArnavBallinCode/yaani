// What any website's own server does with Yaani. Shared by the two sample sites. Server only: it uses the site's secret.
// It goes through the public address with a secret, like any other website, and takes no shortcut into this app.
import { createHash } from "node:crypto";
import { publicDocs, type SampleId } from "@yaani/core";
import { sites } from "./sites";

// Never taken from the request: whoever picked the address would be sent the secret.
const yaaniUrl = () => process.env.YAANI_ORIGIN ?? (process.env.NODE_ENV === "production" ? "https://yaani.angarkar.tech" : "http://localhost:3000");

export type Decision = { readonly ok: true; readonly checks: number } | { readonly ok: false; readonly reason: "missing" | "refused" | "changed" | "down" };

/** Accepts an agreement only if Yaani confirms the token, and confirms it for the exact terms this site shows. */
export async function checkAgreement(token: unknown, siteKey: "demo_loan" | "demo_gym", send: typeof fetch = fetch): Promise<Decision> {
  if (typeof token !== "string" || !token) return { ok: false, reason: "missing" };
  const { docId, secretEnv } = sites[siteKey]!;
  const secret = process.env[secretEnv] ?? (process.env.NODE_ENV === "production" ? "" : `local-${siteKey}`);
  let result: { success?: boolean; doc_id?: string; doc_hash?: string; checks_passed?: number; error_codes?: string[] };
  try {
    const response = await send(`${yaaniUrl()}/api/v1/siteverify`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ secret, response: token }), signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return { ok: false, reason: "down" };
    result = await response.json();
  } catch {
    return { ok: false, reason: "down" };
  }
  if (result.success !== true) return { ok: false, reason: "refused" };
  const shown = `sha256:${createHash("sha256").update(publicDocs[docId].terms).digest("hex")}`;
  return result.doc_id === docId && result.doc_hash === shown ? { ok: true, checks: result.checks_passed ?? 0 } : { ok: false, reason: "changed" };
}

const REASONS: Record<Exclude<Decision, { ok: true }>["reason"], string> = {
  missing: "You haven't gone through the terms with Yaani yet, so we can't take your agreement.",
  refused: "That confirmation was already used, has expired or isn't genuine. Please go through the terms again.",
  changed: "That confirmation is for different terms from the ones on this page. Please go through them again.",
  down: "We couldn't reach Yaani to check your confirmation, so nothing has been agreed. Please try again in a minute.",
};

export interface Outcome {
  readonly company: string;
  readonly back: string;
  readonly accent: string;
  readonly font: string;
  readonly accepted: string;
  readonly next: string;
}

/** The page shown after the form is sent. Built on the server from the decision, so an address can't fake it. */
export function outcomePage(decision: Decision, { company, back, accent, font, accepted, next }: Outcome): Response {
  const [title, text] = decision.ok ? [accepted, `${next} Our server checked with Yaani first: you answered ${decision.checks} ${decision.checks === 1 ? "question" : "questions"} correctly.`] : ["Not agreed yet", REASONS[decision.reason]];
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title} | ${company}</title><style>
body{margin:0;min-height:100vh;display:grid;align-content:center;font:20px/1.5 ${font};color:#17191e;background:#fff}
main{max-width:620px;padding:32px 24px;margin:0 auto}p{margin:18px 0 0}h1{margin:0;font-size:clamp(38px,8vw,60px);line-height:1.05;letter-spacing:-.03em;color:${decision.ok ? accent : "#17191e"}}
a{display:inline-flex;align-items:center;min-height:52px;margin-top:28px;padding:0 22px;border-radius:10px;background:${accent};color:#fff;font-weight:600;text-decoration:none}small{display:block;margin-top:40px;color:#5a5f6b;font-size:16px}</style></head>
<body><main><h1>${title}</h1><p>${text}</p><a href="${back}">Back to the offer</a><small>${company} is a sample company. Nothing real was agreed, and no money will move.</small></main></body></html>`;
  return new Response(html, { status: decision.ok ? 200 : 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

/** Numbered terms as heading and text. Joined back together they keep the exact words that Yaani quotes. */
export const clauses = (docId: SampleId) =>
  publicDocs[docId].terms.split("\n").map((line) => {
    const [, heading, text] = /^\d+\. ([^.]+)\. (.+)$/.exec(line)!;
    return { heading: heading!, text: text! };
  });
