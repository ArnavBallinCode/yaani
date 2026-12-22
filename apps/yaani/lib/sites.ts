import type { DocId } from "@yaani/core";

export interface Site {
  readonly name: string;
  readonly docId: DocId;
  /** Pages that may show this widget. */
  readonly origins: readonly string[];
  /** The environment variable that holds the site's secret. */
  readonly secretEnv: string;
}

const own = [process.env.YAANI_ORIGIN ?? "https://yaani.angarkar.tech", "https://yaani-app.netlify.app"];
const local = process.env.NODE_ENV === "production" && !process.env.YAANI_ALLOW_LOCALHOST ? [] : ["http://localhost:3000", "http://localhost:3001", "http://localhost:3002"];

/** The key is public. It names the site; the secret proves it. */
export const sites: Readonly<Record<string, Site>> = {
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

export const siteFor = (key: unknown): Site | null => (typeof key === "string" && Object.hasOwn(sites, key) ? sites[key]! : null);
