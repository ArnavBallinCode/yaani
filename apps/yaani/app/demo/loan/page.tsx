import type { Metadata } from "next";
import { Mukta } from "next/font/google";
import Script from "next/script";
import { clauses } from "@/lib/demo";
import "../demo.css";

const font = Mukta({ subsets: ["latin"], weight: ["400", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = { title: "Udaan Sample Finance", description: "Fictional demo. Not a real lender.", robots: { index: false } };

export default function LoanPage() {
  return (
    <div className={`demo loan ${font.className}`}>
      <header>
        <p className="sample-note">Sample company for a demo. Not a real lender, and no money moves. <a href="/">Back to Yaani</a></p>
        <div className="top"><strong>udaan</strong><span>Sample Finance</span></div>
      </header>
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
        <form className="agree" action="/demo/loan/apply" method="post">
          <div className="yaani" data-sitekey="demo_loan" />
          <button type="submit">Agree and get the money</button>
          <p>This button works once you&apos;ve gone through the terms.</p>
        </form>
      </main>
      <Script src="/v1.js" strategy="afterInteractive" />
    </div>
  );
}
