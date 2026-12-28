import { clean } from "./clean";

// One spelling for each word an answer may use. Words that are not here stay as they are, so they match no statement.

/** `canonical: spellings`. Hindi in Latin letters maps to the same word as Devanagari. */
const SAME_WORD = `
yes: yeah yep yup yess haan han haa haanji हां हा हांजी जीहां sure absolutely definitely certainly surely
no: nope nah
नहीं: नही नहि nahi nahin nahee nai nhi
because: becoz becos becuz bcoz bcz coz cuz cause since क्योंकि kyunki kyonki kyuki kyoki
so: therefore hence then thus अतः इसलिए इसलिये isliye toh
लेकिन: but मगर lekin magar though
यानी: यानि yaani yani मतलब matlab
less: lesser
get: gets getting
receive: receives received receiving obtain obtained
come: arrive arrives arrived arriving land lands landing comes coming came
reach: reaches
cut: कटौती cuts cutting deduct deducts deducting deducted deduction deductions subtracting
take: takes taking keeps keep
taken: subtracted
leave: leaving leaves
cancel: cancelling canceling कैंसल कैंसिल रद्द radd
stop: stopping
give: gives giving
send: sends sending
whole: entire
needed: required
have: has
sufficient: adequate
cover: कवर covers covering
need: needs
fee: fees feeses फीस फिस fis phees शुल्क shulk
charge: charges चार्ज चार्जेस चार्जेज
extra: फालतू faltu additional एक्स्ट्रा अतिरिक्त
total: combined टोटल कुल kul
processing: प्रक्रिया प्रोसेसिंग
penalty: पेनाल्टी पैनल्टी पेनलटी फाईन फाइन फटका fine fines पेनल्टी जुर्माना jurmana jurmaana penalties जुर्माने जुर्मानों jurmane
bank: बैंक
company: कंपनी कम्पनी
cost: costs खर्चा खर्च kharcha kharch
उतना: उतनी utna utne उतने
account: खाते खाता अकाउंट khate khata acount
loan: लोन
remaining: बकाया bakaya left remain remains balance बाकी baki baaki बचे bache bacha bachi बचा बची बचते bachte bachta bachti बचता बचती बचेगा बचेंगे बचेगी bachega bachegi bachenge शेष shesh
fall: falls falling fell
make: makes making
bring: brings bringing
eat: eats eating
add: adds adding
carry: carries attracts attract
amounts: amounting amounted
course: कोर्स
payments: payout payouts payment date dates तारीख तारीखें तारीखों tareekh tarikh tareekhen भुगतान भुगतानों पेमेंट bhugtan
joining: जॉइनिंग जोइनिंग जॉईनिंग ज्वाइनिंग
instalments: इंस्टॉलमेंट इंस्टॉलमेंट्स इन्स्टॉलमेंट इन्स्टॉलमेंट्स इंस्टालमेंट instalment installment installments emi emis kist kisht kisten kiston kistein kishten kishton किस्त किस्तें किस्तों किश्त किश्तें किश्तों ईएमआई
borrower: borrowers
भेजेंगे: भेजेगा भेजेगी भेजते भेजता bhejenge bhejega bhejegi
college: कॉलेज
month: mahina महीना
months: mahine mahino mahinon महीने महीनों महिने
times: time baar बार दफा baari बारी
miss: missed चूकने चुकने chookne chukne छूटने chhootne chhutne misses missing मिस skip skipped छूटी छूटीं छूटे चूकी चूकीं चूके चूक chhooti chhuti chooki
half: आधा आधी आधे aadha aadhi aadhe adha adhi
each: apiece every
कम: kam कमी kami
और: aur
का: ka ki ke की के
में: mein
से: se
है: hai hain हैं
होंगे: बैठेगा बैठेंगे बैठेगी baithega baithenge baithegi hoga hogi honge होगा होगी होंगी बनेंगे बनेगा बनेगी बनते बनता banenge banega bante hoge banta banti बनती
पडेंगे: पडते पडता पडती padta padte padti padega padegi padenge parega parenge pdega पडेगा पडेगी padege padhega padhegi padhenge pdegi pdenge
पड: pad
जाएंगे: गईं जाते jata jati jate jaata jaati जाता जाती गया गई गए gaya gayi gaye jayega jaega jaayega jayegi jaegi jaayegi jayenge jaenge jaayenge जाएगा जाएगी जायेगा जायेगी जायेंगे jayege jaege
आएंगे: आए आते आता आती aata aati aate ata ati aayega aaega ayega aega aayegi ayegi aayenge aaenge ayenge aenge आएगा आएगी आयेगा आयेगी आयेंगे aaye aayege aaege
मिलेंगे: मिलते मिलता मिलती milta milti milte milega milegi milenge मिलेगा मिलेगी milege
लगेंगे: लगा लगे लगी laga lage lagi लगते लगता लगती lagta lagti lagte lagega lagegi lagenge लगेगा लगेगी lagege lgega lgenge
देने: dena dene deni देना देनी चुकाने chukane chukaane
दूंगा: दूंगी doonga dunga doongi dungi भरूंगा भरूंगी bharunga bharungi चुकाऊंगा चुकाऊंगी chukaunga chukaungi
रख: rakh
ले: le
लगाएंगे: लगाएगा लगाएगी लगाते लगाता lagayega lagayegi lagaega lagaegi lagayenge lagate
भरेगी: bharegi bharega bharenge भरेगा भरेंगे
भर: bhar
पाएगी: पाऊंगी पाऊंगा payegi payega paegi paayegi पाएगा पाएंगे पायेगी पायेगा
हो: ho
कट: kat
late: लेट देर देरी विलंब der deri delay delays delayed
per: प्रति prati
means: mean
कटकर: katkar काटकर kaatkar
गुना: गुणा guna
पहली: pehli pahli
दूसरी: doosri dusri
तीसरी: teesri tisri
gym: जिम
वाले: waale wale vale
short: शॉर्ट शार्ट
shortage: शॉर्टेज शार्टेज
लग: lag
मिलाकर: milakar milaakar मिलाके milake
साधा: सोपं सोपे सोप्पं aasan आसान
bill: बिल bil
transfer: ट्रांसफर ट्रान्सफर
चुका: चुकी chuka chuki
देंगे: dega denge degi देगा देगी dege
चले: chale chala chali चला चली
होने: hone
go: goes going
owe: owing
pay: pays paying
जरूरत: jarurat jaroorat zarurat zaroorat
कटने: katne काटने kaatne
भरने: भरना bharna bharne
पास: paas
तरफ: taraf
खुद: khud
कहीं: kahin kahi
घर: ghar
अलग: alag
हिसाब: hisaab hisab
पर: पे pe par
लिए: liye लिये
लोग: log
हर: har
बाद: baad
बन: ban
बिल्कुल: बिलकुल bilkul
बीच: beech bich
छोडने: chhodne chodne छोडने
अब: ab
फिर: phir fir
जोडने: jodne जोडना jodna
जुडेंगे: जुडेगा जुडेगी जुडते जुडता judenge judega
निकल: nikal
निकलेगी: निकलेगा निकलेंगे niklega niklegi
करेगा: करेगी करेंगे karega karegi karenge
डालने: डालना dalna daalne dalne
लगाने: लगाना lagana lagane lagaane
मिलाने: मिलाना milana milane
रह: reh rah
रहे: rahe raha rahi रहा रही
रहेंगे: rahega rahegi rahenge रहेगा रहेगी rahege
पहुंचेंगे: pahunchenge pahunchega पहुंचेगा पहुंचते पहुंचता pahunchte
काटेंगे: kaatenge katenga काटेगा
मैंने: maine
कटेंगे: कटते कटता कटती katta katti katte katega kategi katenge कटेगा कटेगी katege
काट: kaat
लेंगे: लेगी legi लेते lete leti leta लेती लेता lenge lega लेगा lege
पैसे: paisa paise पैसा money रकम
पूरे: सारा सारी सारे saara saari saare pura poora puri poori poore पूरा पूरी पुरी पुरा
पहले: अपफ्रंट pehle pahle pehale phle
हाथ: haath hath
आ: aa
अभी: abhi
भी: bhi
जो: jo
करके: karke kar
मुझे: mujhe mujhko मुझको
मुझ: mujh
ऊपर: upar oopar
early: जल्दी jaldi
छोडा: छोडी छोडे chhoda choda chhodi
था: थे थी tha
तक: tak
मेरे: mere mera meri मेरा मेरी
हम: hum
करने: karne karna करना
घटाने: ghatane ghataane घटने
घटाकर: ghatakar ghataakar
फर्क: fark farq farak फरक अंतर antar
लाने: लाना lana lane laane
जुटाने: जुटाना jutana jutane
इंतजाम: intezaam intazaam intzaam intejaam
होकर: होके hoke hokar
चाहिए: chahiye chahie चाहिये chaiye chahye chaahiye
काफी: kaafi kafi पर्याप्त
दोनों: dono donon दोनो
हुए: hue huye hua hui हुआ हुई हुईं huin
जितने: jitne jitna jitni जितना जितनी
उनका: उसके uske unka unki unke उनकी उनके उसका उसकी uska uski
ज्यादा: zyada jyada jada
वो: ये यह yeh wo woh voh वह
अपनी: apni apne अपने apna अपना
जेब: jeb pocket
होते: होता होती hota hoti hote
`;

