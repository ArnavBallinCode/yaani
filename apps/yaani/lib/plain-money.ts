// Amounts as people in India write and hear them. Only the way a figure is written changes, never the figure.
const valueOf = (number: string) => Number(number.replaceAll(",", ""));

/** "₹ 500,000.00" on a policy is ₹5,00,000 to the person who reads it. */
export const asInIndia = (text: string): string =>
  text.replace(/₹\s+(?=\d)/g, "₹").replace(/(?<![\d,.])\d{1,3}(?:,\d{3})+(?:\.\d{2})?(?![\d,]|\.\d)/g, (number) => {
    const value = valueOf(number);
    return value.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2 });
  });

/** Smaller figures could be days or years. */
const SURELY_MONEY = 1_000;
/** A figure that the paper marks as rupees gets its sign back if an explanation left it out. */
export function withRupees(text: string, source: string): string {
  const marked = new Set([...source.matchAll(/(?:₹|\bRs\.?|\bINR)\s*(\d[\d,]*(?:\.\d+)?)/gi)].map((match) => valueOf(match[1]!)).filter((value) => value >= SURELY_MONEY));
  return text.replace(/(?<![\d,.]|(?:₹|\bRs\.?|\bINR)\s*)\d[\d,]*(?:\.\d+)?(?!\d|\s*(?:%|rupee|rs\b|रुप|रूप|रु\.?(?=\s|$)))/giu, (number) => (marked.has(valueOf(number)) ? `₹${number}` : number));
}
