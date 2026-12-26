export const films = {
  walkthrough: {
    href: "/film", name: "Walkthrough", duration: "1:54",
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
