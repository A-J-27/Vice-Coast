export const DEVELOPER_CONFIG = {
  appName: 'Vice Coast',
  subtitle: 'Sunset Syndicate',
  appId: 'com.ashishanand.vicecoast',
  version: '1.0.0',
  developerName: 'Ashish Anand',
  supportEmail: 'ashishanand1388@gmail.com',
  monetization: {
    // Configure these in .env when packaging with Capacitor + @capacitor-community/admob
    admobAndroidAppId: import.meta.env.VITE_ADMOB_ANDROID_APP_ID || '',
    admobIosAppId: import.meta.env.VITE_ADMOB_IOS_APP_ID || '',
    rewardedUnitId: import.meta.env.VITE_ADMOB_REWARDED_UNIT_ID || '',
  },
} as const;
