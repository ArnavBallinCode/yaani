import { checkAgreement, outcomePage } from "@/lib/demo";

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const decision = await checkAgreement(form?.get("yaani-response"), "demo_loan");
  return outcomePage(decision, {
    back: "/demo/agreement", company: "Udaan Sample Finance", accent: "#0a5c55", font: "system-ui, sans-serif",
    accepted: "Demo agreement signed", next: "You completed the check on the loan schedule.",
  });
}
