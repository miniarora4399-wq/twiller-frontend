"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { notificationsSupported, setNotificationsEnabled, useNotificationPreference } from "@/lib/notifications";

export default function NotificationToggle({ userId }: { userId: string }) {
  const enabled = useNotificationPreference(userId);
  const { t } = useLanguage();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setMessage("");
    if (enabled) {
      if (!setNotificationsEnabled(userId, false)) setMessage("Unable to save your preference.");
      return;
    }
    if (!notificationsSupported()) {
      setMessage("Browser notifications require a supported browser and a secure connection.");
      return;
    }
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Allow notifications in your browser to enable this feature.");
      } else if (!setNotificationsEnabled(userId, true)) {
        setMessage("Unable to save your preference.");
      }
    } catch {
      setMessage("Browser notifications are unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h3 className="font-semibold">{t("notifications")}</h3>
      <p className="text-sm text-gray-500">{t("tweetNotifications")}</p>
      <button type="button" aria-pressed={enabled} disabled={busy || !userId}
        onClick={toggle} className="mt-2 px-4 py-2 rounded-lg bg-blue-500 text-white">
        {enabled ? t("on") : t("off")}
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
