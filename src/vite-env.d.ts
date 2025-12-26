/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WEB3AUTH_CLIENT_ID: string;
  readonly VITE_PROXY_URL: string;
  readonly VITE_RAIN_API_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
