// The words people use for each idea on a practice call, in English, Hindi and Marathi, and in Hindi and Marathi typed in English letters.
// Ideas only. What a question adds up to is decided in practice-asked.ts.

/** One way to write each Hindi and Marathi letter. People and speech to text both leave out the dot below, and mix up the two dots above. */
const oneSpelling = (text: string) => text.normalize("NFD").replace(/\u093C/g, "").normalize("NFC").replace(/\u0901/g, "\u0902").replace(/[\u200B-\u200D\u2060]/g, "");

/** A line made ready to look for words in. Many people type "whats" and "dont". */
export const plain = (line: string): string => oneSpelling(line).toLowerCase()
  .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966)).replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim()
  .replace(/\b(what|it|that|how|who|where)s\b/g, "$1's").replace(/\b(do|does|did|ca|wo|is|are|could|would|have)nt\b/g, "$1n't");

/** English letters match whole words. Devanagari matches the start of a word, so "फी" isn't found inside "काफी". */
export function words(latin: string, devanagari = ""): RegExp {
  const parts = [`(?<!\\w)(?:${latin})(?!\\w)`, ...(devanagari ? [`(?<![\\u0900-\\u097F])(?:${oneSpelling(devanagari)})`] : [])];
  return new RegExp(parts.join("|"));
}
/** The end of a Devanagari word. */
export const END = "(?![\\u0900-\\u097F])";

export const HOW_MUCH = words(
  "how much(?! (?:time|longer))|how many rupees|what(?:'s| is| was| will be| would be)? (?:the |my )?(?:\\w+ ){0,2}(?:amount|sum|figure)|what(?:'s| is| will be) left|(?:tell me|know) (?:the |my )?(?:\\w+ ){0,2}(?:amount|sum|figure)|what amount|what (?:do|will|would|must|should) i (?:have to |need to )?(?:actually |really |finally |end up )?(?:get(?:ting)?|receiv(?:e|ing)|pay(?:ing)?|repay|owe|give|return)|kitn[aei]+(?! (?:time|samay|der|din|mah\\w+|sa+l\\w*|ki(?:s|sh)t\\w*|emis?))|kiti(?! (?:vel|divas|mah\\w+|hapt\\w*))",
  `कितन(?:ा|े|ी)${END}(?! (?:समय|टाइम|वक्त|देर|दिन|मही|साल|किस्त|किश्त))|किती${END}(?! (?:वेळ|काळ|दिवस|महिन|वर्ष|हप्ते))|किती(?:ला|च)|केवढ`,
);
export const QUESTION = words(
  "what|what's|is (?:it|there)|are there|how|when|where|why|who|which|tell me|^(?:(?:so|and|ok|okay) )?(?:any|anything|koi)|kya|kitn\\w*|kab|kaise|kyu\\w*|kyo\\w*|kaun|bata\\w*|kiti|kay|kadhi|kasa|kashi|sang\\w*|(?:want to|let me|to) know|(?:are you|right|correct|isn't it|na)$",
  "क्या|कितन|कब|कैस|क्यों|कौन|बता|किती|काय|कधी|कस|सांग|का[ ?]?$",
);

/** "What comes in my bank?" asks how much, without saying so. */
export const WHAT_COMES = words("what(?:'ll| will| would| actually| really)* (?:lands?|comes?|reach(?:es)?|arrives?|hits?)|kya (?:a+y?ega|milega)", "क्या (?:आएग|आयेग|मिलेग)|काय (?:येई|येण|मिळ)");

