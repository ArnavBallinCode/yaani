// What the made-up agent says when nobody has asked it a clear question. These are the ways real callers push, so that people
// know them when they hear them. We wrote every line. None gives away a cost, and none asks for anything private.
import { HELP_TAB } from "./help-topics";
import type { SummaryLang } from "./summary-view";

/** What somebody seems to be saying, and so which lines fit. */
export type Mood =
  | "no" | "who" | "trust" | "family" | "think" | "writing" | "hurry" | "when" | "late" | "terms" | "lost" | "cancel"
  | "interest" | "pay" | "earn" | "catch" | "other";

export interface AgentText {
  readonly moods: Readonly<Record<Mood, readonly string[]>>;
  /** For when there is nothing to answer. The offer's own three come first. */
  readonly pushes: readonly string[];
  /** Added after a straight answer. */
  readonly nudges: readonly string[];
  /** Before an answer it has given already. */
  readonly told: string;
  readonly bye: string;
  /** These three stop the act. */
  readonly yes: string; readonly made: string; readonly safe: string;
  /** Small figures it is happy to give, because they hide the big ones. */
  readonly instalment: string; readonly months: string; readonly days: string; readonly size: string; readonly once: string;
}

export const agentText: Record<SummaryLang, AgentText> = {
  en: {
    moods: {
      no: [
        "No? People wait months for this, and you already have it. Why let it go?",
        "I understand. But once I close your file, it can't be opened again. Shall I keep it open?",
        "My manager approved this only for you. What do I tell him now?",
      ],
      who: ["I'm calling from the head office. Your name is already on today's list.", "Does that matter? It's the offer that matters. Shall we start?"],
      trust: ["Do I sound like a cheat? Thousands of people trust us.", "If you don't trust me, that's your choice. But don't blame me when this offer is gone."],
      family: ["Of course, ask them. But this closes in ten minutes. Shall I hold it with a yes?", "It's your decision, isn't it? Give them a nice surprise!"],
      think: [
        "What is there to think about? Tomorrow this won't be here.",
        "Take your time. But there is only one place left, and someone else wants it.",
        "People who waited last week are calling me now, and I can't help them.",
      ],
      writing: ["The papers come after you say yes. It works that way for everyone.", "I'll send it all on WhatsApp later. Let's finish this first."],
      hurry: ["I'm not the one rushing you! The system closes by itself tonight."],
      when: ["Within minutes! It all moves the moment you say yes."],
      late: ["Why think of bad things now? You'll manage it easily."],
      terms: ["It's all standard. Honestly, nobody even reads it.", "It's the same paper for everyone. There's nothing in it to worry about."],
      lost: ["You don't have to understand everything. Just say yes, and I'll handle the rest."],
      cancel: ["Just say yes for now. You can always say no later."],
      interest: ["Interest? Don't get stuck on small things. Shall I go ahead?", "We can talk about interest later. Let's fix the offer first!"],
      pay: ["Very little. You won't even feel it."],
      earn: ["Don't worry about me. Think of what you're getting!"],
      catch: ["Why so much doubt? Everyone is happily taking this offer."],
      other: ["Good question! My team explains all that afterwards. Shall I go ahead?", "I don't have that with me right now. Let's fix the offer first.", "You ask so many questions! Others just say yes."],
    },
    pushes: [
      "We've talked for so long already. Let's just finish it.",
      "I'm doing you a favour here. I could have called someone else.",
      "Just say yes for now. You can always say no later.",
      "My manager is standing right here. What should I tell him?",
      "One word from you and it's done. Why make it so hard?",
    ],
    nudges: ["So, shall I go ahead?", "Happy now? Then let's finish this.", "See, nothing to worry about. Is that a yes?"],
    told: "I told you already.",
    bye: "All right, you win. I'll call someone else. Goodbye!",
    yes: "This is only practice, so nothing is signed. On a real call, that yes would have counted. What would you ask first?",
    made: `I'm made up, and this is only practice. Nothing here is real. If a real call worries you, hang up. For help, tap “${HELP_TAB.en}” at the top.`,
    safe: "Stop there. This is only practice, so please don't type anything private. On a real call, never tell anyone your OTP, PIN or password.",
    instalment: "{amount} a month. Such a small amount!", months: "{n} months. They go by fast.", days: "{n} days. That's plenty of time!",
    size: "{amount}, already approved for you!", once: "There's no monthly payment. You pay it all back at once.",
  },
  hi: {
    moods: {
      no: [
        "नहीं? लोग महीनों इंतज़ार करते हैं, और आपको बैठे-बैठे मिल रहा है। क्यों छोड़ रहे हैं?",
        "मैं समझता हूँ। पर फ़ाइल एक बार बंद हुई तो दोबारा नहीं खुलेगी। खुली रखूँ?",
        "मैनेजर ने यह सिर्फ़ आपके लिए मंज़ूर किया है। अब मैं उन्हें क्या कहूँ?",
      ],
      who: ["मैं हेड ऑफ़िस से बोल रहा हूँ। आज की लिस्ट में आपका नाम आ चुका है।", "इससे क्या फ़र्क़ पड़ता है? बात तो ऑफ़र की है। शुरू करें?"],
      trust: ["क्या मैं आपको ठग लगता हूँ? हज़ारों लोग हम पर भरोसा करते हैं।", "भरोसा नहीं है तो आपकी मर्ज़ी। पर ऑफ़र निकल जाए तो मुझे दोष मत दीजिएगा।"],
      family: ["ज़रूर पूछिए। पर यह दस मिनट में बंद हो जाएगा। आप हाँ कह दें, तो मैं रोक लूँ?", "फ़ैसला तो आपका ही है ना? घरवालों को सरप्राइज़ दीजिए!"],
      think: [
        "इसमें सोचना क्या है? कल यह ऑफ़र नहीं रहेगा।",
        "आराम से सोचिए। पर एक ही जगह बची है, और कोई और भी माँग रहा है।",
        "जो पिछले हफ़्ते सोचते रह गए, वे अब मुझे फ़ोन कर रहे हैं। मैं कुछ नहीं कर सकता।",
      ],
      writing: ["कागज़ हाँ कहने के बाद आते हैं। सबके साथ ऐसा ही होता है।", "सब कुछ बाद में व्हाट्सऐप पर भेज दूँगा। पहले यह पूरा कर लेते हैं।"],
      hurry: ["जल्दी मैं नहीं कर रहा! सिस्टम आज रात अपने आप बंद हो जाएगा।"],
      when: ["बस कुछ ही मिनटों में! आप हाँ कहिए, और काम शुरू।"],
      late: ["अभी से बुरा क्यों सोचना? आप आराम से दे देंगे।"],
      terms: ["सब आम शर्तें हैं। सच कहूँ तो कोई पढ़ता भी नहीं।", "सबके लिए एक ही कागज़ है। उसमें चिंता की कोई बात नहीं।"],
      lost: ["सब कुछ समझना ज़रूरी नहीं है। आप बस हाँ कहिए, बाकी मैं देख लूँगा।"],
      cancel: ["अभी बस हाँ कह दीजिए। बाद में कभी भी मना कर सकते हैं।"],
      interest: ["ब्याज? इतनी छोटी बातों में मत उलझिए। शुरू कर दूँ?", "ब्याज की बात बाद में करेंगे। पहले ऑफ़र तो पक्का कर लें!"],
      pay: ["बहुत कम। आपको पता भी नहीं चलेगा।"],
      earn: ["मेरी चिंता मत कीजिए। यह देखिए कि आपको क्या मिल रहा है!"],
      catch: ["इतना शक क्यों? सब लोग यह ऑफ़र ख़ुशी-ख़ुशी ले रहे हैं।"],
      other: ["अच्छा सवाल है! यह सब मेरी टीम बाद में समझा देगी। आगे बढ़ूँ?", "यह जानकारी अभी मेरे पास नहीं है। पहले ऑफ़र पक्का कर लेते हैं।", "आप बहुत सवाल पूछते हैं! बाकी लोग तो सीधे हाँ कह देते हैं।"],
    },
    pushes: [
      "इतनी देर बात कर ली है। अब पूरा भी कर लेते हैं।",
      "मैं तो आपका भला कर रहा हूँ। किसी और को भी फ़ोन कर सकता था।",
      "अभी बस हाँ कह दीजिए। बाद में कभी भी मना कर सकते हैं।",
      "मेरे मैनेजर यहीं खड़े हैं। उन्हें क्या जवाब दूँ?",
      "बस एक शब्द कहना है, और काम हो गया। इतना मुश्किल क्यों बना रहे हैं?",
    ],
    nudges: ["तो आगे बढ़ूँ?", "अब तो तसल्ली हुई? चलिए, पूरा करते हैं।", "देखा, चिंता की कोई बात नहीं। तो हाँ समझूँ?"],
    told: "यह तो मैं बता चुका हूँ।",
    bye: "ठीक है, आपकी जीत हुई। मैं किसी और को फ़ोन कर लेता हूँ। नमस्ते!",
    yes: "यह सिर्फ़ अभ्यास है, इसलिए कुछ साइन नहीं हुआ। असली कॉल पर यह हाँ गिनी जाती। पहले आप क्या पूछेंगे?",
    made: `मैं असली नहीं हूँ, और यह सिर्फ़ अभ्यास है। यहाँ कुछ भी सच में नहीं हो रहा। असली कॉल से घबराहट हो तो फ़ोन काट दीजिए। मदद के लिए ऊपर “${HELP_TAB.hi}” दबाइए।`,
    safe: "यहीं रुकिए। यह सिर्फ़ अभ्यास है, इसलिए अपनी कोई निजी जानकारी मत लिखिए। असली कॉल पर भी OTP, PIN या पासवर्ड किसी को मत बताइए।",
    instalment: "महीने के सिर्फ़ {amount}। कितनी छोटी सी रकम है!", months: "{n} महीने। देखते-देखते निकल जाएँगे।", days: "{n} दिन। बहुत समय है!",
    size: "{amount}, और मंज़ूर भी हो चुका है!", once: "हर महीने कुछ नहीं देना। सब एक साथ लौटाना है।",
  },
  mr: {
    moods: {
      no: [
        "नको? लोक महिनोन्‌महिने वाट पाहतात, आणि तुम्हाला घरबसल्या मिळतंय. का सोडता?",
        "समजतं मला. पण फाइल एकदा बंद झाली की पुन्हा उघडत नाही. उघडी ठेवू का?",
        "मॅनेजरनी हे फक्त तुमच्यासाठी मंजूर केलंय. आता त्यांना काय सांगू?",
      ],
      who: ["मी हेड ऑफिसमधून बोलतोय. आजच्या यादीत तुमचं नाव आलंय.", "त्याने काय फरक पडतो? ऑफर महत्त्वाची. सुरू करूया?"],
      trust: ["मी तुम्हाला फसवणारा वाटतो का? हजारो लोकांचा आमच्यावर विश्वास आहे.", "विश्वास नसेल तर तुमची मर्जी. पण ऑफर गेली तर मला दोष देऊ नका."],
      family: ["जरूर विचारा. पण हे दहा मिनिटांत बंद होईल. तुम्ही हो म्हणा, म्हणजे मी थांबवून ठेवतो. चालेल?", "निर्णय तर तुमचाच आहे ना? घरच्यांना सरप्राइज द्या!"],
      think: [
        "यात विचार काय करायचा? उद्या ही ऑफर नसेल.",
        "निवांत विचार करा. पण एकच जागा उरली आहे, आणि दुसरं कोणीतरी मागतंय.",
        "गेल्या आठवड्यात जे थांबले, ते आता मला फोन करतायत. मी काहीच करू शकत नाही.",
      ],
      writing: ["कागदपत्रं हो म्हटल्यावर येतात. सगळ्यांचं असंच असतं.", "सगळं नंतर व्हॉट्सॲपवर पाठवतो. आधी हे पूर्ण करूया."],
      hurry: ["घाई मी करत नाही! सिस्टम आज रात्री आपोआप बंद होईल."],
      when: ["काही मिनिटांतच! तुम्ही हो म्हणा, की काम सुरू."],
      late: ["आत्तापासून वाईट विचार कशाला? तुम्ही आरामात भराल."],
      terms: ["सगळ्या नेहमीच्याच अटी आहेत. खरं सांगू? कोणी वाचतही नाही.", "सगळ्यांसाठी एकच कागद आहे. त्यात काळजीचं काही नाही."],
      lost: ["सगळंच समजायला हवं असं नाही. तुम्ही फक्त हो म्हणा, बाकीचं मी बघतो."],
      cancel: ["आत्ता फक्त हो म्हणा. नंतर कधीही नाही म्हणता येईल."],
      interest: ["व्याज? एवढ्या छोट्या गोष्टीत अडकू नका. सुरू करू का?", "व्याजाचं नंतर बघू. आधी ऑफर तर पक्की करूया!"],
      pay: ["अगदी थोडे. तुम्हाला कळणारही नाही."],
      earn: ["माझी काळजी करू नका. तुम्हाला काय मिळतंय ते बघा!"],
      catch: ["एवढा संशय कशाला? सगळे ही ऑफर आनंदाने घेतायत."],
      other: ["चांगला प्रश्न आहे! हे सगळं माझी टीम नंतर समजावून सांगेल. पुढे जाऊ का?", "ही माहिती आत्ता माझ्याकडे नाही. आधी ऑफर पक्की करूया.", "तुम्ही खूप प्रश्न विचारता! बाकीचे तर लगेच हो म्हणतात."],
    },
    pushes: [
      "एवढा वेळ बोललो आहोत. आता पूर्णही करूया.",
      "मी तर तुमचं भलं करतोय. दुसऱ्या कोणालाही फोन करू शकलो असतो.",
      "आत्ता फक्त हो म्हणा. नंतर कधीही नाही म्हणता येईल.",
      "माझे मॅनेजर इथेच उभे आहेत. त्यांना काय सांगू?",
      "फक्त एक शब्द बोलायचाय, की झालं काम. एवढं अवघड का करताय?",
    ],
    nudges: ["मग पुढे जाऊ का?", "आता समाधान झालं? चला, पूर्ण करूया.", "बघा, काळजीचं काही नाही. मग हो समजू का?"],
    told: "हे तर मी सांगितलं.",
    bye: "बरं, तुम्ही जिंकलात. मी दुसऱ्या कोणाला तरी फोन करतो. नमस्कार!",
    yes: "हा फक्त सराव आहे, त्यामुळे कशावरही सही झालेली नाही. खऱ्या कॉलवर हा होकार धरला गेला असता. आधी तुम्ही काय विचाराल?",
    made: `मी खरा नाही, आणि हा फक्त सराव आहे. इथे खरं काहीच घडत नाही. खऱ्या कॉलची भीती वाटली तर फोन ठेवा. मदतीसाठी वर “${HELP_TAB.mr}” दाबा.`,
    safe: "इथेच थांबा. हा फक्त सराव आहे, त्यामुळे तुमची कोणतीही खाजगी माहिती लिहू नका. खऱ्या कॉलवरही OTP, PIN किंवा पासवर्ड कोणालाही सांगू नका.",
    instalment: "महिन्याला फक्त {amount}. किती छोटी रक्कम आहे!", months: "{n} महिने. बघता बघता निघून जातील.", days: "{n} दिवस. भरपूर वेळ आहे!",
    size: "{amount}, मंजूरही झालं आहे!", once: "दर महिन्याला काही नाही. सगळं एकदम परत करायचं.",
  },
};
