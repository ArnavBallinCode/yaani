export const films = {
  story: {
    href: "/film", name: "Main film", duration: "1:30",
    asset: "yaani-story", phoneCut: false, label: "A loan check, two offers and a first-time user’s question",
    chapters: [
      [0, "The loan"], [11.09, "Upfront fee"], [30.14, "Still locked"], [45.29, "The choice"],
      [55.47, "Two offers"], [67.4, "Field test"], [77.18, "The fix"],
    ],
  },
  agreement: {
    href: "/film/agreement", name: "Agreement", duration: "1:30",
    asset: "yaani-agreement", phoneCut: false, label: "Full loan agreement and two questions from real users",
    chapters: [
      [0, "The checkbox"], [12.2, "The fee"], [36.44, "Still locked"], [50.76, "The choice"],
      [53.72, "Verification"], [56, "Policy question"], [65.78, "Clarification"], [72.68, "Original papers"],
    ],
  },
  short: {
    href: "/film/short", name: "Short cut", duration: "0:58",
    asset: "yaani-short", phoneCut: false, label: "The loan and the policy question in under a minute",
    chapters: [[0, "The loan"], [11.09, "Upfront fee"], [30.14, "Still locked"], [36, "Field test"], [45.78, "The fix"]],
  },
  community: {
    href: "/film/community", name: "Community", duration: "0:43",
    asset: "yaani-community", phoneCut: true, label: "Two people ask four loan questions in English",
    chapters: [[0, "Instalments"], [8.8, "Early closure"], [20, "Late EMI"], [31.7, "Original papers"]],
  },
  field: {
    href: "/film/field", name: "Field test", duration: "0:59",
    asset: "yaani-field", phoneCut: false, label: "A first-time user asks about a policy in Hindi",
    chapters: [[0, "First try"], [12.12, "Payouts"], [29.96, "Start year"], [37.64, "Dates"], [46.68, "Follow-up"]],
  },
  walkthrough: {
    href: "/film/walkthrough", name: "Walkthrough", duration: "1:54",
    asset: "yaani-walkthrough", phoneCut: false, label: "Yaani loan walkthrough",
    chapters: [[0, "Fee"], [39.9, "Offers"], [61.9, "Practice"], [83.9, "Grading"], [99.3, "Integration"]],
  },
  voices: {
    href: "/film/voices", name: "Voice test", duration: "0:42",
    asset: "yaani-replies", phoneCut: true, label: "Six synthetic loan replies",
    chapters: [[0, "Fee"], [4.44, "Question"], [9.44, "English"], [19.04, "Hindi"], [28.56, "Marathi"], [38, "Results"]],
  },
  embed: {
    href: "/film/embed", name: "Loan form", duration: "1:03",
    asset: "yaani-embed", phoneCut: true, label: "Embedded loan form",
    chapters: [
      [0, "Offer"], [12.68, "Fee"], [31.28, "Question"], [40.85, "Still locked"],
      [46, "Late charges"], [52.4, "Choice"], [57.8, "Verification"],
    ],
  },
} as const;
export type Film = keyof typeof films;

const english = { lang: "en", label: "English", read: "Read the English transcript" };
const translated = [
  english,
  { lang: "hi", label: "हिन्दी", read: "हिन्दी में पढ़ें" },
  { lang: "mr", label: "मराठी", read: "मराठीत वाचा" },
];

export function captionsFor(id: Film) {
  return id === "story" || id === "agreement" || id === "short" ? translated : [english];
}
