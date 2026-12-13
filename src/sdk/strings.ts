import { defineStrings, formatCount, plural } from '@/i18n/catalog';

/** What the device session tells the person: why a device did not open, and the notices of its events. */
export const sessionStrings = defineStrings({
  en: {
    forgotten: 'The relay no longer knows the device of this browser. '
      + 'Its keys are set aside in this browser, and you can create a new device.',
    openFailed: (detail: string) => `The relay could not open this device: ${detail}`,
    notReady: 'The device is not ready yet.',
    saveFailed: 'This browser could not save the device. Recent changes may be lost after a reload.',
    joinDeclined: 'Your request to join was declined.',
    changeRefused: (reason: string) => `The relay refused the change, which was undone: ${reason}`,
    adminPending: 'Your admin role is being set up. Try again in a moment.',
    inviteExpired: 'This invite link has expired or was revoked. Ask a member of the room for a new one.',
    attachmentTooLarge: (limit: string) => `This file is larger than the ${limit} a message carries.`,
    historyShared: (name: string, count: number) =>
      `${name} shared ${formatCount(count)} earlier ${plural(count, { one: 'message', other: 'messages' })}.`,
  },
  fr: {
    forgotten: 'Le relais ne connaît plus l’appareil de ce navigateur. '
      + 'Ses clés restent mises de côté dans ce navigateur, et vous pouvez créer un nouvel appareil.',
    openFailed: (detail: string) => `Le relais n’a pas pu ouvrir cet appareil : ${detail}`,
    notReady: 'L’appareil n’est pas encore prêt.',
    saveFailed: 'Ce navigateur n’a pas pu enregistrer l’appareil. Les derniers changements risquent d’être perdus '
      + 'au prochain rechargement.',
    joinDeclined: 'Votre demande pour rejoindre le salon a été refusée.',
    changeRefused: (reason: string) => `Le relais a refusé la modification, qui a été annulée : ${reason}`,
    adminPending: 'Votre rôle d’administrateur se met en place. Réessayez dans un instant.',
    inviteExpired: 'Ce lien d’invitation a expiré ou a été révoqué. Demandez-en un nouveau à un membre du salon.',
    attachmentTooLarge: (limit: string) => `Ce fichier dépasse les ${limit} qu’un message transporte.`,
    historyShared: (name: string, count: number) =>
      `${name} a partagé ${formatCount(count)} `
      + `${plural(count, { one: 'message antérieur', other: 'messages antérieurs' })}.`,
  },
});
