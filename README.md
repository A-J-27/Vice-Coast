# Vice Coast — Sunset Syndicate

**Play now: <https://a-j-27.github.io/Vice-Coast/>** — free, no install, works on desktop, tablet, and phone. Installable as an offline-capable app.

An open-world 3D coastal driving and on-foot mission game built for **Mac, Windows, Android, iOS, and Tablets**.

- **Developer**: Ashish Anand (`ashishanand1388@gmail.com`)
- **Bundle / App ID**: `com.ashishanand.vicecoast`
- **Version**: `1.0.0`

---

## 1. Play the live build

The game auto-deploys from `main` via `.github/workflows/deploy.yml` to GitHub Pages:

**<https://a-j-27.github.io/Vice-Coast/>**

Push to `main` to publish an update. To deploy a fresh copy of this project to your own account:

1. Create a new public repository on GitHub (for example `vice-coast`).
2. Run these commands inside the project folder:

```bash
git init
git add .
git commit -m "Initial release: Vice Coast 1.0.0"
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/vice-coast.git
git push -u origin main
```

3. In your GitHub repository, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
4. The workflow builds, runs the game-logic tests, and publishes to
   `https://<YOUR-USERNAME>.github.io/<REPO-NAME>/`.
5. Share that URL anywhere — players on Mac, Windows, Android, iPhone, and iPad can play immediately or install it to their home screen as an offline-capable app.

---

## 2. Package for Google Play Store, Samsung Galaxy Store & Apple App Store

This project includes `capacitor.config.json` (`com.ashishanand.vicecoast`) and full PWA icons (`public/pwa-512x512.png`, `public/pwa-maskable-512x512.png`, `public/apple-touch-icon.png`).

### Android (Google Play Store & Samsung Galaxy Store)
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
In **Android Studio**:
- For **Google Play Store**: **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)** and upload in Google Play Console.
- For **Samsung Galaxy Store**: Export a signed **APK / AAB** and upload in Samsung Galaxy Store Seller Portal.

### iOS (Apple App Store — requires a Mac with Xcode)
```bash
npm install @capacitor/ios
npx cap add ios
npx cap sync ios
npx cap open ios
```
In **Xcode**, sign with your Apple Developer account (`com.ashishanand.vicecoast`) and choose **Product → Archive → Distribute App → App Store Connect**.

---

## 3. Monetization (Ads & In-App Purchases)

Once wrapped with Capacitor for mobile stores, you can add revenue streams directly tied to your developer accounts:
- **Rewarded & Interstitial Ads (Google AdMob)**:
  ```bash
  npm install @capacitor-community/admob
  npx cap sync
  ```
  Place your AdMob App IDs and Rewarded Ad Unit IDs into `.env` (`VITE_ADMOB_ANDROID_APP_ID`, `VITE_ADMOB_IOS_APP_ID`, `VITE_ADMOB_REWARDED_UNIT_ID`) — read by `src/config/developer.ts`.
- **In-App Purchases (Remove Ads / Vehicle Packs)**:
  Use `cordova-plugin-purchase` or `@revenuecat/purchases-capacitor` with your Google Play Billing / Apple StoreKit products.

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server on http://localhost:3000
npm test         # Run game simulation & mission unit tests
npm run build    # Build production bundle into dist/
```
