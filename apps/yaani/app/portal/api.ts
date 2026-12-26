import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";

/** Calls the portal's API. An error's message is ready to show. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const init: RequestInit = { method };
  if (body instanceof Blob) init.body = body;
  else if (body !== undefined) Object.assign(init, { headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const response = await fetch(`/api/portal${path}`, init).catch(() => null);
  if (!response) throw new Error(say("offline"));
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; detail?: string };
  if (response.ok) return data;
  throw new Error(data.detail ?? say(data.error ?? ""));
}

const MESSAGES: Record<SummaryLang, Record<string, string>> = {
  en: {
    not_allowed: "That portal key doesn't work. Check that you copied all of it.",
    not_found: "This document isn't here any more.",
    too_many: "Too many tries from this connection. Please wait a while.",
    summary_paused: "Suggestions have reached today's limit. You can still add clauses yourself.",
    summary_unavailable: "Yaani couldn't suggest clauses just now. Try again, or add them yourself.",
    offline: "We couldn't reach Yaani. Check your connection and try again.",
    other: "Something went wrong. Please try again.",
  },
  hi: {
    not_allowed: "यह पोर्टल की (key) नहीं चली। देखिए कि पूरी कॉपी हुई है या नहीं।",
    not_found: "यह दस्तावेज़ अब यहाँ नहीं है।",
    too_many: "इस कनेक्शन से बहुत बार कोशिश हो चुकी है। थोड़ी देर बाद आइए।",
    summary_paused: "सुझावों की आज की सीमा पूरी हो गई है। आप शर्तें ख़ुद जोड़ सकते हैं।",
    summary_unavailable: "Yaani अभी शर्तें नहीं सुझा पाई। फिर कोशिश कीजिए, या ख़ुद जोड़िए।",
    offline: "Yaani तक नहीं पहुँच पाए। अपना इंटरनेट देखकर फिर कोशिश कीजिए।",
    other: "कुछ गड़बड़ हुई। फिर से कोशिश कीजिए।",
  },
  mr: {
    not_allowed: "ही पोर्टल की (key) चालली नाही. ती पूर्ण कॉपी झाली आहे का ते पाहा.",
    not_found: "हे कागदपत्र आता इथे नाही.",
    too_many: "या कनेक्शनवरून खूप वेळा प्रयत्न झाला आहे. थोड्या वेळाने या.",
    summary_paused: "सूचनांची आजची मर्यादा संपली आहे. तुम्ही अटी स्वतः जोडू शकता.",
    summary_unavailable: "Yaani ला आत्ता अटी सुचवता आल्या नाहीत. पुन्हा प्रयत्न करा, किंवा स्वतः जोडा.",
    offline: "Yaani पर्यंत पोहोचता आलं नाही. तुमचं इंटरनेट तपासून पुन्हा प्रयत्न करा.",
    other: "काहीतरी चुकलं. पुन्हा प्रयत्न करा.",
  },
};

/** In the language of the page it is shown on. */
function say(code: string): string {
  const text = MESSAGES[langOfPage()];
  return text[code] ?? text.other!;
}
const langOfPage = (): SummaryLang => SUMMARY_LANGS.find((lang) => lang === document.querySelector(".portal")?.getAttribute("lang")) ?? "en";

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : say("other"));
