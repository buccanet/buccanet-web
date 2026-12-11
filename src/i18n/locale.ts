/** The languages the app speaks, and the one this browser asks for. */

export type Locale = 'en' | 'fr';

const SUPPORTED: readonly Locale[] = ['en', 'fr'];

const isSupported = (tag: string): tag is Locale => (SUPPORTED as readonly string[]).includes(tag);

/** The first supported language among the browser's preferred ones, by their primary subtag; English otherwise. */
export const pickLocale = (languages: readonly string[]): Locale => {
  for (const language of languages) {
    const primary = language.toLowerCase().split('-')[0] ?? '';
    if (isSupported(primary)) {
      return primary;
    }
  }
  return 'en';
};

const preferred = (): readonly string[] =>
  navigator.languages.length > 0 ? navigator.languages : [navigator.language];

/** The language of this page, read once when it loads. */
export const locale: Locale = pickLocale(preferred());