/** The same, but these are English words too, so they count only in a text that is Hindi. */
const SAME_WORD_IN_HINDI = `
में: me
तो: to
मैं: main mai
पूरे: pure
है: h
`;

/** Words that change nothing. Never add a word that could deny, limit, multiply or choose. */
const FILLERS =
  "meaning basically obviously simply um umm uh uhh hmm hm right oh ok okay well please like actually exactly only just about around approximately roughly nearly the a an ah hey " +
  "rs re inr rupee rupees rupess rupes ₹ bucks रुपये रुपए रुपया रुपयों रुपय रुपैया रूपये रूपए रूपया रु रू rupaye rupay rupaya rupaiya rupiya rupya rupye rupaiye rupe " +
  "रे सीधा सीधे seedha seedhe जी अरे अच्छा बस सिर्फ केवल ही करीब लगभग देखिए देखो ji arre achha acha accha bas sirf keval kareeb karib lagbhag dekhiye dekho";
const FILLERS_IN_HINDI = "hi are";
/** People. "Sir, 1,000" speaks to them, but "brother pays 1,000" is about them, so ./text decides. */
const PEOPLE = "boss beta dear buddy bro friend बेटा बेटी दोस्त साहब बाळा sir madam maam brother bhai bhaiya yaar uncle aunty didi bhaisahab अंकल आंटी दीदी भाईसाहब सर मैडम भाई भैया यार भई";
/** Removed only as a whole. */

