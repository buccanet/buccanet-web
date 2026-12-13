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

/**
 * The pseudo locales Chrome and Android use to try right to left layouts: the strings stay in English and the page
 * lays out from the right, so a layout bound to left and right shows before a right to left language ships.
 */
const PSEUDO_BIDI = new Set(['ar-xb', 'en-xb']);

/** Which way the page reads: left to right in English and French, right to left under a pseudo bidi locale. */
export const pickDirection = (languages: readonly string[]): 'ltr' | 'rtl' =>
  PSEUDO_BIDI.has(languages[0]?.toLowerCase() ?? '') ? 'rtl' : 'ltr';

export const direction = pickDirection(preferred());
