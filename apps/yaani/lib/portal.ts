// The developer portal: a business adds its terms, approves the questions built from them, and publishes a site key.
import { LANGS } from "@yaani/core";
import {
  buildClause, buildDoc, CLAUSE_EVENTS, CLAUSE_KINDS, CLAUSE_SLOTS, ClauseError, figuresIn, linesOf, MAX_CLAUSES, tidyTerms,
  type Clause, type ClauseEvent, type ClauseKind, type DocInput, type Figure,
} from "@yaani/core/server";
import { randomBytes } from "node:crypto";
import { docFor, docPath } from "./docs";
import { MAX_TERMS, type ClauseView, type LineView, type LiveResults, type Preview, type ProjectRow, type ProjectView } from "./portal-view";
import { dropResults, resultsFor } from "./results";
import { ServiceError, type Deps } from "./service";
import { siteKeyPath, type PortalSite } from "./sites";
import type { Entry, Store } from "./store";
import { hash, newId, newSecret, sameHash, termsHash } from "./tokens";

/** Something the business can fix. The message is shown as it is. */
export class PortalError extends ServiceError {
  constructor(readonly detail: string, status = 422) {
    super("bad_request", status);
  }
}

interface Owner {
  readonly keyHash: string;
  readonly projects: readonly string[];
  readonly createdAt: number;
}

interface Project {
  readonly id: string;
  readonly ownerId: string;
  readonly company: string;
  readonly origins: readonly string[];
  readonly terms: string;
  /** `approval` is a hash of the exact questions that were approved, so any change to them needs a new look. */
  readonly clauses: readonly { readonly clause: Clause; readonly approval: string | null }[];
  readonly siteKey: string | null;
  readonly live: { readonly docId: string; readonly docHash: string; readonly origins: readonly string[]; readonly publishedAt: number } | null;
}

const MAX_PROJECTS = 20;
const MAX_ORIGINS = 10;
const MAX_FIGURE_LINES = 400;
const PORTAL_KEY = /^yp_([\w-]{32})_([\w-]{32})$/;
const ownerPath = (id: string) => `owners/${id}`;
const projectPath = (id: string) => `projects/${id}`;

// ---- Signing in ----

/** There are no passwords or emails. The key is shown once, and only its hash is kept. */
export async function signUp({ db, now }: Deps): Promise<string> {
  const id = newId();
  const key = `yp_${id}_${newId()}`;
  const owner: Owner = { keyHash: hash(key), projects: [], createdAt: now() };
  if (!(await db.put(ownerPath(id), owner, null))) throw new Error("Owner clash");
  return key;
}

export async function ownerOf(db: Store, key: unknown): Promise<string> {
  const id = typeof key === "string" ? PORTAL_KEY.exec(key)?.[1] : undefined;
  const owner = id ? await db.get<Owner>(ownerPath(id)) : null;
  if (!id || !owner || !sameHash(key as string, owner.value.keyHash)) throw new ServiceError("not_allowed", 401);
  return id;
}

// ---- Projects ----

/** Changes a stored value, starting over if someone else changed it in between. */
async function change<T>(db: Store, path: string, update: (value: T) => T): Promise<T> {
  for (let i = 0; i < 5; i++) {
    const entry = await db.get<T>(path);
    if (!entry) throw new ServiceError("not_found", 404);
    const next = update(entry.value);
    if (await db.put(path, next, entry.version)) return next;
  }
  throw new ServiceError("server", 503);
}

export async function listProjects(db: Store, ownerId: string): Promise<ProjectRow[]> {
  const owner = await db.get<Owner>(ownerPath(ownerId));
  const found = await Promise.all((owner?.value.projects ?? []).map((id) => db.get<Project>(projectPath(id))));
  return found.flatMap((entry) => (entry ? [{ id: entry.value.id, company: entry.value.company, isLive: entry.value.live !== null }] : []));
}

async function load(db: Store, ownerId: string, id: string): Promise<Entry<Project>> {
  const entry = /^[\w-]{32}$/.test(id) ? await db.get<Project>(projectPath(id)) : null;
  if (!entry || entry.value.ownerId !== ownerId) throw new ServiceError("not_found", 404);
  return entry;
}

const readName = (value: unknown): string => {
  const name = typeof value === "string" ? value.normalize("NFC").replace(/\s+/g, " ").trim() : "";
  if (name.length < 2 || name.length > 80) throw new PortalError("Enter your company's name.");
  return name;
};

function readTerms(value: unknown): string {
  if (typeof value !== "string") throw new PortalError("Add your terms.");
  const terms = tidyTerms(value.slice(0, MAX_TERMS * 2));
  if (terms.length < 40) throw new PortalError("That's too short to be a set of terms.");
  if (terms.length > MAX_TERMS) throw new PortalError("These terms are too long. Add only the part about money, up to 150,000 characters.");
  if (!linesOf(terms).some((line) => figuresIn(line).length > 0)) throw new PortalError("Yaani can't find any amounts here. It needs figures written with ₹, Rs. or %.");
  return terms;
}

