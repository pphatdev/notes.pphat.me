import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { GuestNote } from "@/components/guest/guest-pages";
import { NoteView } from "@/components/views/note-view";
import { ApiError, api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { noteSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "../../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Note", robots: PRIVATE_ROBOTS };

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const timeZone = await appTimeZone();

  if (!(await hasSession())) return <GuestNote id={id} timeZone={timeZone} />;

  const note = await loadWithSession(`/notes/${id}`, async () => {
    try {
      return await api(`/notes/${id}`, noteSchema);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  });
  if (!note) notFound();

  return <NoteView note={note} timeZone={timeZone} actions={actions} />;
}
