"use client";

import { useSyncExternalStore } from "react";

const preferenceEvent = "twiller-notification-preference";
const preferenceKey = (userId: string) => `twiller:notifications:${userId}`;

export function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window && window.isSecureContext;
}

export function matchesNotificationKeyword(content: string) {
  return /cricket|science/i.test(content);
}

export function notificationsEnabled(userId: string) {
  if (!userId || !notificationsSupported() || Notification.permission !== "granted") return false;
  try {
    return localStorage.getItem(preferenceKey(userId)) === "true";
  } catch {
    return false;
  }
}

export function setNotificationsEnabled(userId: string, enabled: boolean) {
  try {
    localStorage.setItem(preferenceKey(userId), String(enabled));
    window.dispatchEvent(new Event(preferenceEvent));
    return true;
  } catch {
    return false;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  window.addEventListener("focus", callback);
  document.addEventListener("visibilitychange", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
    window.removeEventListener("focus", callback);
    document.removeEventListener("visibilitychange", callback);
  };
}

export function useNotificationPreference(userId: string) {
  return useSyncExternalStore(subscribe, () => notificationsEnabled(userId), () => false);
}

export async function showTweetNotification(userId: string, id: string, content: string) {
  if (!notificationsEnabled(userId)) return;
  const options = { body: content, tag: `twiller-tweet-${id}` };
  try {
    new Notification("New Tweet", options);
  } catch {
    if (!("serviceWorker" in navigator)) return;
    const registration = await navigator.serviceWorker.register("/notification-sw.js");
    await navigator.serviceWorker.ready;
    if (notificationsEnabled(userId)) {
      await registration.showNotification("New Tweet", options);
    }
  }
}

// Coordinate tabs so a single tweet produces at most one popup per account.
const memorySeen = new Set<string>();
export async function notifyTweet(userId: string, id: string, content: string) {
  if (!notificationsEnabled(userId) || !matchesNotificationKeyword(content)) return false;
  const claim = () => {
    if (!notificationsEnabled(userId)) return false;
    const key = `twiller:notification-seen:${userId}`;
    const memoryKey = `${userId}:${id}`;
    if (memorySeen.has(memoryKey)) return false;
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) || "[]");
      const seen = Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
      if (seen.includes(id)) return false;
      localStorage.setItem(key, JSON.stringify([...seen, id].slice(-500)));
    } catch {
      // Keep an in-memory fallback when storage is unavailable.
    }
    memorySeen.add(memoryKey);
    if (memorySeen.size > 1000) memorySeen.delete(memorySeen.values().next().value!);
    return true;
  };
  const claimed = navigator.locks
    ? await navigator.locks.request(`twiller-notifications-${userId}`, claim)
    : claim();
  if (!claimed || !notificationsEnabled(userId)) return false;
  void showTweetNotification(userId, id, content).catch(() => {
    // The in-app notification can still be displayed if native delivery fails.
  });
  return true;
}
