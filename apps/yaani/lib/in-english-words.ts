// What the reader of the newer languages has to know about each of them. All of it is a draft until a fluent speaker checks it.
import type { MoreCheckLang } from "@yaani/core";

/** What a prompt calls each language. */
export const LANGUAGE: Readonly<Record<MoreCheckLang, string>> = {
  bn: "Bengali", gu: "Gujarati", kn: "Kannada", ml: "Malayalam", od: "Odia", pa: "Punjabi", ta: "Tamil", te: "Telugu",
};

/** The few words that decide an answer about money. */
export interface MoneyWords {
  readonly short: string;
  readonly enough: string;
  readonly notEnough: string;
  readonly cut: string;
  readonly pay: string;
  readonly left: string;
  readonly discount: string;
}

export const MONEY_WORDS: Readonly<Record<MoreCheckLang, MoneyWords>> = {
  bn: { short: "কম পড়বে, কম হবে, ঘাটতি", cut: "কেটে নেবে, কাটা যাবে", pay: "দিতে হবে, লাগবে", left: "বেঁচে যাবে, থেকে যাবে", discount: "ছাড়", enough: "হয়ে যাবে, কুলিয়ে যাবে", notEnough: "হবে না, কুলোবে না" },
  gu: { short: "ઓછા પડશે, ઘટશે, ખૂટશે", cut: "કપાશે, કાપી લેશે", pay: "આપવા પડશે, ભરવા પડશે, લાગશે", left: "વધશે, બચશે", discount: "છૂટ", enough: "થઈ જશે, પૂરતા છે", notEnough: "નહીં થાય, પૂરતા નથી" },
  kn: { short: "ಕಡಿಮೆ ಬೀಳುತ್ತೆ, ಕಮ್ಮಿ ಆಗುತ್ತೆ", cut: "ಕಡಿತ ಆಗುತ್ತೆ, ಹಿಡಿದುಕೊಳ್ತಾರೆ", pay: "ಕಟ್ಟಬೇಕು, ಕೊಡಬೇಕು, ಆಗುತ್ತೆ", left: "ಉಳಿಯುತ್ತೆ", discount: "ರಿಯಾಯಿತಿ", enough: "ಸಾಕು, ಸಾಕಾಗುತ್ತೆ", notEnough: "ಸಾಕಾಗಲ್ಲ" },
  ml: { short: "കുറവ് വരും, കുറയും", cut: "പിടിക്കും, കുറയ്ക്കും", pay: "കൊടുക്കണം, അടയ്ക്കണം, ആകും", left: "ബാക്കി വരും, മിച്ചം വരും", discount: "കിഴിവ്, ഇളവ്", enough: "മതി, തികയും", notEnough: "തികയില്ല, പോരാ" },
  od: { short: "କମ୍ ପଡ଼ିବ, କମ୍ ହେବ", cut: "କଟିବ, କାଟିନେବେ", pay: "ଦେବାକୁ ପଡ଼ିବ, ଲାଗିବ", left: "ବଳିବ, ବଞ୍ଚିବ", discount: "ରିହାତି, ଛାଡ଼", enough: "ହୋଇଯିବ, ଅଣ୍ଟିଯିବ", notEnough: "ହେବ ନାହିଁ, ଅଣ୍ଟିବ ନାହିଁ" },
  pa: { short: "ਘੱਟ ਪੈਣਗੇ, ਘੱਟ ਹੋਣਗੇ", cut: "ਕੱਟੇ ਜਾਣਗੇ, ਕੱਟ ਲੈਣਗੇ", pay: "ਦੇਣੇ ਪੈਣਗੇ, ਲੱਗਣਗੇ", left: "ਬਚ ਜਾਣਗੇ", discount: "ਛੋਟ", enough: "ਹੋ ਜਾਵੇਗਾ, ਪੂਰੇ ਪੈ ਜਾਣਗੇ", notEnough: "ਨਹੀਂ ਹੋਵੇਗਾ, ਪੂਰੇ ਨਹੀਂ ਪੈਣਗੇ" },
  ta: { short: "குறையும், குறைவா இருக்கும், பத்தாது", cut: "பிடிப்பாங்க, கழிப்பாங்க", pay: "கட்டணும், கொடுக்கணும், ஆகும்", left: "மிச்சமாகும், மீதி இருக்கும்", discount: "தள்ளுபடி", enough: "போதும், பத்தும்", notEnough: "போதாது, பத்தாது" },
  te: { short: "తక్కువ పడతాయి, తగ్గుతాయి", cut: "కోసేస్తారు, కట్ అవుతాయి", pay: "కట్టాలి, ఇవ్వాలి, అవుతుంది", left: "మిగులుతాయి", discount: "తగ్గింపు, డిస్కౌంట్", enough: "సరిపోతుంది", notEnough: "సరిపోదు, చాలదు" },
};

