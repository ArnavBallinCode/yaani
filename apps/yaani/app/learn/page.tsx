import { lessons } from "@/lib/lessons";
import { Learn } from "./learn";
import "../tool.css";
import "./learn.css";

export const metadata = { title: "Three money lessons | Yaani" };
// Sign speech with the runtime account used by the speech endpoint.
export const dynamic = "force-dynamic";

export default function Page() {
  return <Learn content={{ en: lessons("en"), hi: lessons("hi"), mr: lessons("mr") }} />;
}
