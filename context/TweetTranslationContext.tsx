"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLanguage } from "./LanguageContext";
import { prepareTranslation, supportsBrowserTranslation } from "@/lib/tweetTranslation";

type Translate = (text: string) => Promise<string>;
type Status = "idle" | "loading" | "ready" | "unsupported" | "error";
const Context = createContext<{ translate: Translate | null; status: Status; enable: () => void }>({
  translate: null, status: "idle", enable: () => {},
});

export function TweetTranslationProvider({ children }: { children: ReactNode }) {
  const { language } = useLanguage();
  const [translate, setTranslate] = useState<Translate | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const generation = useRef(0);

  useEffect(() => {
    const current = ++generation.current;
    setTranslate(null);
    if (!supportsBrowserTranslation()) { setStatus("unsupported"); return; }
    setStatus("idle");
    if (localStorage.getItem("browser-tweet-translation") !== "enabled") return;
    void prepareTranslation(language, false).then(fn => {
      if (generation.current === current) { setTranslate(() => fn); setStatus("ready"); }
    }).catch(() => { if (generation.current === current) setStatus("idle"); });
    return () => { generation.current++; };
  }, [language]);

  const enable = () => {
    const current = ++generation.current;
    setStatus("loading");
    void prepareTranslation(language, true).then(fn => {
      if (generation.current !== current) return;
      localStorage.setItem("browser-tweet-translation", "enabled");
      setTranslate(() => fn);
      setStatus("ready");
    }).catch(() => { if (generation.current === current) setStatus("error"); });
  };
  return <Context.Provider value={{ translate, status, enable }}>{children}</Context.Provider>;
}

export const useTweetTranslation = () => useContext(Context);

export function TweetTranslationPrompt() {
  const { status, enable } = useTweetTranslation();
  if (status === "ready") return null;
  return (
    <div className="border-b border-gray-800 px-4 py-2 text-sm text-gray-300">
      {status === "unsupported" ? "Tweet translation requires a supported Chrome browser." : (
        <>
          <span>{status === "loading" ? "Preparing browser language models…" :
            status === "error" ? "Browser translation could not start. " : "Enable on-device tweet translation. "}</span>
          {status !== "loading" && <button type="button" onClick={enable}
            className="ml-2 text-blue-400 hover:underline">Enable translation</button>}
        </>
      )}
    </div>
  );
}
