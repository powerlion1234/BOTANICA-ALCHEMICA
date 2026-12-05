import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.werkstatt.botanicaalchemica',
  appName: 'Botanica Alchemica',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
