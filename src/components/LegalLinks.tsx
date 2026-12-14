import { common } from '@/i18n/common';

export const TERMS_URL = 'https://buccanet.com/terms';
export const PRIVACY_URL = 'https://buccanet.com/privacy';

const LINK = 'tap-zone hover:text-fg hover:underline';

interface LegalLinksProps {
  className?: string;
  /** The page's one legal navigation; a copy inside a dialog is plain links, so the page keeps a single landmark. */
  landmark?: boolean;
}

/** The Terms of Use and the Privacy Policy on buccanet.com, on the app's legal line. */
export const LegalLinks = ({ className = '', landmark = true }: LegalLinksProps) => {
  const Wrapper = landmark ? 'nav' : 'p';
  return (
    <Wrapper
      aria-label={landmark ? common.legal : undefined}
      className={`flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted ${className}`}
    >
      <a className={LINK} href={TERMS_URL} target="_blank" rel="noopener">{common.terms}</a>
      <a className={LINK} href={PRIVACY_URL} target="_blank" rel="noopener">{common.privacyPolicy}</a>
    </Wrapper>
  );
};
