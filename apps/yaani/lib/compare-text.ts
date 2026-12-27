// The comparison page's own words. The Hindi and Marathi are drafts until fluent speakers check them.
import type { SummaryLang } from "./summary-view";
import type { ErrorCode } from "./view";

const en = {
  language: "Language",
  title: "What did they tell you? What does the paper say?",
  lead: "Tell Yaani what the seller promised, then show it the paper. It puts each promise beside the line that settles it.",
  sample: "Try a made-up example",
  sampleNote: "This example uses a made-up company.",
  told: "What were you told, or what do you want to know?",
  toldHint: "In your own words, such as “He said it's like an FD and I can take the money out any time.” You can ask too: “How many years do I pay, and what do I get?”",
  speak: "Say it",
  more: "Say more",
  listening: "Listening… tap when you're done",
  hearing: "Writing down what you said…",
  paper: "What did they give you to read?",
  paperHint: "Paste the terms here, or add a photo of each page.",
  add: "Add a photo or PDF",
  reading: "Reading the paper…",
  cover: "Cover your name, policy number and ID before you take the photo.",
  compare: "Compare",
  comparing: "Checking each promise against the paper…",
  different: { none: "Nothing you told me clashes with the paper", one: "1 promise isn't what the paper says", many: "{n} promises aren't what the paper says" },
  /** Shown instead when some promises are not in the paper at all. */
  unsettled: "The paper doesn't back up everything you were told",
  noneSub: "That covers only the promises below. Read the paper yourself too, because it may hold costs that nobody mentioned.",
  empty: "I couldn't find a promise or a question in what you told me.",
  emptySub: "Say what they told you about the money: how much you pay, for how long, what you get back and when you can leave.",
  youWereTold: "You were told",
  verdict: { different: "The paper says something else", same: "The paper says so too", missing: "The paper doesn't settle this" },
  unclear: "This line is the closest one, but it doesn't confirm the promise. Ask them to show you where it's written.",
  absent: "I found nothing about this. Ask them to show you where it's written, before you pay.",
  absentTwice: "I read the paper twice, the second time with a different AI model, and found nothing about this. Ask them to show you where it's written, before you pay.",
  lineOnly: "I couldn't put this line in simple words safely, so please read it yourself.",
  listen: "Listen",
  stop: "Stop",
  ask: "Ask them to put it in writing",
  askSub: "Send this before you sign or pay. If the promise is real, writing it down costs them nothing.",
  message: { start: "Please confirm these points in writing before I go ahead.", told: "I was told", paper: "The paper says", none: "I can't find this in the paper. Where is it written?" },
  copy: "Copy the message",
  copied: "Copied",
  edit: "Change what I entered",
  partial: "The paper is very long, so I read only the first part.",
  checked: "Compared automatically, so check the marked lines. A difference can be a mistake or a misunderstanding. This is not legal advice.",
  privacy: "Your words and the paper go to Yaani and Sarvam to be read. Yaani keeps neither.",
  voiceDown: "The voice isn't working right now, but you can read everything here.",
  errors: {
    no_mic: "I can't use the microphone here. Please type what you were told.",
    not_heard: "I didn't catch that. Try again, or type it.",
    voice_unavailable: "Voice isn't working right now. Please type what you were told.",
    voice_paused: "Voice is paused for today. Please type what you were told.",
    nothing_to_read: "I couldn't find any words in that file. Try a closer photo in better light, or paste the text.",
    summary_paused: "Yaani has reached today's limit. Please try again tomorrow.",
  } as Partial<Record<ErrorCode, string>>,
};
export type CompareText = typeof en;

