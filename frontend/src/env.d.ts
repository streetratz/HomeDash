/// <reference types="vite/client" />

declare const __APP_VERSION__: string;
declare const __BUILD_DATE__: string;
declare const __GIT_COMMIT__: string;
declare const __GIT_REPO__: string;

declare module 'virtual:changelog' {
  const changelog: string;
  export default changelog;
}

// Ambient modules for @fontsource CSS-only packages (no TS types)
declare module '@fontsource-variable/inter';
declare module '@fontsource-variable/roboto-flex';
declare module '@fontsource-variable/fira-code';
declare module '@fontsource-variable/jetbrains-mono';
declare module '@fontsource-variable/outfit';
declare module '@fontsource-variable/space-grotesk';
declare module '@fontsource-variable/dm-sans';
declare module '@fontsource/fira-sans/400.css';
declare module '@fontsource/fira-sans/500.css';
declare module '@fontsource/fira-sans/700.css';
declare module '@fontsource/poppins/400.css';
declare module '@fontsource/poppins/500.css';
declare module '@fontsource/poppins/700.css';
