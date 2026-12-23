// The extension cannot load modules into a page, so it carries its own copy of the pen as a plain script.
// Run after changing apps/yaani/embed/pen.js: node scripts/extension-pen.mjs
import { readFileSync, writeFileSync } from "node:fs";

export const plainPen = (source) =>
  `// Made from apps/yaani/embed/pen.js by scripts/extension-pen.mjs. Change that file, not this one.\nglobalThis.yaaniPen ??= (() => {\n${source.replace(/^export /gm, "")}return { createPen };\n})();\n`;

if (process.argv[1] === import.meta.filename) writeFileSync("apps/extension/pen.js", plainPen(readFileSync("apps/yaani/embed/pen.js", "utf8")));
