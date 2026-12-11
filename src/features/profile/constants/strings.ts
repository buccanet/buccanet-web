import { defineStrings } from '@/i18n/catalog';

/** What the profile tells the person: its button, its dialog and why a photo could not be used. */
export const profileStrings = defineStrings({
  en: {
    wordmark: 'buccanet',
    openProfile: 'Your profile',
    online: 'online',
    connecting: 'connecting…',
    offline: 'offline',
    title: 'Profile',
    photoNote: 'Your photo shows to the members of your rooms and on your other devices.',
    changePhoto: 'Change photo',
    choosePhoto: 'Choose photo',
    removePhoto: 'Remove photo',
    updating: 'Updating your photo in your rooms…',
    cannotOpen: 'This browser cannot open that file as an image. Choose a JPEG, PNG or WebP photo.',
    cannotDraw: 'This browser cannot draw the photo.',
    cannotEncode: 'This browser cannot encode the photo.',
    tooLarge: (kilobytes: string) =>
      `This photo stays above ${kilobytes} KB at the lowest quality. Choose a simpler image.`,
  },
  fr: {
    wordmark: 'buccanet',
    openProfile: 'Votre profil',
    online: 'en ligne',
    connecting: 'connexion…',
    offline: 'hors ligne',
    title: 'Profil',
    photoNote: 'Votre photo est visible des membres de vos salons et sur vos autres appareils.',
    changePhoto: 'Changer de photo',
    choosePhoto: 'Choisir une photo',
    removePhoto: 'Retirer la photo',
    updating: 'Mise à jour de votre photo dans vos salons…',
    cannotOpen: 'Ce navigateur ne peut pas ouvrir ce fichier comme une image. Choisissez une photo JPEG, PNG '
      + 'ou WebP.',
    cannotDraw: 'Ce navigateur ne peut pas dessiner la photo.',
    cannotEncode: 'Ce navigateur ne peut pas encoder la photo.',
    tooLarge: (kilobytes: string) =>
      `Cette photo dépasse ${kilobytes} Ko même à la qualité la plus basse. Choisissez une image plus simple.`,
  },
});
