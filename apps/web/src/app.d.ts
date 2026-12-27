declare global {
  const __APP_VERSION__: string;

  interface ImportMetaEnv {
    readonly VITE_WEB_API_URL?: string;
    readonly VITE_WEB_PORT?: string;
    readonly VITE_WEB_HOSTNAME?: string;
  }
}

export {};
