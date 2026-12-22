import { checkAgreement, outcomePage } from "@yaani/demo-kit";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const decision = await checkAgreement(form?.get("yaani-response"), "udaan-loan-v1", "local-demo_loan");
  return outcomePage(decision, { company: "Udaan Sample Finance", accent: "#0a5c55", font: "Mukta, system-ui, sans-serif", accepted: "Loan agreed", next: "₹76,400 would now be on its way to your bank account." });
}
export const GET = (request: Request) => Response.redirect(new URL("/", request.url), 303);
