// The extension cannot load modules into a page, so it carries its own copy of the pen as a plain script.
// Run after changing apps/yaani/embed/pen.js or paper.js: node scripts/extension-pen.mjs
import { readFileSync, writeFileSync } from "node:fs";

export const plainPen = (paper, pen) =>
  `// Made from apps/yaani/embed/paper.js and pen.js by scripts/extension-pen.mjs. Change those files, not this one.\nglobalThis.yaaniPen ??= (() => {\n${(paper + pen.replace(/^import .*$/m, "")).replace(/^export /gm, "")}return { createPen };\n})();\n`;

if (process.argv[1] === import.meta.filename) writeFileSync("apps/extension/pen.js", plainPen(...["paper", "pen"].map((name) => readFileSync(`apps/yaani/embed/${name}.js`, "utf8"))));
