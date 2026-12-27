import type { AgreementId } from "@/lib/agreement-examples";

const illustrations = {
  loan: (
    <g transform="rotate(-5 46 38)">
      <path fill="#b7ccff" d="M17 24 44 6l28 18v5H17z" />
      <path fill="#fffdf6" d="M21 29h47v25H21z" />
      <path fill="#c0d2ff" d="M23 29h7v25h-7zM40 29h8v25h-8zM58 29h7v25h-7z" />
      <path fill="#dedcf9" d="M18 53h53v5H18z" />
      <path fill="#93afff" d="M14 58h61v5H14z" />
      <path d="M21 24h47M43 16h3" />
      <circle cx="71" cy="50" r="14" fill="#ffce48" />
      <path d="M66 43h10m-10 4h10m-8-4c7 0 8 9-1 9l7 6M11 19l-4-3m11-3-1-5" />
    </g>
  ),
  rent: (
    <g transform="rotate(4 45 37)">
      <path fill="#ffdfac" d="M17 34 42 13l23 20v28H17z" />
      <path fill="#ff967a" d="M50 16v-6h9v14M9 33 41 6l32 27-5 6-27-23-27 23z" />
      <path fill="#fffdf6" d="M25 36h12v13H25z" />
      <path d="M31 36v13m-6-6h12" />
      <path fill="#ff967a" d="M44 61V37h12v24z" />
      <path fill="#ffdc52" fillRule="evenodd" d="M67 44a11 11 0 1 1 8 6L58 67l-7-1v-7h6v-5h5v-5zM75 36a3 3 0 1 0 6 0 3 3 0 0 0-6 0" />
      <path d="m74 18 5-5m-10 0 1-6" />
    </g>
  ),
  gym: (
    <g transform="rotate(-30 46 38)">
      <rect x="5" y="34" width="82" height="9" rx="3" fill="#fffdf6" />
      <rect x="11" y="23" width="12" height="30" rx="4" fill="#99d6bf" />
      <rect x="69" y="23" width="12" height="30" rx="4" fill="#99d6bf" />
      <rect x="21" y="16" width="13" height="45" rx="4" fill="#67c6a4" />
      <rect x="58" y="16" width="13" height="45" rx="4" fill="#67c6a4" />
      <path d="M25 22v12m37-12v12" stroke="#fffdf6" />
      <path d="m40 39 3-5m3 5 3-5m3 5 3-5" strokeWidth="1.5" />
      <path d="m39 23 7-10 1 7 7-1-7 9M40 50l-2 5m10-4 2 6" />
    </g>
  ),
  subscription: (
    <g transform="rotate(-6 46 38)">
      <rect x="15" y="14" width="54" height="47" rx="5" fill="#fffefa" />
      <path fill="#ff9582" d="M15 28v-9q0-5 5-5h44q5 0 5 5v9z" />
      <path d="M28 9v11m27-11v11" strokeWidth="4" />
      <path d="M25 37h4m7 0h4m7 0h4m-26 9h4m7 0h4m-15 8h4" strokeWidth="3" />
      <circle cx="66" cy="49" r="17" fill="#ffd860" />
      <path d="M58 47a8 8 0 0 1 15-2m0-5v6h-6m7 5a8 8 0 0 1-15 2m0 5v-6h6" />
    </g>
  ),
  insurance: (
    <g transform="rotate(10 46 38)">
      <path d="M46 6v48c0 13-15 12-15 2" strokeWidth="4" />
      <path fill="#bbc3ff" d="M11 39a35 28 0 0 1 70 0q-11-10-22 0-13-10-26 0-11-10-22 0Z" />
      <path fill="#fffdf6" d="M33 39Q34 19 46 11q12 8 13 28-13-10-26 0Z" />
      <path d="m19 8-4 7m15-12-2 5m43 0-3 6m15 2-2 5" stroke="#445fc6" />
      <path fill="#9fe2cd" d="M57 44q7 0 13-5 5 5 13 5 0 17-13 23-13-6-13-23z" />
      <path d="m64 53 4 4 8-9" />
    </g>
  ),
  card: (
    <>
      <g transform="rotate(-18 41 32)">
        <rect x="10" y="13" width="62" height="39" rx="5" fill="#ffb3ab" />
        <path d="M11 25h60" strokeWidth="6" />
      </g>
      <g transform="rotate(9 50 42)">
        <rect x="20" y="23" width="62" height="39" rx="5" fill="#b6c9ff" />
        <rect x="28" y="31" width="13" height="10" rx="2" fill="#ffda59" />
        <path d="M28 36h13M28 49h6m5 0h6m5 0h6m-28 6h14" />
        <circle cx="65" cy="51" r="5" fill="#fffdf6" />
        <circle cx="71" cy="51" r="5" fill="#ff8a6f" />
      </g>
      <path d="M76 19l3-7m3 12 6-3" />
    </>
  ),
};

export function AgreementArt({ kind }: { kind: AgreementId }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 92 74" width="92" height="74" fill="none"
      stroke="#1b2034" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      {illustrations[kind]}
    </svg>
  );
}
