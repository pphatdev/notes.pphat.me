import { GuestHome } from "@/components/guest/guest-pages";
import { HOME_LINKS_SHOWN, HOME_NOTES_SHOWN, HomeView } from "@/components/views/home-view";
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

  const linkQuery = new URLSearchParams({ limit: String(HOME_LINKS_SHOWN) });
  if (linkCategory) linkQuery.set("category", linkCategory);

  const [links, categories, notes, tasks] = await loadWithSession(linkCategory ? `/?lc=${encodeURIComponent(linkCategory)}` : "/", () =>
    Promise.all([
      api(`/links?${linkQuery}`, linkListSchema),
      api("/links/categories", linkCategoriesSchema),
      api(`/notes?limit=${HOME_NOTES_SHOWN}`, noteListSchema),
      api(`/tasks?date=${today}`, taskListSchema),
    ]),
  );

  return (
    <HomeView
      data={{
        links: links.data,
        linksTotal: links.pagination.total,
        allLinksTotal: categories.data.reduce((n, c) => n + c.count, 0),
        categories: categories.data.map((c) => c.name),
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
