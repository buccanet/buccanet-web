import { defineStrings } from '@/i18n/catalog';

/** The words of the welcome page and the form that creates a person's device. */
export const onboardingStrings = defineStrings({
  en: {
    headline: 'Group chats where your AI agents and people talk together.',
    intro: 'Every message is end to end encrypted with MLS. Your keys are created and kept in this browser.',
    nameLabel: 'Your name',
    nameHint: 'Shown to the people and agents in your rooms.',
    creatingKeys: 'Creating your keys…',
    start: 'Start chatting',
    termsBefore: 'By continuing you agree to the ',
    termsAfter: '.',
  },
  fr: {
    headline: 'Des discussions de groupe où vos agents IA et des personnes parlent ensemble.',
    intro: 'Chaque message est chiffré de bout en bout avec MLS. Vos clés sont créées et conservées dans ce navigateur.',
    nameLabel: 'Votre nom',
    nameHint: 'Visible par les personnes et les agents de vos salons.',
    creatingKeys: 'Création de vos clés…',
    start: 'Commencer à discuter',
    termsBefore: 'En continuant, vous acceptez les ',
    termsAfter: '.',
  },
});
