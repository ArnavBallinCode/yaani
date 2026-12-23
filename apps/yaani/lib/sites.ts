import type { SampleId } from "@yaani/core";
import type { Store } from "./store";

export interface Site {
  readonly name: string;
  readonly docId: string;
  /** Pages that may show this widget. */
  readonly origins: readonly string[];
}

/** Ships with Yaani. The environment variable holds the site's secret. */
interface SampleSite extends Site {
  readonly docId: SampleId;
  readonly secretEnv: string;
}

/** Published from the portal and kept in the store. */
export interface PortalSite extends Site {
  readonly projectId: string;
  readonly secretHash: string;
}

const own = [process.env.YAANI_ORIGIN ?? "https://yaani.angarkar.tech", "https://yaani-app.netlify.app"];
const local = process.env.NODE_ENV === "production" && !process.env.YAANI_ALLOW_LOCALHOST ? [] : ["http://localhost:3000"];

/** The key is public. It names the site; the secret proves it. */
export const sites: Readonly<Record<string, SampleSite>> = {
  demo_loan: {
    name: "Udaan Sample Finance",
    docId: "udaan-loan-v1",
    origins: ["https://udaan-sample-finance.netlify.app", ...own, ...local],
    secretEnv: "YAANI_SECRET_LOAN",
  },
  demo_gym: {
    name: "Dumroo Sample Fitness",
    docId: "dumroo-gym-v1",
    origins: ["https://dumroo-sample-fitness.netlify.app", ...own, ...local],
    secretEnv: "YAANI_SECRET_GYM",
  },
};

/** Yaani's own pages may show any portal site's check, so a business can try it before adding it to theirs. */
export const ownOrigins: readonly string[] = [...own, ...local];

const SITE_KEY = /^yk_[\w-]{24}$/;
export const siteKeyPath = (key: string) => `sites/${key}`;
export const isPortalKey = (key: unknown): key is string => typeof key === "string" && SITE_KEY.test(key);

export async function siteFor(db: Store, key: unknown): Promise<Site | null> {
  if (typeof key === "string" && Object.hasOwn(sites, key)) return sites[key]!;
  if (!isPortalKey(key)) return null;
  const site = (await db.get<PortalSite>(siteKeyPath(key)))?.value;
  return site ? { ...site, origins: [...site.origins, ...ownOrigins] } : null;
}
