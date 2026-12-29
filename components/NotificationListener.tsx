"use client";

import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { notifyTweet, useNotificationPreference } from "@/lib/notifications";
import { openTweet, refreshFeed } from "@/lib/feedEvents";
import styles from "./NotificationListener.module.css";

type TweetNotice = { id: string; content: string };

function Notice({ notice, dismiss }: { notice: TweetNotice; dismiss: () => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(dismiss, 8000);
    return () => window.clearTimeout(timer);
  }, [paused, dismiss]);

  return (
    <div className={styles.notice}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}>
      <span className={styles.icon} aria-hidden="true"><Bell size={18} /></span>
      <button type="button" className={styles.content} onClick={() => openTweet(notice.id)}
        aria-label={`View tweet: ${notice.content}`}>
        <strong>New Tweet</strong>
        <span className={styles.body}>{notice.content}</span>
        <span className={styles.viewLink}>View tweet</span>
      </button>
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  );
}

function NotificationStream({ userId }: { userId: string }) {
  const [notices, setNotices] = useState<TweetNotice[]>([]);

  useEffect(() => {
    if (!("EventSource" in window)) return;
    let active = true;
    const stream = new EventSource("/api/backend/notifications/stream");
    const onTweet = (event: MessageEvent<string>) => {
      try {
        const data: unknown = JSON.parse(event.data);
        if (!data || typeof data !== "object") return;
        const { id, content } = data as { id?: unknown; content?: unknown };
        if (typeof id !== "string" || typeof content !== "string") return;
        refreshFeed();
        void notifyTweet(userId, id, content).then((claimed) => {
          if (claimed && active) {
            setNotices((previous) => [...previous.filter((item) => item.id !== id), { id, content }].slice(-3));
          }
        }).catch(() => {});
      } catch {
        // Ignore malformed stream messages.
      }
    };
    stream.addEventListener("tweet", onTweet);
    return () => {
      active = false;
      stream.removeEventListener("tweet", onTweet);
      stream.close();
    };
  }, [userId]);

  const dismiss = (id: string) => setNotices((previous) => previous.filter((item) => item.id !== id));

  return (
    <div className={styles.stack} aria-live="polite" aria-relevant="additions">
      {notices.map((notice) => (
        <Notice key={notice.id} notice={notice} dismiss={() => dismiss(notice.id)} />
      ))}
    </div>
  );
}

export default function NotificationListener() {
  const { user } = useAuth();
  const userId = user?._id || "";
  const enabled = useNotificationPreference(userId);
  return enabled && userId ? <NotificationStream key={userId} userId={userId} /> : null;
}
