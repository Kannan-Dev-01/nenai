import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.nenai.app',
  appName: 'Nenai',
  webDir: 'dist',
  android: {
    // Nenai is offline-only: nothing leaves the phone.
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 500,
      backgroundColor: '#0d1218',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      splashFullScreen: true,
    },
    StatusBar: { style: 'DARK', overlaysWebView: true },
  },
};

export default config;
