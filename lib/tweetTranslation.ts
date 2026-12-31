type Detector = { detect: (text: string) => Promise<{ detectedLanguage: string; confidence: number }[]> };
type TranslatorSession = { translate: (text: string) => Promise<string> };
type Pair = { sourceLanguage: string; targetLanguage: string };
type BrowserAI = {
  LanguageDetector?: {
    availability: () => Promise<string>;
    create: () => Promise<Detector>;
  };
  Translator?: {
    availability: (pair: Pair) => Promise<string>;
    create: (pair: Pair) => Promise<TranslatorSession>;
  };
};

const languages = ["en", "es", "hi", "pt", "zh", "fr"];
export function supportsBrowserTranslation() {
  const ai = window as unknown as BrowserAI;
  return Boolean(ai.LanguageDetector && ai.Translator);
}

export async function prepareTranslation(target: string, userAction: boolean) {
  const ai = window as unknown as BrowserAI;
  if (!ai.LanguageDetector || !ai.Translator) throw new Error("unsupported");
  const detectorApi = ai.LanguageDetector;
  const translatorApi = ai.Translator;
  const pairs = languages.filter(source => source !== target)
    .map(sourceLanguage => ({ sourceLanguage, targetLanguage: target }));
  // Start downloads during the user's click when activation is required.
  const detectorPromise = userAction ? detectorApi.create() :
    detectorApi.availability().then(status => {
      if (status !== "available") throw new Error("activation required");
      return detectorApi.create();
    });
  const sessionsPromise = Promise.all(pairs.map(async pair => {
    try {
      if (!userAction && await translatorApi.availability(pair) !== "available") return null;
      return [pair.sourceLanguage, await translatorApi.create(pair)] as const;
    } catch { return null; }
  }));
  const [detector, sessions] = await Promise.all([detectorPromise, sessionsPromise]);
  const translators = new Map(sessions.filter((item): item is NonNullable<typeof item> => item !== null));
  if (!translators.size) throw new Error("activation required");
  const cache = new Map<string, Promise<string>>();
  let queue: Promise<unknown> = Promise.resolve();
  return (text: string): Promise<string> => {
    const existing = cache.get(text);
    if (existing) return existing;
    const task = queue.then(async () => {
      const results = await detector.detect(text);
      const source = results[0]?.detectedLanguage?.split("-")[0];
      if (!source || source === target || !translators.has(source)) return text;
      return translators.get(source)!.translate(text);
    }).catch(() => text);
    queue = task;
    if (cache.size >= 2000) cache.delete(cache.keys().next().value!);
    cache.set(text, task);
    return task;
  };
}
