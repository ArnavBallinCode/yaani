import type { ReactNode } from "react";
import type { Picture } from "@/lib/help-topics";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
const WHITE = "var(--paper)";
const TINT = "#dfe3fb";

/** One picture for each of the first questions, for people who would rather look than read. Yellow only marks a line or an amount. */
export const ICONS: Readonly<Record<Picture, ReactNode>> = {
  paper: (
    <Icon>
      <path d="M10 4h19l9 9v31H10z" fill={WHITE} /><path d="M29 4v9h9" />
      <path d="M15 25h18" stroke="var(--marker)" strokeWidth="8" strokeLinecap="butt" />
      <path d="M16 17h9M16 25h16M16 33h16M16 38.5h9" strokeWidth="2" />
    </Icon>
  ),
  cost: (
    <Icon>
      <rect x="3" y="11" width="42" height="26" rx="4" fill={WHITE} />
      <path d="M13 24h22" stroke="var(--marker)" strokeWidth="17" strokeLinecap="butt" />
      <path d="M18 17h12M18 22h12M18 17h3.5c7 0 7 9.5 0 9.5H18l8.5 6" />
    </Icon>
  ),
  promise: (
    <Icon>
      <path d="M22 20h20v24H22z" fill={WHITE} /><path d="M27 32h10M27 37.5h10" strokeWidth="2" />
      <path d="M8 4h20a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H16l-7 6v-6H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill={TINT} />
      <path d="M11 13.5h.01M18 13.5h.01M25 13.5h.01" strokeWidth="3.6" />
    </Icon>
  ),
  cancel: (
    <Icon>
      <rect x="5" y="9" width="38" height="34" rx="4" fill={WHITE} /><path d="M5 13a4 4 0 0 1 4-4h30a4 4 0 0 1 4 4v6H5z" fill={TINT} />
      <path d="M15 4v9M33 4v9" /><path d="m18 26 12 11M30 26 18 37" stroke="var(--pen)" strokeWidth="3.6" />
    </Icon>
  ),
  scam: (
    <Icon>
      <path d="M21 7.5 4.5 37a3.5 3.5 0 0 0 3 5.200h33a3.5 3.5 0 0 0 3-5.200L27 7.5a3.5 3.5 0 0 0-6 0z" fill={WHITE} />
      <path d="M24 17v11" strokeWidth="4" /><path d="M24 35.5h.01" strokeWidth="5" />
    </Icon>
  ),
  person: (
    <Icon>
      <path d="M6 44c1-10 8-14 18-14s17 4 18 14z" fill={TINT} /><circle cx="24" cy="17" r="9" fill={WHITE} />
      <path d="M12 19v-3a12 12 0 0 1 24 0v3M36 21c0 5-4 7-9 7" /><path d="M12 16v6M36 16v6" strokeWidth="5" />
    </Icon>
  ),
};
