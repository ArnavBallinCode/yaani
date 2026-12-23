/** Calls the portal's API. An error's message is ready to show. */
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const init: RequestInit = { method };
  if (body instanceof Blob) init.body = body;
  else if (body !== undefined) Object.assign(init, { headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const response = await fetch(`/api/portal${path}`, init).catch(() => null);
  if (!response) throw new Error("We couldn't reach Yaani. Check your connection and try again.");
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; detail?: string };
  if (response.ok) return data;
  throw new Error(data.detail ?? MESSAGES[data.error ?? ""] ?? "Something went wrong. Please try again.");
}

const MESSAGES: Record<string, string> = {
  not_allowed: "That portal key doesn't work. Check that you copied all of it.",
  not_found: "This document isn't here any more.",
  too_many: "Too many tries from this connection. Please wait a while.",
  summary_paused: "Suggestions have reached today's limit. You can still add clauses yourself.",
  summary_unavailable: "Yaani couldn't suggest clauses just now. Try again, or add them yourself.",
};

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");
