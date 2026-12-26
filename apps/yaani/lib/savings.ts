export type Entry = { kind: "comparison" | "charge" | "refund" | "deadline"; paise: number; date: string };
export const key = "yaani-savings-v1";
export function valid(e: Entry) {
  if (
    !e ||
    !["comparison", "charge", "refund", "deadline"].includes(e.kind) ||
    !Number.isSafeInteger(e.paise) ||
    e.paise < 0 ||
    e.paise > 48_000_000_000_000
  )
    return false;
  if (
    typeof e.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
    !Number.isFinite(Date.parse(e.date)) ||
    new Date(e.date).toISOString().slice(0, 10) !== e.date
  )
    return false;
  return e.kind === "deadline" ? e.paise === 0 : e.kind === "comparison" || e.paise > 0;
}
export function records(): Entry[] {
  const data = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(data) || !data.every(valid)) throw Error();
  return data;
}
export function append(entry: Entry) {
  const list = records();
  if (!valid(entry) || list.length >= 150) throw Error();
  if (list.some((item) => item.kind === entry.kind && item.date === entry.date && item.paise === entry.paise))
    return false;
  localStorage.setItem(key, JSON.stringify([...list, entry]));
  return true;
}
export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function totals(list: Entry[]) {
  const sum = (kind: Entry["kind"]) => list.filter((e) => e.kind === kind).reduce((s, e) => s + e.paise, 0) / 100;
  return {
    offers: list.filter((e) => e.kind === "comparison").length * 2,
    potential: sum("comparison"),
    charges: sum("charge"),
    refunds: sum("refund"),
  };
}
export function payLater(price: number, upfront: number, fees: number, emi: number, count: number) {
  if (
    ![price, upfront, fees, emi].every((n) => n >= 0 && n <= 1e9 && Math.round(n * 100) / 100 === n) ||
    price === 0 ||
    emi === 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 480
  )
    return null;
  const paid = Math.round(upfront * 100) + Math.round(fees * 100) + count * Math.round(emi * 100);
  return { paid: paid / 100, difference: (paid - Math.round(price * 100)) / 100 };
}
