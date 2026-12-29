"use client";

import { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { setNotificationsEnabled, useNotificationPreference } from "@/lib/notifications";

export default function NotificationToggle({ userId }: { userId: string }) {
  const enabled = useNotificationPreference(userId);
  const { t } = useLanguage();
  const [message, setMessage] = useState("");
  function toggle() {
    setMessage("");
    if (!setNotificationsEnabled(userId, !enabled)) setMessage("Unable to save your preference.");
  }

  return (
    <div>
      <h3 className="font-semibold">{t("notifications")}</h3>
      <p className="text-sm text-gray-500">{t("tweetNotifications")}</p>
      <button type="button" aria-pressed={enabled} disabled={!userId}
        onClick={toggle} className="mt-2 px-4 py-2 rounded-lg bg-blue-500 text-white">
        {enabled ? t("on") : t("off")}
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
