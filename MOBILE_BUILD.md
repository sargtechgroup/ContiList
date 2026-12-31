# ContiList Android (APK) & iOS App Build Guide

ContiList is configured with **Capacitor** (`com.contilist.app`) so the full ContiList experience runs natively on **Android** and **iOS** with a native bottom tab bar, safe-area insets, custom app icon, and splash screen.

---

## 1. Set Your Live Backend API URL

Before building a release APK or iOS app, set `VITE_API_BASE_URL` to your deployed ContiList backend URL (for example `https://contilist.com` or `https://api.contilist.com`):

```bash
VITE_API_BASE_URL=https://contilist.com npm run build
npx cap sync
```

---

## 2. Build Android APK (2 Ways)

### Option A — Automatic Cloud Build via GitHub Actions (No Android Studio Needed)
1. Push your repo to GitHub (`git push origin main`).
2. Open your repo on GitHub → **Actions** → **Build Android APK & iOS App**.
3. Download **`ContiList-Android-APK`** (`app-debug.apk`) directly from the workflow artifacts and install it on any Android phone!

### Option B — Build Locally on Windows with Android Studio
1. Install **Android Studio** (includes Android SDK + Gradle).
2. Run:
   ```bash
   npm run build
   npx cap sync android
   npx cap open android
   ```
3. In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

## 3. Build iOS App (App Store / TestFlight)

> Apple requires macOS + Xcode to sign an `.ipa` for physical iPhones and the App Store.

1. On a Mac with Xcode (or via the included GitHub Actions `macos-latest` workflow):
   ```bash
   npm run build
   npx cap sync ios
   npx cap open ios
   ```
2. In Xcode: select your Apple Developer Team under **Signing & Capabilities**, then choose **Product → Archive** to upload to **TestFlight / App Store**.
