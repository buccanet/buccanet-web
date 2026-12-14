import { defineStrings } from '@/i18n/catalog';

/** The words of the keyboard shortcuts sheet. */
export const shortcutStrings = defineStrings({
  en: {
    title: 'Keyboard shortcuts',
    open: 'Keyboard shortcuts',
    search: 'Search rooms, people and messages',
    roomSearch: 'Search in the open room',
    previousRoom: 'Previous room in the list',
    nextRoom: 'Next room in the list',
    help: 'Show these shortcuts',
    close: 'Close the open dialog, menu or search',
    escape: 'Esc',
    note: 'In the message field, Enter sends and Shift+Enter adds a line. Alt and the arrows move between rooms '
      + 'while the field is empty.',
  },
  fr: {
    title: 'Raccourcis clavier',
    open: 'Raccourcis clavier',
    search: 'Rechercher salons, personnes et messages',
    roomSearch: 'Rechercher dans le salon ouvert',
    previousRoom: 'Salon précédent de la liste',
    nextRoom: 'Salon suivant de la liste',
    help: 'Afficher ces raccourcis',
    close: 'Fermer la fenêtre, le menu ou la recherche ouverts',
    escape: 'Échap',
    note: 'Dans le champ de message, Entrée envoie et Maj+Entrée ajoute une ligne. Alt et les flèches passent '
      + 'd’un salon à l’autre quand le champ est vide.',
  },
});
