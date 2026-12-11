import { defineStrings } from '@/i18n/catalog';
import type { ReportReason } from '@/sdk/types';

/** What the report dialog tells the person: who reads the report, the reasons, the outcome and the failures. */
export const reportStrings = defineStrings({
  en: {
    title: (name: string) => `Report ${name}`,
    messageTitle: (name: string) => `Report ${name}'s message`,
    disclosure: (name: string) =>
      `The Buccanet maintainers receive ${name}'s name and devices, the reason and your words.`,
    quotesMessage: 'The report quotes the text of this message.',
    noNotice: (name: string) => `${name} gets no notice of the report.`,
    reason: 'Reason',
    reasons: {
      spam: 'Spam',
      harassment: 'Harassment',
      sexualContent: 'Sexual content',
      violence: 'Violence',
      illegalContent: 'Illegal content',
      other: 'Something else',
    } satisfies Record<ReportReason, string>,
    details: 'Details',
    detailsHint: 'Optional. What happened, in your own words.',
    alsoBlock: (name: string) => `Also block ${name}`,
    alsoBlockHint: 'They leave your contacts, and your devices delete their invitations unread.',
    sending: 'Sending…',
    send: 'Send report',
    sent: 'Report sent. The Buccanet maintainers review it within 24 hours.',
    blockFailed: (name: string) => `Blocking ${name} didn't work. Try Block again.`,
    rateLimited: 'This device sent 10 reports in the last hour. Try again later.',
    failed: "That report didn't go through. Try again.",
  },
  fr: {
    title: (name: string) => `Signaler ${name}`,
    messageTitle: (name: string) => `Signaler le message de ${name}`,
    disclosure: (name: string) =>
      `Les mainteneurs de Buccanet reçoivent le nom et les appareils de ${name}, le motif et vos explications.`,
    quotesMessage: 'Le signalement cite le texte de ce message.',
    noNotice: (name: string) => `${name} ne reçoit aucune notification du signalement.`,
    reason: 'Motif',
    reasons: {
      spam: 'Spam',
      harassment: 'Harcèlement',
      sexualContent: 'Contenu sexuel',
      violence: 'Violence',
      illegalContent: 'Contenu illégal',
      other: 'Autre motif',
    },
    details: 'Détails',
    detailsHint: 'Facultatif. Ce qui s’est passé, avec vos propres mots.',
    alsoBlock: (name: string) => `Bloquer aussi ${name}`,
    alsoBlockHint: 'Cette personne quitte vos contacts et vos appareils suppriment ses invitations sans les lire.',
    sending: 'Envoi…',
    send: 'Envoyer le signalement',
    sent: 'Signalement envoyé. Les mainteneurs de Buccanet l’examinent sous 24 heures.',
    blockFailed: (name: string) => `Le blocage de ${name} n’a pas abouti. Utilisez Bloquer une nouvelle fois.`,
    rateLimited: 'Cet appareil a envoyé 10 signalements au cours de la dernière heure. Réessayez plus tard.',
    failed: 'Ce signalement n’a pas abouti. Réessayez.',
  },
});
