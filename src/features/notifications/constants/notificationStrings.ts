import { defineStrings } from '@/i18n/catalog';

/** The words of the browser's notifications. */
export const notificationStrings = defineStrings({
  en: {
    newMessage: 'New message',
    settingsTitle: 'Notifications',
    settingsHint: 'Rooms follow these unless you chose a level for one in its info. All your devices follow them.',
    direct: 'Direct chats',
    groups: 'Groups',
    reactions: 'Reactions to your messages',
    reactionsHint: 'A room on mentions only or off shows none.',
    newReaction: 'New reaction',
    reply: 'Reply',
    replyPlaceholder: 'Write a reply',
    reacted: (name: string, emoji: string, excerpt: string) => `${name} reacted ${emoji} to: ${excerpt}`,
    offerTitle: 'Know when a message arrives',
    offerBody: 'This browser can show a notification per room while Buccanet is open in a tab.',
    turnOn: 'Turn on',
    notNow: 'Not now',
  },
  fr: {
    newMessage: 'Nouveau message',
    settingsTitle: 'Notifications',
    settingsHint: 'Les salons suivent ces réglages, sauf si vous en avez choisi un dans leurs infos. '
      + 'Tous vos appareils les suivent.',
    direct: 'Discussions directes',
    groups: 'Groupes',
    reactions: 'Réactions à vos messages',
    reactionsHint: 'Un salon en mentions seulement ou désactivé n’en montre aucune.',
    newReaction: 'Nouvelle réaction',
    reply: 'Répondre',
    replyPlaceholder: 'Écrire une réponse',
    reacted: (name: string, emoji: string, excerpt: string) => `${name} a réagi ${emoji} à : ${excerpt}`,
    offerTitle: 'Savoir quand un message arrive',
    offerBody: 'Ce navigateur peut afficher une notification par salon tant que Buccanet est ouvert dans un onglet.',
    turnOn: 'Activer',
    notNow: 'Plus tard',
  },
});
