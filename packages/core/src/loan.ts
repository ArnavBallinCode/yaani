// What a loan paid back in equal monthly instalments really costs. Safe for the browser: plain sums, and no answer to a check.

export interface Loan {
  /** The amount on the paper, in rupees. */
  readonly borrowed: number;
  /** What reached the person's bank. */
  readonly received: number;
  readonly instalment: number;
  readonly months: number;
  /** The yearly rate they were told, in percent. */
  readonly told?: number | undefined;
  /** Fees shown in the Key Facts Statement. */
  readonly listed?: number | undefined;
}

export interface LoanCost {
  /** All the instalments together. */
  readonly paid: number;
  /** What they pay beyond the money that reached them. */
  readonly cost: number;
  /** Cut before the money arrived. */
  readonly cut: number;
  /** Cut, but not in the Key Facts Statement. Null if they did not say what it shows. */
  readonly unlisted: number | null;
  /** The yearly rate on the money that arrived, counting every charge, in percent with one decimal. */
  readonly rate: number;
  /** With the rate they were told, worked out on what is still owed. Null if they were told none. */
  readonly fair: { readonly instalment: number; readonly extra: number; readonly isFlat: boolean } | null;
}

export type LoanProblem = "received_more" | "pays_too_little" | "out_of_range";

// Round only binary floating-point noise. A fraction of a paise fails the round trip.
const paise = (value: number) => Math.round(value * 100);
const amount = (value: number) => value >= 0 && value <= 1e9 && paise(value) / 100 === value;

/** The value today of `months` payments of one rupee, at a monthly rate. */
const worth = (rate: number, months: number) => (rate === 0 ? months : (1 - (1 + rate) ** -months) / rate);

export function loanCost({ borrowed, received, instalment, months, told, listed }: Loan): LoanCost | LoanProblem {
  if (![borrowed, received, instalment].every((value) => value > 0 && amount(value)) || !Number.isInteger(months) || months < 1 || months > 480) return "out_of_range";
  if ((told !== undefined && !(told >= 0 && told <= 500)) || (listed !== undefined && !amount(listed))) return "out_of_range";
  if (received > borrowed) return "received_more";
  // Even at the upper bounds, 480 payments fit safely in integer paise.
  const receivedPaise = paise(received);
  const paidPaise = paise(instalment) * months;
  if (paidPaise < receivedPaise) return "pays_too_little";

  // The higher the rate, the less the instalments are worth today, so halving the range always closes in on it.
  let [low, high] = [0, 10];
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    if (instalment * worth(middle, months) > received) low = middle;
    else high = middle;
  }
  const cutPaise = paise(borrowed) - receivedPaise;
  const fairly = told === undefined ? null : borrowed / worth(told / 1200, months);
  // Flat: interest on the whole loan for the whole time, even after part of it is paid back.
  const flat = told === undefined ? 0 : borrowed / months + (borrowed * told) / 1200;
  return {
    paid: paidPaise / 100,
    cost: (paidPaise - receivedPaise) / 100,
    cut: cutPaise / 100,
    unlisted: listed === undefined ? null : Math.max(0, cutPaise - paise(listed)) / 100,
    rate: Math.round(low * 12_000) / 10,
    fair: fairly === null ? null : {
      instalment: Math.round(fairly),
      extra: Math.max(0, Math.round((instalment - fairly) * months)),
      // For one or two instalments the two ways hardly differ, so nothing can be told from them.
      isFlat: months > 2 && told! > 0 && Math.abs(instalment - flat) <= Math.max(1, flat * 0.003) && instalment - fairly > fairly * 0.005,
    },
  };
}