const hi: CompareText = {
  language: "भाषा",
  title: "उन्होंने क्या कहा? काग़ज़ पर क्या लिखा है?",
  lead: "बेचने वाले ने क्या वादा किया, वो बताइए और फिर काग़ज़ दिखाइए। Yaani हर वादे के सामने काग़ज़ की वही लाइन रख देगी।",
  sample: "एक बनाया हुआ उदाहरण देखिए",
  sampleNote: "इस उदाहरण की कंपनी असली नहीं है।",
  told: "आपको क्या बताया गया, या क्या जानना है?",
  toldHint: "अपने शब्दों में, जैसे “उन्होंने कहा ये एफडी जैसा है और पैसा जब चाहो निकाल सकते हो।” सवाल भी पूछ सकते हैं: “कितने साल भरना है और कितना मिलेगा?”",
  speak: "बोलकर बताइए",
  more: "और बताइए",
  listening: "सुन रही हूँ… हो जाए तो दबाइए",
  hearing: "आपने जो कहा, वो लिख रही हूँ…",
  paper: "पढ़ने के लिए क्या दिया?",
  paperHint: "शर्तें यहाँ पेस्ट कीजिए, या हर पन्ने की फ़ोटो जोड़िए।",
  add: "फ़ोटो या PDF जोड़िए",
  reading: "काग़ज़ पढ़ रही हूँ…",
  cover: "फ़ोटो लेने से पहले अपना नाम, पॉलिसी नंबर और पहचान पत्र ढक दीजिए।",
  compare: "मिलाकर देखिए",
  comparing: "हर वादे को काग़ज़ से मिला रही हूँ…",
  different: { none: "आपने जो बताया, उसमें काग़ज़ से उलट कुछ नहीं मिला", one: "1 वादा काग़ज़ से अलग है", many: "{n} वादे काग़ज़ से अलग हैं" },
  unsettled: "जो बताया गया, वो सब काग़ज़ पर नहीं है",
  noneSub: "ये सिर्फ़ नीचे के वादों के बारे में है। काग़ज़ ख़ुद भी पढ़िए, हो सकता है उसमें ऐसे ख़र्चे हों जो किसी ने बताए नहीं।",
  empty: "आपने जो बताया, उसमें मुझे कोई वादा या सवाल नहीं मिला।",
  emptySub: "पैसों के बारे में क्या कहा, वो बताइए: कितना देना है, कब तक, वापस क्या मिलेगा और कब छोड़ सकते हैं।",
  youWereTold: "आपको बताया गया",
  verdict: { different: "काग़ज़ पर कुछ और लिखा है", same: "काग़ज़ पर भी यही लिखा है", missing: "काग़ज़ से ये साफ़ नहीं होता" },
  unclear: "सबसे क़रीब यही लाइन है, पर इससे वादा पक्का नहीं होता। उनसे पूछिए कि ये कहाँ लिखा है।",
  absent: "इसके बारे में मुझे कुछ नहीं मिला। पैसे देने से पहले पूछिए कि ये कहाँ लिखा है।",
  absentTwice: "मैंने काग़ज़ दो बार पढ़ा, दूसरी बार एक अलग AI मॉडल से, और इसके बारे में कुछ नहीं मिला। पैसे देने से पहले पूछिए कि ये कहाँ लिखा है।",
  lineOnly: "इस लाइन को मैं आसान शब्दों में पक्के तौर पर नहीं कह पाई, इसलिए इसे ख़ुद पढ़ लीजिए।",
  listen: "सुनिए",
  stop: "रोकिए",
  ask: "उनसे लिखकर माँगिए",
  askSub: "साइन करने या पैसे देने से पहले ये भेजिए। वादा सच्चा है, तो लिखकर देने में कोई दिक्कत नहीं होगी।",
  message: { start: "आगे बढ़ने से पहले कृपया ये बातें लिखकर पक्की कर दीजिए।", told: "मुझे बताया गया", paper: "काग़ज़ पर लिखा है", none: "ये मुझे काग़ज़ में नहीं मिला। ये कहाँ लिखा है?" },
  copy: "मैसेज कॉपी कीजिए",
  copied: "कॉपी हो गया",
  edit: "जो भरा था उसे बदलिए",
  partial: "काग़ज़ बहुत लंबा है, इसलिए मैंने सिर्फ़ पहला हिस्सा पढ़ा है।",
  checked: "ये अपने आप मिलाया गया है, इसलिए निशान वाली लाइनें ज़रूर देखिए। फ़र्क़ ग़लती या ग़लतफ़हमी से भी हो सकता है। ये क़ानूनी सलाह नहीं है।",
  privacy: "आपकी बात और काग़ज़ पढ़ने के लिए Yaani और Sarvam को जाते हैं। Yaani दोनों को नहीं रखती।",
  voiceDown: "अभी आवाज़ काम नहीं कर रही, पर आप सब कुछ यहाँ पढ़ सकते हैं।",
  errors: {
    no_mic: "यहाँ माइक नहीं चल रहा। आपको जो बताया गया, वो लिख दीजिए।",
    not_heard: "मैं सुन नहीं पाई। फिर से बोलिए, या लिख दीजिए।",
    voice_unavailable: "अभी आवाज़ काम नहीं कर रही। आपको जो बताया गया, वो लिख दीजिए।",
    voice_paused: "आज के लिए आवाज़ बंद है। आपको जो बताया गया, वो लिख दीजिए।",
    nothing_to_read: "इस फ़ाइल में कोई शब्द नहीं मिले। अच्छी रोशनी में पास से फ़ोटो लीजिए, या टेक्स्ट पेस्ट कीजिए।",
    summary_paused: "आज की सीमा पूरी हो गई है। कल फिर कोशिश कीजिए।",
  },
};

