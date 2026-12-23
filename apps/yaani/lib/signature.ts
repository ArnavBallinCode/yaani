import { createHmac, timingSafeEqual } from "node:crypto";
import type { SummaryLang } from "./summary-view";

const digest = (lang: SummaryLang, text: string) =>
  createHmac("sha256", `yaani-speech|${process.env.SARVAM_API_KEY ?? ""}`).update(`${lang}|${text}`).digest();

export const sign = (lang: SummaryLang, text: string): string => digest(lang, text).toString("base64url");
export function signed(lang: SummaryLang, text: string, signature: string): boolean {
  const given = Buffer.from(signature, "base64url");
  const real = digest(lang, text);
  return given.length === real.length && timingSafeEqual(given, real);
}
