import { defineConfig } from "mobilewright";

// Mobilewright E2E config for BearPool (BEAR-40).
//
// Scripts the "Core flows to test" checklist from ONBOARDING.md section 10
// (auth, home feed, posting a ride, joining a ride, chat) so they can run in
// CI instead of only manually. iOS only for now — Android is out of scope
// for BEAR-40.
//
// installApps must be a ZIP of the simulator .app: Mobilewright checks the ZIP
// magic bytes and rejects a bare .app directory. CI builds the .app (EAS
// build --local, profile "e2e"), zips it, and passes the path in via
// MOBILEWRIGHT_IOS_APP_PATH. Locally: build once with `npx expo run:ios`, then
//   ditto -c -k --sequesterRsrc --keepParent \
//     ios/build/Build/Products/Debug-iphonesimulator/BearPool.app builds/ios/BearPool.app.zip
export default defineConfig({
  testDir: "./tests/e2e",
  // Includes device setup (app install + first launch), which is slow on CI.
  timeout: 300_000,
  bundleId: "com.rebu.bearpool",
  expect: { timeout: 30_000 },
  projects: [
    {
      name: "ios",
      use: {
        platform: "ios",
        deviceName: /iPhone/,
        installApps:
          process.env.MOBILEWRIGHT_IOS_APP_PATH ?? "./builds/ios/BearPool.app.zip",
        installTimeout: 3 * 60_000,
        // Default is 5s, which a cold app launch on a CI simulator exceeds:
        // the first run found the Login screen rendered but only after the
        // locator had already given up.
        actionTimeout: 30_000,
      },
    },
  ],
});
