import { expect, test } from "vitest";
import { whatsappLink } from "../lib/whatsapp";

const textIn = (link: string | null) => new URL(link!).searchParams.get("text");

test("the message arrives in WhatsApp exactly as written, in any script", () => {
  const message = "Please confirm ₹3,600 + tax & 2% fee?\n\n“कृपया लिखकर दीजिए” #1";
  const link = whatsappLink(message)!;
  expect(link.startsWith("https://wa.me/?text=")).toBe(true);
  expect(textIn(link)).toBe(message);
  // WhatsApp shows a "+" for a space as a plus sign.
  expect(link).not.toContain("+");
});

test("nobody is chosen for the person: the link has no phone number", () => {
  expect(new URL(whatsappLink("Hello 9876543210")!).pathname).toBe("/");
});

test("half an emoji doesn't break it", () => {
  expect(textIn(whatsappLink("ok \ud83d"))).toBe("ok \ufffd");
});

test("there is no link for an empty message, or one too long for a link", () => {
  expect(whatsappLink("  \n ")).toBeNull();
  expect(whatsappLink("क".repeat(1_600))).not.toBeNull();
  expect(whatsappLink("क".repeat(1_700))).toBeNull();
});
