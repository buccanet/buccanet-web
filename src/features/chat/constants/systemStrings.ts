import { defineStrings } from '@/i18n/catalog';

/** What happened to a room, as its members read it among the messages. */
export const systemStrings = defineStrings({
  en: {
    joined: (name: string) => `${name} joined`,
    youJoined: 'You joined',
    left: (name: string) => `${name} left`,
    adminAdded: (name: string) => `${name} is now an admin`,
    adminRemoved: (name: string) => `${name} is no longer an admin`,
    title: (title: string) => `The room is now called “${title}”`,
    description: 'The room’s description changed',
    photo: 'The room’s photo changed',
    adminsOnlyOn: 'Only admins can send messages now',
    adminsOnlyOff: 'Everyone can send messages again',
    disappearingOn: (span: string) => `New messages disappear after ${span}`,
    disappearingOff: 'New messages no longer disappear',
    historyOn: 'New members receive the latest messages',
    historyOff: 'New members no longer receive earlier messages',
  },
  fr: {
    joined: (name: string) => `${name} a rejoint le salon`,
    youJoined: 'Vous avez rejoint le salon',
    left: (name: string) => `${name} a quitté le salon`,
    adminAdded: (name: string) => `${name} est maintenant administrateur`,
    adminRemoved: (name: string) => `${name} n’est plus administrateur`,
    title: (title: string) => `Le salon s’appelle maintenant « ${title} »`,
    description: 'La description du salon a changé',
    photo: 'La photo du salon a changé',
    adminsOnlyOn: 'Seuls les administrateurs peuvent maintenant envoyer des messages',
    adminsOnlyOff: 'Tout le monde peut de nouveau envoyer des messages',
    disappearingOn: (span: string) => `Les nouveaux messages disparaissent après ${span}`,
    disappearingOff: 'Les nouveaux messages ne disparaissent plus',
    historyOn: 'Les nouveaux membres reçoivent les derniers messages',
    historyOff: 'Les nouveaux membres ne reçoivent plus les messages précédents',
  },
});
