// The documents a check can run on. A document is everything the engine needs, so the engine knows no document by name.
import { publicDocs, type SampleId } from "@yaani/core";
import { buildDoc, serverFixtures, type CheckDoc, type DocInput } from "@yaani/core/server";
import type { Store } from "./store";

const SHOWN: Readonly<Record<SampleId, readonly string[]>> = {
  "udaan-loan-v1": ["received", "fee", "instalment", "totalRepaid", "totalCost", "lateCharge"],
  "dumroo-gym-v1": ["joiningFee", "monthlyFee", "firstYearTotal", "termMonths", "leavePercent"],
};

export const sampleDoc = (id: SampleId): CheckDoc => ({ pub: publicDocs[id], fixture: serverFixtures[id], shown: SHOWN[id] });
export const isSample = (id: string): id is SampleId => Object.hasOwn(publicDocs, id);

/** A published document never changes, so one that was read once can be kept. */
const kept = new Map<string, CheckDoc>();
export const docPath = (id: string) => `docs/${id}`;

export async function docFor(db: Store, id: string): Promise<CheckDoc | null> {
  if (isSample(id)) return sampleDoc(id);
  if (!/^doc_[0-9a-f]{32}$/.test(id)) return null;
  const known = kept.get(id);
  if (known) return known;
  const input = (await db.get<DocInput>(docPath(id)))?.value;
  if (!input) return null;
  const doc = buildDoc(input);
  if (kept.size >= 100) kept.clear();
  kept.set(id, doc);
  return doc;
}
