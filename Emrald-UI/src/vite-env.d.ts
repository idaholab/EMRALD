/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DOCS_URL: string;
  /** True when built by the Tauri CLI (desktop app); false for the website build. */
  readonly VITE_TAURI: boolean;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