/** Money that comes to the person. */
export const GET = words(
  "rec(?:ei|ie)v\\w*|reach(?:es|ing)?|get|gets|getting|hits?|left (?:for me|with me|over)|credit(?! (?:cards?|score|limit|history|report))|bach(?:ega|enge|ta)|will i (?:actually |really |finally )?(?:see|have)(?! (?:to|paid))|credited|come|comes|coming|lands?|disburs\\w*|transfer(?:red)?|deposited|(?:will|do|would|can|are) you (?:actually )?(?:giv(?:e|ing)|send(?:ing)?|pay(?:ing)?|transfer(?:ring)?|put(?:ting)?)|mil(?:ega|enge|egi|ta|te|ti|nge)|a+y?e(?:ga|gi|nge|ngi)|pa?o?h\\w*ch\\w*|doge|denge|bhejoge|bhejenge|milnar|milel|miltil|yetil|yeil|yenar|yetat",
  `मिल(?!ा ?क|कर)|आ(?:एग|एंग|येग|येंग|ता|ती|ते)|पहुंच|पहुच|जमा हो|क्रेडिट(?! (?:कार्ड|स्कोर))|बच(?:ेग|ेंग|त)|उर(?:ेल|तील|णार)|ट्रांसफर|ट्रान्सफर|दोगे|देंगे|भेज(?:ोग|ेंग)|मिळ(?!ून)|ये(?:त|ई|ण)|पोहोच|पोहच|पोच|देणार|द्याल|पाठव(?:णार|ाल)`,
);
export const ACCOUNT = words("(?:my |the )?(?:accounts?|bank)|khat[ae]\\w*|ha+th|hatat", `खात(?:ा|े|्य)|अकाउंट|अकाऊंट|बैंक|बँक|हाथ|हात(?:ात|ी)`);
export const IN_HAND = words("in (?:my )?hands?|net (?:amount|disburs\\w*|payout|credit)");
export const FULL = words(
  "full(?:y)?|(\\d+) ke \\1|everything|whole|entire|complete(?:ly)?|all (?:of it|the money|\\d[\\d,]*)|it all|p(?:oo|u)r[aei]+|sa+r[aei]|purna|sagl[aei]",
  "पूर(?:ा|े|ी)|सारा|सारे|पूर्ण|सगळ|संपूर्ण",
);
export const LESS = words("less|kam|kami", `कम${END}|कमी${END}`);
/** The agent's side of the money. */
export const YOU_EARN = words(
  "(?:what|how much)(?:'ll| do| will| would| are| is)? (?:you|your company) (?:\\w+ )?(?:get|earn|make|making|gain|earning)|your (?:profit|commission|cut|benefit|share|earnings?)|in it for you|(?:aap ?k[aoi]|tumhar[ai]|tumhe|tumko|tumcha|tumhala) (?:\\w+ ){0,2}(?:fa+yda|fayada|faida|munafa|milega|milta|profit|commission|milnar|milta+t?)",
  "(?:आपका|आपको|तुम्हारा|तुम्हें|तुमको) (?:\\S+ ){0,2}(?:फायदा|मुनाफा|मुनाफ|लाभ|मिल|कमीशन)|(?:तुमचा|तुम्हाला) (?:\\S+ ){0,2}(?:फायदा|नफा|मिळ|कमिशन)",
);
export const PAPERS = words("terms|conditions|details?|papers?|documents?|agreement|information|writing|copy|jankari|kagaz\\w*", "शर्त|जानकारी|डिटेल|कागज|दस्तावेज|अटी|माहिती|तपशील|कागद");

/** "Do I have to give any papers?" isn't about paying. */
export const GIVE_PAPERS = words(
  "(?:give|submit|sign|bring|show|send) (?:\\w+ ){0,3}(?:papers?|documents?|signatures?|proofs?|photos?)|(?:kaga[zj]\\w*|kagad\\w*|documents?|papers?|proof|photos?|signature) (?:\\w+ ){0,2}(?:den[aei]|dya\\w*)",
  "(?:कागज|दस्तावेज|डॉक्यूमेंट|कागद|फोटो)\\S* (?:\\S+ ){0,2}(?:देन|द्या)",
);
/** A bill comes too, but it brings no money. */
export const BILL = words("bills?", `बिल${END}`);
/** "What will happen to it?" isn't about how much. */
export const WHAT_HAPPENS = words("what (?:will |would |does )?happens?|kya (?:hoga|hota|karoge|karenge|karega)|kay (?:hoil|honar|karal|karnar)", "क्या (?:होग|होता|करोग|करेंग|करेग)|काय (?:होई|होण|होत|करा|करण)");

