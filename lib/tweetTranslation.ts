import { auth } from "@/context/firebase";
import axiosInstance from "./axiosInstance";

type Pending = { id: string; resolve: (text: string) => void; reject: () => void };
const pending = new Map<string, Pending[]>();
const cache = new Map<string, Promise<string>>();
let timer: ReturnType<typeof setTimeout> | undefined;

async function flush() {
  timer = undefined;
  const groups = [...pending];
  pending.clear();
  await Promise.all(groups.map(async ([language, entries]) => {
    for (let start = 0; start < entries.length; start += 30) {
      const batch = entries.slice(start, start + 30);
      try {
        const { data } = await axiosInstance.post("/tweets/translate", {
          language, ids: batch.map(item => item.id),
        });
        batch.forEach(item => {
          const text = data?.translations?.[item.id];
          if (typeof text === "string") item.resolve(text);
          else item.reject();
        });
      } catch {
        batch.forEach(item => item.reject());
      }
    }
  }));
}

export function translateTweet(id: string, content: string, language: string): Promise<string> {
  const key = JSON.stringify([id, content, language]);
  const existing = cache.get(key);
  if (existing) return existing;
  const promise = (async () => {
    await auth.authStateReady();
    if (!auth.currentUser) throw new Error("Sign in required");
    return new Promise<string>((resolve, reject) => {
      const entries = pending.get(language) || [];
      entries.push({ id, resolve, reject: () => reject(new Error("Translation unavailable")) });
      pending.set(language, entries);
      if (!timer) timer = setTimeout(() => { void flush(); }, 30);
    });
  })();
  if (cache.size >= 2000) cache.delete(cache.keys().next().value!);
  cache.set(key, promise);
  void promise.catch(() => { if (cache.get(key) === promise) cache.delete(key); });
  return promise;
}
