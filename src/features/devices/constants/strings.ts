import { defineStrings, formatCount, plural } from '@/i18n/catalog';

/** What the devices tell the person: the list, a device waiting to join, a device link and this device's deletion. */
export const devicesStrings = defineStrings({
  en: {
    title: 'Devices',
    thisDevice: '(this device)',
    unlink: 'Unlink',
    asksToJoin: (name: string) => `${name} asks to be one of your devices.`,
    screenShows: 'Its screen shows',
    letIn: 'Let it in: the codes match',
    linkDevice: 'Link a device',
    linkCopied: 'Device link copied. Open it on the new device, then let it in here once both show the same code.',
    letInDone: 'Let in. It becomes one of your devices in a moment.',
    deleteTitle: 'Delete this device?',
    deleteDevice: 'Delete this device',
    leavesRooms: 'This device leaves every room it is in. In a room where you are the only admin, another member '
      + 'becomes admin.',
    relayDeletes: 'The relay deletes what it holds for this device and refuses it from then on.',
    browserErases: "Buccanet erases this device's keys, rooms and messages from this browser.",
    onlyDevice: 'This is your only device. Your contacts and your friend names are deleted with it.',
    othersStay: (count: number) => plural(count, {
      one: 'Your other device keeps working. Your rooms and contacts stay on it.',
      other: `Your ${formatCount(count)} other devices keep working. Your rooms and contacts stay on them.`,
    }),
    unfinished: "Deleting this device didn't finish. Try again to pick up where it stopped.",
    deleteHint: 'This device leaves your rooms. The relay and this browser delete what they hold for it.',
    pageEyebrow: 'buccanet device',
    checkCode: 'Check this code',
    checkCodeBody: 'Your other device shows the same code: let this one in there. Keep this page open.',
    linkTitle: 'Link this browser to your account',
    linkBody: 'It becomes one of your devices, with your contacts and direct chats.',
    linkBrowser: 'Link this browser',
  },
  fr: {
    title: 'Appareils',
    thisDevice: '(cet appareil)',
    unlink: 'Dissocier',
    asksToJoin: (name: string) => `${name} demande à devenir l’un de vos appareils.`,
    screenShows: 'Son écran affiche',
    letIn: 'Autoriser cet appareil : les codes correspondent',
    linkDevice: 'Associer un appareil',
    linkCopied: 'Lien d’appareil copié. Ouvrez-le sur le nouvel appareil, puis autorisez-le ici quand les deux '
      + 'affichent le même code.',
    letInDone: 'Appareil autorisé. Il rejoint vos appareils dans un instant.',
    deleteTitle: 'Supprimer cet appareil ?',
    deleteDevice: 'Supprimer cet appareil',
    leavesRooms: 'Cet appareil quitte tous les salons où il se trouve. Dans un salon où vous êtes le seul '
      + 'administrateur, un autre membre devient administrateur.',
    relayDeletes: 'Le relais supprime ce qu’il détient pour cet appareil et le refuse désormais.',
    browserErases: 'Buccanet efface de ce navigateur les clés, les salons et les messages de cet appareil.',
    onlyDevice: 'C’est votre seul appareil. Vos contacts et vos noms d’ami sont supprimés avec lui.',
    othersStay: (count: number) => plural(count, {
      one: 'Votre autre appareil continue de fonctionner. Vos salons et vos contacts y restent.',
      other: `Vos ${formatCount(count)} autres appareils continuent de fonctionner. Vos salons et vos contacts y `
        + 'restent.',
    }),
    unfinished: 'La suppression de cet appareil n’est pas allée à son terme. Réessayez pour la reprendre là où elle '
      + 's’est arrêtée.',
    deleteHint: 'Cet appareil quitte vos salons. Le relais et ce navigateur suppriment ce qu’ils détiennent pour lui.',
    pageEyebrow: 'appareil buccanet',
    checkCode: 'Vérifiez ce code',
    checkCodeBody: 'Votre autre appareil affiche le même code : autorisez celui-ci depuis cet autre appareil. '
      + 'Gardez cette page ouverte.',
    linkTitle: 'Associer ce navigateur à votre compte',
    linkBody: 'Il devient l’un de vos appareils, avec vos contacts et vos discussions directes.',
    linkBrowser: 'Associer ce navigateur',
  },
});
