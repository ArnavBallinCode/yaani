// How many calls a paper takes depends on what it says: one comparison can need ten or eighty. The day's cap has to hold for the most,
// but counting the most each time would close the page for everybody after a few visitors.
import { spendOnSummaries } from "./limits";
import type { Sarvam } from "./sarvam";
import { ServiceError, type Deps } from "./service";

/** The same client, and how many calls went through it. */
function counted(sarvam: Sarvam): { sarvam: Sarvam; calls: () => number } {
  let calls = 0;
  const counting = new Proxy(sarvam, {
    get(target, name) {
      const member: unknown = Reflect.get(target, name);
      if (typeof member !== "function") return member;
      return (...given: unknown[]): unknown => {
        calls++;
        return Reflect.apply(member, target, given);
      };
    },
  });
  return { sarvam: counting, calls: () => calls };
}

/** Holds the most calls that a job could make, so that several at once cannot pass the cap together, and then gives back the rest. */
export async function withinSummaries<T>({ db, sarvam, now }: Deps, most: number, job: (sarvam: Sarvam) => Promise<T>): Promise<T> {
  const day = now();
  const giveBack = (calls: number) => (calls > 0 ? spendOnSummaries(db, -calls, day) : null);
  if (!(await spendOnSummaries(db, most, day))) {
    await giveBack(most);
    throw new ServiceError("summary_paused", 503);
  }
  const client = counted(sarvam);
  try {
    return await job(client.sarvam);
  } finally {
    await giveBack(most - client.calls());
  }
}