/** Money that goes from the person. */
export const PAY = words(
  "(?<!you )(?:pay|pays|paying|paid)(?! me)|payments?|spend|deposit|how much (?:money |cash )?to (?:get|take|close|settle)|jama kar\\w*|de ?(?:kar|ke)|i(?:'ll)? (?:(?:have|need|got) to |must |should |will |would )?give|have to give|den[aei]|d(?:oo|u)ng[ai]|bharn[aei]|bhara(?:y|v)\\w*|dya(?:y|v)\\w*",
  "देन(?:ा|े|ी)|दूंग|भरन(?:ा|े|ी)|भर(?:ाय|ाव|णार|ेन|ीन|ूंग)|देईन|द्या(?:य|व)|जमा कर|दे ?कर|देऊन|पेमेंट|भुगतान",
);
export const REPAY = words(
  "repay\\w*|pay(?:ing)? (?:it |you |them |the loan |the money |all of it )?back|(?<!you )giv(?:e|ing) (?:it |you |the money )?back|pay(?:ing)? (?:it )?off|i (?:have to |need to |must |should |will )?return|owe|chuka\\w+|lauta(?!oge|enge|ega)\\w+|[wv]a+p[ai]s (?:kitn\\w+ |pais[ae] )*(?:kar(?!oge|enge|ega)|de(?!nge|ga))\\w*|parat ?fed\\w*|fed(?:a|n)\\w+|parat (?:kiti |paise )*(?:kar|dya)\\w*",
  "चुका(?:न|ऊ|उ|ए|य|ओ)|लौटा(?!ओग|एंग|येंग|एग|येग)|वापि?स (?:कितन\\S+ |पैसे )*(?:कर(?!ोग|ेंग|ेग)|दे(?!ंग|ग))|फेड|परत ?फेड|परत (?:किती |पैसे )*(?:कर|द्या)",
);
/** Words for something costing money, with nobody named. */
export const TAKES = words("lagega|lagenge|lagegi|lagta|lagte|lagel|lagtil|lagnar|lagtat", "लग(?:ेग|ेंग|त)|लाग(?:ेल|त|ण)");
export const MORE = words("extra|more|over and above|on top|zya+da|jya+da|ja+da|jast\\w*|adhik", `एक्स्ट्रा|ज़्यादा|अधिक|ऊपर|जास्त|वर${END}`);
export const FIRST = words("first|upfront|up front|in advance|advance|beforehand|now|right now|pehle|pahle|aadhi|adhi", "पहले|एडवांस|अभी|आधी|अगोदर|आगाऊ|अॅडव्हान्स|ॲडव्हान्स|आत्ता");
export const ANY = words("any|anything|something|kuchh?|koi|kahi|kahitari", "कुछ|कोई|काही");
export const ASIDE = words("extra|additional(?:ly)?|other|separate(?:ly)?|besides|alag(?: se)?|upar se|vegl[ae]|jastic\\w*", "एक्स्ट्रा|अलग|अतिरिक्त|और कुछ|कुछ और|ऊपर से|वेगळ|जास्तीच|आणखी|इतर");

