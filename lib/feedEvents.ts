export const FEED_UPDATED = "twiller:feed-updated";
export const OPEN_TWEET = "twiller:open-tweet";

let pendingTweet: string | null = null;

export function openTweet(id: string) {
  if (typeof window === "undefined") return;
  pendingTweet = id;
  window.dispatchEvent(new Event(OPEN_TWEET));
}

export function getPendingTweet() {
  return pendingTweet;
}

export function completeTweetOpen(id: string) {
  if (pendingTweet === id) pendingTweet = null;
}

export function refreshFeed() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(FEED_UPDATED));
}