/** The exact address a browser reports for a page: "https://shop.example". */
export function readOrigin(value: unknown): string {
  const given = typeof value === "string" ? value.trim() : "";
  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(given) ? given : `https://${given}`);
  } catch {
    throw new PortalError(`“${given.slice(0, 80)}” isn't a website address.`);
  }
  const isLocal = url.hostname === "localhost";
  if (!(url.protocol === "https:" || (url.protocol === "http:" && isLocal)) || !(isLocal || /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(url.hostname))) {
    throw new PortalError("Use an address that starts with https://, or http://localhost while you test.");
  }
  return url.origin;
}

export async function createProject({ db }: Deps, ownerId: string, input: Record<string, unknown>): Promise<ProjectView> {
  const project: Project = { id: newId(), ownerId, company: readName(input.company), terms: readTerms(input.terms), origins: [], clauses: [], siteKey: null, live: null };
  await db.put(projectPath(project.id), project, null);
  try {
    await change<Owner>(db, ownerPath(ownerId), (owner) => {
      if (owner.projects.length >= MAX_PROJECTS) throw new PortalError(`You can have up to ${MAX_PROJECTS} documents. Delete one first.`);
      return { ...owner, projects: [...owner.projects, project.id] };
    });
  } catch (error) {
    await db.delete(projectPath(project.id));
    throw error;
  }
  return getProject(db, ownerId, project.id);
}

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 5_000;

/** Takes only what a clause may hold. Whether its figures are true is for `buildClause`. */
export function readClause(value: unknown): Clause | null {
  const given = value as { kind?: unknown; event?: unknown; period?: unknown; figures?: Record<string, { line?: unknown; value?: unknown } | null> } | null;
  if (typeof given !== "object" || given === null || !CLAUSE_KINDS.includes(given.kind as ClauseKind)) return null;
  const kind = given.kind as ClauseKind;
  const figures: Record<string, Figure> = {};
  for (const { name } of CLAUSE_SLOTS[kind]) {
    const figure = given.figures && typeof given.figures === "object" && Object.hasOwn(given.figures, name) ? given.figures[name] : null;
    if (figure && isText(figure.line) && typeof figure.value === "number" && Number.isFinite(figure.value)) figures[name] = { line: figure.line, value: figure.value };
  }
  return {
    kind, figures,
    ...(kind === "each_time" ? { event: CLAUSE_EVENTS.includes(given.event as ClauseEvent) ? (given.event as ClauseEvent) : "other" } : {}),
    ...(kind === "repeats" ? { period: given.period === "year" ? "year" : "month" } : {}),
  };
}

export async function updateProject({ db }: Deps, ownerId: string, id: string, input: Record<string, unknown>): Promise<ProjectView> {
  const { value, version } = await load(db, ownerId, id);
  // Two open tabs must not undo each other's work.
  if (input.version !== version) throw new PortalError("This was changed in another tab. Reload the page to see the latest.", 409);
  let next = value;
  if ("company" in input) next = { ...next, company: readName(input.company) };
  if ("terms" in input) next = { ...next, terms: readTerms(input.terms) };
  if ("origins" in input) {
    if (!Array.isArray(input.origins) || input.origins.length > MAX_ORIGINS) throw new PortalError(`Add up to ${MAX_ORIGINS} addresses.`);
    next = { ...next, origins: [...new Set(input.origins.map(readOrigin))] };
  }
  if ("clauses" in input) {
    if (!Array.isArray(input.clauses) || input.clauses.length > MAX_CLAUSES) throw new PortalError(`A check can have up to ${MAX_CLAUSES} clauses. More than that and people stop listening.`);
    next = {
      ...next,
      clauses: input.clauses.map((item: { clause?: unknown; seen?: unknown } | null) => {
        const clause = readClause(item?.clause);
        if (!clause) throw new ServiceError("bad_request", 400);
        return { clause, approval: typeof item?.seen === "string" ? item.seen.slice(0, 64) : null };
      }),
    };
  }
  if (!(await db.put(projectPath(id), next, version))) throw new PortalError("This was changed in another tab. Reload the page to see the latest.", 409);
  return getProject(db, ownerId, id);
}

/** Takes the check off every website at once. Receipts that people already have keep working. */
export async function deleteProject({ db }: Deps, ownerId: string, id: string): Promise<void> {
  const { value } = await load(db, ownerId, id);
  if (value.siteKey) {
    await db.delete(siteKeyPath(value.siteKey));
    await dropResults(db, value.siteKey);
  }
  await change<Owner>(db, ownerPath(ownerId), (owner) => ({ ...owner, projects: owner.projects.filter((project) => project !== id) }));
  await db.delete(projectPath(id));
}

// ---- Showing a project ----

