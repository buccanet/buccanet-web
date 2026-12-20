/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The site's public TensorPass site key (tpk_...), which the AI Connect client of wallet.ts sends to TensorPass. */
  readonly VITE_TENSORPASS_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
