// Sarvam Managed Agents, the agents behind Cowork, run from our own code. We write each agent here, and it's made in our
// Sarvam account the first time it's needed.
import { randomUUID } from "node:crypto";
import { SarvamError } from "./sarvam";
import type { Store } from "./store";
import { hash } from "./tokens";

const BASE = "https://chat.sarvamclaw.sarvam.ai";
const WAIT_MS = 1_000;
/** Each try takes over a second, a person is waiting, and our own server stops at a minute. */
const TRIES = 34;

export interface AgentSpec {
  readonly name: string;
  readonly instructions: string;
  /** Sarvam's own names for the settings, such as `output_schema`. */
  readonly settings: Readonly<Record<string, unknown>>;
}

export interface Agents {
  /** Makes the agent, puts it live and gives its number. */
  make(spec: AgentSpec): Promise<string>;
  /** One question in a session of its own. The answer fits the agent's schema. The session is deleted afterwards. */
  ask(agent: string, message: string): Promise<unknown>;
}

interface Options {
  readonly key?: string | undefined;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly wait?: (ms: number) => Promise<unknown>;
}

const PROBLEMS: Readonly<Record<number, SarvamError["code"]>> = { 401: "wrong_key", 402: "no_credits", 403: "wrong_key", 429: "busy" };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function createAgents({ key, fetch: send = fetch, timeoutMs = 9_000, wait = sleep }: Options): Agents {
  async function call(method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<Record<string, unknown>> {
    if (!key) throw new SarvamError("no_key");
    let response: Response;
    try {
      response = await send(BASE + path, {
        method, signal: AbortSignal.timeout(timeoutMs),
        headers: { authorization: `Bearer ${key}`, "x-panja-origin": "managed_agents", ...(body === undefined ? {} : { "content-type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (error) {
      throw new SarvamError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "failed");
    }
    // Nothing is sent twice: a message that got through but answered badly would be paid for again.
    if (!response.ok) throw new SarvamError(PROBLEMS[response.status] ?? "failed", response.status);
    return ((await response.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  }
  const idIn = (value: unknown): string => {
    if (typeof value !== "string" || !value) throw new SarvamError("failed");
    return encodeURIComponent(value);
  };

  return {
    async make(spec) {
      const id = idIn((await call("POST", "/v2/agents", spec)).id);
      await call("POST", `/v2/agents/${id}/versions`, { note: "Made by Yaani's code" });
      await call("POST", `/v2/agents/${id}/deploy`, {});
      return id;
    },
    async ask(agent, message) {
      const session = idIn((await call("POST", "/v1/conversations", { agentId: agent })).id);
      try {
        const sent = { id: session, stream: false, message: { id: randomUUID(), role: "user", parts: [{ type: "text", text: message }] } };
        const turn = `/v1/conversations/${session}/responses/${idIn((await call("POST", "/v1/responses", sent)).responseId)}`;
        for (let tries = 0; tries < TRIES; tries++) {
          await wait(WAIT_MS);
          const { status } = await call("GET", `${turn}/status`);
          if (status === "in_progress") continue;
          if (status !== "completed") throw new SarvamError("failed");
          const { structuredOutput } = await call("GET", turn);
          if (typeof structuredOutput !== "object" || structuredOutput === null) throw new SarvamError("failed");
          return structuredOutput;
        }
        throw new SarvamError("timeout");
      } finally {
        // Our privacy page says that this is deleted, so a failure must be seen. The answers are still good.
        await call("DELETE", `/v1/conversations/${session}`).catch((error: Error) => console.error("An agent's conversation was not deleted.", error.message));
      }
    },
  };
}

/** The agent's number. It's made once, and again only when what we wrote for it changes. */
export async function agentFor(db: Store, agents: Agents, spec: AgentSpec): Promise<string> {
  const path = `agents/${spec.name}/${hash(JSON.stringify(spec)).slice(0, 24)}`;
  const known = await db.get<string>(path);
  if (known) return known.value;
  const id = await agents.make(spec);
  await db.put(path, id, null);
  return id;
}
