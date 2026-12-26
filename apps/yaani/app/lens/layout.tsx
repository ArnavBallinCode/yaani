import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page itself runs in the browser, so its title has to be set here.
export const metadata: Metadata = {
  title: "Yaani | Find the costly lines",
  description: "Add a paper and Yaani finds the lines about fees, interest, cancelling and other costs, in English, Hindi or Marathi.",
};

export default function LensLayout({ children }: { children: ReactNode }) {
  return children;
}