const mr: CompareText = {
  language: "भाषा",
  title: "त्यांनी काय सांगितलं? कागदावर काय लिहिलं आहे?",
  lead: "विकणाऱ्याने काय वचन दिलं ते सांगा आणि मग कागद दाखवा. Yaani प्रत्येक वचनासमोर कागदावरची तीच ओळ ठेवेल.",
  sample: "एक बनवलेलं उदाहरण पाहा",
  sampleNote: "या उदाहरणातली कंपनी खरी नाही.",
  told: "तुम्हाला काय सांगितलं, किंवा काय जाणून घ्यायचं आहे?",
  toldHint: "तुमच्या शब्दांत, जसं “त्यांनी सांगितलं ही एफडीसारखी आहे आणि पैसे कधीही काढता येतात.” प्रश्नही विचारू शकता: “किती वर्षं भरायचे आणि किती मिळतील?”",
  speak: "बोलून सांगा",
  more: "अजून सांगा",
  listening: "ऐकत आहे… झालं की दाबा",
  hearing: "तुम्ही सांगितलेलं लिहून घेत आहे…",
  paper: "वाचायला काय दिलं?",
  paperHint: "अटी इथे पेस्ट करा, किंवा प्रत्येक पानाचा फोटो जोडा.",
  add: "फोटो किंवा PDF जोडा",
  reading: "कागद वाचत आहे…",
  cover: "फोटो काढण्याआधी तुमचं नाव, पॉलिसी नंबर आणि ओळखपत्र झाका.",
  compare: "जुळवून पाहा",
  comparing: "प्रत्येक वचन कागदाशी जुळवून पाहत आहे…",
  different: { none: "तुम्ही सांगितलेल्यात कागदाच्या विरुद्ध काही सापडलं नाही", one: "1 वचन कागदापेक्षा वेगळं आहे", many: "{n} वचनं कागदापेक्षा वेगळी आहेत" },
  unsettled: "सांगितलेलं सगळं कागदावर नाही",
  noneSub: "हे फक्त खालच्या वचनांबद्दल आहे. कागद स्वतःही वाचा, कारण कोणी न सांगितलेले खर्च त्यात असू शकतात.",
  empty: "तुम्ही सांगितलेल्यात मला कोणतंही वचन किंवा प्रश्न सापडला नाही.",
  emptySub: "पैशांबद्दल काय सांगितलं ते सांगा: किती भरायचे, किती काळ, परत काय मिळेल आणि कधी सोडता येईल.",
  youWereTold: "तुम्हाला सांगितलं",
  verdict: { different: "कागदावर वेगळंच लिहिलं आहे", same: "कागदावरही हेच लिहिलं आहे", missing: "कागदावरून हे स्पष्ट होत नाही" },
  unclear: "सगळ्यात जवळची ओळ हीच आहे, पण तिने वचन पक्कं होत नाही. हे कुठे लिहिलं आहे ते त्यांना दाखवायला सांगा.",
  absent: "याबद्दल मला काही सापडलं नाही. पैसे देण्याआधी हे कुठे लिहिलं आहे ते विचारा.",
  absentTwice: "मी कागद दोनदा वाचला, दुसऱ्यांदा वेगळ्या AI मॉडेलने, आणि याबद्दल काही सापडलं नाही. पैसे देण्याआधी हे कुठे लिहिलं आहे ते विचारा.",
  lineOnly: "ही ओळ सोप्या शब्दांत खात्रीने सांगता आली नाही, म्हणून ती स्वतः वाचा.",
  listen: "ऐका",
  stop: "थांबवा",
  ask: "त्यांच्याकडून लिहून घ्या",
  askSub: "सही करण्याआधी किंवा पैसे देण्याआधी हे पाठवा. वचन खरं असेल, तर लिहून द्यायला काहीच अडचण नसेल.",
  message: { start: "पुढे जाण्याआधी कृपया या गोष्टी लिहून पक्क्या करा.", told: "मला सांगितलं", paper: "कागदावर लिहिलं आहे", none: "हे मला कागदावर सापडलं नाही. हे कुठे लिहिलं आहे?" },
  copy: "मेसेज कॉपी करा",
  copied: "कॉपी झाला",
  edit: "भरलेलं बदला",
  partial: "कागद खूप मोठा आहे, म्हणून मी फक्त पहिला भाग वाचला आहे.",
  checked: "हे आपोआप जुळवलेलं आहे, म्हणून खूण केलेल्या ओळी नक्की पाहा. फरक चुकीमुळे किंवा गैरसमजामुळेही असू शकतो. हा कायदेशीर सल्ला नाही.",
  privacy: "तुमचं बोलणं आणि कागद वाचण्यासाठी Yaani आणि Sarvam कडे जातात. Yaani दोन्ही ठेवत नाही.",
  voiceDown: "सध्या आवाज चालत नाही, पण तुम्ही सगळं इथे वाचू शकता.",
  errors: {
    no_mic: "इथे माइक चालत नाही. तुम्हाला काय सांगितलं ते टाइप करा.",
    not_heard: "मला ऐकू आलं नाही. पुन्हा बोला, किंवा टाइप करा.",
    voice_unavailable: "सध्या आवाज चालत नाही. तुम्हाला काय सांगितलं ते टाइप करा.",
    voice_paused: "आजसाठी आवाज बंद आहे. तुम्हाला काय सांगितलं ते टाइप करा.",
    nothing_to_read: "या फाइलमध्ये शब्द सापडले नाहीत. चांगल्या उजेडात जवळून फोटो घ्या, किंवा मजकूर पेस्ट करा.",
    summary_paused: "आजची मर्यादा संपली आहे. उद्या पुन्हा प्रयत्न करा.",
  },
};

