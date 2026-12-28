import { publicDocs } from "@yaani/core";
import { gymFixture, loanFixture } from "@yaani/core/server";
import Script from "next/script";
import { clauses } from "@/lib/demo";
import { money } from "@/lib/loan-text";
import { DemoBar } from "./demo-bar";
import "./demo.css";

function OfferArt({ gym }: { gym: boolean }) {
  return (
    <svg viewBox="0 0 180 144" width="180" height="144" aria-hidden="true"
      stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {gym ? (
        <g transform="rotate(-28 90 72)">
          <path d="M73 32 112 5l-8 28 27 1-63 58 11-37-20 2Z" fill="#ffd169" />
          <rect x="9" y="66" width="161" height="17" rx="4" fill="#fff5e2" />
          <path d="m77 74 4-7m5 7 4-7m5 7 4-7m5 7 4-7" />
          {[0, 1].map(i => <g key={i} transform={i ? "translate(179 0) scale(-1 1)" : ""}>
            <rect x="21" y="46" width="21" height="56" rx="6" fill="#ff9575" />
            <rect x="39" y="31" width="25" height="86" rx="7" fill="#f86845" />
            <path d="M46 39v48m-18-32v21" stroke="#ffe9cc" />
          </g>)}
          <path d="m73 105 3 19m14-19-3 27m13-30 6 16" />
        </g>
      ) : (
        <>
          <path d="M9 127c26-53 58-5 25 4C17 136 18 66 80 65" strokeDasharray="5 7" />
          <g transform="rotate(-9 105 64)">
            <path d="M19 38 163 16 98 118 77 73Z" fill="#f6f9ea" />
            <path d="m77 73 86-57-102 45-5 36Z" fill="#83dbc0" />
            <path d="m56 97 21-24 7 14Z" fill="#367a6c" />
          </g>
          <circle cx="133" cy="109" r="23" fill="#ffdc73" />
          <path d="M125 98h17m-17 6h17m-15-6c14 0 13 14-1 14l12 10M20 9v15m-7-7h14m130 39v13m-7-7h14" />
        </>
      )}
    </svg>
  );
}

export function Offer({ kind, font }: { kind: "gym" | "loan"; font: string }) {
  const gym = kind === "gym";
  const id = gym ? "dumroo-gym-v1" : "udaan-loan-v1";
  const loan = loanFixture.facts;
  const plan = gymFixture.facts;
  const terms = gym ? "Membership terms" : "Loan agreement";
  const button = gym ? "Join the gym" : "Agree and get the money";
  return (
    <div className={`demo ${kind} ${font}`}>
      <DemoBar />
      <main className="page">
        <section className="offer">
          <p className="brand">{publicDocs[id].company}</p>
          <h1>
            <small>{gym ? "Gym membership" : "Personal loan offer"}</small>
            {gym ? <>{money(plan.monthlyFee.value)} <span>/ month</span></> : money(loan.amount.value)}
          </h1>
          <OfferArt gym={gym} />
          <p className="easy">
            {gym ? <>{plan.termMonths.value}-month minimum · {money(plan.joiningFee.value)} joining fee</>
              : <>{money(loan.instalment.value)} a month · {loan.months.value} months</>}
          </p>
          <a className="terms-link" href="#terms"><span className="long">{gym ? terms : "Jump to loan schedule"}</span><span aria-hidden="true" className="short">Terms</span> <span aria-hidden="true">↓</span></a>
          {!gym && <div className="loan-files">
            <a href="/demo/agreement">Full agreement →</a>
            <a href="/udaan-agreement.pdf" download>Download PDF</a>
          </div>}
        </section>
        <form className="agree" id="check" action={`/demo/${kind}/apply`} method="post" tabIndex={-1}>
          <div className="yaani" data-sitekey={gym ? "demo_gym" : "demo_loan"} />
          <p className="loading" role="status">Loading the Yaani check… <a href={`/demo/${kind}`}>Reload</a></p>
          <noscript>Enable JavaScript to use the check.</noscript>
          <button type="submit" disabled aria-describedby="lock-reason">
            <svg aria-hidden="true" width="20" height="22" viewBox="0 0 20 22" stroke="currentColor" fill="none" strokeWidth="2">
              <path d="M5 10V7a5 5 0 0 1 10 0v3" /><rect x="2" y="10" width="16" height="11" rx="3" />
            </svg>
            {button}
          </button>
          <p id="lock-reason">Complete the Yaani check to unlock this button.</p>
        </form>
        <section className="terms" aria-labelledby="terms">
          <div>
            <h2 id="terms" tabIndex={-1}>{terms}</h2>
            <a href="#check">Back to check ↑</a>
          </div>
          <ol data-yaani-terms>
            {clauses(id).map(({ heading, text }) => <li key={heading}><b>{heading}.</b> <span>{text}</span></li>)}
          </ol>
        </section>
      </main>
      <Script src="/v1.js" strategy="afterInteractive" />
    </div>
  );
}