export const FEE = words("fees?|feez|charges?|charged|charging|chargeable|commissions?|brokerage|shulk|processing (?:k[aei] )?(?:pais[ae]|cost|kitn\\w+|amount)|(?:pay|charge) for (?:the |any )?(?:paperwork|processing|documents?|file|form|service)|isk[ae] (?:alag )?pais[ae] le\\w*", `फी(?:स|ज)?${END}|शुल्क|चार्ज|कमीशन|कमिशन|प्रोसेसिंग(?: (?:का|के|की)|चे|साठी) (?:कितन|किती|पैस|पैश|खर्च)`);
export const COST = words("costs?|expenses?|kharch\\w*", "खर्च");
/** What the agent takes in all is a price, not a cut. */
export const WILL_YOU_TAKE = words("how much (?:will|would|do) you take");
/** A late fee is another question, and nobody is "in charge" of a cost. */
export const NOT_THIS_FEE = words("(?:late|missed|overdue)(?: payment)? (?:fees?|charges?)|in charge|interest (?:rate )?(?:\\w+ ){0,2}charged?|interest charges|charg\\w* (?:me |any |how |much |the )*interest", "लेट फी(?:स)?|लेट पेमेंट (?:फी(?:स)?|चार्ज)");
export const CUT = words(
  "deduct\\w*|cuts?|cutting|(?:taken|held) (?:before|first)|tak(?:e|es|ing|en) (?:\\w+ ){0,3}(?:out|away|off|from it)|hold(?:ing)? back|how much (?!time )(?:\\w+ ){1,3}(?:keep(?:ing)?|tak(?:e|ing))|me(?:in)? se (?:\\w+ ){0,2}kam|keep(?:ing)? (?:some|any|a part|part|anything|something)|minus|ka+t(?:ega|egi|enge|oge|ogi|ta|te|ti|na|ne|ke|kar|auti|oti)?|kap(?:nar|at|un|la|le|li|tat|tay|ta+y|aycha)|kam kar ?ke",
  `काट|में से (?:\\S+ )?कम|इसक(?:े|ा) (?:अलग )?पैस(?:े|ा) ले|(?:यातून|मधून) (?:\\S+ )?कमी|कट(?:ेग|ेंग|त|ौ|न|क|ा ${END}| जा)|काप|कपात|वजा|कम कर ?के|कमी कर`,
);
export const CUT_THE_CALL = words(
  "cut(?:ting)? (?:the |this |your |my |our |off the )?(?:call|phone|line)|(?:phone|call) (?:\\w+ )?(?:cut|ka+t)\\w*",
  "(?:फोन|कॉल) (?:\\S+ )?(?:काट|कट|ठेव|रख)",
);
/** "Cut the nonsense" isn't about money. */
export const CUT_IT_OUT = words("cut (?:the |this |your )?(?:crap|nonsense|drama|bakwas|talk|chatter|bull\\w*)|cut (?:it|this|the \\w+) short|cut it out|cut me off|cut off|(?:i|we) (?:was|were|got) cut");
/** After the cut is a question about what arrives, not about the cut. */
export const AFTER_CUT = words("minus (?:the |any )?(?:\\w+ )?(?:fees?|charges?|insurance|premium)|after (?:the |any |all |that )?(?:\\w+ )?(?:fees?|charges?|cuts?|deduct\\w*|insurance|is cut)|ka+t ?(?:ke|kar)|kapun", "काटकर|काट के|कट(?:ने|कर) के बाद|कटने के बाद|कापून|कापल्यावर|कापल्यानंतर|वजा कर");
export const FREE = words("is (?:it|this|that|the \\w+) free to (?:take|get|have|apply|open)|(?:is|are) (?!you )(?:\\w+ ){1,3}free(?! (?:to|on|at|now|today|tomorrow))|free (?:hai|aahe|ahe)", "(?:फ्री|मुफ्त|मोफत) (?:है|में|आहे)");
export const HIDDEN = words("hidden|hiding|hide|chh?up[ao]\\w*|ch?hip[ao]\\w*|lapav\\w*|lapl\\w*", "छुप|छिप|लपव|लपल");
export const CATCH = words("catch|trick|anything (?:else |more |that )?(?:i|we) should know|not telling me|conditions attached|gst|tax(?:es)?|really no[- ]cost", "जीएसटी|टैक्स");

