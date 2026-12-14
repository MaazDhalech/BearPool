# BearPool

UC Berkeley-only rideshare app (iOS first, Android secondary). Expo SDK 54, React Native 0.81 (New Architecture), React 19.1, TypeScript strict, Expo Router v6, Firebase Auth + Firestore + Cloud Functions (`functions/`, Node 22). Human onboarding lives in `ONBOARDING.md`; this file is the working agreement for anyone (human or Claude) changing code.

## Commands

| What | Command |
|---|---|
| Dev server (simulator) | `npx expo start --ios` |
| **Verify gate** (typecheck + lint + unit tests) | `npm run verify` |
| Unit/component tests only | `npm test` (`npm test -- --watch`) |
| E2E (Mobilewright, iOS sim) | `MOBILEWRIGHT_IOS_APP_PATH=<path to zipped .app> npm run test:e2e` (must be a `.zip`; see `mobilewright.config.ts`) |
| Cloud Functions build / lint | `npm --prefix functions run build` / `run lint` (separate package; excluded from root `tsc`) |
| Regenerate typed routes after adding a screen | start `npx expo start` once (rewrites `.expo/types/router.d.ts`) |

## How work gets done

One backbone (superpowers), with specialist skills plugged in at the stage they're for. Don't run parallel process frameworks; don't skip the gate.

| Stage | Use | Notes |
|---|---|---|
| 1. Shape the idea | `superpowers:brainstorming` | Any new feature or behavior change. |
| 2. Plan | `superpowers:writing-plans` | For changes touching Firestore schema/rules, auth, push, or >3 screens, also run gstack `/plan-eng-review` on the plan. |
| 3. Branch | `git switch -c feat/...` off fresh `main` | Never commit to `main` directly. |
| 4. Build | `superpowers:executing-plans` (or `subagent-driven-development`) | Expo-specific work → `expo:*` skills (router, data fetching, animation, native UI, upgrades). Performance work → `react-native-best-practices` (measure before and after). |
| 5. Test | `superpowers:test-driven-development` for logic; `react-native-testing` for components | See "Testing tiers". |
| 6. See it running | `agent-device` (drive the iOS simulator: snapshot, tap, type, screenshot) | Required for any UI change: look at the actual screen, not just the code. |
| 7. QA a feature end to end | `dogfood` | Exploratory bug hunt on the simulator with a written report. |
| 8. Verify | `superpowers:verification-before-completion` + `npm run verify` | Paste the real output. "Should work" is not done. |
| 9. Review | gstack `/review` (or `/code-review`) on the diff | Fix what's real; push back on what isn't (`superpowers:receiving-code-review`). |
| 10. Land | `superpowers:finishing-a-development-branch` → PR into `main` | CI (`.github/workflows/pr-checks.yml`) reruns verify + E2E. |
| 11. Release | `expo:eas-update` (JS-only) or EAS build (native) | See "Releasing". |

Not used here (web-only or conflicting): gstack `/qa`, `/browse`, `/design-review --build`, `/canary`, `/gstack-ship` (its VERSION/CHANGELOG bump does not match Expo versioning). For SDK upgrades use `expo:expo-upgrade`, not bare-RN upgrade guides.

### Definition of done
- `npm run verify` passes (0 type errors, 0 lint errors, all tests green).
- New logic has unit tests; bug fixes start with a failing test that reproduces the bug.
- UI changes were seen on the simulator (agent-device snapshot/screenshot) in the dark theme.
- If Firestore reads/writes changed: `firestore.rules` still allows exactly what's needed (see below).
- No new `console.log` noise, no secrets, no `.env` / `.mcp.json` in the diff.

## Testing tiers

1. **Unit (Jest, `jest-expo` preset)**: pure logic in `utils/`, hooks' logic, data shaping. Mock `@/services/firebaseConfig` rather than hitting Firebase (see `utils/__tests__/admin.test.ts` for the pattern: declare the mock inside the `jest.mock` factory, then import it).
2. **Component (React Native Testing Library v14)**: `render` is **async** in v14: `await render(<X />)`. Query by text/role, not testID, where possible.
3. **E2E (Mobilewright, `tests/e2e/`)**: the golden flows (auth, post ride, join ride, chat). Two-account flows need `E2E_TEST_EMAIL[_2]` / `E2E_TEST_PASSWORD[_2]`. Runs in CI on every PR.
4. **Ad-hoc device checks (agent-device)**: during development; not a substitute for 1 to 3.

