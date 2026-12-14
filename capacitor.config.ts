import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.cjchurch.app',
  appName: 'CJ Church',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
