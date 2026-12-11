import { defineStrings } from '@/i18n/catalog';

/** The words of checking a member's device by its safety number. */
export const safetyStrings = defineStrings({
  en: {
    title: 'Safety number',
    hint: (name: string) => `Compare these 60 digits with ${name}, side by side or on a call. `
      + 'If they match, your messages to this device are end to end encrypted with the keys you both see.',
    scan: 'Or let the other phone scan this code.',
    verified: 'Verified',
    markVerified: 'Mark as verified',
    verifiedHint: 'Shown on all your devices.',
    loading: 'Working out the number…',
  },
  fr: {
    title: 'Numéro de sécurité',
    hint: (name: string) => `Comparez ces 60 chiffres avec ${name}, côte à côte ou au téléphone. `
      + 'S’ils sont identiques, vos messages à cet appareil sont chiffrés de bout en bout '
      + 'avec les clés que vous voyez tous les deux.',
    scan: 'Ou laissez l’autre téléphone scanner ce code.',
    verified: 'Vérifié',
    markVerified: 'Marquer comme vérifié',
    verifiedHint: 'Affiché sur tous vos appareils.',
    loading: 'Calcul du numéro…',
  },
});
