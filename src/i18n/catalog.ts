/**
 * A typed string catalogue. Each module declares its English strings and their French translation with the same
 * shape, which the compiler checks, and reads the strings of the page's language. A string that takes values is a
 * function of them.
 */

import { locale, type Locale } from './locale';

export const defineStrings = <T extends object>(catalogue: { en: T } & Record<Exclude<Locale, 'en'>, NoInfer<T>>): T =>
  catalogue[locale];

const plurals = new Intl.PluralRules(locale);
const numbers = new Intl.NumberFormat(locale);

/** A count in the page's language, such as `1,200` or `1 200`. */
export const formatCount = (count: number): string => numbers.format(count);

/** The form of a word that goes with a count, by the page's plural rules: French says `0 membre`, English `0 members`. */
export const plural = (count: number, forms: { one: string; other: string }): string =>
  plurals.select(count) === 'one' ? forms.one : forms.other;

/** A list of names joined as the language does it: `Ada, Bob and Eve`, `Ada, Bob et Eve`. */
export const formatList = (items: readonly string[]): string =>
  new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items);
