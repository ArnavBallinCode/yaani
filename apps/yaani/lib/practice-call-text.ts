import type { Ask } from "./practice-call";
import type { SummaryLang } from "./summary-view";

export interface PracticeCallText {
  readonly title: string; readonly lead: string; readonly language: string; readonly made: string;
  readonly call: string; readonly calling: string; readonly hangUp: string; readonly cutIn: string; readonly left: string;
  readonly closed: string; readonly recorded: string; readonly type: string; readonly typeSub: string;
  readonly you: string; readonly lender: string; readonly say: string; readonly send: string; readonly finish: string;
  readonly greeting: string; readonly pushes: readonly string[]; readonly answers: Readonly<Record<Ask, string>>;
  readonly result: string; readonly count: string; readonly asked: string; readonly parts: string; readonly near: string; readonly straight: string; readonly missed: string; readonly paper: string;
  readonly name: Readonly<Record<Ask, string>>; readonly try: Readonly<Record<Ask, string>>;
  readonly unsure: string; readonly again: string; readonly real: string; readonly noMic: string;
  /** Said on the practice page, where Sarvam Prism reads each line. The other pages use `typeSub` and `unsure`. */
  readonly reads: string; readonly judged: string; readonly judgedAlone: string; readonly thinking: string; readonly hidden: string;
}

