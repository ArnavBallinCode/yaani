import type { Metadata } from "next";
import { loanFixture } from "@yaani/core/server";
import { money } from "@/lib/loan-text";
import Script from "next/script";
import { clauses } from "@/lib/demo";
import { preview } from "@/lib/discovery";
import { DemoBar } from "../demo-bar";
import { Signature } from "./signature";
import { TOKEN_LIFE_MS } from "@/lib/tokens";
import "./agreement.css";

export const metadata: Metadata = {
  title: "Review and sign | Udaan Sample Finance", robots: { index: false },
  openGraph: { ...preview, title: "Would you sign this? A made-up loan agreement, checked by Yaani", description: "Read it, ask about it, then show that you know what reaches your bank. Not a real lender." },
};

const opening = [
  ["Parties and scope", "This agreement is between Udaan Sample Finance and the borrower named in the application. In this document, “we” means Udaan and “you” means the borrower. The loan schedule below forms part of the agreement. Please keep a copy of both the schedule and these general conditions with your application records."],
  ["Your application", "Check that the details on your application still match your circumstances. If a detail is missing or incorrect, ask the service team to correct it before you sign. You may review the corrected copy and ask for an explanation of any changes before deciding whether to continue."],
  ["Payment instructions", "We will use the bank account you confirmed during the application. The account must be in your name and able to receive the transfer. If your account details change before payment, contact the service team through your account. Do not send passwords or personal identification codes by email."],
  ["Confirmation of transfer", "We will make a transfer confirmation available in your account. It will show the date, the bank reference and the amount sent. Compare the confirmation with your bank statement. If a transfer fails or appears twice, give the reference to the service team so it can trace the payment."],
];

const closing = [
  ["Repayment calendar", "After the transfer, we will send you a calendar showing the due date of each instalment and the account to which it should be paid. Keep the calendar with this agreement. If the calendar differs from the loan schedule, contact us for a corrected copy and a written explanation of the difference."],
  ["Automatic payments", "If you choose automatic payment, your bank will ask you to approve a separate instruction. Check the account details on that instruction before confirming it. Cancelling an automatic payment instruction changes how you pay. You are still responsible for making the payments shown in the repayment calendar."],
  ["Manual payments", "Use the reference on your statement when transferring money yourself. Keep the bank receipt until the payment appears in your account. If you make a manual payment close to a scheduled debit, check with the service team whether the automatic instruction has already been sent to your bank."],
  ["Statements and corrections", "Your account statement lists transfers, repayments, interest and charges separately. If you believe an entry is incorrect, identify the entry and provide any bank reference you have. We will compare our records with the payment provider’s records and explain the result. Corrections will appear on a revised statement."],
  ["Difficulty making a payment", "If you expect to miss a payment, you may ask to speak to a member of the support team. They can explain the current schedule and discuss available arrangements. A request for assistance does not change a due date. Any agreed change will be recorded in a replacement calendar."],
  ["Requesting a closure statement", "If you want to repay the balance early, ask for a written closure statement for the date you expect to pay. The statement will show the remaining principal, accrued interest and any applicable charge separately. If the payment date changes, ask for an updated statement before sending money."],
  ["Notices and contact details", "We send notices to the contact details on your application and keep copies in your account. Tell us if you change your email address or telephone number. If you cannot open a notice, request a readable copy. You may also ask a member of the team to explain a notice aloud."],
  ["Access to your records", "You may request copies of the agreement, repayment calendar, transfer confirmation and account statements. If you authorise another person to request copies, we will check the scope of that authority before releasing records. You may withdraw the authority by contacting the service team."],
  ["Questions and complaints", "When raising a concern, tell us which part of the agreement or account entry you want reviewed. We will give you a reference so that you can follow the review. If the response does not resolve your concern, you can request a further review by a different member of the team."],
  ["Closing the account", "When all payments have been credited and there is no outstanding balance, we will issue a closure confirmation. Keep that confirmation with your final statement. Check that any standing instruction you set up yourself has been cancelled with your bank. You can still request a copy of your records after closure."],
];

function paragraphs(items: string[][]) {
  return items.map(([heading, text]) => <p key={heading}><strong>{heading}. </strong>{text}</p>);
}

export default function AgreementPage() {
  const schedule = clauses("udaan-loan-v1");
  return (
    <div className="contract-page">
      <DemoBar />
      <main className="contract">
        <header>
          <strong>Udaan Sample Finance</strong>
          <h1>Personal loan agreement</h1>
          <p>Will this loan cover a {money(loanFixture.facts.amount.value)} course bill? Check Section B or ask Yaani to read it aloud.</p>
          <div className="contract-files">
            <a href="/udaan-agreement.pdf" download>↓ Download agreement (PDF)</a>
            <a href="/film/agreement">Watch the check (1:30)</a>
            <a href="/demo">Try the guided demo →</a>
          </div>
        </header>
        <div className="paper">
          <nav aria-label="Agreement sections">
            <a href="#opening">General terms</a><a href="#schedule">Loan schedule</a><a href="#closing">Repayment &amp; support</a>
          </nav>
          <article tabIndex={0} aria-label="Full loan agreement" data-yaani-terms data-yaani-scroll>
            <h2 id="opening">A. General terms</h2>
            {paragraphs(opening)}
            <h2 id="schedule">B. Loan schedule</h2>
            <ol>{schedule.map(({ heading, text }) => <li key={heading}><strong>{heading}.</strong> <span>{text}</span></li>)}</ol>
            <h2 id="closing">C. Repayment and support</h2>
            {paragraphs(closing)}
            <hr />End of agreement · Fictional sample only
          </article>
        </div>
        <Signature lifetime={TOKEN_LIFE_MS} />
        <Script src="/v1.js" strategy="afterInteractive" />
      </main>
    </div>
  );
}
