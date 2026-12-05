import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const DEFAULT_TIMEZONE = "Asia/Phnom_Penh";

/** IANA timezone that decides what "today" is (wrangler var APP_TIMEZONE). */
export async function appTimeZone(): Promise<string> {
  const { env } = await getCloudflareContext({ async: true });
  return env.APP_TIMEZONE || DEFAULT_TIMEZONE;
}