function lookup(rows: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of clean(rows).trim().split("\n")) {
    const [to, from] = row.split(": ") as [string, string];
    for (const word of from.split(" ")) map.set(word, to);
  }
  return map;
}

const everywhere = lookup(SAME_WORD);
const inHindi = lookup(SAME_WORD_IN_HINDI);
const fillers = new Set(clean(FILLERS).split(" "));
const people = new Set(clean(PEOPLE).split(" "));
const fillersInHindi = new Set(FILLERS_IN_HINDI.split(" "));

export const PERSON = "@person";

/** The canonical word, or null for a filler. */
export function canonical(word: string, isHindi: boolean): string | null {
  if (fillers.has(word) || (isHindi && fillersInHindi.has(word))) return null;
  if (people.has(word)) return PERSON;
  return (isHindi ? inHindi.get(word) : undefined) ?? everywhere.get(word) ?? word;
}

const PHRASES = [
  "i think", "let me think", "मेरे ख्याल से", "मेरे खयाल से", "mere khayal se", "mere khyal se", "मेरे हिसाब से", "मुझे लगता है", "according to me",
  "बोलूं तो", "कहूं तो", "bolu to", "bolun to", "kahun to", "in my opinion", "in my view", "i believe", "you know", "i feel", "i would say", "as per me", "i mean look", "that means",
];
/** Phrases that change nothing, in the canonical words. Never "I guess" or "maybe": a guess is asked again. */
export const FILLER_PHRASES = [
  ...new Set(PHRASES.flatMap((phrase) => [false, true].map((isHindi) => clean(phrase).split(" ").map((word) => canonical(word, isHindi) ?? "").filter(Boolean).join(" ")))),
];