Tests live next to code in `__tests__/` folders. Jest ignores `tests/e2e/`, `functions/`, `scripts/`.

## Codebase conventions (the non-obvious ones)

- **Modal race (causes app freezes).** RN `Modal` dismisses via a native transition. Opening another Dialog/Sheet, or navigating, in the same tick hangs the app. After closing one, wait `MODAL_DISMISS_MS` (`components/ui/Dialog.tsx`) before opening the next or calling `router.*`. Use `confirm()`, `prompt()`, `toast()` from `Dialog.tsx`; for multi-option menus use native `Alert.alert`.
- **State**: local `useState` + Firestore `onSnapshot`. No Redux/Zustand/Context store. Every listener is unsubscribed in the effect cleanup.
- **Fan-out reads** (one `getDoc` per member, etc.) go through `Promise.all`, never a sequential loop.
- **Identity**: Firebase Auth `uid` = `users/{uid}` doc ID. Display names come from the Firestore profile (`first_name`, `last_name`, `username`); Firebase `displayName` is usually unset.
- **Admin**: only the `admin` custom claim (`utils/admin.ts → checkIsAdmin`). Never the retired Firestore `isAdmin` field.
- **Theme**: dark only. Use `useTheme()` / `darkTheme` tokens (`constants/theme.ts`) and `ACCENT` (`constants/Colors.ts`); don't hard-code new hex values. Type scale in `constants/Typography.ts`, spacing in `constants/Spacing.ts`.
- **User text** (ride posts, chat, profile fields) passes through `leo-profanity` before write.
- **Avatars**: initials URL from `utils/avatar.ts` or a compressed Base64 JPEG in the user doc (keep under Firestore's 1 MiB doc limit).
- **Swipe-back**: on by default; disable per screen with `<Stack.Screen options={{ gestureEnabled: ... }} />`. Off for auth roots and the post-ride draft; `!loading` while an async submit runs.
- **Typed routes** are on (`experiments.typedRoutes`). A new screen needs the dev server started once before `tsc` accepts its route string.
- **Firebase auth types**: `tsconfig.json` maps `@firebase/auth` to its React Native typings so `getReactNativePersistence` typechecks. Leave it.

## Firestore & Functions

- `firestore.rules` is committed and deployed with `firebase deploy --only firestore:rules`. Rules are **additive**: the broad `match /{document=**}` read rule grants reads everywhere except `adminActions`, so keep writes per-collection and never add a broad write rule. Ask before deploying rule changes.
- Cloud Functions (`functions/src/index.ts`): push on new ride message, system messages on member join/leave, hourly push-receipt cleanup. Deploy: `npm --prefix functions run deploy`.

## Releasing

Version lives in **`app.config.js`** (`version`, `runtimeVersion`, `ios.buildNumber`). **Also bump `ios/BearPool/Info.plist` `CFBundleVersion`** to match `buildNumber` (the native `ios/` dir is checked in). `package.json` `version` is not the app version.
- **JS-only change** → OTA: `eas update --channel production --message "..."`. Only reaches binaries with the same `runtimeVersion`.
- **Native change** (new native module, config plugin, permission string, icon) → bump `buildNumber` (and `runtimeVersion` if the native layer is incompatible), then `eas build --platform ios --profile production`.
- Force-update gate: Firestore `config/appVersion.minRequiredVersion`. Only raise it when old binaries are actually broken.

## Don'ts
- Don't commit `.env`, `.mcp.json`, `GoogleService-Info.plist` changes with new keys, or anything under `.claude/` except `.claude/skills/`.
- Don't run `npm audit fix --force`; it breaks Expo SDK pins. Upgrade via `npx expo install --fix` / `expo:expo-upgrade`.
- Don't add a dependency with native code without noting it needs a new EAS build (not OTA).
