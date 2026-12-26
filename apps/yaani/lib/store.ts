import { getStore } from "@netlify/blobs";

export interface Entry<T> {
  readonly value: T;
  readonly version: string;
}

/** `put` writes only if the stored version is the one given, or if nothing is stored when it is null. */
export interface Store {
  get<T>(key: string): Promise<Entry<T> | null>;
  put(key: string, value: unknown, version: string | null): Promise<boolean>;
  delete(key: string): Promise<void>;
}

export function memoryStore(): Store {
  const entries = new Map<string, { json: string; version: number }>();
  let next = 0;
  return {
    async get<T>(key: string) {
      const entry = entries.get(key);
      return entry ? { value: JSON.parse(entry.json) as T, version: String(entry.version) } : null;
    },
    async put(key, value, version) {
      const entry = entries.get(key);
      if ((entry ? String(entry.version) : null) !== version) return false;
      entries.set(key, { json: JSON.stringify(value), version: ++next });
      return true;
    },
    async delete(key) {
      entries.delete(key);
    },
  };
}

/**
 * The Blobs client cancels the body of a failed reply and waits for that. Next.js keeps a second copy of every
 * `fetch` reply open, so the wait never ends, and looking up a missing key hangs. A failed reply gets no body here.
 */
export const fetchForBlobs: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (response.ok || response.status === 304) return response;
  return new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers });
};

function netlifyStore(): Store {
  const blobs = () => getStore({ name: "yaani", consistency: "strong", fetch: fetchForBlobs });
  return {
    async get<T>(key: string) {
      const entry = await blobs().getWithMetadata(key, { type: "json" });
      if (!entry) return null;
      if (!entry.etag) throw new Error("The store returned no version");
      return { value: entry.data as T, version: entry.etag };
    },
    async put(key, value, version) {
      const { modified } = await blobs().setJSON(key, value, version === null ? { onlyIfNew: true } : { onlyIfMatch: version });
      return modified;
    },
    async delete(key) {
      await blobs().delete(key);
    },
  };
}

// Next.js loads routes separately, so the local store has to live on the process.
const shared = globalThis as { yaaniStore?: Store };
export const store = (): Store => (shared.yaaniStore ??= process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT ? netlifyStore() : memoryStore());

/** Changes a stored value, or `first` when nothing is stored yet. False means that others kept changing it. */
export async function update<T>(db: Store, key: string, first: T, next: (value: T) => T): Promise<boolean> {
  for (let i = 0; i < 5; i++) {
    const entry = await db.get<T>(key);
    if (await db.put(key, next(entry?.value ?? first), entry?.version ?? null)) return true;
  }
  return false;
}

/** Adds to a counter. Under heavy contention it gives up and returns the last count it saw. */
export async function increment(db: Store, key: string, by = 1): Promise<number> {
  let seen = 0;
  for (let i = 0; i < 4; i++) {
    const entry = await db.get<number>(key);
    seen = (entry?.value ?? 0) + by;
    if (await db.put(key, seen, entry?.version ?? null)) break;
  }
  return seen;
}