/** Spoken after an amount. */
export const RUPEES: Readonly<Record<MoreCheckLang, string>> = {
  bn: "টাকা|টাকার|রুপি", gu: "રૂપિયા|રૂપિયો", kn: "ರೂಪಾಯಿ|ರೂಪಾಯಿಗಳು|ರೂ", ml: "രൂപ|രൂപയാണ്", od: "ଟଙ୍କା", pa: "ਰੁਪਏ|ਰੁਪਈਏ|ਰੁਪਿਆ", ta: "ரூபாய்|ரூபா", te: "రూపాయలు|రూపాయల|రూ",
};

/** After a number: "75 হাজার" is 75,000. Some languages have another form when hundreds follow. */
export const THOUSAND: Readonly<Record<MoreCheckLang, string>> = {
  bn: "হাজার", gu: "હજાર", kn: "ಸಾವಿರದ|ಸಾವಿರ", ml: "ആയിരം|ആയിരത്തി", od: "ହଜାର", pa: "ਹਜ਼ਾਰ|ਹਜਾਰ", ta: "ஆயிரம்|ஆயிரத்து|ஆயிரத்தி", te: "వేలు|వేల",
};

/** "A thousand" and "five hundred", the only amounts that code reads in words, because people often write them out. */
export interface RoundWords {
  readonly one: string;
  readonly thousand: string;
  readonly fiveHundred: string;
  /** What can stand right before one of them, besides the words in `PLAIN`. Never a number, or "two thousand" would be read as 1,000. */
  readonly before: string;
}

