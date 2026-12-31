"use client";

import {
    createContext,
    useContext,
    useState,
    useEffect,
    type ReactNode,
} from "react";

import { TranslationKey, translations } from "@/lib/translations";

type Language = keyof typeof translations;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new (Intl as unknown as { Segmenter: new (locale?: string, options?: { granularity: string }) => {
        segment: (text: string) => Iterable<{ segment: string }>
      } }).Segmenter(undefined, { granularity: "grapheme" })
    : null;
const segments = new Map<string, string[]>();
function revealText(text: string, progress: number) {
    let parts = segments.get(text);
    if (!parts) {
        parts = segmenter ? Array.from(segmenter.segment(text), part => part.segment) : Array.from(text);
        segments.set(text, parts);
    }
    return parts.slice(0, Math.max(1, Math.ceil(parts.length * progress))).join("");
}

type LanguageContextType = {
    language : Language;
    setLanguage:(language : Language) => void;
    t:(key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextType | undefined > (
    undefined
);

export function LanguageProvider({
    children,
}:{
    children: ReactNode;
}){
    const [language, setLanguageState] = useState<Language>("en");
    const [loaded, setLoaded] = useState(false);
    const [transition, setTransition] = useState<{ id: number } | null>(null);
    const [progress, setProgress] = useState(1);

    useEffect(() => {
        const saved = localStorage.getItem("language");

        if(saved && saved in translations){
            setLanguageState(saved as Language);
        }

        setLoaded(true);
    },[]);

    const setLanguage = (newLanguage : Language) => {
        localStorage.setItem("language", newLanguage);
        if (newLanguage === language) return;
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setProgress(0);
            setTransition({ id: Date.now() });
        } else {
            setTransition(null);
            setProgress(1);
        }
        setLanguageState(newLanguage);
    };

    useEffect(() => {
        if (!transition) return;
        let frame = 0;
        let start: number | undefined;
        let last = -1;
        const tick = (time: number) => {
            start ??= time;
            const elapsed = Math.min(1, (time - start) / 750);
            if (elapsed - last >= 0.035 || elapsed === 1) {
                setProgress(elapsed);
                last = elapsed;
            }
            if (elapsed < 1) frame = window.requestAnimationFrame(tick);
            else setTransition(null);
        };
        frame = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frame);
    }, [transition]);

    const t = (key: TranslationKey) => {
        const currentTranslations = translations[language] as Partial<
            Record<TranslationKey, string>
        >;
        const fallbackTranslations = translations.en as Partial<
            Record<TranslationKey, string>
        >;

        const value = currentTranslations[key] ?? fallbackTranslations[key] ?? key;
        return transition ? revealText(value, progress) : value;
    };

    return(
        <LanguageContext.Provider value = {{language, setLanguage, t}}>
            {loaded ? children : null}
        </LanguageContext.Provider>
    );
}

export function useLanguage(){
    const context = useContext(LanguageContext);

    if(!context){
        throw new Error ("useLanguage must be used inside LanguageProvider");
    }

    return context;
}
