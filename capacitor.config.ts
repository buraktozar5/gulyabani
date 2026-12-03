import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gulyabani.game',
  appName: 'Gulyabani',
  webDir: 'dist',
  android: {
    backgroundColor: '#050a08',
  },
  plugins: {
    // Splash is drawn by the web boot loader; keep the native one minimal.
  },
};

export default config;
