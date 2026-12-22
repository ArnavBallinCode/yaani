import { clean } from "./clean";

// One spelling for each word an answer may use. Words that are not here stay as they are, so they match no statement.

/** `canonical: spellings`. Hindi in Latin letters maps to the same word as Devanagari. */
const SAME_WORD = `
yes: yeah yep yup yess haan han haa haanji हां हा हांजी जीहां sure absolutely definitely certainly surely
no: nope nah
नहीं: नही नहि nahi nahin nahee nai nhi
because: becoz becos becuz bcoz bcz coz cuz cause since क्योंकि kyunki kyonki kyuki kyoki
so: therefore hence then thus इसलिए इसलिये isliye toh
लेकिन: but मगर lekin magar though however
यानी: यानि yaani yani
less: lesser
get: gets getting
receive: receives received
come: comes coming
reach: reaches
cut: cuts cutting
deduct: deducts deducting
take: takes
need: needs
fee: fees फीस फिस fis phees
charge: charges चार्ज चार्जेस चार्जेज
extra: एक्स्ट्रा अतिरिक्त
total: टोटल कुल kul
processing: प्रोसेसिंग
penalty: fine पेनल्टी जुर्माना jurmana penalties
bank: बैंक
account: खाते खाता अकाउंट khate khata acount
loan: लोन
course: कोर्स
instalments: instalment installment installments emi emis kist kisht kisten kiston kistein kishten kishton किस्त किस्तें किस्तों किश्त किश्तें किश्तों ईएमआई
months: month mahina mahine mahino mahinon महीना महीने महीनों महिने
times: time baar बार दफा
miss: missed misses missing मिस skip skipped छूटी छूटीं चूकी चूकीं chhooti chhuti chooki
half: आधा आधी आधे aadha aadhi aadhe adha adhi
each: apiece
कम: kam कमी
और: aur
का: ka ki ke की के
में: mein
से: se
है: hai hain हैं
होंगे: hoga hogi honge होगा होगी
पडेंगे: padega padegi padenge parega parenge pdega पडेगा पडेगी
पड: pad
जाएंगे: jayega jaega jaayega jayegi jaegi jaayegi jayenge jaenge jaayenge जाएगा जाएगी जायेगा जायेगी जायेंगे
आएंगे: aayega aaega ayega aega aayegi ayegi aayenge aaenge ayenge aenge आएगा आएगी आयेगा आयेगी आयेंगे
मिलेंगे: milega milegi milenge मिलेगा मिलेगी
लगेंगे: lagega lagegi lagenge लगेगा लगेगी
देने: dena dene deni देना देनी
भरेगी: bharegi bharega bharenge भरेगा भरेंगे
भर: bhar
पाएगी: payegi payega paegi paayegi पाएगा पाएंगे पायेगी पायेगा
हो: ho
कट: kat
कटेंगे: katega kategi katenge कटेगा कटेगी
काट: kaat
लेंगे: lenge lega लेगा
लेते: lete leti leta लेती लेता
जाते: jata jati jate jaata jaati जाता जाती
पैसे: paisa paise पैसा money रकम
पूरे: pura poora puri poori poore पूरा पूरी पुरी पुरा
पहले: pehle pahle pehale phle
हाथ: haath hath
आ: aa
अभी: abhi
भी: bhi
जो: jo
करके: karke kar
मुझे: mujhe mujhko मुझको
चाहिए: chahiye chahie चाहिये
काफी: kaafi kafi पर्याप्त
दोनों: dono donon दोनो
बाकी: baki baaki
बचे: bache bacha bachi बचा बची
हुए: hue huye hua hui हुआ हुई
जितने: jitne jitna jitni जितना जितनी
उनका: unka unki unke उनकी उनके उसका उसकी uska uski
ज्यादा: zyada jyada jada
वो: wo woh voh वह
अपनी: apni apne अपने
जेब: jeb pocket
होते: होता होती hota hoti hote
`;

/** The same, but these are English words too, so they count only in a text that is Hindi. */
const SAME_WORD_IN_HINDI = `
में: me
तो: to
पूरे: pure
`;

/** Words that change nothing. Never add a word that could deny, limit, multiply or choose. */
const FILLERS =
  "um umm uh uhh hmm hm right brother oh ok okay well sir madam maam please like actually only just about around approximately roughly nearly the a an ah hey " +
  "rs re inr rupee rupees rupess rupes ₹ bucks रुपये रुपए रुपया रुपयों रुपय रुपैया रूपये रूपए रूपया रु रू rupaye rupay rupaya rupaiya rupiya rupya rupye rupaiye rupe " +
  "जी सर मैडम भाई अरे अच्छा बस सिर्फ केवल ही करीब लगभग मतलब देखिए देखो ji bhai yaar arre achha acha accha bas sirf keval kareeb karib lagbhag matlab dekhiye dekho यार";
const FILLERS_IN_HINDI = "hi are";
/** Removed only as a whole. */
export const FILLER_PHRASES = ["i think", "i guess", "let me think", "मेरे ख्याल से", "मेरे खयाल से", "mere khayal se", "mere khyal se", "i mean look", "that means"].map(clean);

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
const fillersInHindi = new Set(FILLERS_IN_HINDI.split(" "));

/** The canonical word, or null for a filler. */
export function canonical(word: string, isHindi: boolean): string | null {
  if (fillers.has(word) || (isHindi && fillersInHindi.has(word))) return null;
  return (isHindi ? inHindi.get(word) : undefined) ?? everywhere.get(word) ?? word;
}
