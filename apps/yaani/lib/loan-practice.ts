import type { SummaryLang } from "./summary-view";

export interface PracticeLoan {
  received: number;
  instalment: number;
  months: number;
}

const en = {
  title: "Optional practice with your numbers",
  course: (fee: string, received: string) => `Suppose a course costs ${fee}. If you use all ${received} that reached your bank, how much more will you need?`,
  budget: (count: number, emi: string, bill: string) => `You need to cover ${count} monthly payment${count === 1 ? "" : "s"} of ${emi} and one repair bill of ${bill}. How much do you need altogether?`,
  subtract: "Take the money that reached your bank away from the course fee.",
  add: "Count each instalment, then add the repair bill once.",
  check: "Check my answer",
  hint: "Type one amount in rupees using digits.",
  unclear: "I couldn’t read that amount. Try again with digits only.",
  right: "That’s right.",
  retry: "Try with different numbers",
  next: "Next question",
  help: "Need help? Ask someone at your lender to walk you through the amount credited and the repayment schedule.",
};

export const practiceText: Record<SummaryLang, typeof en> = {
  en,
  hi: {
    title: "चाहें तो अपने आँकड़ों से अभ्यास करें",
    course: (fee, received) => `मान लीजिए कोर्स की फ़ीस ${fee} है। खाते में आए पूरे ${received} देने पर भी और कितने पैसे चाहिए होंगे?`,
    budget: (count, emi, bill) => `आपको ${emi} की ${count} ${count === 1 ? "किस्त" : "किस्तें"} और ${bill} का एक मरम्मत का बिल भरना है। कुल कितने पैसे चाहिए?`,
    subtract: "कोर्स की फ़ीस में से खाते में आए पैसे घटाइए।",
    add: "बताई गई किस्तें जोड़िए, फिर मरम्मत का बिल एक बार जोड़िए।",
    check: "जवाब जाँचिए",
    hint: "रुपयों की एक ही रकम अंकों में लिखिए।",
    unclear: "रकम समझ नहीं आई। सिर्फ़ अंकों में फिर लिखिए।",
    right: "सही जवाब।",
    retry: "दूसरी रकम के साथ फिर कोशिश करें",
    next: "अगला सवाल",
    help: "मदद चाहिए? लोन देने वाली संस्था के किसी कर्मचारी से खाते में आई रकम और किस्तों का हिसाब समझाने को कहें।",
  },
  mr: {
    title: "हवं असल्यास तुमच्या आकड्यांवरून सराव करा",
    course: (fee, received) => `समजा कोर्सची फी ${fee} आहे. खात्यात आलेले सगळे ${received} भरले तरी आणखी किती पैसे लागतील?`,
    budget: (count, emi, bill) => `तुम्हाला प्रत्येकी ${emi} याप्रमाणे ${count} मासिक ${count === 1 ? "हप्ता" : "हप्ते"} आणि दुरुस्तीचं ${bill} चं एक बिल भरायचं आहे. एकूण किती पैसे लागतील?`,
    subtract: "कोर्सच्या फीमधून खात्यात आलेली रक्कम वजा करा.",
    add: "दिलेल्या हप्त्यांची बेरीज करा आणि त्यात दुरुस्तीचं बिल एकदा जोडा.",
    check: "उत्तर तपासा",
    hint: "रुपयांची एकच रक्कम अंकांत लिहा.",
    unclear: "रक्कम समजली नाही. फक्त अंकांत पुन्हा लिहा.",
    right: "बरोबर.",
    retry: "वेगळ्या रकमेसह पुन्हा प्रयत्न करा",
    next: "पुढचा प्रश्न",
    help: "मदत हवी आहे? कर्ज देणाऱ्या संस्थेच्या कर्मचाऱ्याला खात्यात आलेली रक्कम आणि हप्त्यांचा हिशेब समजावून सांगायला सांगा.",
  },
};

const money = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0 });

export function practiceQuestion(loan: PracticeLoan, lang: SummaryLang, topic: "course" | "budget", retry: boolean) {
  const t = practiceText[lang];
  if (topic === "course") {
    const received = Math.round(loan.received * 100);
    const fee = (Math.floor(received / 100_000) + (retry ? 2 : 1)) * 100_000;
    const answer = fee - received;
    return {
      prompt: t.course(money(fee), money(received)),
      explanation: `${t.subtract} ${money(fee)} − ${money(received)} = ${money(answer)}`,
      answerPaise: answer,
    };
  }
  const count = Math.min(loan.months, 2);
  const emi = Math.round(loan.instalment * 100);
  const bill = retry ? 150_000 : 100_000;
  const answer = count * emi + bill;
  return {
    prompt: t.budget(count, money(emi), money(bill)),
    explanation: `${t.add} ${count} × ${money(emi)} + ${money(bill)} = ${money(answer)}`,
    answerPaise: answer,
  };
}

/** Consume the entire input. Never pick a number out of a question, percentage or correction. */
export function gradePractice(text: string, answerPaise: number) {
  if (text.length > 1000) return "unclear";
  const digits = text.trim().replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
  const match = /^(?:₹\s*)?(\d+|[1-9]\d?(?:,\d{2})*,\d{3}|[1-9]\d{0,2}(?:,\d{3})+)(?:\.(\d{1,2}))?$/.exec(digits);
  if (!match) return "unclear";
  const paise = Number(match[1]!.replaceAll(",", "") + (match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(paise)) return "unclear";
  return paise === answerPaise ? "correct" : "wrong";
}
