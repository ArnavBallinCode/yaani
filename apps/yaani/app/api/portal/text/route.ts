import { tidyTerms } from "@yaani/core/server";
import { PortalError } from "@/lib/portal";
import { signedIn } from "@/lib/portal-http";
import { MAX_FILE } from "@/lib/portal-view";

export const maxDuration = 30;

/** Reads the text of a PDF. The file itself is not kept. */
export const POST = (request: Request) =>
  signedIn(request, async () => {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_FILE) throw new PortalError("That file is over 4 MB. Paste the terms instead.", 413);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length > MAX_FILE) throw new PortalError("That file is over 4 MB. Paste the terms instead.", 413);
    if (new TextDecoder("latin1").decode(bytes.subarray(0, 5)) !== "%PDF-") throw new PortalError("That isn't a PDF. Use a PDF or a text file, or paste the terms.");
    const { extractText, getDocumentProxy } = await import("unpdf");
    const text = await getDocumentProxy(bytes).then((pdf) => extractText(pdf, { mergePages: false })).then((result) => tidyTerms(result.text.join("\n")), () => "");
    if (text.length < 40) throw new PortalError("There is no text to read in this PDF. It may be a scan, so paste the terms instead.");
    return { text };
  });
