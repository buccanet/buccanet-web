import { defineStrings } from '@/i18n/catalog';

/** What the page says while it opens the person's device, and why a page asks for a name first. */
export const appStrings = defineStrings({
  en: {
    opening: 'Opening your device…',
    elsewhere: 'Buccanet is open in another tab of this browser.',
    openFailed: 'This device could not be opened. Its keys stay in this browser.',
    joinReason: 'Pick a name to join this room. Your keys are created in this browser.',
    linkReason: 'Pick a name for this device. It then joins your account on your other device.',
    contactReason: 'Pick a name to add this contact. Your keys are created in this browser.',
  },
  fr: {
    opening: 'Ouverture de votre appareil…',
    elsewhere: 'Buccanet est ouvert dans un autre onglet de ce navigateur.',
    openFailed: 'Cet appareil n’a pas pu être ouvert. Ses clés restent dans ce navigateur.',
    joinReason: 'Choisissez un nom pour rejoindre ce salon. Vos clés sont créées dans ce navigateur.',
    linkReason: 'Choisissez un nom pour cet appareil. Il rejoint ensuite votre compte depuis votre autre appareil.',
    contactReason: 'Choisissez un nom pour ajouter ce contact. Vos clés sont créées dans ce navigateur.',
  },
});
