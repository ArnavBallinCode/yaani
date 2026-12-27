// The question box's own words. The Hindi and Marathi are drafts until fluent speakers check them.
import type { SummaryLang } from "./summary-view";

const en = {
  open: "Ask a question",
  clarify: "Do you mean the first scheduled payout, or closing the policy early?",
  label: "Ask anything about these terms",
  placeholder: "Can I cancel early?",
  ask: "Ask",
  looking: "Looking in the terms",
  speak: "Ask by voice",
  listening: "Listening. Tap to stop.",
  asked: "You asked",
  again: "Now, back to my question",
  hint: "You can ask me something first, too.",
  from: "In the terms",
  line_only: "This is the part that seems to answer it. I can't explain it well enough, so please read the line.",
  question_open: "This is the part about it. I'll explain it once you've answered your question.",
  wait: "That would give away the answer. Make your guess first, then ask me again.",
  not_found: "I couldn't find this in the terms. Ask the company before you agree.",
  no_reason: "I couldn't find a reason for this in the terms, so ask the company why.",
  interrupt: "Stop and ask a question",
  tap: "Tap me any time to ask something.",
  carry_on: "Carry on",
  limits: "I answer only from these terms. This is not advice.",
};
export type AskText = typeof en;
/** What the question box itself shows. "clarify" is only asked about a policy, and arrives as an answer. */
export type AskWords = Omit<AskText, "clarify">;

const hi: AskText = {
  open: "कुछ पूछिए",
  clarify: "आप पहली बार पैसा मिलने की तारीख़ पूछ रहे हैं या पॉलिसी बीच में बंद करने की?",
  label: "इन शर्तों के बारे में कुछ भी पूछिए",
  placeholder: "क्या इसे जल्दी बंद किया जा सकता है?",
  ask: "पूछिए",
  looking: "शर्तों में देख रही हूँ",
  speak: "बोलकर पूछिए",
  listening: "सुन रही हूँ। रोकने के लिए दबाइए।",
  asked: "आपने पूछा",
  again: "अब मेरे सवाल पर वापस आते हैं",
  hint: "आप पहले मुझसे कुछ पूछ भी सकते हैं।",
  from: "शर्तों में लिखा है",
  line_only: "लगता है इसका जवाब इस लाइन में है। मैं इसे ठीक से समझा नहीं पा रही, इसलिए लाइन पढ़ लीजिए।",
  question_open: "इसके बारे में यहाँ लिखा है। पहले आप सवाल का जवाब दे दीजिए, फिर मैं इसे समझाऊँगी।",
  wait: "ये बता दिया तो जवाब पता चल जाएगा। पहले अंदाज़ा लगाइए, फिर मुझसे दोबारा पूछिए।",
  not_found: "ये बात मुझे शर्तों में नहीं मिली। मंज़ूरी देने से पहले कंपनी से पूछ लीजिए।",
  no_reason: "शर्तों में मुझे इसकी वजह नहीं मिली, इसलिए कंपनी से वजह पूछ लीजिए।",
  interrupt: "रोककर सवाल पूछिए",
  tap: "कुछ पूछना हो तो कभी भी मुझ पर टैप कीजिए।",
  carry_on: "आगे बताइए",
  limits: "मैं सिर्फ़ इन्हीं शर्तों से जवाब देती हूँ। ये सलाह नहीं है।",
};

const mr: AskText = {
  open: "काहीतरी विचारा",
  clarify: "तुम्ही पहिल्यांदा पैसे कधी मिळतील हे विचारत आहात की पॉलिसी मध्येच कधी बंद करता येईल हे?",
  label: "या अटींबद्दल काहीही विचारा",
  placeholder: "मला लवकर बंद करता येईल का?",
  ask: "विचारा",
  looking: "अटींमध्ये शोधत आहे",
  speak: "बोलून विचारा",
  listening: "ऐकत आहे. थांबवण्यासाठी दाबा.",
  asked: "तुम्ही विचारलं",
  again: "आता माझ्या प्रश्नाकडे परत येऊ",
  hint: "तुम्ही आधी मला काही विचारूही शकता.",
  from: "अटींमध्ये लिहिलं आहे",
  line_only: "याचं उत्तर या ओळीत आहे असं वाटतं. मला ते नीट समजावता येत नाही, म्हणून ओळ वाचून घ्या.",
  question_open: "त्याबद्दल इथे लिहिलं आहे. आधी तुम्ही प्रश्नाचं उत्तर द्या, मग मी हे समजावून सांगेन.",
  wait: "हे सांगितलं तर उत्तर कळेल. आधी अंदाज लावा, मग मला पुन्हा विचारा.",
  not_found: "हे मला अटींमध्ये सापडलं नाही. होकार देण्याआधी कंपनीला विचारा.",
  no_reason: "मला अटींमध्ये याचं कारण सापडलं नाही, म्हणून कंपनीला कारण विचारा.",
  interrupt: "थांबवून प्रश्न विचारा",
  tap: "काही विचारायचं असेल तर कधीही माझ्यावर टॅप करा.",
  carry_on: "पुढे सांगा",
  limits: "मी फक्त याच अटींमधून उत्तर देते. हा सल्ला नाही.",
};

export const askText: Readonly<Record<SummaryLang, AskText>> = { en, hi, mr };