export const compareText: Readonly<Record<SummaryLang, CompareText>> = { en, hi, mr };

/** A made-up pitch and a made-up policy. The company says so in its own name. */
export const SAMPLE_TOLD: Readonly<Record<SummaryLang, string>> = {
  en: "He said it's like a fixed deposit. I pay 50,000 a year for only 5 years, the money doubles, and I can take it out any time I want. I also get a free smartwatch. How much will I pay in all, and how much comes back?",
  hi: "एजेंट ने बोला ये एफडी जैसा ही है। बस पाँच साल तक हर साल पचास हज़ार भरने हैं, पैसा डबल हो जाएगा और जब चाहो निकाल सकते हो। साथ में एक स्मार्टवॉच फ्री है। मुझे कुल कितना भरना होगा और कितना वापस मिलेगा?",
  mr: "त्यांनी सांगितलं की ही एफडी आहे. पाच वर्षं दरवर्षी पन्नास हजार भरायचे, पैसे दुप्पट होतात आणि कधीही काढता येतात. सोबत एक स्मार्टवॉच फ्री आहे. मला एकूण किती भरावे लागतील आणि किती परत मिळतील?",
};
export const SAMPLE_PAPER = `Kalash Sample Life Insurance (a made-up company)
Kalash Future Plan: policy summary
Annualised Premium: Rs. 50,000
Premium Paying Term: 10 years
Premium Paying Frequency: Annual
Guaranteed Maturity Amount: Rs. 5,40,000
Type of policy. This is a non-linked, participating life insurance policy. It is not a bank deposit.
Premium. The policyholder must pay a premium of Rs. 50,000 every year for 10 years.
Maturity. The policy matures at the end of 15 years. The guaranteed maturity amount is Rs. 5,40,000.
Bonus. A simple reversionary bonus is declared every year as a percentage of the guaranteed maturity amount. Future bonus rates are not guaranteed.
Stopping early. If premiums are not paid for the first 2 full years, the policy lapses and no money is payable.
Surrender. A policy surrendered in the third year pays 35% of the total premiums paid.
Free look. The policyholder may return the policy within 30 days of receiving it and get the premium back, less stamp duty and medical costs.
Death benefit. If the life assured dies during the policy term, the nominee receives Rs. 5,00,000.`;
