/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Set when the page is hosted inside another site: adds a link back to it. */
  readonly VITE_HOME_URL?: string;
  readonly VITE_HOME_LABEL?: string;
}
