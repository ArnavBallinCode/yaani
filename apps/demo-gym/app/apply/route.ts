import { checkAgreement, outcomePage } from "@yaani/demo-kit";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const decision = await checkAgreement(form?.get("yaani-response"), "dumroo-gym-v1", "local-demo_gym");
  return outcomePage(decision, { company: "Dumroo Sample Fitness", accent: "#c2331f", font: "system-ui, sans-serif", accepted: "You're a member", next: "Your 12 months would start today." });
}
export const GET = (request: Request) => Response.redirect(new URL("/", request.url), 303);
