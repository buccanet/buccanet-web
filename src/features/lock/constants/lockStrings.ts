import { defineStrings } from '@/i18n/catalog';

/** The words of locked rooms and the passcode that opens them. */
export const lockStrings = defineStrings({
  en: {
    lockedTitle: 'This room is locked',
    lockedBody: 'Enter your passcode to open it. Its messages stay hidden in the list and in search.',
    passcode: 'Passcode',
    open: 'Open',
    wrong: 'That passcode is not right.',
    setTitle: 'Choose a passcode',
    setBody: 'Locked rooms open with this passcode on this browser. Only a hash of it stays here.',
    confirm: 'Passcode again',
    tooShort: (min: number) => `At least ${min} characters.`,
    mismatch: 'The two passcodes differ.',
    setAndLock: 'Set and lock',
  },
  fr: {
    lockedTitle: 'Ce salon est verrouillé',
    lockedBody: 'Saisissez votre code pour l’ouvrir. Ses messages restent cachés dans la liste et dans la recherche.',
    passcode: 'Code',
    open: 'Ouvrir',
    wrong: 'Ce code n’est pas le bon.',
    setTitle: 'Choisir un code',
    setBody: 'Les salons verrouillés s’ouvrent avec ce code dans ce navigateur. Seule son empreinte y est conservée.',
    confirm: 'Code de nouveau',
    tooShort: (min: number) => `Au moins ${min} caractères.`,
    mismatch: 'Les deux codes diffèrent.',
    setAndLock: 'Choisir et verrouiller',
  },
});
