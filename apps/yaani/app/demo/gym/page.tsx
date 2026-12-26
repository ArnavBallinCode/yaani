import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import Script from "next/script";
import { clauses } from "@/lib/demo";
import "../demo.css";

const font = Archivo({ subsets: ["latin"], axes: ["wdth"], display: "swap" });

export const metadata: Metadata = { title: "Dumroo Sample Fitness", description: "Fictional demo. Not a real gym.", robots: { index: false } };

export default function GymPage() {
  return (
    <div className={`demo gym ${font.className}`}>
      <header className="sample-note">Sample company for a demo. Not a real gym. <a href="/">Back to Yaani</a></header>
      <main className="page">
        <section className="offer">
          <p className="brand">Dumroo Sample Fitness</p>
          <h1>Train every day for ₹1,500 a month</h1>
          <p className="easy">All machines, all classes, all day. Join now and start tonight.</p>
        </section>
        <section className="terms" aria-labelledby="terms">
          <h2 id="terms">Membership terms</h2>
          <ol data-yaani-terms>
            {clauses("dumroo-gym-v1").map(({ heading, text }) => <li key={heading}><b>{heading}.</b> <span>{text}</span></li>)}
          </ol>
        </section>
        <form className="agree" action="/demo/gym/apply" method="post">
          <div className="yaani" data-sitekey="demo_gym" />
          <button type="submit">Join the gym</button>
          <p>This button works once you&apos;ve gone through the terms.</p>
        </form>
      </main>
      <Script src="/v1.js" strategy="afterInteractive" />
    </div>
  );
}
