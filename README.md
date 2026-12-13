# ValeFit · Be well. Live fit.

ValeFit includes an optional, read-only HealthKit connection in a native iPhone development build. Expo Go and web keep the interactive sample week. Neither mode needs an Apple Watch or a running backend.

## Phase 4 · Log

In the native app, tap **Log**. The journal works without Apple Health access. Web and Expo Go use a session-only preview. The installed native app stores manual entries in a SQLite snapshot inside a backup-excluded application support directory. Timer and journal entries should use the native build. No backend is required.

- **Water** offers 150, 250 and 500 ml presets, custom amounts, undo, a daily target, streaks and an optional daily local reminder. Use Prev to log an earlier day. Imported Health water is shown separately because it may overlap with manually logged drinks.
- **Sleep** records one editable entry per wake date. Use 24-hour times. Subtract time awake and add a subjective rating or notes. The timer records elapsed time in bed. A saved manual entry takes precedence over imported sleep. Apple Health asleep intervals are merged to avoid double counting. Blocks separated by more than 90 minutes count as separate sessions. Stage figures may differ from total sleep if sources overlap or only report unclassified sleep.
- **Body** saves weight by date and a single height preference. BMI is calculated from these values.
- Use **7 days** or **30 days** in Water and Sleep to review a rolling window ending on the selected date. Averages exclude missing dates. Tap a bar to open a date.
- Connect Apple Health in Profile, then select **Log → Apple Health extras → Review sharing**. Choose which data to share. Recent pulse, resting heart rate and HRV appear only if available. This does not install a watchOS app.

### Sleep Focus setup on iPhone

In Shortcuts → Automation add two personal automations. Choose Sleep Focus turning on and run **Start ValeFit sleep window**. Choose Sleep Focus turning off and run **End ValeFit sleep window**. Select Run Immediately if available for each. These actions are compiled into the iPhone build by the local Expo plugin. The app cannot configure personal automations for you.

The latest completed pair under 24 hours is saved in app preferences until reviewed or replaced. Open Log → Sleep and check the wake date, adjust the times, then save or dismiss. Focus timing is a suggestion and does not measure actual sleep. No data is written to Apple Health.

## Apple Health on iPhone

1. For a fresh checkout, install Node 24, Xcode with iOS support and CocoaPods. In mobile run `npm ci` then `npx expo prebuild --platform ios`. The generated ios folder stays local. The maintained Swift source lives in modules/vale-health/ios.
2. Open `mobile/ios/ValeFit.xcworkspace` in Xcode. Pick the ValeFit target, open Signing & Capabilities and select a development team with HealthKit provisioning. Adjust the bundle identifier in app.json if necessary and regenerate the workspace. Check that HealthKit is listed.
3. Connect and trust the unlocked iPhone, enable Developer Mode if prompted and choose the phone as the Run destination. Start `Start ValeFit Native.command` on the Mac and run the app in Xcode. Open the development server in ValeFit using the same Wi-Fi network.
4. In Profile tap **Connect Apple Health**. Select the metrics to share in the system sheet. The application never requests write access. A completed sheet does not prove access.
5. Compare daily steps, walking + running distance, active energy and flights climbed with Health. Inspect the last seven local calendar dates including the partial current day. Dashes mean missing readings. Query failures are displayed separately. Try Refresh, switching apps and returning, and toggling individual permissions in Health.
6. Disconnect in Profile to discard in-memory readings and return to sample mode. Revoke access separately in Health. Preferences including step goal and a connection flag persist locally. HealthKit totals are never saved to AsyncStorage, sent to FastAPI or included in logs. There is no background sync.

## Sample screens

- Enter an optional first name, then tap **Explore my week**.
- **Home** shows Sunday’s activity. Tap the ring for step trends or edit the sample water and sleep totals.
- **Trends** shows daily values, averages, peaks and days meeting each goal.
- **Goals** adjusts targets for all seven days. Targets are examples.
- **Profile** changes the theme, restores sample values or replays onboarding.

## Sample preview in Expo Go

From this directory, run

```sh
cd mobile
npm ci
npx expo login --browser
npm start -- --go
```

For Expo Go on iPhone, sign in with the same Expo account on your phone. On this Mac, double-click Start ValeFit.command to handle sign-in and launch together. Use the new Terminal QR code.

On this Mac dependencies are already installed, so skip npm ci unless restoring the project. Use the same Wi-Fi network on Mac and iPhone. Scan the Terminal QR code with the iPhone Camera and open in a compatible Expo Go client. If Expo Go doesn't support this SDK, use a signed development build. Check that Sunday shows 6,420 steps and tapping the step ring and then Monday changes it to 4,100. No Health permission prompt should appear.

## Local API

From the project root, run

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn main:app --reload
```

On this Mac the virtual environment is already prepared. Run only the cd and uvicorn lines. Open [API docs](http://127.0.0.1:8000/docs). In another terminal run `cd backend && .venv/bin/python -m unittest` from the project root. The test expects the server on port 8000.

## Design and checks

- Mobile uses React Native, Expo and strict TypeScript. Run `npm run check` and `npx expo export --platform ios` inside mobile. Export verifies bundling only.
- The app saves demo edits, name and preferences locally using AsyncStorage. Use synthetic values only. The independent FastAPI endpoint GET /health reports service availability. The app makes no API requests.
- Run `npm test` in mobile with Node 24 to export the web preview and test interactions in jsdom. Check the iOS layout on a physical phone separately. The native build reads daily statistics on demand, on foreground and at local midnight. Missing data should remain distinct from zero. No watch required for the steps feature.
- Keep real health records out of Git, logs and test fixtures. Cloud sync is outside this phase.
