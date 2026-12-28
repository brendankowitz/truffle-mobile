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
    // The page already lets two fingers enlarge it. Capacitor turns that off unless asked.
    zoomEnabled: true,
  },
  plugins: {
    SystemBars: {
      // The game stays light at the top, so the status bar keeps dark text in Dark Mode too.
      style: 'LIGHT',
    },
  },
};

export default config;
