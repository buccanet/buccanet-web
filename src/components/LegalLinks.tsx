export const TERMS_URL = 'https://buccanet.com/terms';
export const PRIVACY_URL = 'https://buccanet.com/privacy';

const LINK = 'hover:text-chalk hover:underline';

/** The Terms of Use and the Privacy Policy on buccanet.com, on the app's legal line. */
export const LegalLinks = ({ className = '' }: { className?: string }) => (
  <nav aria-label="Legal" className={`flex flex-wrap gap-x-3 gap-y-1 text-xs text-chalk-2 ${className}`}>
    <a className={LINK} href={TERMS_URL} target="_blank" rel="noopener">Terms of Use</a>
    <a className={LINK} href={PRIVACY_URL} target="_blank" rel="noopener">Privacy Policy</a>
  </nav>
);