export const ALTOGETHER = words(
  "total|altogether|all together|in all|overall|(?:at|by|in|till) the (?:very )?end|by the time|end up|(?:end|ant) (?:mein|me|main|tak)|add(?:s|ed|ing)?(?: it| them| all| everything)* up|sum (?:of|total)|kul+|tot[ae]l|mila ?(?:kar|ke)|jod ?(?:kar|ke)|a+khir (?:mein|me|tak)|milun|eku+n|ekoon|ke badle|(?:whole|entire|full) loan|full (?:cost|repayment)|(?:by|till|until|with) the last (?:emi|install?ment|payment|month|day)|(?:when|once|after) (?:it's|it is|this is|i'm|i am) (?:all )?(?:done|over|finished)|khatam hone tak|(?:in|over|after) (?:\\d+|two|three|six|twelve|eighteen) (?:months?|years?|days?)|(?:\\d+|two|three|six|twelve|eighteen) (?:months?|years?|days?) later|(?:\\d+|do|teen|char|paanch|chh?eh?|barah|atharah) (?:mahin\\w*|din|days?|months?) (?:mein|me|baad|ke baad)",
  `कुल${END}|टोटल|मिला ?(?:कर|के)|जोड़ ?(?:कर|के)|आखिर (?:में|तक)|अंत (?:में|तक)|(?:खत्म|पूरा) होने तक|के बदले|(?:आखिरी|आखरी) (?:किस्त|दिन) (?:तक|में)|एकूण|एकंदर|मिळून|मिळवून|धरून|शेवटी|शेवटपर्यंत|संपेपर्यंत|च्या बदल्यात|(?:भरून|फेडून) झाल|पूरा हिसाब|(?:\\d+|दो|तीन|चार|पांच|छह|छः|बारह|अठारह) (?:मही\\S*|दिन) (?:में|बाद|के बाद)|(?:\\d+|दोन|तीन|चार|पाच|सहा|बारा|अठरा) (?:महिन्यां|दिवसां)(?:त|नी|नंतर)`,
);
export const TOTAL_FEE = words("total (?:\\w+ )?(?:fees?|charges?)|(?:kul|ekun) (?:fees?|charges?)", "(?:कुल|एकूण) (?:फी|शुल्क|चार्ज)");
export const TOTAL_EACH_MONTH = words("total (?:per|a|every|each) month|total (?:monthly|emi|instal\\w*)|monthly total", "(?:हर महीने|महीने का|महिन्याला) (?:कुल|टोटल|एकूण)");
export const LOAN_COSTS = words("loan (?:\\w+ ){0,3}cost(?: me)?|cost of (?:the|this|my) loan");
export const WITH_INTEREST = words(
  "(?:including|with|plus) (?:the |all |all the )?interest|interest included|byaj (?:mila|jod|samet|ke sa+th)\\w*",
  "ब्याज (?:समेत|सहित|के साथ|मिला|जोड़)|व्याजास(?:ह|कट|हित)|व्याज (?:धरून|मिळवून)",
);
export const MONTHLY = words(
  "(?:per|each|every|(?<!after |in |within |for )a) (?:month|week)|monthly|har (?:mahin\\w*|month)|mahin[ae] (?:ka|ke|ki)|mahinyala|dar mah\\w*|month ka",
  "हर मही|हर माह|(?<!\\d )(?<!कितने )महीने (?:का|के|की|में)|प्रति मा|मासिक|महिन्याला|दरमहा|दर मह",
);
export const INSTALMENT = words("emis?|install?ments?|ki(?:s|sh)t\\w*|hapt\\w*", "किस्त|किश्त|ईएमआई|ईएमआय|हप्त");
export const HOW_LONG = words(
  "when (?:does|will|do) (?:\\w+ ){1,2}(?:end|finish|stop)|kab (?:khatam|tak)|how many (?:more )?(?:months?|years?|weeks?|days?|install?ments?|emis?|payments?)|how long(?! (?:does|will|would) (?:it|this|that) take)|(?:till|until|by) (?:when|which|what)|tenure|duration|number of (?:months|emis|install?ments)|kitn[aei]+ (?:mah\\w+|sa+l\\w*|din|ki(?:s|sh)t\\w*|emis?|months?|years?)|kiti (?:mah\\w+|varsh\\w*|divas|hapt\\w*)|kadhi ?paryant",
  "कितन(?:े|ी) (?:मही|साल|दिन|किस्त|किश्त|ईएमआई|emi)|कब (?:तक|खत्म)|कधी संप|कितने (?:समय|टाइम)|अवधि|किती (?:महिन|वर्ष|दिवस|हप्त|काळ)|कधी ?पर्यंत|केव्हा ?पर्यंत|मुदत|कालावधी",
);
export const INTEREST = words("(?<!no )(?<!any )interest|(?<!gold )rates?|percent\\w*|b(?:i)?ya+[jz]|vya+j\\w*", "ब्याज|व्याज|(?<!सोने का )रेट|टक्क|प्रतिशत|परसेंट");
export const NO_INTEREST = words("(?:have|has|got|with) no interest|no interest in|(?:not|don't have) any interest|interest nahi", "इंटरेस्ट नहीं|इंटरेस्ट नाही");
export const LOAN_SIZE = words(
  "how (?:big|large) a loan|how much (?:loan|can i (?:get|borrow|take))|(?:max|maximum|biggest|highest) (?:loan|amount)|loan (?:amount|limit)|eligib\\w*|kitn[aei]+ (?:ka |tak )?loan|kiti (?:loan|karj)",
  "कितन(?:ा|े) (?:का |तक )?(?:लोन|कर्ज|ऋण)|किती (?:लोन|कर्ज)",
);

