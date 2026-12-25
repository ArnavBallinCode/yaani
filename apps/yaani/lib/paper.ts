// Turns a photo, a scan or a PDF into text. The file is read once and not kept.
import { tidyTerms } from "@yaani/core/server";
import { spendOnSummaries } from "./limits";
import { SarvamError } from "./sarvam";
import { ServiceError, type Deps } from "./service";

/** Netlify refuses a request over 6 MB. The browser makes a photo smaller before it sends it. */
export const MAX_PAPER = 4_000_000;
const MIN_WORDS = 5;
const KINDS = [
  { type: "application/pdf", name: "paper.pdf", starts: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { type: "image/jpeg", name: "paper.jpg", starts: [0xff, 0xd8, 0xff] },
  { type: "image/png", name: "paper.png", starts: [0x89, 0x50, 0x4e, 0x47] },
] as const;

const enough = (text: string) => text.split(/\s+/).filter((word) => /\p{L}/u.test(word)).length >= MIN_WORDS;

/** The first bytes decide what the file is, not its name. */
export async function readPaper({ db, sarvam, now }: Deps, bytes: Uint8Array<ArrayBuffer>): Promise<{ text: string }> {
  if (bytes.length > MAX_PAPER) throw new ServiceError("bad_file", 413);
  const kind = KINDS.find(({ starts }) => starts.every((byte, i) => bytes[i] === byte));
  if (!kind) throw new ServiceError("bad_file", 415);
  if (kind.type === "application/pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    // It takes the bytes for itself, and a scan still has to be sent on.
    const text = await getDocumentProxy(bytes.slice()).then((pdf) => extractText(pdf, { mergePages: false })).then((result) => tidyTerms(result.text.join("\n")), () => "");
    if (enough(text)) return { text };
  }
  if (!(await spendOnSummaries(db, 5, now()))) throw new ServiceError("summary_paused", 503);
  try {
    const text = tidyTerms(await sarvam.read(new Blob([bytes], { type: kind.type }), kind.name));
    if (!enough(text)) throw new ServiceError("nothing_to_read", 422);
    return { text };
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("summary_unavailable", 503);
  }
}
