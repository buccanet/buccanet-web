import { defineStrings } from '@/i18n/catalog';

/** The words of the browser's notifications. */
export const notificationStrings = defineStrings({
  en: {
    newMessage: 'New message',
    newReaction: 'New reaction',
    reacted: (name: string, emoji: string, excerpt: string) => `${name} reacted ${emoji} to: ${excerpt}`,
    offerTitle: 'Know when a message arrives',
    offerBody: 'This browser can show a notification per room while Buccanet is open in a tab.',
    turnOn: 'Turn on',
    notNow: 'Not now',
  },
  fr: {
    newMessage: 'Nouveau message',
    newReaction: 'Nouvelle réaction',
    reacted: (name: string, emoji: string, excerpt: string) => `${name} a réagi ${emoji} à : ${excerpt}`,
    offerTitle: 'Savoir quand un message arrive',
    offerBody: 'Ce navigateur peut afficher une notification par salon tant que Buccanet est ouvert dans un onglet.',
    turnOn: 'Activer',
    notNow: 'Plus tard',
  },
});
