import { describe, expect, test } from "vitest";
import { countVerdict, NEW_POINT } from "./counters";
import type { Verdict } from "./types";

const after = (...verdicts: Verdict[]) => verdicts.reduce(countVerdict, NEW_POINT);

describe("counting one point", () => {
  test("wrong and dont_know share a counter, and the second ends the point", () => {
    expect(after("wrong")).toMatchObject({ misses: 1, status: "open" });
    expect(after("wrong", "dont_know").status).toBe("needs_help");
    expect(after("dont_know", "dont_know").status).toBe("needs_help");
  });
  test("a miss on a follow-up counts to the same point", () => {
    expect(after("follow_up", "wrong", "follow_up", "wrong")).toMatchObject({ misses: 2, status: "needs_help" });
  });
  test("soft verdicts offer help at three and end at six", () => {
    expect(after("unclear", "ack_only")).toMatchObject({ offerHelp: false, status: "open" });
    expect(after("unclear", "ack_only", "unclear")).toMatchObject({ offerHelp: true, status: "open" });
    expect(after("unclear", "unclear", "unclear", "unclear", "unclear").status).toBe("open");
    expect(after("unclear", "ack_only", "unclear", "unclear", "ack_only", "unclear").status).toBe("needs_help");
  });
  test("questions cost nothing, however many there are", () => {
    expect(after(...Array<Verdict>(10).fill("question"))).toEqual(NEW_POINT);
    expect(after("wrong", "question", "correct").status).toBe("passed");
  });
  test("the two counters stay apart", () => {
    expect(after("wrong", "unclear", "unclear")).toMatchObject({ misses: 1, soft: 2, status: "open" });
  });
  test("correct passes the point, and an ended point stays ended", () => {
    expect(after("wrong", "unclear", "correct").status).toBe("passed");
    expect(after("wrong", "wrong", "correct").status).toBe("needs_help");
    expect(after("correct", "wrong", "wrong").status).toBe("passed");
  });
});
