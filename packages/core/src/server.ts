// Server only: truths, grading and counting. Never import this from browser code.
export { commonScripts, gymFixture, loanFixture, resultHeadline, serverFixtures } from "./fixtures/server";
export { loanIn, type CheckLines } from "./fixtures/loan-more";
export {
  askMeaning, DEFAULT_PRISM_THRESHOLD, grade, isNotFollowed, PRISM_LABELS, readAsking, readGuess,
  type GradeInput, type GradeResult, type Meant, type MeaningAsked, type PrismLabel, type PrismResult, type Rule,
} from "./grade";
export { countVerdict, NEW_POINT, type PointCount } from "./counters";
export {
  buildClause, buildDoc, CLAUSE_EVENTS, CLAUSE_KINDS, CLAUSE_SLOTS, ClauseError, figuresIn, linesOf, MAX_CLAUSES, mismatchIn, tidyTerms,
  type CheckDoc, type Clause, type ClauseEvent, type ClauseKind, type DocInput, type Figure, type FigureUnit, type FoundFigure, type Period,
} from "./build";
export { loanCost } from "./loan";
