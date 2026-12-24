# DIGIYAC Mobile (iOS & Android)

Native iOS & Android mobile application for **DIGIYAC** — peer-to-peer package delivery & inter-city crowd-shipping across Takoradi and Ghana (`GHS`), built with **React Native + Expo (New Architecture) + Expo Router + TypeScript**.

## Quick Start

```bash
pnpm install
cp .env.example .env
# Edit .env and set EXPO_PUBLIC_API_BASE_URL to your machine's LAN IP (e.g. http://192.168.1.50:8080)
pnpm start
```

- **Physical Phone (iOS / Android):** Scan the QR code with **Expo Go** (or build a Development Client via EAS).
- **Android Emulator:** `pnpm run android`
- **iOS Simulator (macOS):** `pnpm run ios`
- **Typecheck:** `pnpm typecheck`

## Architecture

- `app/` — File-based **Expo Router** navigation:
  - `(auth)/welcome.tsx` — Role-first chooser (*I want to send* / *I'm a courier*) with native haptics
  - `(auth)/login.tsx` & `(auth)/signup.tsx` — Wired to `digiyac-backend` `/api/v1/auth/**`
  - `(tabs)/` — Native 4-tab shell (`Home`, `Send`, `Activity`, `Courier`)
- `src/api/` — Typed API client (`client.ts`, `types.ts`) using **`expo-secure-store`** (encrypted Keychain/Keystore JWT storage) and canonical integer minor-unit `GHS` tapered pricing.
- `src/context/SessionContext.tsx` — Auth hydration & live role refresh (`CUSTOMER` -> `RUNNER` on KYC approval).
- `src/theme/tokens.ts` — Brand palette (`#7356ed` electric violet, `#0b2230` slate ink).

## Building & Shipping to App Store & Google Play (EAS)

```bash
# Install EAS CLI once
pnpm add -g eas-cli
eas login

# Internal Android APK preview
eas build --platform android --profile preview

# Production binaries (Google Play .aab & Apple App Store .ipa — builds iOS in the cloud even from Windows!)
eas build --platform all --profile production
eas submit --platform all
```

## Team Next Milestones
1. Add native maps (`@rnmapbox/maps` or `react-native-maps`) + live GPS pin picker on `Send` & live tracking screen.
2. Add background courier GPS heartbeat (`expo-location` + `expo-task-manager`) + push notifications (`expo-notifications`).
3. Wire Paystack Ghana MoMo/Card checkout and Smile ID / Dojah native Ghana Card biometric KYC SDK.
