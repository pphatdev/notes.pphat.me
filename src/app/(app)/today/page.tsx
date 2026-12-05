import type { Metadata } from "next";
import { GuestToday } from "@/components/guest/guest-pages";
import { TodayView } from "@/components/views/today-view";
import { api } from "@/lib/api";
import { appTimeZone } from "@/lib/config";
import { isCalendarDate, todayIn } from "@/lib/date";
import { taskListSchema } from "@/lib/schemas";
import { hasSession, loadWithSession } from "@/lib/session";
import * as actions from "../actions";
import { PRIVATE_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = { title: "Today", robots: PRIVATE_ROBOTS };

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; focus?: string }>;
}) {
  const { date: dateParam, focus } = await searchParams;
  const timeZone = await appTimeZone();
  const today = todayIn(timeZone);
  const date = isCalendarDate(dateParam) ? dateParam : today;

  if (!(await hasSession())) return <GuestToday date={date} today={today} focus={focus} />;

  const path = date === today ? "/today" : `/today?date=${date}`;
  const [day, inbox] = await loadWithSession(path, () =>
    Promise.all([api(`/tasks?date=${date}`, taskListSchema), api("/tasks?inbox=true&status=open", taskListSchema)]),
  );

  return <TodayView day={day.data} inbox={inbox.data} date={date} today={today} focus={focus} actions={actions} />;
}
