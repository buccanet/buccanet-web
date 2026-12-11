/** A safety number of 60 digits in 12 groups of 5, as both sides read it aloud. */
export const digitGroups = (number: string): string[] => number.replace(/\D/g, '').match(/.{1,5}/g) ?? [];
