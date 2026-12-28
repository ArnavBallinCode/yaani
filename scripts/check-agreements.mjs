// Five fictional questions. Offline by default. --live spends provider credits.
import assert from "node:assert/strict";

const cases = [
  {
    name: "rental",
    text: "The deposit is Rs. 18000. The landlord must refund it within 21 days after handover of the keys. Rent is Rs. 9000 per month.",
    question: "How long after handing in the keys can the landlord keep my deposit?",
    expected: /\b21 days\b/i,
  },
  {
    name: "subscription",
    text: "The subscription costs Rs. 450 each month. It renews automatically unless cancelled at least 7 days before renewal. A trial lasts 14 days.",
    question: "How early must I cancel to avoid renewal?",
    expected: /\b7 days\b/i,
  },
  {
    name: "insurance",
    text: "This fictional policy covers accidental hospitalisation up to Rs. 50000. The waiting period for illness is 90 days. The policy lasts 365 days.",
    question: "How long is the illness waiting period?",
    expected: /\b90 days\b/i,
  },
  {
    name: "loan",
    text: "A processing fee of Rs. 2300 is deducted before disbursal. The loan amount is Rs. 45000. There are 12 monthly instalments.",
    question: "What is the processing fee?",
    expected: /\b2,?300\b/,
  },
  {
    name: "missing cancellation fee",
    text: "The plan costs Rs. 799 per month. It includes one device. Activation takes up to 48 hours.",
    question: "What is the cancellation fee?",
    expected: null,
  },
];

function matches({ text, expected }, { outcome, line, quotes }) {
  if (!Array.isArray(quotes)) return false;
  if (!expected) return outcome === "not_found" && line === null && quotes.length === 0;
  return outcome === "answered" && typeof line?.text === "string" && expected.test(line.text)
    && quotes.every(q => typeof q === "string" && q.trim() && text.includes(q))
    && quotes.some(q => expected.test(q));
}

// Exercise the evaluator without pretending these are service responses.
for (const item of cases) {
  const missing = { outcome: "not_found", line: null, quotes: [] };
  const found = { outcome: "answered", line: { text: item.text }, quotes: [item.text] };
  assert.equal(matches(item, found), !!item.expected);
  assert.equal(matches(item, missing), !item.expected);
  assert(!matches(item, { ...found, quotes: [] }));
  assert(!matches(item, { ...found, quotes: [item.text + " added"] }));
  assert(!matches(item, { ...found, line: { text: "999 days" } }));
  assert(!matches(item, { ...missing, line: found.line }));
}

if (process.argv.length === 2) {
  console.log("Evaluator self-check passed. No network requests. Use --live to run the five questions.");
} else if (process.argv.length === 3 && process.argv[2] === "--live") {
  const origin = "https://yaani.angarkar.tech";
  for (const item of cases) {
    try {
      const response = await fetch(origin + "/api/v1/summary/ask", {
        method: "POST", signal: AbortSignal.timeout(60_000),
        headers: { Origin: origin, "Content-Type": "application/json" },
        body: JSON.stringify({ lang: "en", text: item.text, question: item.question }),
      });
      if (!response.ok) {
        console.error(item.name, "HTTP", response.status, "stopping");
        process.exitCode = 1;
        break;
      }
      const pass = matches(item, await response.json());
      console.log(item.name, pass ? "pass" : "mismatch");
      if (!pass) process.exitCode = 1;
    } catch {
      console.error(item.name, "request or response failed, stopping");
      process.exitCode = 1;
      break;
    }
  }
} else {
  console.error("Usage: node scripts/check-agreements.mjs [--live]");
  process.exitCode = 1;
}
