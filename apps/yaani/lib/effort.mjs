/** Roughly how long a piece of text takes to say, in letters. "₹5,258" is "five thousand two hundred and fifty eight rupees", and "₹80,000" is much shorter. */
export const effort = (/** @type {string} */ text) =>
  [...text.matchAll(/₹?\d[\d,]*|\p{L}|\p{M}|./gsu)].reduce((sum, [c]) => {
    if (/\d/.test(c)) return sum + (c[0] === "₹" ? 10 : 4) + 7 * c.replace(/[₹0,]/g, "").length;
    return sum + (/\p{L}/u.test(c) ? 1 : /\p{M}/u.test(c) ? 0.6 : 0.3);
  }, 0);
