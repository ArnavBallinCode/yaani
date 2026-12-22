import { clauses, yaaniUrl } from "@yaani/demo-kit";
import Script from "next/script";

export const dynamic = "force-dynamic";

export default function LoanPage() {
  return (
    <>
      <p className="sample">Sample company for a demo. Not a real lender, and no money moves.</p>
      <header className="top"><strong>udaan</strong><span>Sample Finance</span></header>
      <main className="page">
        <section className="offer">
          <h1><small>Personal loan, approved</small>₹80,000</h1>
          <p className="easy">Easy monthly instalments of ₹5,258 for 18 months. Money in your bank today.</p>
        </section>
        <section className="terms" aria-labelledby="terms">
          <h2 id="terms">Loan agreement</h2>
          <ol data-yaani-terms>
            {clauses("udaan-loan-v1").map(({ heading, text }) => <li key={heading}><b>{heading}.</b> <span>{text}</span></li>)}
          </ol>
        </section>
        <form className="agree" action="/apply" method="post">
          <div className="yaani" data-sitekey="demo_loan" />
          <button type="submit">Agree and get the money</button>
          <p>This button works once you&apos;ve gone through the terms.</p>
        </form>
      </main>
      <Script src={`${yaaniUrl()}/v1.js`} strategy="afterInteractive" />
    </>
  );
}
