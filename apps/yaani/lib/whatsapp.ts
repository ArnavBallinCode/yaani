// Opens WhatsApp with a draft already written. The person picks who gets it, and sends it there themselves.
import type { SummaryLang } from "./summary-view";

/** Links up to this length were seen to open. A longer message can still be copied. */
const MAX_LINK = 15_000;

export const whatsappText: Readonly<Record<SummaryLang, string>> = { en: "Open in WhatsApp", hi: "WhatsApp में खोलें", mr: "WhatsApp मध्ये उघडा" };

export function whatsappLink(message: string): string | null {
  if (!message.trim()) return null;
  // Unlike encodeURIComponent, this can't fail on half an emoji.
  const link = `https://wa.me/?${new URLSearchParams({ text: message }).toString().replaceAll("+", "%20")}`;
  return link.length <= MAX_LINK ? link : null;
}
