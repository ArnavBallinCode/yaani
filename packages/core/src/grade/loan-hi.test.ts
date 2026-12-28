import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const [fee, late] = loanFixture.steps.filter((step) => step.kind === "check");

function verdict(check: "fee" | "late", original: string, version: "first" | "retry" = "first") {
  const step = check === "fee" ? fee! : late!;
  return grade({ question: step[version], version, lang: "hi", original, isFollowUp: false }).verdict;
}

test.each([
  "काम नहीं चलेगा। 3600 कम पड़ेंगे। उतना चार्ज कंपनी काट लेगी।",
  "इस लोन से मैं पूरी फीस नहीं भर पाऊंगा। कटौती के बाद मेरे हाथ में 76400 बचेंगे।",
  "मंजूर 80000 हुए पर उसमें से 3600 का प्रोसेसिंग चार्ज निकल जाएगा।",
  "फीस काटकर कंपनी 76400 देगी और स्कूल को 80000 भरने होंगे।",
  "3600 की फीस पहले लगेगी और वापस नहीं मिलेगी। उतने पैसे हमें जुटाने होंगे।",
  "3600 प्रोसेसिंग चार्ज में पहले कटते हैं।",
  "हमें इस कोर्स की पूरी फीस के लिए 80000 चाहिए और लोन में से खाते में 76400 आएंगे।",
])("understands the deduction and its effect on the course fee in %s", (text) => {
  expect(verdict("fee", text)).toBe("correct");
});

test.each([
  "शायद कटौती के बाद हाथ में 76400 बचेंगे।",
  "कटौती के बाद हाथ में 76400 बचेंगे क्या?",
  "कटौती के बाद हाथ में 3600 बचेंगे।",
  "मंजूर 3600 हुए पर उसमें से 80000 का प्रोसेसिंग चार्ज निकल जाएगा।",
  "फीस काटकर कंपनी 76400 देगी और कॉलेज को 3600 देने हैं।",
  "3600 की फीस पहले लगेगी और वापस मिलेगी।",
  "कटौती के बाद हाथ में 76400 बचेंगे। उतनी फीस बैंक रख लेगा।",
  "कटौती के बाद हाथ में 76400 बचेंगे। उतने पैसे हमें जुटाने होंगे।",
  "ये कवर करेगा। 3600 का प्रोसेसिंग चार्ज अपफ्रंट कटेगा।",
  "3600 का चार्ज पहले लगेगा, नहीं।",
  "3600 कोर्स की फीस में पहले कटते हैं।",
  "76400 प्रोसेसिंग फीस में पहले कट जाएंगे।",
  "कोर्स के लिए 3600 चाहिए और लोन में से हाथ में 76400 मिलेंगे।",
  "कोर्स के लिए 80000 चाहिए और लोन में से हाथ में 3600 मिलेंगे।",
])("declines a question, guess or conflicting fee claim in %s", (text) => {
  expect(verdict("fee", text)).not.toBe("correct");
});

test("the processing fee stays fixed while the course fee and shortfall change", () => {
  const reply = (need: number, gap: number) =>
    `कॉलेज को ${need} देने हैं। 3600 का चार्ज शुरू में लगेगा। ${gap} कम पड़ेंगे।`;
  expect(verdict("fee", reply(78000, 1600), "retry")).toBe("correct");
  expect(verdict("fee", reply(80000, 1600), "retry")).not.toBe("correct");
  expect(verdict("fee", reply(78000, 3600), "retry")).not.toBe("correct");
  expect(verdict("fee", "1600 कम पड़ेंगे। उतनी फीस बैंक रख लेगा।", "retry")).not.toBe("correct");
});

test("a single opening ना answers the question, repeated or trailing denials do not", () => {
  const gap = "3600 कम पड़ेंगे";
  expect(verdict("fee", `ना जी, ${gap}`)).toBe("correct");
  for (const text of [`ना, ना, ${gap}`, `नहीं, ना, ${gap}`, `ना, नहीं, ${gap}`, `${gap}, ना`]) {
    expect(verdict("fee", text)).toBe("unclear");
  }
});

