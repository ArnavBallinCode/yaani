/** The pen and its paper body as one module, so a website loads the character with one request. */
export const asOneModule = (paper: string, pen: string): string => paper + pen.replace(/^import .*$/m, "");
