import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getProject, ownerOf } from "@/lib/portal";
import { portalKey } from "@/lib/portal-http";
import { ServiceError } from "@/lib/service";
import { store } from "@/lib/store";
import { Editor } from "./editor";
import "../../docs/docs.css";
import "../portal.css";

export const metadata: Metadata = { title: "Your document | Yaani portal", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const db = store();
  const owner = await ownerOf(db, await portalKey()).catch(() => null);
  if (!owner) redirect("/portal");
  const project = await getProject(db, owner, (await params).id).catch((error: unknown) => {
    if (error instanceof ServiceError && error.code === "not_found") return null;
    throw error;
  });
  if (!project) notFound();
  return <Editor initial={project} />;
}
