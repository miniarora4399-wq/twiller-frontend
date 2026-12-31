"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { translateTweet } from "@/lib/tweetTranslation";

export default function TranslatedTweetText({ id, content }: { id: string; content: string }) {
  const { language } = useLanguage();
  const [translation, setTranslation] = useState<{ key: string; text: string } | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const key = JSON.stringify([id, content, language]);
  useEffect(() => {
    let active = true;
    setShowOriginal(false);
    if (id && typeof content === "string" && content.trim()) {
      void translateTweet(id, content, language).then(text => {
        if (active) setTranslation({ key, text });
      }).catch(() => { if (active) setTranslation(null); });
    }
    return () => { active = false; };
  }, [id, content, language, key]);
  const translated = translation?.key === key ? translation.text : null;
  return (
    <div className="text-white mb-3 leading-relaxed whitespace-pre-wrap break-words">
      {showOriginal ? content : translated ?? content}
      {translated !== null && translated !== content && (
        <button type="button" className="block mt-1 text-xs text-blue-400 hover:underline"
          onClick={() => setShowOriginal(value => !value)}>
          {showOriginal ? "Show translation" : "Show original"}
        </button>
      )}
    </div>
  );
}
