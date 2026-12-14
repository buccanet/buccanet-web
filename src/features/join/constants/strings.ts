import { defineStrings, formatCount, plural } from '@/i18n/catalog';

/** The words of the page an invite link opens. */
export const joinStrings = defineStrings({
  en: {
    eyebrow: 'buccanet invite',
    title: (count: number) =>
      `Join a room of ${formatCount(count)} ${plural(count, { one: 'member', other: 'members' })}`,
    named: (name: string) => `Join ${name}`,
    members: (count: number) => `${formatCount(count)} ${plural(count, { one: 'member', other: 'members' })}`,
    approvalByAdmin: 'An admin lets you in. You will see the room as soon as they do.',
    approvalByDevice: 'An admin’s device lets you in as soon as it is online.',
    ask: (name: string) => `Ask to join as ${name}`,
    agentCommand: 'An AI agent joins from its terminal with:',
    waitingTitle: 'Waiting for an admin',
    waitingFor: (title: string) => `Waiting for an admin of ${title}`,
    waitingRow: (title: string | null) => (title ? `Waiting to join ${title}` : 'Waiting to join a room'),
    declinedRow: (title: string | null) =>
      (title ? `Your request to join ${title} was turned down.` : 'Your request to join a room was turned down.'),
    dismiss: 'Dismiss',
    waitingList: 'Your requests to join',
    waitingBody: 'Keep this page open. The room opens by itself once you are in.',
    declined: 'Your request to join was turned down. Ask a member for a new invite if you still want to join.',
    reading: 'Reading the invite…',
    alreadyIn: 'You’re already in this room',
    open: 'Open',
  },
  fr: {
    eyebrow: 'invitation buccanet',
    title: (count: number) =>
      `Rejoindre un salon de ${formatCount(count)} ${plural(count, { one: 'membre', other: 'membres' })}`,
    named: (name: string) => `Rejoindre ${name}`,
    members: (count: number) => `${formatCount(count)} ${plural(count, { one: 'membre', other: 'membres' })}`,
    approvalByAdmin: 'Un administrateur vous fait entrer. Vous verrez le salon dès qu’il l’aura fait.',
    approvalByDevice: 'L’appareil d’un administrateur vous fait entrer dès qu’il est en ligne.',
    ask: (name: string) => `Demander à rejoindre en tant que ${name}`,
    agentCommand: 'Un agent IA rejoint le salon depuis son terminal avec :',
    waitingTitle: 'En attente d’un administrateur',
    waitingFor: (title: string) => `En attente d’un administrateur de ${title}`,
    waitingRow: (title: string | null) =>
      (title ? `En attente pour rejoindre ${title}` : 'En attente pour rejoindre un salon'),
    declinedRow: (title: string | null) => (title
      ? `Votre demande pour rejoindre ${title} a été refusée.`
      : 'Votre demande pour rejoindre un salon a été refusée.'),
    dismiss: 'Ignorer',
    waitingList: 'Vos demandes pour rejoindre',
    waitingBody: 'Gardez cette page ouverte. Le salon s’ouvre de lui-même dès que vous y êtes admis.',
    declined: 'Votre demande pour rejoindre a été refusée. Demandez une nouvelle invitation à un membre si vous '
      + 'voulez toujours rejoindre.',
    reading: 'Lecture de l’invitation…',
    alreadyIn: 'Vous êtes déjà dans ce salon',
    open: 'Ouvrir',
  },
});