export const ROUND: Readonly<Record<MoreCheckLang, RoundWords>> = {
  bn: { one: "এক", thousand: "হাজার", fiveHundred: "পাঁচশো|পাঁচশ|পাঁচ শো|পাঁচ শত", before: "মোট|মিলিয়ে|মিলে|কিস্তিতে|কিস্তির|জন্য|জন্যে|করলে|হলে|দিলে|দুবার|দুইবার|তাই|মানে|অর্থাৎ" },
  gu: { one: "એક", thousand: "હજાર", fiveHundred: "પાંચસો|પાંચ સો", before: "કુલ|મળીને|હપ્તે|હપ્તાના|હપ્તામાં|માટે|વાર|તો|એટલે" },
  kn: { one: "ಒಂದು", thousand: "ಸಾವಿರ", fiveHundred: "ಐನೂರು|ಐದು ನೂರು|ಐದುನೂರು", before: "ಒಟ್ಟು|ಒಟ್ಟಿಗೆ|ಸೇರಿ|ಕಂತುಗಳಿಗೆ|ಕಂತಿಗೆ|ತಪ್ಪಿಗೆ|ತಪ್ಪಿದರೆ|ಬಾರಿ|ಅಂದರೆ|ಅಂದ್ರೆ" },
  ml: { one: "ഒരു", thousand: "ആയിരം", fiveHundred: "അഞ്ഞൂറ്|അഞ്ഞൂറു", before: "ആകെ|മൊത്തം|ചേർത്ത്|ഗഡുക്കൾക്ക്|ഗഡുവിനും|ഗഡുവിന്|തവണ|മുടങ്ങിയാൽ|വൈകിയാൽ|അപ്പോൾ|അതായത്" },
  od: { one: "ଏକ", thousand: "ହଜାର|ହଜାରେ", fiveHundred: "ପାଞ୍ଚଶହ|ପାଞ୍ଚ ଶହ|ପାଞ୍ଚଶ", before: "ମୋଟ|ମିଶି|ମିଶାଇ|ପାଇଁ|କିସ୍ତିକୁ|କିସ୍ତିରେ|ଥର|ହେଲେ|କଲେ|ଗଡ଼ିଲେ|ତେଣୁ|ମାନେ|ଅର୍ଥାତ୍" },
  pa: { one: "ਇੱਕ|ਇਕ", thousand: "ਹਜ਼ਾਰ|ਹਜਾਰ", fiveHundred: "ਪੰਜ ਸੌ", before: "ਕੁੱਲ|ਕੇ|ਦਾ|ਦੇ|ਦੀ|ਲਈ|ਵਾਰ|ਤਾਂ|ਤੇ|ਮਤਲਬ|ਯਾਨੀ" },
  ta: { one: "ஒரு", thousand: "ஆயிரம்", fiveHundred: "ஐநூறு|ஐந்நூறு", before: "மொத்தம்|மொத்தமா|மொத்தமாக|சேர்த்து|தவணைக்கு|தவணைக்கும்|தவணைகளுக்கு|ரெண்டுக்கும்|இரண்டுக்கும்|ஒவ்வொன்றுக்கும்|ஒவ்வொன்னுக்கும்|தடவை|கட்டலன்னா|தவறினால்|அதாவது|அதனால்" },
  te: { one: "ఒక", thousand: "వెయ్యి|వేయి", fiveHundred: "ఐదు వందలు|ఐదు వందల|ఐదువందలు|ఐదొందలు", before: "మొత్తం|కలిపి|వాయిదాలకు|వాయిదాలకి|వాయిదాకు|వాయిదాకి|సార్లు|అయితే|ఆలస్యమైతే|తప్పితే|అంటే|కాబట్టి" },
};

/**
 * The words of the plainest answers, which code reads without a model. An amount and "short", or an amount with "extra", "charge"
 * and "must be paid" in that order, or "only" with an amount that comes. `no` and `me` can come first. Nothing else can be there.
 */
export interface PlainWords {
  readonly no: string;
  readonly me: string;
  readonly short: string;
  readonly extra: string;
  readonly charge: string;
  readonly pay: string;
  readonly only: string;
  readonly come: string;
}

