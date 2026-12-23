import { checkAgreement, outcomePage } from "@/lib/demo";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const decision = await checkAgreement(form?.get("yaani-response"), "demo_loan");
  return outcomePage(decision, { back: "/demo/loan", company: "Udaan Sample Finance", accent: "#0a5c55", font: "Mukta, system-ui, sans-serif", accepted: "Loan agreed", next: "₹76,400 would now be on its way to your bank account." });
}
export const GET = (request: Request) => Response.redirect(new URL("/demo/loan", request.url), 303);
