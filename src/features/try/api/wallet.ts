/**
 * The visitor's AI, through TensorPass's AI Wallet extension and the AI Connect core package. The
 * credentials stay in the wallet: the page asks the wallet to connect, and each answer runs on the account
 * the visitor picked for this site.
 */

import { AiConnect } from '@tensorpass/aiconnect';

let client: AiConnect | null = null;

/**
 * The page holds one client, which the first call builds. The home page builds it as it loads (main.tsx), and the
 * Try it page uses it. The site key comes from VITE_TENSORPASS_SITE_KEY, which Vite writes into the bundle at build
 * time.
 */
export const wallet = (): AiConnect => {
  client ??= new AiConnect({ siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY });
  return client;
};
