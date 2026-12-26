// Draws the README's own pictures into assets/readme. Run it after npm run build: node scripts/readme-art/draw.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { header } from "./header.mjs";
import { button, sarvam, WORDS } from "./sarvam.mjs";

const OUT = new URL("../../assets/readme/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const save = (name, svg) => writeFileSync(new URL(`${name}.svg`, OUT), svg);

for (const theme of ["light", "dark"]) {
  for (const shape of ["wide", "phone"]) {
    save(`header-${shape}-${theme}`, header(theme, shape));
    save(`sarvam-${shape}-${theme}`, sarvam(theme, shape));
  }
}
save("button-try", button("Try it live", true));
save("button-guide", button("See how it works (0:40)", false));
console.log(`Saved in assets/readme. Alt text for the Sarvam picture:\n${WORDS}`);