export const MISSED = words(
  "miss|missed|skip(?:ping|ped)? (?:\\w+ ){0,2}(?:payments?|emis?|month|install?ments?)|(?:after|past|beyond) the due|late|delay\\w*|default|penalty|overdue|(?:can't|cannot|can not|couldn't|don't|do not|unable to|not able to) (?:re)?pay|(?:don't|do not|won't) have (?:the |any |enough )?(?:money|cash)|pais[ae] (?:nahi|na|nahin) (?:hu\\w+|h[eo]\\w*|rah\\w*)|(?:take|keep|lose|sell|sold|auction)(?: \\w+){0,2} (?:gold|jewel\\w*|ornaments?|phone)|sell|sold|auction|(?:nahi|na) (?:de|diya|di|bhar\\w*|chuka\\w*)(?: (?:pa|sak)\\w*)?|der ho\\w*|chh?oo?t (?:ga\\w+|jaye?)|bech\\w*|rakh loge|[zj]abt|chukl[aei]|ushir\\w*|vik(?:nar|al)",
  "छूट|देरी|देर (?:से|हो|कर)|बेच|नीलाम|ज़ब्त|लेट|(?:नहीं|न|ना) (?:चुका|भर|दे|दिय|लौटा|हुए|हुआ|हो पा)|(?:सोना|गहने) चले? जा|रख लोगे|रख लेंगे|चुकल|चुकव|उशीर|विक(?:ता|णार|ाल|ून|ली|लं|ले)|लिलाव|जप्त|भरता (?:आल|आले) नाही|(?:भरू|देऊ|फेडू|चुकवू) शक|नाही (?:भर|दिल)|(?:भरल|दिल|फेडल|चुकवल)\\S* नाही|पैसे नस(?:तील|ले)",
);
export const GOLD = words("gold|jewel\\w*|ornaments?|sona|sone|geh?n[ae]\\w*|gahn[ae]\\w*|zewar|jewar|dagin\\w*", "सोन|गहन|जेवर|दागिन");
export const BACK = words("back|return|returned|release|released|lauta\\w*|[wv]a+p[ai]s|parat", "वापस|वापिस|लौट|परत(?! ?फेड)");
export const FREE_THE_GOLD = words("release|redeem|chh?ud\\w*|sodv\\w*", "छुड़(?:ा|व)|सोडव");
export const WHEN = words("when|how soon|how long|how fast|how quick\\w*|how many days|same day|immediately|right away|kab|kitn[ei] din|turant|kadhi|kevha", `कब${END}|कितने दिन|कैसे|तुरंत|उसी दिन|केव्हा|कधी|किती दिवस|कसं|लगेच|त्याच दिवशी`);
export const SAFE = words("safe|safety|surakshit", "सुरक्षित|सेफ");

export const PRICE = words("price|prices|mrp|kimat|keemat|ki+mat|daam", "कीमत|दाम|किंमत|एमआरपी");
export const CASH = words(
  "cash|outright|(?:pay|give)(?: you)? (?:everything|it all|all(?: of it| (?:the |my )?(?:money|cash))|the full \\w+|the whole \\w+) (?:today|now|upfront)|in full|full payment|in one go|(?:all )?at once|one[- ]time|lump ?sum|without (?:the |any )?(?:emis?|instal\\w*|loan)|(?:just |simply )buy (?:it|this|the phone)|nakad|rokh|ek ?saath|ek ?baar me(?:in)?|ekdam|bina (?:emi|kist\\w*)|cheaper",
  "नकद|कैश|कॅश|रोख|एक ?साथ|एक बार में|एकरकमी|एकदम|बिना (?:किस्त|ईएमआई|emi)|स्वस्त|सस्त",
);
export const THING = words("(?:the |this |that )?(?:phone|mobile|handset)", "फोन|मोबाइल|मोबाईल");
/** "What does it cost?", when nothing else in the line says which cost. */
export const PRICED = words(
  "(?:does|will|would|do) (?:\\w+ ){1,3}cost|how much (?:is|for) (?:it|this|that)|kitn[aei]+ (?:ka|ki|ke)(?: (?:hai|he|h|milega))?|kitn[aei]+ (?:hai|lag\\w+)|kiti (?:lagel|lagtil|lagnar)|kitila",
  `कितन(?:े|ी|ा) (?:का|की|के)${END}|कितना लग|किती लाग|कितीला|कितीच|केवढ्याला`,
);