test.each([
  "अगर मैं दोनों किस्तें समय पर नहीं भर पाई, तो कुल 1000 का जुर्माना भरूँगी।",
  "दोनों का जुर्माना जोड़ें तो 1000 बनते हैं।",
  "हर छूटी हुई किस्त पर पाँच सौ, दोनों का हुआ एक हजार।",
  "दोनों ईएमआई मिस हो गईं, तो 1000 की पेनल्टी भरनी पड़ेगी।",
  "किस्त भी भरनी है, उसके अलावा एक हजार और जाएंगे मेरी जेब से।",
  "चार्ज की बात कर रहे हैं तो कुल 1000 हैं।",
  "लोन का बकाया है उसके ऊपर से 1000 देने होंगे।",
  "हमें दोनों को मिलाकर 1000 जुर्माना भरना पड़ेगा।",
  "हमारी किस्तों के अलावा 1000 देने होंगे।",
  "ईएमआई से अलग 1000 और भरने होंगे।",
  "Total 1000 pay karna hoga charges ke liye.",
  "Total 1000 rs extra dena hoga charges mein.",
  "1000 extra dena padega penalty ke taur par.",
])("understands the extra charge for two misses in %s", (text) => {
  expect(verdict("late", text)).toBe("correct");
  expect(verdict("late", text, "retry")).not.toBe("correct");
});

test("the extra instalment, per-miss fee and working must agree with the total", () => {
  const retry = (text: string) => verdict("late", text, "retry");
  expect(retry("तीनों का मिलाकर 1500 की पेनल्टी भरनी होगी।")).toBe("correct");
  expect(retry("दोनों का मिलाकर 1500 की पेनल्टी भरनी होगी।")).not.toBe("correct");
  expect(retry("किस्तों के अलावा 1500 और भरने होंगे।")).toBe("correct");
  expect(retry("अगर एक और किस्त छूटी तो 500 और जुड़ेंगे, कुल 1500।")).toBe("correct");
  expect(retry("अगर एक और किस्त छूटी तो 1000 और जुड़ेंगे, कुल 1500।")).not.toBe("correct");
  expect(retry("हर बार 500 का फाइन है, तीन बार में हो गए 1500।")).toBe("correct");
  expect(retry("हर बार 1500 का फाइन है, तीन बार में हो गए 1500।")).not.toBe("correct");
  const sum = (parts: string) => `तीन बार चूके तो ${parts} मिलाकर 1500 ऊपर से लगेंगे।`;
  expect(retry(sum("500 और 500 और 500"))).toBe("correct");
  expect(retry(sum("500 और 500"))).not.toBe("correct");
  expect(retry(sum("400 और 600 और 500"))).not.toBe("correct");
});

test.each([
  "दोनों का जुर्माना जोड़ें तो शायद 1000 बनते हैं।",
  "क्या दोनों का जुर्माना जोड़ें तो 1000 बनते हैं?",
  "मैं तीनों किस्तें समय पर नहीं भर पाई, तो 1000 का जुर्माना भरूँगी।",
  "मैं दोनों किस्तें समय पर भर पाई, तो 1000 का जुर्माना भरूँगी।",
  "भाई दोनों किस्तें समय पर नहीं भर पाया, तो 1000 का जुर्माना भरूँगी।",
  "हर छूटी हुई किस्त पर 1000 का फाइन है।",
  "1000 का फटका लगेगा, पर बाद में माफ हो जाएगा।",
  "चार्ज की बात कर रहे हैं तो कुल 1000 हैं, नहीं 500।",
  "तीनों का मिलाकर 1000 जुर्माना भरना पड़ेगा।",
  "किस्तों को मिलाकर 1000 देने होंगे।",
  "किस्त भरनी है। 1000 भरने होंगे।",
  "हर ईएमआई से अलग 1000 देने होंगे।",
  "Har charge ke liye 1000 dena hoga.",
  "1000 dena hoga ek charge ke liye.",
  "मुझे अपनी किस्तों के अलावा 1000 और नहीं भरने होंगे।",
])("does not infer a total from %s", (text) => {
  expect(verdict("late", text)).not.toBe("correct");
});

test("the school asks for the course price, the bank credits the remainder", () => {
  const pay = (price: number, gap: number) =>
    `कोर्स वाले ${price} मांग रहे हैं और ${gap} मुझे अपनी जेब से देने पड़ेंगे।`;
  expect(verdict("fee", pay(80000, 3600))).toBe("correct");
  expect(verdict("fee", pay(78000, 1600), "retry")).toBe("correct");
  expect(verdict("fee", pay(80000, 1600), "retry")).not.toBe("correct");
  expect(verdict("fee", pay(3600, 76400))).not.toBe("correct");
  expect(verdict("fee", "पहले पैसे काट लेंगे तो मेरे खाते में 76400 आएंगे।")).toBe("correct");
  expect(verdict("fee", "पहले पैसे काट लेंगे तो मेरे खाते में 3600 आएंगे।")).not.toBe("correct");
  expect(verdict("fee", "पहले पैसे नहीं काट लेंगे तो मेरे बैंक में 76400 आएंगे।")).not.toBe("correct");
});
