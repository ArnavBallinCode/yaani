import { description, origin, pages, repo } from "@/lib/discovery";
import { evidence } from "@/lib/public-evidence";

export const dynamic = "force-static";
export function GET() {
  const { sample, scope, sarvam, results } = evidence;
  return new Response(`# Yaani

> ${description}

${sample.check} ${scope}

${sarvam.voice} ${sarvam.documents}

## Try a fictional agreement

- [Full loan agreement](${sample.url}): ${sample.section}
- [Download the agreement](${sample.pdf}): “${sample.quote}”

## Product and evidence

${pages.map(([path, title]) => `- [${title}](${origin + path})`).join("\n")}
- [Yaani and two standalone Sarvam models](${results.firstDecisions.url}): ${results.firstDecisions.limits}
- [Machine-readable evidence](${origin}/evidence.json): ${results.limits}
- [Source and setup](${repo}): ${results.reproduction}
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