export const INSURANCE = words("insurance|insured|insure|policy|premium|b(?:i|ee)ma|vim[ay]\\w*", "इंश्योरेंस|इन्श्योरेंस|इंशोरेंस|इन्शुरन्स|इंश्युरन्स|बीम(?:ा|े)|विमा|विम्य|पॉलिसी|प्रीमियम");
export const PREMIUM = words("premium", "प्रीमियम");
export const COMPULSORY = words("compulsory|mandatory|optional|required|forced", "अनिवार्य|बंधनकारक|सक्ती|ऐच्छिक|ऑप्शनल|कंपलसरी");
export const NEED = words(
  "(?:need|have|got) to (?:take|buy|get|have|accept)|no (?:insurance|policy|bima)|need(?:ed)?|necessary|must i|must|without|remove|refuse|reject|say no|cancel|skip|drop|avoid|opt out|take (?:\\w+ ){1,3}(?:off|out|away)|(?:don't|do not) (?:want|need|take)|[zj]aro+ri|[zj]aruri|lena (?:hi )?(?:pad\\w*|hoga)|mana kar\\w*|hata\\w*|nikal\\w*|bina|chh?od\\w*|nahi (?:chahiye|lu|loon|lena|liya)|garaj\\w*|nako|kadh\\w*",
  "ज़रूरी|मना|हटा|निकाल|छोड़|बिना|नहीं (?:चाहिए|लेना|लूं|लिया)|न लूं|ना लूं|लेना (?:ही )?(?:पड़|होग)|गरज|आवश्यक|काढ|\\S*शिवाय|नको|घ्यावा|घ्यायला|घेतल(?:ा|ी)(?:च)? पाहिज|नाकार|नाही घेतल",
);
/** Without the thing's name, only these ask whether it can be left out. */
export const NEED_IT = words("(?:have|need) to (?:take|buy|accept) (?:it|this|that)|is (?:it|this|that) necessary|lena (?:hi )?(?:padega|hoga)|[zj]aro+ri hai", "लेना (?:ही )?(?:पड़ेग|होग)|ज़रूरी है|घ्यावाच लागेल");

/** "First tell me…" isn't about paying first. */
export const TELL_FIRST = words("(?:but |just )?first tell me|tell me first|pehle (?:ye |yeh |mujhe )?bata\\w*|aadhi sang\\w*", "पहले (?:यह |ये |मुझे )?बता|आधी (?:मला |हे )?सांग");

export const WHY = words("why|kyu\\w*|kyo\\w*|kashala", "क्यों|किसलिए|कशाला|कशासाठी");

/** Waves a cost away. The first list always does. The second does unless the same words also ask something. */
export const DONT_CARE = words(
  "(?:don't|do not|dont|doesn't) (?:care|mind|matter|bother)|forget (?:about )?(?:the|it|that)|never ?mind|no need to (?:tell|explain)|chinta nahi|fark nahi|fikar nahi|rehne do|chh?odo",
  "चिंता नहीं|फर्क नहीं|मतलब नहीं|रहने (?:दो|दीजिए)|छोड़(?:ो|िए| दो| दीजिए)|काळजी नाही|फरक नाही|राहू द्या",
);
export const FINE_WITH_ME = words(
  "(?:is|are|am|sounds?|looks?) (?:fine|ok|okay|good|alright|all right|no problem)|i (?:know|accept|agree|understand|understood)|no problem|th(?:i|ee)k (?:hai|aahe|ahe)|man[zj]o+r|pata hai|samajh ga\\w*|chalel",
  "ठीक है|मंजूर|पता है|मालूम है|समझ ग|कोई बात नहीं|चालेल|ठीक आहे|मान्य|माहीत आहे|समजल",
);
