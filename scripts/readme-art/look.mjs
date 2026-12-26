// The site's colours, for a light and a dark GitHub. Yellow is only for marked words, and blue only for things to press or say.
export const INK = "#15171c";
export const SOFT = "#5a5f6b";
export const PEN = "#2238c7";
export const MARKER = "#ffe03d";
export const LOCKED = "#e3e4e9";
export const THEMES = {
  light: { desk: "#f1f2f4", text: INK, quiet: SOFT, edge: "#dcdee3", rule: "#d5d8de" },
  dark: { desk: "#1c1f29", text: "#ffffff", quiet: "#b4b9c6", edge: "#1c1f29", rule: "#3a3f4d" },
};

/** One finished picture. `title` is what a screen reader says when the file is opened by itself. */
export const picture = ({ w, h, title, style = "", defs, body }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${title}</title>${style && `<style>${style}</style>`}<defs>${defs}</defs>${body}</svg>\n`;
