import type { Metadata } from "next";
import Script from "next/script";

export const metadata: Metadata = { title: "Taal Sample Music: terms", description: "Terms of a made-up music app, to try Yaani's summary on.", robots: { index: false } };

const TERMS: readonly (readonly [string, readonly string[]])[] = [
  ["Your plan", [
    "Taal Plus gives you music without ads on up to three devices. You can listen online or save songs to your phone.",
    "The first 30 days are free. You need to add a card or UPI account to start the free period.",
  ]],
  ["Payment", [
    "When the free period ends, your plan starts by itself and we charge Rs. 149 every month until you cancel.",
    "If a payment fails, we may try again up to four times and add a retry fee of Rs. 25 for each failed payment.",
    "We may change the price at any time. We will show the new price in the app seven days before it applies.",
  ]],
  ["Cancelling", [
    "To cancel, you must write to our support team at least 10 days before your next payment. Deleting the app does not cancel your plan.",
    "Payments already made are not refundable, including for days you have not used.",
    "Saved songs and playlists are deleted as soon as your plan ends.",
  ]],
  ["Your information", [
    "We keep a record of what you play so that we can suggest songs.",
    "We may share your phone number and listening history with partner companies so that they can send you offers.",
  ]],
  ["Using Taal", [
    "Please keep your password private, and do not share your account outside your home.",
    "Our support team is available from 9 am to 6 pm, Monday to Friday.",
  ]],
];

export default function SamplePage() {
  return (
    <div className="sample">
      <header className="sample-note">A made-up company, to try Yaani on. <a href="/">Back to Yaani</a></header>
      <main className="site">
        <h1>Taal Sample Music</h1>
        <p className="lead">Terms of the Taal Plus plan</p>
        <div className="yaani-summary" />
        <article data-yaani-terms>
          {TERMS.map(([heading, lines]) => (
            <section key={heading}><h2>{heading}</h2>{lines.map((line) => <p key={line}>{line}</p>)}</section>
          ))}
        </article>
      </main>
      <Script src="/summary.js" strategy="afterInteractive" />
    </div>
  );
}
