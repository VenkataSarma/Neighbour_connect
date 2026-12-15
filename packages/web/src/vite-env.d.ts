/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_GOOGLE_CLIENT_ID?: string
  readonly VITE_MOBILE_REPO?: string
  readonly VITE_MOBILE_RELEASE_TAG?: string
  readonly VITE_MOBILE_APK_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}