export const PLAIN: Readonly<Record<MoreCheckLang, PlainWords>> = {
  bn: {
    no: "না", me: "আমাকে|আমার", short: "কম|কম পড়বে|কম হবে|কম পড়ে যাবে|ঘাটতি হবে",
    extra: "বাড়তি|অতিরিক্ত|বেশি|এক্সট্রা", charge: "চার্জ|জরিমানা", pay: "লাগবে|দিতে হবে", only: "শুধু|শুধুমাত্র|মাত্র|কেবল", come: "আসবে|পাব|পাবো",
  },
  gu: {
    no: "ના|નહીં", me: "મારે|મને", short: "ઓછા|ઓછા પડશે|ઓછા થશે|ઘટશે|ખૂટશે",
    extra: "વધારાના|વધારે|વધુ", charge: "ચાર્જ|દંડ", pay: "લાગશે|આપવા પડશે|ભરવા પડશે|આપવો પડશે|ભરવો પડશે", only: "જ|ફક્ત|માત્ર", come: "આવશે|મળશે",
  },
  kn: {
    no: "ಇಲ್ಲ", me: "ನಾನು|ನನಗೆ", short: "ಕಡಿಮೆ|ಕಮ್ಮಿ|ಕಡಿಮೆ ಬೀಳುತ್ತೆ|ಕಡಿಮೆ ಬೀಳುತ್ತದೆ|ಕಡಿಮೆ ಆಗುತ್ತೆ|ಕಡಿಮೆ ಆಗುತ್ತದೆ|ಕಡಿಮೆಯಾಗುತ್ತೆ|ಕಡಿಮೆಯಾಗುತ್ತದೆ|ಕಮ್ಮಿ ಬೀಳುತ್ತೆ|ಕಮ್ಮಿ ಆಗುತ್ತೆ",
    extra: "ಹೆಚ್ಚುವರಿ|ಹೆಚ್ಚುವರಿಯಾಗಿ|ಹೆಚ್ಚು|ಜಾಸ್ತಿ", charge: "ದಂಡ|ಶುಲ್ಕ|ಚಾರ್ಜ್", pay: "ಕಟ್ಟಬೇಕು|ಕೊಡಬೇಕು", only: "ಮಾತ್ರ", come: "ಬರುತ್ತೆ|ಬರುತ್ತದೆ|ಸಿಗುತ್ತೆ|ಸಿಗುತ್ತದೆ",
  },
  ml: {
    no: "ഇല്ല", me: "ഞാൻ|എനിക്ക്", short: "കുറവ്|കുറവാണ്|കുറവ് വരും|കുറയും|കുറവുണ്ടാകും",
    extra: "കൂടുതൽ|കൂടുതലായി|അധികം|അധികമായി", charge: "ചാർജ്|പിഴ", pay: "കൊടുക്കണം|അടയ്ക്കണം", only: "മാത്രമേ|മാത്രം", come: "വരും|വരൂ|കിട്ടും|കിട്ടൂ",
  },
  od: {
    no: "ନା", me: "ମୋତେ|ମୋର", short: "କମ୍|କମ|କମ୍ ପଡ଼ିବ|କମ ପଡ଼ିବ|କମ୍ ହେବ|କମ ହେବ",
    extra: "ଅଧିକ|ଅଧିକା|ଅତିରିକ୍ତ", charge: "ଚାର୍ଜ|ଜରିମାନା", pay: "ଲାଗିବ|ଦେବାକୁ ପଡ଼ିବ|ଦେବାକୁ ହେବ", only: "ହିଁ|କେବଳ|ମାତ୍ର", come: "ଆସିବ|ମିଳିବ",
  },
  pa: {
    no: "ਨਹੀਂ|ਨਾ", me: "ਮੈਨੂੰ|ਮੇਰੇ", short: "ਘੱਟ|ਘੱਟ ਪੈਣਗੇ|ਘੱਟ ਹੋਣਗੇ|ਘੱਟ ਰਹਿਣਗੇ|ਘੱਟ ਪੈ ਜਾਣਗੇ",
    extra: "ਵਾਧੂ|ਹੋਰ|ਵੱਧ", charge: "ਚਾਰਜ|ਜੁਰਮਾਨਾ", pay: "ਲੱਗਣਗੇ|ਲੱਗੇਗਾ|ਦੇਣੇ ਪੈਣਗੇ|ਦੇਣਾ ਪਵੇਗਾ", only: "ਹੀ|ਸਿਰਫ਼|ਸਿਰਫ", come: "ਆਉਣਗੇ|ਮਿਲਣਗੇ",
  },
  ta: {
    no: "இல்லை|இல்ல", me: "நான்|எனக்கு", short: "குறைவு|குறையும்|குறைவா இருக்கும்|குறைவாக இருக்கும்|குறைவா வரும்|குறைவாக வரும்|கம்மியா இருக்கும்",
    extra: "கூடுதல்|கூடுதலா|கூடுதலாக|கூடுதலாகக்|அதிகமா|அதிகமாக|அதிகமாகக்|எக்ஸ்ட்ரா", charge: "அபராதம்|சார்ஜ்", pay: "கட்டணும்|கட்ட வேண்டும்|கொடுக்கணும்",
    only: "தான்|மட்டும்|மட்டுமே|மட்டும்தான்|மட்டும் தான்", come: "வரும்|கிடைக்கும்",
  },
  te: {
    no: "లేదు|కాదు", me: "నేను|నాకు", short: "తక్కువ|తక్కువ పడతాయి|తక్కువ పడుతుంది|తక్కువ అవుతాయి|తక్కువ అవుతుంది",
    extra: "అదనం|అదనంగా|ఎక్కువ|ఎక్కువగా", charge: "జరిమానా|ఛార్జ్|ఛార్జీ|ఫైన్", pay: "కట్టాలి|ఇవ్వాలి|చెల్లించాలి", only: "మాత్రమే", come: "వస్తాయి|వస్తుంది",
  },
};

