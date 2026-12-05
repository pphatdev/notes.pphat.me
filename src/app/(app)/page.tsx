import { GuestHome } from "@/components/guest/guest-pages";
import { HOME_LINKS_LIMIT, HOME_NOTES_SHOWN, HomeView } from "@/components/views/home-view";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { todayIn } from "@/lib/date";
import { linkCategoriesSchema, linkListSchema, noteListSchema, taskListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "./actions";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ focus?: string; lc?: string }>;
}) {
  const { focus, lc } = await searchParams;
  const timeZone = await appTimeZone();
  const today = todayIn(timeZone);
  const linkCategory = lc?.trim().slice(0, 40) || undefined;

  if (!(await hasSession())) {
    return <GuestHome focus={focus} linkCategory={linkCategory} today={today} timeZone={timeZone} />;
  }


  const [links, categories, notes, tasks] = await loadWithSession(linkCategory ? `/?lc=${encodeURIComponent(linkCategory)}` : "/", () =>
    Promise.all([
      api(`/links?limit=${HOME_LINKS_LIMIT}`, linkListSchema),
      api("/links/categories", linkCategoriesSchema),
      api(`/notes?limit=${HOME_NOTES_SHOWN}`, noteListSchema),
      api(`/tasks?date=${today}`, taskListSchema),
    ]),
  );

  return (
    <HomeView
      data={{
        links: links.data,
        allLinksTotal: links.pagination.total,
        categories: categories.data,
        tasks: tasks.data,
        notes: notes.data,
        notesTotal: notes.pagination.total,
      }}
      actions={actions}
      guest={false}
      focus={focus}
      linkCategory={linkCategory}
      today={today}
      timeZone={timeZone}
    />
  );
}
