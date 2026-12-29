export const FEED_UPDATED = "twiller:feed-updated";

export function refreshFeed() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FEED_UPDATED));
}
