import { checkAgreement, outcomePage } from "@/lib/demo";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const decision = await checkAgreement(form?.get("yaani-response"), "demo_gym");
  return outcomePage(decision, { back: "/demo/gym", company: "Dumroo Sample Fitness", accent: "#c2331f", font: "system-ui, sans-serif", accepted: "You're a member", next: "Your 12 months would start today." });
}
export const GET = (request: Request) => Response.redirect(new URL("/demo/gym", request.url), 303);
