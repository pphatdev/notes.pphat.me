/** Hand a search off to Google (the search bar's "Google" button and the results page). */
export const GOOGLE_SEARCH_URL = "https://www.google.com/search";

export function googleSearchUrl(q: string): string {
  return `${GOOGLE_SEARCH_URL}?${new URLSearchParams({ q: q.trim() })}`;
}
