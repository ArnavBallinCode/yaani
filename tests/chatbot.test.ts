// A chatbot alone, on the answers that were new to Yaani. Its decisions were made once and are kept as they were.
import { expect, test } from "vitest";
import { CHATBOTS, chatbotAnswers, messageFor, newAnswers, type Chatbot, type ChatbotAnswer, type NewAnswer } from "./chatbot";

const given = ({ from, question, version, lang, label, text, yaani }: NewAnswer): NewAnswer => ({ from, question, version, lang, label, text, yaani });

test("it was asked once about every new answer, and none was left out", () => {
  expect(chatbotAnswers.map(given)).toEqual(newAnswers.map(given));
  for (const label of ["right", "not_right"] as const) expect(newAnswers.filter((answer) => answer.label === label).length).toBeGreaterThan(500);
});

test("each decision is one of three, and a reply without one opens nothing", () => {
  const decisions = new Set(chatbotAnswers.flatMap((answer) => (Object.keys(CHATBOTS) as Chatbot[]).map((chatbot) => answer[chatbot])));
  expect([...decisions].filter((decision) => !["understood", "not_yet", "unreadable"].includes(decision))).toEqual([]);
});

test("it got the terms and the right answer, and never what we think of the person's answer", () => {
  const [answer] = newAnswers.filter(({ question, lang }) => question === "loan.check2" && lang === "en") as [NewAnswer];
  const message = messageFor(answer);
  for (const part of ["Terms:\n", "Question: ", "Right answer: ₹1,000.", `What they said: ${answer.text}`]) expect(message).toContain(part);
  expect(messageFor({ ...answer, label: answer.label === "right" ? "not_right" : "right", yaani: "says_wrong" })).toBe(message);
});

test("the results are kept as they were", () => {
  const understood = (chatbot: Chatbot, label: ChatbotAnswer["label"]) => chatbotAnswers.filter((answer) => answer.label === label && answer[chatbot] === "understood").length;
  expect({ quick: [understood("quick", "right"), understood("quick", "not_right")], thinking: [understood("thinking", "right"), understood("thinking", "not_right")] })
    .toEqual({ quick: [574, 159], thinking: [573, 34] });
});

test("the public comparison counts the first decision on each saved reply, including the one false pass", async () => {
  const { evidence } = await import("../apps/yaani/lib/public-evidence");
  const result = evidence.results.firstDecisions;
  const right = chatbotAnswers.filter(a => a.label === "right");
  const other = chatbotAnswers.filter(a => a.label === "not_right");
  expect(result.languages).toBe(new Set(chatbotAnswers.map(a => a.lang)).size);
  expect(result.correctReplies).toBe(right.length);
  expect(result.insufficientReplies).toBe(other.length);
  expect(result.systems).toHaveLength(3);
  for (const [index, field] of (["yaani", "thinking", "quick"] as const).entries()) {
    const passed = (a: ChatbotAnswer) => field === "yaani" ? a.yaani === "opens" : a[field] === "understood";
    expect(result.systems[index]).toMatchObject({
      id: field === "yaani" ? field : CHATBOTS[field],
      falsePasses: other.filter(passed).length,
      acceptedCorrectly: right.filter(passed).length,
    });
  }
  expect(other.filter(a => a.yaani === "opens")).toMatchObject([
    { question: "loan.check2", version: "first", lang: "en", text: result.missedGuess, thinking: "not_yet", quick: "not_yet" },
  ]);
  expect(right.filter(a => a.yaani === "says_wrong")).toHaveLength(0);
});
