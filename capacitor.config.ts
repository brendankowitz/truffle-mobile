import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.brendankowitz.trufflewick',
  appName: 'Trufflewick',
  webDir: 'dist',
  ios: {
    // The app insets itself via env(safe-area-inset-*); letting WKWebView also
    // inset the content would double the padding.
    contentInset: 'never',
    backgroundColor: '#e9dfc4',
  },
};

export default config;
