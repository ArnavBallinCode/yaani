import type { NextConfig } from "next";
import { existsSync } from "node:fs";
import { sites } from "./lib/sites";

// Local work keeps one .env at the top of the repo. Netlify sets its own variables.
if (existsSync("../../.env")) process.loadEnvFile("../../.env");

const config: NextConfig = {
  devIndicators: false,
  transpilePackages: ["@yaani/core"],
  outputFileTracingIncludes: { "/api/v1/audio/*": ["./audio/**"] },
  serverExternalPackages: ["unpdf"],
  headers: async () => [
    { source: "/widget", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
    // Only a registered site may frame its own widget. The key decides the list, so nobody can ask for another one.
    ...Object.entries(sites).map(([key, { origins }]) => ({
      source: "/widget",
      has: [{ type: "query" as const, key: "k", value: key }],
      headers: [{ key: "Content-Security-Policy", value: `frame-ancestors ${origins.join(" ")}` }],
    })),
    // A site from the portal is not known here. The widget names the page it is on, and the browser lets only that page frame it.
    // The widget itself refuses to work for a page that the site key does not list, so naming another page gains nothing.
    {
      source: "/widget",
      has: [{ type: "query", key: "k", value: "yk_[\\w-]{24}" }, { type: "query", key: "o", value: "(?<framer>https?://[a-z0-9.-]+(?::[0-9]+)?)" }],
      headers: [{ key: "Content-Security-Policy", value: "frame-ancestors :framer" }],
    },
    { source: "/widget", headers: [{ key: "Permissions-Policy", value: "microphone=(self)" }, { key: "Referrer-Policy", value: "no-referrer" }] },
    { source: "/v1.js", headers: [{ key: "Cache-Control", value: "public, max-age=300" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
  ],
};

export default config;
