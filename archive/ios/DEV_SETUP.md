# Developer Setup

This guide covers running Whale Watch Log locally in the iOS Simulator and installing it on a real iPhone for initial user testing. It assumes no prior familiarity with this project or with iOS development.

## 1. Prerequisites

- **macOS** with **Xcode** installed (Xcode 14 or later; Xcode 15+ if you want to target iOS 17+ — see the note on deployment target below).
- An **Apple ID**. A free, personal Apple ID is enough for Simulator use and for installing on your own device for testing. A paid Apple Developer Program membership ($99/yr) is only needed later, for TestFlight distribution to other testers.
- The repo cloned locally, e.g.:
  ```
  git clone <repo-url>
  cd whale-watcher/WhaleWatchLog
  ```

> **Note on deployment target:** the project currently targets **iOS 16+** (see `whale-watch-docs/DECISIONS.md`, D-001) rather than 17+, because it was scaffolded on a machine with Xcode 14 (iOS 16 SDK). If you're on a newer Xcode, the app will still build and run fine — the deployment target only sets the *minimum* OS it supports, it doesn't force you to use an old simulator.

## 2. Local emulation (Simulator)

1. Open the project: double-click `WhaleWatchLog/WhaleWatchLog.xcodeproj`, or from the terminal:
   ```
   open WhaleWatchLog/WhaleWatchLog.xcodeproj
   ```
2. In Xcode's toolbar, select a run destination — click the device dropdown next to the scheme name (it shows "WhaleWatchLog" as the scheme) and pick any iPhone simulator, e.g. "iPhone 14".
   - Any simulator running **iOS 16.0 or later** works. If a simulator runtime isn't installed, Xcode will prompt you to download it (Settings → Platforms in Xcode 15+, or Xcode → Preferences → Components in Xcode 14).
3. Press **Cmd+R** (or the ▶ Run button) to build and launch. The Simulator opens and the app should launch directly to the **Home screen** with "Log a trip" and "Review" buttons.
4. To run the smoke test instead of/alongside the app, press **Cmd+U**, or from the terminal:
   ```
   xcodebuild -project WhaleWatchLog/WhaleWatchLog.xcodeproj -scheme WhaleWatchLog \
     -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 14' test
   ```

## 3. Running on a real device for initial user testing

This installs a debug build directly onto a physical iPhone you have in hand — it is **not** App Store or public TestFlight distribution.

### 3.1 Connect and prepare the device

1. Connect the iPhone via USB cable, or set up Wi-Fi debugging (Xcode → Window → Devices and Simulators → check "Connect via network" once connected by cable at least once).
2. On the iPhone, if this is its first time being used for development: go to **Settings → Privacy & Security → Developer Mode**, enable it, and confirm the restart prompt (this is required on iOS 16+).
3. In Xcode, trust the device if prompted, and trust the Mac on the device if prompted.

### 3.2 Sign the app with a free personal-team Apple ID (default / quick start)

1. In Xcode, select the `WhaleWatchLog` project in the navigator → the `WhaleWatchLog` target → **Signing & Capabilities**.
2. Under **Team**, choose your personal Apple ID (add it via Xcode → Settings → Accounts if it's not listed yet — this is free, no paid enrollment needed).
3. Select your connected iPhone as the run destination in the toolbar.
4. Press **Cmd+R**. Xcode builds, installs, and launches the app on the device.
5. **First-run trust step (device-side):** on the iPhone, go to **Settings → General → VPN & Device Management**, find the developer certificate for your Apple ID, and tap "Trust".
6. **Limitation:** apps signed this way expire after **7 days** and must be reinstalled by running from Xcode again (repeat step 4). There's no way around this without a paid Developer Program membership.

### 3.3 Upgrade path: Apple Developer Program + TestFlight

Once you're ready to distribute builds to testers who aren't physically handing you their phone (e.g. multiple whale-watch crew members testing independently):

1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) ($99/yr).
2. In Xcode, switch the target's **Team** to your paid Developer Program team.
3. Archive the app (Product → Archive) and upload it to App Store Connect.
4. Use **TestFlight internal testing** (up to 100 testers, no App Review needed) to distribute builds — testers install the TestFlight app and accept an invite; no 7-day expiry.
5. Public/external TestFlight testing and App Store submission are out of scope for now.

## 4. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| "No signing certificate found" / "Failed to register bundle identifier" | Make sure a Team is selected under Signing & Capabilities and you're signed into that Apple ID in Xcode → Settings → Accounts. |
| App installs but iPhone shows "Untrusted Developer" when launching | Trust the developer certificate: Settings → General → VPN & Device Management → select the certificate → Trust. |
| App worked, then stopped launching after ~a week | Free personal-team signing expires after 7 days — reinstall by running from Xcode again (§3.2 step 4), or move to a paid Developer Program team for longer-lived builds. |
| "Developer Mode disabled" on device | Enable it under Settings → Privacy & Security → Developer Mode, then restart the device when prompted. |
| Simulator destination not listed for the scheme | The Xcode installed doesn't have that simulator's runtime — install it via Xcode → Settings → Platforms (Xcode 15+) or Xcode → Preferences → Components (Xcode 14), or pick a different available simulator. |
| Build fails with a deployment-target / SDK error on an older Xcode | Confirm your installed Xcode has at least the iOS 16 SDK (`xcodebuild -showsdks`); older Xcodes may not support the project's iOS 16+ target. |
