type Detector = { detect: (text: string) => Promise<{ detectedLanguage: string; confidence: number }[]> };
type TranslatorSession = { translate: (text: string) => Promise<string> };
type Pair = { sourceLanguage: string; targetLanguage: string };
type BrowserAI = {
  LanguageDetector?: { availability: () => Promise<string>; create: () => Promise<Detector> };
  Translator?: {
    availability: (pair: Pair) => Promise<string>;
    create: (pair: Pair) => Promise<TranslatorSession>;
  };
};

export const tweetLanguages = ["en", "es", "hi", "pt", "zh", "fr"] as const;
export function supportsBrowserTranslation() {
  const ai = window as unknown as BrowserAI;
  return Boolean(ai.LanguageDetector && ai.Translator);
}

export async function prepareTranslation(target: string, userAction: boolean,
  onDownloadNeeded: () => void) {
  const ai = window as unknown as BrowserAI;
  if (!ai.LanguageDetector || !ai.Translator || !tweetLanguages.some(lang => lang === target)) {
    throw new Error("unsupported");
  }
  const detectorApi = ai.LanguageDetector;
  const translatorApi = ai.Translator;
  const sessions = new Map<string, Promise<TranslatorSession>>();
  const needed = new Set<string>();
  let notifyDownloadNeeded = onDownloadNeeded;
  const pairFor = (sourceLanguage: string) => ({ sourceLanguage, targetLanguage: target });
  // Prepare the common English source during the click that grants activation.
  const detectorPromise = userAction ? detectorApi.create() :
    detectorApi.availability().then(status => {
      if (status !== "available") throw new Error("activation required");
      return detectorApi.create();
    });
  const englishPromise = target === "en" ? Promise.resolve(null) :
    userAction ? translatorApi.create(pairFor("en")) :
      translatorApi.availability(pairFor("en")).then(status => {
        if (status !== "available") throw new Error("activation required");
        return translatorApi.create(pairFor("en"));
      });
  const [detector, english] = await Promise.all([detectorPromise, englishPromise]);
  if (english) sessions.set("en", Promise.resolve(english));
  const cache = new Map<string, Promise<string>>();
  let queue: Promise<unknown> = Promise.resolve();

  async function getSession(source: string) {
    const existing = sessions.get(source);
    if (existing) return existing;
    const pair = pairFor(source);
    const session = (async () => {
      const availability = await translatorApi.availability(pair);
      if (availability === "unavailable") throw new Error("unavailable");
      if (availability !== "available") {
        if (!needed.has(source)) { needed.add(source); notifyDownloadNeeded(); }
        throw new Error("activation required");
      }
      return translatorApi.create(pair);
    })();
    sessions.set(source, session);
    try { return await session; } catch { sessions.delete(source); throw new Error("unavailable"); }
  }

  const translate = (text: string): Promise<string> => {
    const existing = cache.get(text);
    if (existing) return existing;
    const task = queue.then(async () => {
      const results = await detector.detect(text);
      const source = results[0]?.detectedLanguage?.split("-")[0];
      if (!source || source === target || !/^[a-z]{2,3}$/.test(source)) return text;
      const session = await getSession(source);
      return session.translate(text);
    });
    queue = task.catch(() => {});
    // Failed requests must be retried after the user downloads a language pack.
    const result = task.catch(() => { cache.delete(text); return text; });
    if (cache.size >= 2000) cache.delete(cache.keys().next().value!);
    cache.set(text, result);
    return result;
  };
  return {
    translate,
    setDownloadListener(listener: () => void) { notifyDownloadNeeded = listener; },
    // Called from a click so Chrome can authorize any additional downloads.
    async enableAdditional() {
      const sources = [...needed];
      const downloads = sources.map(source => {
        const session = translatorApi.create(pairFor(source));
        sessions.set(source, session);
        return session;
      });
      const results = await Promise.allSettled(downloads);
      results.forEach((result, index) => {
        if (result.status === "fulfilled") needed.delete(sources[index]);
        else sessions.delete(sources[index]);
      });
      cache.clear();
      if (needed.size) throw new Error("download failed");
    },
  };
}

type PreparedTranslation = Awaited<ReturnType<typeof prepareTranslation>>;
const warmed = new Map<string, Promise<PreparedTranslation>>();

// Start the selected model while the click still grants browser activation.
export function warmTranslation(target: string) {
  if (!supportsBrowserTranslation() ||
      localStorage.getItem("browser-tweet-translation") !== "enabled") return;
  const promise = prepareTranslation(target, true, () => {});
  warmed.set(target, promise);
  void promise.catch(() => { if (warmed.get(target) === promise) warmed.delete(target); });
}

export function takeWarmedTranslation(target: string) {
  const promise = warmed.get(target);
  warmed.delete(target);
  return promise;
}
