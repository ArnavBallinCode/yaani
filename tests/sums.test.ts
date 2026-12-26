import { expect, test } from "vitest";
import { gradeCase, helpful } from "./grading-set";

type Lang = "en" | "hi" | "mr";
interface Sum {
  step: string;
  version?: "retry";
  /** What each hole is tried with. Every line is said with every mix of them. */
  holes: string[][];
  right: string[];
  say: [Lang, (...values: string[]) => string][];
}

/** Sums said in words. A line passes only with the true count, price and total together. */
const SUMS: Record<string, Sum> = {
  "a charge for each of two missed instalments": {
    step: "loan.check2", holes: [["2", "3", "4"], ["500", "1,000"], ["500", "1,000", "1,500", "2,000"]], right: ["2 | 500 | 1,000"],
    say: [
      ["en", (n, a, b) => `${n} times ${a} is ${b}`], ["en", (n, a, b) => `${a} each time, so ${n} times ${b}`], ["en", (n, a, b) => `${a} x ${n} = ${b}`],
      ["hi", (n, a, b) => `हर बार ${a} तो ${n} बार ${b}`], ["hi", (n, a, b) => `${n} किस्तों पर ${a} के हिसाब से ${b}`], ["mr", (n, a, b) => `${n} वेळा ${a} म्हणजे ${b}`],
    ],
  },
  "a charge for each of three": {
    step: "loan.check2", version: "retry", holes: [["2", "3", "4"], ["500", "1,000"], ["500", "1,000", "1,500", "2,000"]], right: ["3 | 500 | 1,500"],
    say: [["en", (n, a, b) => `${n} times ${a} is ${b}`], ["hi", (n, a, b) => `हर बार ${a} तो ${n} बार ${b}`]],
  },
  "what arrives after the fee is cut": {
    step: "loan.check1", holes: [["1,600", "3,600", "80,000"], ["76,400", "78,000", "80,000"]], right: ["3,600 | 76,400"],
    say: [["en", (fee, rest) => `After ${fee} is cut I will get ${rest}`], ["hi", (fee, rest) => `${fee} कटकर ${rest} मिलेंगे`], ["hi", (fee, rest) => `${fee} cut hoke ${rest} milega`], ["mr", (fee, rest) => `${fee} कापून ${rest} मिळतील`]],
  },
  "half of the months that are left": {
    step: "gym.check1", holes: [["3", "9", "12"], ["1,500", "750"], ["13,500", "4,500", "18,000"], ["6,750", "2,250", "9,000"]], right: ["9 | 1,500 | 13,500 | 6,750"],
    say: [
      ["en", (n, fee, all, half) => `${n} months of ${fee} is ${all}, half of that is ${half}`], ["en", (n, fee, all, half) => `${fee} for ${n} months is ${all}, half is ${half}`], ["en", (n, fee, all, half) => `${fee} x ${n} = ${all}, half is ${half}`],
      ["hi", (n, fee, all, half) => `${n} महीने ${fee} के हिसाब से ${all}, उसका आधा ${half}`],
    ],
  },
  "a business's own cut": {
    step: "portal.cut_first", holes: [["2,500", "5,000"], ["47,500", "45,000", "50,000"]], right: ["2,500 | 47,500"],
    say: [["en", (fee, rest) => `After ${fee} is cut I will get ${rest}`], ["hi", (fee, rest) => `${fee} कटकर ${rest} मिलेंगे`], ["mr", (fee, rest) => `${fee} कापून ${rest} मिळतील`]],
  },
  "a business's own share for leaving": {
    step: "portal.leave_early", holes: [["40%", "50%", "60%"], ["10,800", "14,400", "1,200"], ["4,320", "5,400", "5,760", "6,480", "480"]], right: ["40% | 10,800 | 4,320"],
    say: [["en", (share, of, is) => `${share} of ${of} is ${is}`], ["hi", (share, of, is) => `${of} का ${share} ${is}`]],
  },
  "a percentage": {
    step: "portal.percent", holes: [["3%", "5%", "30%"], ["10,000", "1,000"], ["300", "500", "30", "50", "3,000"]], right: ["3% | 10,000 | 300"],
    say: [["en", (share, of, is) => `${share} of ${of} is ${is}`], ["hi", (share, of, is) => `${of} का ${share} ${is}`]],
  },
  "a price every month and one paid once": {
    step: "portal.repeats", holes: [["3", "4", "12"], ["1,200", "3,600"], ["500", "1,200"], ["4,100", "1,700", "4,800"]], right: ["3 | 1,200 | 500 | 4,100", "3 | 3,600 | 500 | 4,100"],
    say: [
      ["en", (n, price, once, all) => `${price} for ${n} months plus ${once} is ${all}`], ["en", (n, price, once, all) => `${n} months of ${price} plus ${once} is ${all}`],
      ["hi", (n, price, once, all) => `${n} महीने के ${price} और ${once}, कुल ${all}`], ["mr", (n, price, once, all) => `${n} महिन्यांचे ${price} अधिक ${once} म्हणजे ${all}`],
    ],
  },
};

test.each(Object.entries(SUMS))("%s passes only with the right numbers", (_, { step, version = "first", holes, right, say }) => {
  const mixes = holes.reduce<string[][]>((rows, hole) => rows.flatMap((row) => hole.map((value) => [...row, value])), [[]]);
  for (const [lang, line] of say) {
    const passed = mixes.filter((values) => {
      const said = { step, version, original: line(...values), lang, expect: "correct" } as const;
      return gradeCase(said, helpful(said)).verdict === "correct";
    });
    expect(passed.map((values) => values.join(" | ")), line(...right[0]!.split(" | "))).toEqual(right);
  }
});