const LETTER = "[\\p{L}\\p{M}]";
const START = `(?<!${LETTER})`;
const END = `(?!${LETTER})`;
const whole = (words: string) => `${START}(?:${words})${END}`;
const ending = (endings: string, except = "") => `${START}${except && `(?!(?:${except})${END})`}${LETTER}*(?:${endings})${END}`;

/**
 * Every "no", "not" and "without". It is better to count a word too many: then the person is only asked again.
 * The second list of words only look like one, such as "ఐదు" (five), "ତିନି" (three) and "விலை" (price).
 */
const NO: Readonly<Record<MoreCheckLang, string>> = {
  bn: `${whole("না|নয়|নেই|নাই|নি|নহে|নন|ছাড়া")}|${START}${LETTER}+(?:বেনা|বনা|ছেনা|চ্ছেনা|য়না|য়নি|েনি|িনি|লনা|লামনা|তেনা|বোনা)${END}`,
  gu: whole("ના|નહીં|નહિ|નહી|નહિં|નઈ|નથી|ન|નહોતા|નહોતી|નહોતું|વગર"),
  kn: ending("ಲ್ಲ|ಲ್ಲವ|ಲ್ಲಪ್ಪ|ಬೇಡ|ಬೇಡಿ|ಲಾರದು|ಲಾರೆ|ಸಾಲದು|ಆಗದು|ಾಗದು|ಬಾರದು|ಕೂಡದು|ಬೀಳದು|ಲ್ಲದೆ|ಲ್ಲದೇ", "ಎಲ್ಲ"),
  ml: ending("ല്ല|ല്ലാ|ല്ലേ|ണ്ട|ണ്ടാ|പോരാ|പോര|ാതെ", "നല്ല|എല്ലാ"),
  od: `${whole("ନା|ନାହିଁ|ନାହି|ନାଇଁ|ନାଁ|ନୁହେଁ|ନୁହେ|ନ|ନାହାନ୍ତି|ବିନା")}|${ending("ିନି|ବନି|ବିନି|ବନାହିଁ|ନାହିଁ|ହନି|ଏନି", "ତିନି")}`,
  pa: whole("ਨਹੀਂ|ਨਹੀ|ਨਹੀਓਂ|ਨਾ|ਨਈਂ|ਨਈ|ਨੀਂ|ਨਾਂਹ|ਬਿਨਾਂ|ਬਿਨਾ"),
  ta: ending("ில்லை|ில்ல|ில்லே|ில்லீங்க|இல்லை|இல்ல|இல்லே|இல்லீங்க|அல்ல|ாது|ாதே|ாதுங்க|மாட்டேன்|மாட்டாங்க|மாட்டார்கள்|மாட்டோம்|மாட்டார்|வேண்டாம்|வேணாம்|ாமல்|ாம|லை|வரல|தரல|லன்னா|லைன்னா|லேன்னா", "விலை|வேலை|நிலை|தலை|கவலை|காலை|மாலை|நாம"),
  te: ending("లేదు|లేదండి|కాదు|కాదండి|లేవు|లేను|లేము|లేం|లేమండి|లేరు|వద్దు|వద్దండి|(?<![్ం])దు|(?<![్ం])వు|లేకుండా|కాకుండా", "ఐదు|అయిదు|నగదు|రసీదు|గడువు|చదువు|అరువు|సెలవు|బరువు"),
};
const ENGLISH_NO = "\\b(?:no|not|never|none|nothing|cannot|without)\\b|n't\\b";
const everyNo = Object.fromEntries(Object.entries({ ...NO, en: "" }).map(([lang, own]) => [lang, new RegExp(own ? `${own}|${ENGLISH_NO}` : ENGLISH_NO, "giu")])) as Record<MoreCheckLang | "en", RegExp>;

export const countNo = (said: string, lang: MoreCheckLang | "en"): number => (said.normalize("NFC").match(everyNo[lang]) ?? []).length;
