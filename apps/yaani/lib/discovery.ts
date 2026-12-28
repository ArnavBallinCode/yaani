export const origin = "https://yaani.angarkar.tech";
export const repo = "https://github.com/ArnavBallinCode/yaani";
export const description = "Yaani explains costly clauses in loans, leases, insurance policies and subscriptions in your language. It shows the original wording and checks understanding before signing on integrated sites.";

// Only public pages intended for indexing. Fictional lenders, receipts and widgets stay out.
export const pages = [
  ["/", "Try the fee question"],
  ["/demo", "Guided loan walkthrough"],
  ["/film", "Watch the product demonstration"],
  ["/film/community", "Four recorded loan questions and community feedback"],
  ["/film/field", "First use in Hindi and what changed"],
  ["/read", "Ask about a document"],
  ["/compare", "Compare a promise with the written terms"],
  ["/extension", "Try the Chrome self-check without installing"],
  ["/docs", "Embed the check and verify the result on a server"],
  ["/sarvam", "Follow a spoken answer through Sarvam"],
  ["/benchmarks", "Inspect test results and limitations"],
  ["/privacy", "How documents and recordings are handled"],
] as const;
