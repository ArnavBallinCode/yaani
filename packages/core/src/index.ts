// Safe for the browser: nothing here holds a truth or grades an answer. The server uses "@yaani/core/server".
export { readAmounts, type Amount, type AmountLang } from "./amounts";
export type { Loan, LoanCost, LoanProblem } from "./loan";
export { publicDocs, publicLabels } from "./fixtures/public";
export { LANGS, MORE_CHECK_LANGS } from "./types";
export type * from "./types";
