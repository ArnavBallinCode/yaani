// The words around a check. The newer languages are fetched only when a person picks one, so nobody downloads all eleven.
import { publicLabels, type CheckLang, type Lang, type MoreCheckLang } from "@yaani/core";
import { askText } from "../ask-text";
import { errorText, receiptText, uiText } from "../ui-text";
import type { CheckWords } from "./words";

export type { CheckWords } from "./words";

const MORE: Readonly<Record<MoreCheckLang, () => Promise<CheckWords>>> = {
  bn: async () => (await import("./bn")).bn,
  gu: async () => (await import("./gu")).gu,
  kn: async () => (await import("./kn")).kn,
  ml: async () => (await import("./ml")).ml,
  od: async () => (await import("./od")).od,
  pa: async () => (await import("./pa")).pa,
  ta: async () => (await import("./ta")).ta,
  te: async () => (await import("./te")).te,
};
const { fictional, agree, think, talk_to_person, audio_notice, mic_unavailable } = publicLabels;

const first = (lang: Lang): CheckWords => ({
  ui: uiText[lang], errors: errorText[lang], ask: askText[lang], receipt: receiptText[lang],
  labels: {
    fictional: fictional.text[lang], agree: agree.text[lang], think: think.text[lang], talk_to_person: talk_to_person.text[lang],
    audio_notice: audio_notice.text[lang], mic_unavailable: mic_unavailable.text[lang],
  },
});
const isMore = (lang: CheckLang): lang is MoreCheckLang => Object.hasOwn(MORE, lang);

export const checkWords = async (lang: CheckLang): Promise<CheckWords> => (isMore(lang) ? MORE[lang]() : first(lang));
