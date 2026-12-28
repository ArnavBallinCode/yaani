import type { Metadata } from "next";
import { SUMMARY_LANGS } from "@/lib/summary-view";
import { AskTab } from "../ask-tab";
import { Menu } from "../menu";

export const metadata: Metadata = { title: "Yaani: privacy", description: "What Yaani reads, where it goes and what it keeps." };

/** The extension's store listing links here, so this must match what the code does and the store's data answers. */
const SECTIONS: readonly (readonly [string, readonly string[]])[] = [
  ["The browser extension and page summaries", [
    "The extension reads a page only when you ask, by pressing its button or choosing “Explain with Yaani”. It reads the text of that page, or only the part you selected. It never runs on other pages and doesn't record which sites you visit.",
    "That text goes over a secure connection to Yaani's server, and from there to Sarvam AI, which finds the costly terms, translates them and speaks them. Yaani doesn't save the text or the summary, and doesn't write either to its logs.",
    "Don't use it on pages with private details, such as your bank account, health records or messages.",
    "The extension keeps one thing on your computer: a note that you've seen its first message. The text you asked about is held only until the panel opens.",
  ]],
  ["Comparing a promise with the paper", [
    "What you say or type about the promise, and the paper you add, go to Yaani's server and from there to Sarvam AI, which turns voice and photos into text and compares the two. Yaani doesn't keep the recording, the photo, the text or the result.",
    "Photos are made smaller on your phone first, which also leaves out hidden details such as where they were taken. Cover your name, policy number and ID before you take one.",
    "Record only yourself, saying what you were told. Yaani never asks you to record anyone else.",
  ]],
  ["Comparing offers and keeping personal records", [
    "Yaani sends confirmed offer figures to its server to calculate costs. Files may go to Sarvam for text recognition. When you ask about a document, the question, its recent context and the terms go to Sarvam. Hands-free mode reopens the microphone after a spoken answer until you stop it or leave the panel.",
    "What-if calculations and pay-later arithmetic run in this tab. Copying a draft puts it on your clipboard. “Open in WhatsApp” hands the draft to WhatsApp, and you choose who gets it. Only you send a message. Downloaded reports can contain private terms.",
    "Saving a money record writes its kind, amount and date to this browser only. People sharing the browser can see these records. Remove an entry or erase all on My money records. Clearing site data also removes them.",
  ]],
  ["Personal voice reminder", [
    "Record your own voice only. You can preview or discard the clip in your browser. After you give permission and choose Create, Yaani checks Sarvam credits with a fixed text sample. If the main account is out of credits, Yaani checks the backup with the same text. Your clip stays on this device until an account passes.",
    "Only the selected Sarvam account receives your clip to imitate your voice for a fixed fictional fee reminder. The same account transcribes the generated audio so Yaani can check the amount. Neither audio file is retried or sent to another account.",
    "Yaani does not store recordings or transcripts on its server or create a saved voice profile. Clearing removes the browser preview. It cannot recall an upload already sent or remove a file you downloaded.",
  ]],
  ["What a loan costs", [
    "The numbers you type go to Yaani's server, which works out the cost and doesn't keep them. If you press Listen, the sentences with those numbers go to Sarvam AI to be spoken. The letter is written on your own screen, and your name and loan number are yours to add after copying it.",
  ]],
  ["The practice call", [
    "In a voice practice call, your voice goes straight from your browser to Sarvam AI, which plays the made-up loan agent. Sarvam may keep a recording and a transcript. Don't say your name, phone number or bank details. Yaani's server never gets the recording.",
    "To work out what you asked, each line you type, and each line heard on a voice call, goes to Yaani's server and from there to Sarvam AI. Yaani doesn't keep it or write it to its logs. A line with a word like OTP, PIN or password, or with a long number, isn't sent.",
    "Loan terms you paste to practise with stay in your browser. If you add a photo or PDF of them instead, it goes to Yaani and may go to Sarvam AI to be read. Yaani doesn't keep it.",
  ]],
  ["The “Ask in your language” box", [
    "What you say or type there goes to Yaani's server and from there to Sarvam AI, which writes down your voice and finds which of our answers fits. Yaani doesn't keep the recording or your words, and doesn't write them to its logs. Don't say your name, account number, OTP or PIN.",
    "Everyone gets the same answers, which we wrote. Tapping a picture sends nothing until you press Listen, and then only which answer to read aloud.",
  ]],
  ["Checks on a company's page", [
    "When you answer by voice, the recording goes to Sarvam AI to be turned into text. Yaani doesn't keep the recording, and doesn't keep what you said or typed. If you ask a question of your own, it goes to Sarvam AI with the terms, and Yaani doesn't keep it.",
    "Yaani saves your progress so the check can finish: which step you're on, your guess, how many tries each question took and, while Yaani asks if it heard you right, the amount it heard. It doesn't hold your words, and it can't be opened after two hours.",
    "When you finish, Yaani makes a receipt with your guess, how each question went and the time. It has no name, phone number or email. Anyone with its link can open it, and it stays until you press “Delete this receipt”.",
    "Yaani also counts how checks end: how many finished, how many first guesses were right, and how many people needed another try or a person for each question. These are only numbers, with nothing about you. A business sees them in groups of five, so it can't tell how you did.",
  ]],
  ["The developer portal", [
    "A business that uses the portal gives Yaani its company name, its terms, the questions it approves and its website addresses. Yaani keeps them until the business deletes the document. A PDF is read once and not kept, only its text.",
    "The terms go to Sarvam AI to suggest clauses. “Try to trick it” sends one question and its lines to a Sarvam agent, which makes up answers. Yaani deletes that conversation afterwards and keeps none of the answers. Once published, the terms and questions can be seen by anyone who opens the check, because customers have to read them.",
    "There is no email or password. One cookie keeps the business signed in, and Yaani stores only a scrambled form of its key. After a document is deleted, the published terms stay behind the receipts that customers already have.",
  ]],
  ["Your language", [
    "The language you pick is remembered in your browser, in one cookie and one saved setting. It holds only the language, and nothing about you.",
  ]],
  ["Limits on use", [
    "To stop misuse, Yaani counts how many requests come from an internet connection. It stores a scrambled form of the address that changes every day, not the address itself.",
  ]],
  ["What Yaani never does", [
    "It doesn't sell your information, show ads, use your text for anything except the explanation you asked for, or use it to decide whether you can get a loan or credit.",
    "Yaani's use of information received from the browser follows the Chrome Web Store User Data Policy, including the Limited Use requirements.",
  ]],
  ["Other companies involved", [
    "Sarvam AI provides the speech, translation and language models. Netlify hosts the site and stores what Yaani keeps. Each handles information under its own privacy policy.",
    "If the main Sarvam account runs out of credits, Yaani may send the same text, audio or document through a second Sarvam account. Personal voice reminders stay on the account selected before upload. Practice calls stay with the account that runs the agent.",
  ]],
];

export default function PrivacyPage() {
  return (
    <main className="site block privacy">
      <header className="nav"><AskTab lang="en" langs={SUMMARY_LANGS} /><a className="wordmark" href="/"><mark>yaani</mark></a><Menu lang="en" /></header>
      <h1>What Yaani reads, and what it keeps</h1>
      <p className="lead">Yaani reads terms only when you ask. It doesn&apos;t save the page, your voice or your words.</p>
      {SECTIONS.map(([heading, lines]) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {lines.map((line) => <p key={line}>{line}</p>)}
        </section>
      ))}
      <p className="fine">Last changed on 26 December 2026.</p>
    </main>
  );
}
