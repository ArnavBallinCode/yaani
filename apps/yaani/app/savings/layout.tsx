import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself runs in the browser, so its title has to be set here.
export const metadata: Metadata = {
  title: "Yaani | My money records",
  description: "Record charges, refunds and cancellation dates in this browser, in English, Hindi or Marathi.",
};

export default function SavingsLayout({ children }: { children: ReactNode }) {
  return children;
}