export const practiceCallText: Record<SummaryLang, PracticeCallText> = {
  en: {
    title: "Practise saying “wait” to a loan agent.",
    lead: "A pushy, made-up loan agent wants a quick yes. Three things stay hidden until you ask. Can you find them?",
    language: "Language",
    made: "The agent and Udaan Sample Finance are made up. Nothing you say here signs you up for anything.",
    call: "Start a 1-minute call", calling: "Calling…", hangUp: "Hang up", cutIn: "The agent is talking. You can cut in at any time. What would you ask?", left: "{n} seconds left",
    closed: "Voice calls are closed right now. You can practise by typing.",
    recorded: "The voice call goes to Sarvam, which may record it. Don't say your name, phone number or bank details.",
    type: "Practise by typing", typeSub: "This agent follows a fixed script. It isn't AI, and what you type stays in this browser.",
    you: "You", lender: "Agent", say: "What do you say?", send: "Send", finish: "Finish and see what I asked",
    greeting: "Congratulations! Your ₹80,000 loan is approved. The offer ends today. Shall I go ahead?",
    pushes: ["Everyone takes this offer. Just say yes and I'll do the rest.", "Don't worry about the small print, it's all standard. Shall we start?", "I have other customers waiting. Is that a yes?"],
    answers: { fee: "Yes, there's a processing fee of ₹3,600. It's cut first and isn't refunded.", received: "₹76,400 will reach your bank account.", total: "You'd repay ₹94,644 in total, over 18 months." },
    result: "What you asked", count: "{n} of 3 found", asked: "You asked:", parts: "You asked in parts:", near: "You came close:", straight: "An agent can answer that and still hide this. Ask it straight:", missed: "I didn't hear you ask this. You could say:", paper: "What the paper says",
    name: { fee: "What gets cut", received: "What reaches your bank", total: "What you repay in all" },
    try: { fee: "“Is any fee cut from the loan?”", received: "“How much will reach my bank account?”", total: "“How much will I repay in total?”" },
    unsure: "Yaani matches words, so it can miss a question you did ask.",
    again: "Practise again", real: "On a real call, ask for the answers in writing before you agree.", noMic: "Yaani couldn't use your microphone. Allow it in the browser, or practise by typing.",
    reads: "The agent follows a script. Sarvam Prism reads what you type and tells Yaani what you asked, so leave out names, numbers and passwords.",
    judged: "Sarvam Prism and our own word lists judged your questions. Either can be wrong.",
    judgedAlone: "Sarvam didn't answer in time, so only our own word lists judged some of your questions. They can miss one.",
    thinking: "The agent is typing…", hidden: "Still hidden",
  },
  hi: {
    title: "लोन एजेंट से “रुकिए” कहने का अभ्यास कीजिए।",
    lead: "एक बनावटी लोन एजेंट आपसे जल्दी हाँ कहलवाना चाहता है। तीन बातें वह तभी बताता है जब आप पूछें। क्या आप उन्हें निकलवा पाएँगे?",
    language: "भाषा",
    made: "यह एजेंट और Udaan Sample Finance असली नहीं हैं। यहाँ कुछ भी कहने से कोई लोन शुरू नहीं होता।",
    call: "1 मिनट की कॉल शुरू कीजिए", calling: "कॉल लग रही है…", hangUp: "कॉल काटिए", cutIn: "एजेंट बोल रहा है। बीच में कभी भी टोकिए। आप क्या पूछेंगे?", left: "{n} सेकंड बाकी",
    closed: "अभी आवाज़ वाली कॉल बंद है। आप लिखकर अभ्यास कर सकते हैं।",
    recorded: "आवाज़ वाली कॉल Sarvam के पास जाती है, जो उसे रिकॉर्ड कर सकता है। अपना नाम, फ़ोन नंबर या बैंक की जानकारी न बताएँ।",
    type: "लिखकर अभ्यास कीजिए", typeSub: "यह एजेंट तय जवाब देता है। यह AI नहीं है, और आपका लिखा इसी ब्राउज़र में रहता है।",
    you: "आप", lender: "एजेंट", say: "आप क्या कहेंगे?", send: "भेजिए", finish: "ख़त्म कीजिए और देखिए मैंने क्या पूछा",
    greeting: "बधाई हो! आपका ₹80,000 का लोन मंज़ूर हो गया है। ऑफ़र आज ही ख़त्म हो रहा है। शुरू कर दूँ?",
    pushes: ["सब यही ऑफ़र ले रहे हैं। बस हाँ कह दीजिए, बाकी मैं कर दूँगा।", "छोटे अक्षरों की चिंता मत कीजिए, सब आम बातें हैं। शुरू करें?", "दूसरे ग्राहक इंतज़ार कर रहे हैं। तो हाँ समझूँ?"],
    answers: { fee: "जी, ₹3,600 की प्रोसेसिंग फ़ीस है। वह पहले ही कट जाती है और वापस नहीं मिलती।", received: "आपके खाते में ₹76,400 आएँगे।", total: "आपको 18 महीनों में कुल ₹94,644 चुकाने होंगे।" },
    result: "आपने क्या पूछा", count: "3 में से {n} बातें निकलीं", asked: "आपने पूछा:", parts: "आपने टुकड़ों में पूछा:", near: "आप क़रीब पहुँचे:", straight: "एजेंट इसका जवाब देकर भी यह बात छुपा सकता है। सीधे पूछिए:", missed: "यह सवाल मुझे नहीं सुनाई दिया। आप ऐसे पूछ सकते हैं:", paper: "कागज़ में यह लिखा है",
    name: { fee: "क्या कटेगा", received: "खाते में कितना आएगा", total: "कुल कितना चुकाना होगा" },
    try: { fee: "“क्या लोन में से कोई फ़ीस कटेगी?”", received: "“मेरे खाते में कितने पैसे आएँगे?”", total: "“मुझे कुल कितना चुकाना होगा?”" },
    unsure: "Yaani शब्द मिलाकर देखती है, इसलिए आपका पूछा हुआ कोई सवाल छूट भी सकता है।",
    again: "फिर से अभ्यास कीजिए", real: "असली कॉल पर हाँ कहने से पहले जवाब लिखकर माँगिए।", noMic: "माइक नहीं चल पाया। ब्राउज़र में उसकी इजाज़त दीजिए, या लिखकर अभ्यास कीजिए।",
    reads: "एजेंट तय लाइनें बोलता है। आपका लिखा Sarvam Prism पढ़ता है और Yaani को बताता है कि आपने क्या पूछा, इसलिए नाम, नंबर और पासवर्ड न लिखें।",
    judged: "आपके सवाल Sarvam Prism और हमारी शब्द-सूची ने परखे। दोनों से ग़लती हो सकती है।",
    judgedAlone: "Sarvam से समय पर जवाब नहीं आया, इसलिए आपके कुछ सवाल सिर्फ़ हमारी शब्द-सूची ने परखे। कोई सवाल छूट सकता है।",
    thinking: "एजेंट लिख रहा है…", hidden: "अभी छुपा है",
  },
  mr: {
    title: "कर्ज एजंटला “थांबा” म्हणायचा सराव करा.",
    lead: "एका काल्पनिक कर्ज एजंटला तुमच्याकडून पटकन होकार हवा आहे. तीन गोष्टी तो तुम्ही विचारल्यावरच सांगतो. तुम्ही त्या शोधू शकाल का?",
    language: "भाषा",
    made: "हा एजंट आणि Udaan Sample Finance खरे नाहीत. इथे काहीही बोलल्याने कोणतंही कर्ज सुरू होत नाही.",
    call: "1 मिनिटाचा कॉल सुरू करा", calling: "कॉल लागतोय…", hangUp: "कॉल बंद करा", cutIn: "एजंट बोलतोय. मध्येच कधीही थांबवा. तुम्ही काय विचाराल?", left: "{n} सेकंद बाकी",
    closed: "सध्या आवाजाचे कॉल बंद आहेत. तुम्ही टाइप करून सराव करू शकता.",
    recorded: "आवाजाचा कॉल Sarvam कडे जातो आणि ते तो रेकॉर्ड करू शकतात. तुमचं नाव, फोन नंबर किंवा बँकेची माहिती सांगू नका.",
    type: "टाइप करून सराव करा", typeSub: "हा एजंट ठरलेली उत्तरं देतो. तो AI नाही, आणि तुम्ही टाइप केलेलं याच ब्राउझरमध्ये राहतं.",
    you: "तुम्ही", lender: "एजंट", say: "तुम्ही काय म्हणाल?", send: "पाठवा", finish: "संपवा आणि मी काय विचारलं ते पाहा",
    greeting: "अभिनंदन! तुमचं ₹80,000 चं कर्ज मंजूर झालं आहे. ऑफर आजच संपतेय. सुरू करू का?",
    pushes: ["सगळे हीच ऑफर घेतात. फक्त हो म्हणा, बाकी मी करतो.", "बारीक अक्षरांची काळजी करू नका, सगळं नेहमीचंच आहे. सुरू करूया?", "दुसरे ग्राहक थांबले आहेत. मग हो समजू का?"],
    answers: { fee: "हो, ₹3,600 प्रोसेसिंग फी आहे. ती आधीच कापली जाते आणि परत मिळत नाही.", received: "तुमच्या खात्यात ₹76,400 येतील.", total: "तुम्हाला 18 महिन्यांत एकूण ₹94,644 फेडावे लागतील." },
    result: "तुम्ही काय विचारलं", count: "3 पैकी {n} गोष्टी सापडल्या", asked: "तुम्ही विचारलं:", parts: "तुम्ही तुकड्यांत विचारलं:", near: "तुम्ही जवळ पोहोचलात:", straight: "एजंट याचं उत्तर देऊनही ही गोष्ट लपवू शकतो. थेट विचारा:", missed: "हा प्रश्न मला ऐकू आला नाही. तुम्ही असं विचारू शकता:", paper: "कागदात हे लिहिलं आहे",
    name: { fee: "काय कापलं जाईल", received: "खात्यात किती येईल", total: "एकूण किती फेडायचं" },
    try: { fee: "“कर्जातून काही फी कापणार का?”", received: "“माझ्या खात्यात किती पैसे येतील?”", total: "“मला एकूण किती पैसे फेडावे लागतील?”" },
    unsure: "Yaani शब्द जुळवून पाहते, त्यामुळे तुम्ही विचारलेला एखादा प्रश्न सुटूही शकतो.",
    again: "पुन्हा सराव करा", real: "खऱ्या कॉलवर हो म्हणण्याआधी उत्तरं लेखी मागा.", noMic: "मायक्रोफोन वापरता आला नाही. ब्राउझरमध्ये परवानगी द्या, किंवा टाइप करून सराव करा.",
    reads: "एजंट ठरलेल्या ओळी बोलतो. तुम्ही लिहिलेलं Sarvam Prism वाचतं आणि तुम्ही काय विचारलं ते Yaani ला सांगतं, म्हणून नाव, नंबर किंवा पासवर्ड लिहू नका.",
    judged: "तुमचे प्रश्न Sarvam Prism आणि आमच्या शब्दयादीने तपासले. दोघांकडूनही चूक होऊ शकते.",
    judgedAlone: "Sarvam कडून वेळेत उत्तर आलं नाही, म्हणून तुमचे काही प्रश्न फक्त आमच्या शब्दयादीने तपासले. एखादा प्रश्न सुटू शकतो.",
    thinking: "एजंट टाइप करतोय…", hidden: "अजून लपलेलं",
  },
};
