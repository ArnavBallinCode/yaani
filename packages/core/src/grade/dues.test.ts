import { describe, expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const step = loanFixture.steps.find(s => s.id === "check2")!;
type Language = "en" | "hi" | "mr";
const check = (lang: Language, reply: string, version: "first" | "retry" = "first") =>
  grade({ question: step[version], original: reply, version, lang, isFollowUp: false }).verdict;

describe("instalments still due and the extra charge", () => {
  const claims = [
    ["en", "We still owe the two payments and another thousand in penalties.", "first"],
    ["en", "Besides both EMIs, we have to clear a penalty of 1000.", "first"],
    ["en", "1500 extra for us.", "retry"],
    ["hi", "दोनों किस्तों के पैसे अलग हैं, उनके ऊपर से 1000 रुपये जुर्माना भी देना पड़ेगा।", "first"],
    ["hi", "दो किस्तें तो भरनी ही हैं। देर करने के मुझे 1000 रुपये अलग से भरने हैं।", "first"],
    ["mr", "तीन हप्ते तर भरायचेच आहेत. त्यावर आणखी 1500 रुपये द्यावे लागतील.", "retry"],
    ["mr", "दोन हप्त्यांच्या रकमेशिवाय मला १००० रुपये दंड भरावा लागेल.", "first"],
  ] as const;
  test.each(claims)("the penalty and count must both match (%s, %s)", (lang, reply, version) => {
    expect(check(lang, reply, version)).toBe("correct");
    expect(check(lang, reply, version === "first" ? "retry" : "first")).not.toBe("correct");
  });

  const uncertain = [
    ["en", "I still owe both instalments and 1000."],
    ["en", "I will still owe both instalments, 1000 in total."],
    ["en", "Two instalments must be paid. 1000."],
    ["en", "I still owe my instalments. 1000 in total."],
    ["en", "I still owe three payments and another 1000 as late fees."],
    ["en", "Apart from two instalments I won't have to clear a late fee of 1000."],
    ["en", "Besides both EMIs, someone else pays a penalty of 1000."],
    ["hi", "दो किस्तें तो भरनी ही हैं, कुल एक हजार।"],
    ["hi", "दो किस्तें देने हैं, कुल एक हजार।"],
    ["hi", "दो किस्तें भरने हैं, कुल एक हजार।"],
    ["hi", "दो किस्तों का कुल 1000 है।"],
    ["hi", "दो किस्तों का कुल 1000 है। जुर्माना नहीं।"],
    ["hi", "तीनों किस्तों के पैसे अलग हैं, उनके ऊपर से 1000 रुपये जुर्माना भी देना पड़ेगा।"],
    ["hi", "दो किस्तें तो भरनी ही हैं, उनके ऊपर से एक हजार जुर्माना नहीं देना पड़ेगा।"],
    ["mr", "दोन हप्ते तर भरायचेच आहेत. एकूण 1000 रुपये."],
    ["mr", "दोन हप्ते द्यायचे आहेत, 1000."],
    ["mr", "दोन हप्ते भरायचे आहेत. एकूण 1000 रुपये."],
    ["mr", "तीन हप्ते तर भरायचेच आहेत, त्यावर आणखी एक हजार रुपये द्यावे लागतील."],
    ["mr", "दोन हप्त्यांच्या रकमेशिवाय मला १००० रुपये दंड भरावा लागणार नाही."],
    ["mr", "दोन हप्त्यांच्या रकमेसह मला 1000 रुपये दंड भरावा लागेल."],
  ] as const;
  test.each(uncertain)("the total might include the instalments or contradict the charge (%s, %s)", (lang, reply) => {
    expect(check(lang, reply)).not.toBe("correct");
  });
});
