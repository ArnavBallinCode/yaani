import type { SummaryLang } from "./summary-view";

const en = {
  docs: "Docs", yours: "Your documents", live: "Live", draft: "Draft",
  title: "Put a Yaani check on your own terms", lead: "Add your terms, pick the clauses that cost money, and approve the questions. You get a site key for your website.",
  create: "Create a portal key", noEmail: "No email or password. The key is your sign-in.", have: "Already have a key?", signIn: "Sign in", signOut: "Sign out",
  save: "Save your portal key", saveSub: "This is the only way back to your documents from another browser. We can't show it again or reset it.", key: "Portal key", saved: "I've saved it",
  add: "Add your terms", another: "Add another document", company: "Company name, as customers know it", terms: "The terms", upload: "Upload a PDF or text file", paste: "Paste the terms here, or drop a file.",
  exact: "Use the exact words your customers see. Yaani quotes them line by line. Your terms are sent to Sarvam to find clauses, and published ones are visible to anyone who opens your check.",
  find: "Find clauses", finding: "Finding the clauses that cost money…", reading: "Reading the file…", tooBig: "That file is over 4 MB. Paste the terms instead.", badFile: "Use a PDF or a text file, or paste the terms.",
  english: "",
};
export type PortalText = typeof en;

export const portalText: Record<SummaryLang, PortalText> = {
  en,
  hi: {
    docs: "Docs (अंग्रेज़ी)", yours: "आपके दस्तावेज़", live: "चालू", draft: "ड्राफ़्ट",
    title: "अपनी शर्तों पर Yaani की जाँच लगाइए", lead: "अपनी शर्तें जोड़िए, पैसे वाली शर्तें चुनिए और सवाल मंज़ूर कीजिए। आपको अपनी वेबसाइट के लिए साइट की (site key) मिलेगी।",
    create: "पोर्टल की (key) बनाइए", noEmail: "ईमेल या पासवर्ड नहीं चाहिए। इसी की (key) से साइन इन होता है।", have: "पहले से की (key) है?", signIn: "साइन इन", signOut: "साइन आउट",
    save: "अपनी पोर्टल की (key) सँभालकर रखिए", saveSub: "दूसरे ब्राउज़र से अपने दस्तावेज़ों तक पहुँचने का यही एक रास्ता है। हम इसे दोबारा नहीं दिखा सकते और न ही बदल सकते हैं।", key: "पोर्टल की (key)", saved: "मैंने सँभाल ली",
    add: "अपनी शर्तें जोड़िए", another: "एक और दस्तावेज़ जोड़िए", company: "कंपनी का नाम, जैसा ग्राहक जानते हैं", terms: "शर्तें", upload: "PDF या टेक्स्ट फ़ाइल जोड़िए", paste: "शर्तें यहाँ पेस्ट कीजिए, या फ़ाइल यहाँ छोड़िए।",
    exact: "वही शब्द डालिए जो आपके ग्राहक देखते हैं। Yaani उन्हें पंक्ति-दर-पंक्ति दिखाती है। पैसे वाली शर्तें ढूँढने के लिए आपकी शर्तें Sarvam को भेजी जाती हैं, और प्रकाशित शर्तें हर उस व्यक्ति को दिखती हैं जो आपकी जाँच खोलता है।",
    find: "पैसे वाली शर्तें ढूँढिए", finding: "पैसे वाली शर्तें ढूँढ रही हूँ…", reading: "फ़ाइल पढ़ रही हूँ…", tooBig: "फ़ाइल 4 MB से बड़ी है। शर्तें पेस्ट कर दीजिए।", badFile: "PDF या टेक्स्ट फ़ाइल दीजिए, या शर्तें पेस्ट कीजिए।",
    english: "अगला पेज, जहाँ आप सवाल मंज़ूर करते हैं, अभी अंग्रेज़ी में है।",
  },
  mr: {
    docs: "Docs (इंग्रजी)", yours: "तुमची कागदपत्रं", live: "चालू", draft: "मसुदा",
    title: "तुमच्या अटींवर Yaani ची तपासणी लावा", lead: "तुमच्या अटी जोडा, पैशांच्या अटी निवडा आणि प्रश्न मंजूर करा. तुम्हाला वेबसाइटसाठी साइट की (site key) मिळेल.",
    create: "पोर्टल की (key) तयार करा", noEmail: "ईमेल किंवा पासवर्ड लागत नाही. याच की (key) ने साइन इन होतं.", have: "आधीच की (key) आहे?", signIn: "साइन इन", signOut: "साइन आउट",
    save: "तुमची पोर्टल की (key) जपून ठेवा", saveSub: "दुसऱ्या ब्राउझरमधून तुमच्या कागदपत्रांपर्यंत पोहोचण्याचा हा एकच मार्ग आहे. आम्ही ती पुन्हा दाखवू शकत नाही किंवा बदलू शकत नाही.", key: "पोर्टल की (key)", saved: "मी जपून ठेवली",
    add: "तुमच्या अटी जोडा", another: "आणखी एक कागदपत्र जोडा", company: "ग्राहकांना माहीत असलेलं कंपनीचं नाव", terms: "अटी", upload: "PDF किंवा टेक्स्ट फाइल जोडा", paste: "अटी इथे पेस्ट करा, किंवा फाइल इथे सोडा.",
    exact: "तुमचे ग्राहक पाहतात तेच शब्द टाका. Yaani ते ओळीनुसार दाखवते. पैशांच्या अटी शोधण्यासाठी तुमच्या अटी Sarvam कडे पाठवल्या जातात, आणि प्रकाशित अटी तुमची तपासणी उघडणाऱ्या प्रत्येकाला दिसतात.",
    find: "पैशांच्या अटी शोधा", finding: "पैशांच्या अटी शोधत आहे…", reading: "फाइल वाचत आहे…", tooBig: "फाइल 4 MB पेक्षा मोठी आहे. अटी पेस्ट करा.", badFile: "PDF किंवा टेक्स्ट फाइल द्या, किंवा अटी पेस्ट करा.",
    english: "पुढचं पेज, जिथे तुम्ही प्रश्न मंजूर करता, सध्या इंग्रजीत आहे.",
  },
};
