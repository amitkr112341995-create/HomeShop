import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.homeshop.app',
  appName: 'HomeShop',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#0F1B4C',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
