import { expect, test, vi } from "vitest";
import { agentFor, createAgents, type AgentSpec } from "@/lib/agents";
import { memoryStore } from "@/lib/store";

const SPEC: AgentSpec = { name: "yaani-test", instructions: "Say hello.", settings: { version: 1, model: "sarvam-105b" } };

interface Sent { readonly method: string; readonly path: string; readonly body: Record<string, unknown> | null; readonly headers: Record<string, string> }
/** Answers like Sarvam's server. `turns` are the states a reply goes through while we wait. */
function server({ turns = ["completed"], output = { hello: "world" } as unknown, fail = {} as Record<string, number> } = {}) {
  const sent: Sent[] = [];
  let made = 0;
  const send = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    const method = init.method ?? "GET";
    sent.push({ method, path, body: typeof init.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : null, headers: init.headers as Record<string, string> });
    const broken = fail[`${method} ${path}`];
    if (broken) return new Response("{}", { status: broken });
    const reply = path === "/v2/agents" ? { id: `agent-${++made}` } : path.endsWith("/versions") ? { version: 1 } : path === "/v1/conversations" ? { id: "talk-1" }
      : path === "/v1/responses" ? { responseId: "turn-1" } : path.endsWith("/status") ? { status: turns.length > 1 ? turns.shift() : turns[0] } : { structuredOutput: output };
    return Response.json(reply);
  }) as unknown as typeof fetch;
  return { sent, agents: createAgents({ key: "k", fetch: send, wait: async () => {} }), steps: () => sent.map(({ method, path }) => `${method} ${path}`) };
}

test("an agent is made, saved as a version and put live", async () => {
  const { agents, sent, steps } = server();
  expect(await agents.make(SPEC)).toBe("agent-1");
  expect(steps()).toEqual(["POST /v2/agents", "POST /v2/agents/agent-1/versions", "POST /v2/agents/agent-1/deploy"]);
  expect(sent[0]!.body).toEqual(SPEC);
  // Managed Agents takes the key as a bearer token, unlike Sarvam's other APIs.
  expect(sent[0]!.headers).toMatchObject({ authorization: "Bearer k", "x-panja-origin": "managed_agents" });
});

test("a question gets a session of its own, which is deleted once the answer is read", async () => {
  const { agents, sent, steps } = server({ turns: ["in_progress", "in_progress", "completed"] });
  expect(await agents.ask("agent-1", "Hi")).toEqual({ hello: "world" });
  expect(steps()).toEqual([
    "POST /v1/conversations", "POST /v1/responses",
    ...Array.from({ length: 3 }, () => "GET /v1/conversations/talk-1/responses/turn-1/status"),
    "GET /v1/conversations/talk-1/responses/turn-1", "DELETE /v1/conversations/talk-1",
  ]);
  expect(sent[1]!.body).toMatchObject({ id: "talk-1", stream: false, message: { role: "user", parts: [{ type: "text", text: "Hi" }] } });
});

test.each(["failed", "stopped", "requires_action"])("a reply that ends as %s is a failure, and the session still goes", async (status) => {
  const { agents, steps } = server({ turns: [status] });
  await expect(agents.ask("agent-1", "Hi")).rejects.toMatchObject({ code: "failed" });
  expect(steps().at(-1)).toBe("DELETE /v1/conversations/talk-1");
});

test("an answer that never comes is given up on", async () => {
  const { agents } = server({ turns: ["in_progress"] });
  await expect(agents.ask("agent-1", "Hi")).rejects.toMatchObject({ code: "timeout" });
});

test("no answer is a failure, never an empty one", async () => {
  await expect(server({ output: null }).agents.ask("agent-1", "Hi")).rejects.toMatchObject({ code: "failed" });
});

test("an answer still counts when its session can't be deleted", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await server({ fail: { "DELETE /v1/conversations/talk-1": 500 } }).agents.ask("agent-1", "Hi")).toEqual({ hello: "world" });
  expect(logged).toHaveBeenCalledWith("An agent's conversation was not deleted.", expect.any(String));
  logged.mockRestore();
});

test.each([[401, "wrong_key"], [402, "no_credits"], [429, "busy"], [500, "failed"]] as const)("status %i means %s", async (status, code) => {
  await expect(server({ fail: { "POST /v1/conversations": status } }).agents.ask("agent-1", "Hi")).rejects.toMatchObject({ code });
});

test("no key fails without a call", async () => {
  await expect(createAgents({}).ask("agent-1", "Hi")).rejects.toMatchObject({ code: "no_key" });
});

test("an agent is made once and used again, until what we wrote for it changes", async () => {
  const db = memoryStore();
  const { agents, steps } = server();
  expect(await agentFor(db, agents, SPEC)).toBe("agent-1");
  expect(await agentFor(db, agents, SPEC)).toBe("agent-1");
  expect(steps().filter((step) => step === "POST /v2/agents")).toHaveLength(1);
  expect(await agentFor(db, agents, { ...SPEC, instructions: "Say goodbye." })).toBe("agent-2");
});