function clauseView(terms: string, { clause, approval }: Project["clauses"][number]): ClauseView {
  const lines = [...new Set(Object.values(clause.figures).map(({ line }) => line))];
  try {
    const { made, warnings } = buildClause(terms, clause);
    const preview = Object.fromEntries(LANGS.map((lang) => [lang, {
      label: made.label.text[lang], explain: made.explain.text[lang], first: made.first.text[lang], retry: made.retry.text[lang], reexplain: made.reexplain.text[lang],
    } satisfies Preview])) as unknown as ClauseView["preview"];
    const answers = { first: made.asked.first.truth, retry: made.asked.retry.truth };
    const seen = hash(JSON.stringify([clause, preview, answers, warnings]));
    return { clause, approved: approval === seen, seen, problem: null, warnings, lines, preview, answers };
  } catch (error) {
    if (!(error instanceof ClauseError)) throw error;
    return { clause, approved: false, seen: null, problem: error.message, warnings: [], lines, preview: null, answers: null };
  }
}

/** The document a project would publish now. Its id comes from its content, so the same content is the same document. */
function draftOf({ company, terms, clauses }: Project): DocInput {
  const content = { company, terms, clauses: clauses.map(({ clause }) => clause) };
  return { id: `doc_${hash(JSON.stringify(content)).slice(0, 32)}`, ...content };
}

function viewOf({ value, version }: Entry<Project>): Omit<ProjectView, "results"> {
  const { id, company, origins, terms, clauses, live, siteKey } = value;
  const lines: LineView[] = linesOf(terms).flatMap((text) => {
    const figures = figuresIn(text).map(({ text: shown, value: amount, unit }) => ({ text: shown, value: amount, unit }));
    return figures.length > 0 ? [{ text, figures }] : [];
  });
  return {
    id, version, company, origins, terms, lines: lines.slice(0, MAX_FIGURE_LINES),
    clauses: clauses.map((item) => clauseView(terms, item)),
    live: live && siteKey ? { siteKey, ...live, changed: draftOf(value).id !== live.docId || origins.join() !== live.origins.join() } : null,
  };
}

/** The published questions, which may differ from the draft, with how customers did on each. */
async function liveResults(db: Store, { live, siteKey }: Project): Promise<LiveResults | null> {
  if (!live || !siteKey) return null;
  const [doc, results] = await Promise.all([docFor(db, live.docId), resultsFor(db, siteKey, live.docId)]);
  if (!doc || !results) return null;
  const { finished, understood, questions } = results;
  return {
    finished, understood,
    questions: doc.fixture.steps.flatMap((step) => (step.kind !== "check" ? [] : [{
      id: step.id, label: doc.pub.steps.find(({ id }) => id === step.id)!.label.text.en, line: step.quotes[0]!.text,
      ...(questions[step.id] ?? { first: 0, later: 0, person: 0 }),
    }])),
  };
}

export async function getProject(db: Store, ownerId: string, id: string): Promise<ProjectView> {
  const entry = await load(db, ownerId, id);
  return { ...viewOf(entry), results: await liveResults(db, entry.value) };
}

// ---- Publishing ----

/** Puts the approved questions on the business's website. The secret is returned only when it is new. */
export async function publish({ db, now }: Deps, ownerId: string, id: string, input: Record<string, unknown>): Promise<{ project: ProjectView; secret: string | null }> {
  const entry = await load(db, ownerId, id);
  const { value: project, version } = entry;
  if (input.version !== version) throw new PortalError("This was changed in another tab. Reload the page to see the latest.", 409);
  if (project.clauses.length === 0) throw new PortalError("Add at least one clause first.");
  if (!viewOf(entry).clauses.every(({ approved }) => approved)) throw new PortalError("Approve every question first.");
  const doc = draftOf(project);
  try {
    buildDoc(doc);
  } catch (error) {
    throw error instanceof ClauseError ? new PortalError(error.message) : error;
  }
  await db.put(docPath(doc.id), doc, null);

  const siteKey = project.siteKey ?? `yk_${randomBytes(18).toString("base64url")}`;
  const current = await db.get<PortalSite>(siteKeyPath(siteKey));
  const secret = current ? null : newSecret(siteKey);
  const site: PortalSite = {
    projectId: id, name: project.company, docId: doc.id, origins: project.origins, secretHash: secret ? hash(secret) : current!.value.secretHash,
  };
  const next: Project = { ...project, siteKey, live: { docId: doc.id, docHash: termsHash(doc.terms), origins: project.origins, publishedAt: now() } };
  // The project first: if the site cannot be written, publishing again repairs it.
  if (!(await db.put(projectPath(id), next, version))) throw new PortalError("This was changed in another tab. Reload the page to see the latest.", 409);
  if (!(await db.put(siteKeyPath(siteKey), site, current?.version ?? null))) throw new ServiceError("server", 503);
  return { project: await getProject(db, ownerId, id), secret };
}

/** A new secret. The old one stops working at once. */
export async function renewSecret({ db }: Deps, ownerId: string, id: string): Promise<{ secret: string }> {
  const { value } = await load(db, ownerId, id);
  if (!value.siteKey || !value.live) throw new PortalError("Publish first.");
  const secret = newSecret(value.siteKey);
  await change<PortalSite>(db, siteKeyPath(value.siteKey), (site) => ({ ...site, secretHash: hash(secret) }));
  return { secret };
}
