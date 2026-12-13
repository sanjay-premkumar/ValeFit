![ValeFit — Be well. Live fit. A personal activity journal for iPhone](docs/assets/cover.png)

# ValeFit

**What changed this week?** ValeFit brings activity from Apple Health together with a water and sleep journal. It shows which days have readings, how often you reached your own targets, and one routine you could try next. The weekly review works offline, including on an iPhone without an Apple Watch.

**[Try the demo](#try-the-demo)** · [Run on iPhone](docs/iphone.md#native-setup) · [Architecture](docs/architecture.md) · [Tests](#verify-the-project)

![Illustrated sample screens showing the daily step ring, seven-day bar chart and weekly goal summary](docs/assets/sample-week.png)

*Illustrated sample week · Sunday has 6,420 steps. Saturday leads with 8,200. All values come from the [demo dataset](mobile/src/data.ts).*

## Try the demo

With Node.js 24 and npm, run these commands from the repository root.

```sh
cd mobile
npm ci
npm run demo
```

Open **`mobile/dist/ValeFit.html`** in a desktop browser. The file includes the app and artwork. You can also download **ValeFit-demo** from a successful [checks run](https://github.com/sanjay-premkumar/ValeFit/actions/workflows/checks.yml) and unzip it. Use sample values only.

1. Select **Explore my week**. Tap the step ring and choose Monday to see 4,100 steps.
2. Change the step goal from 8,000 to 8,500 in **Goals**. Return Home and see Sunday's progress change from 80% to 76%.
3. Scroll to **Weekly review**. Select Sleep to change the Coach suggestion, then try **Log → Habits** and undo a check-in.

The web demo uses a fixed sample week. Journal edits last for the session. The [native iPhone build](docs/iphone.md) adds HealthKit, local SQLite storage, reminders and Shortcuts.

## Inside the app

| Feature | Implementation |
| --- | --- |
| Activity | A [Swift Expo module](mobile/modules/vale-health/ios/ActivityReader.swift) queries seven local calendar days of steps, distance, active energy and flights climbed. |
| Sleep | [App Intents](mobile/plugins/SleepActions.swift) capture a bedtime window for review. The [journal](mobile/src/journal.ts) merges overlapping sleep intervals and respects manual edits. |
| Daily habits | [Check-ins](mobile/src/Habits.tsx) support earlier dates, undo and streaks. A check-in never creates a health reading. |
| Weekly Coach | [Python rules](backend/coach.py) generate all 108 combinations of metric, days recorded and goals met. The [mobile UI](mobile/src/Coach.tsx) looks up suggestions locally. |
| API | [FastAPI](backend/main.py) exposes the same rules for independent testing. No server is needed to use the app. |

### Why missing data matters

Imagine three days with 4,000 steps, a missing reading and a recorded zero. ValeFit averages **2,000 steps across two recorded days**. It keeps the gap visible and counts the zero. If the flights query fails, the steps card still works. [See the regression tests](mobile/tests/activity.mjs).

**Privacy** · HealthKit access is read-only. Activity readings stay in memory on the phone. The native journal stays in local storage. ValeFit sends no readings to the API. Coach uses editable targets and offers general routine suggestions. A scheduled sleep window measures elapsed time and requires review.

## Verify the project

Run each block from the repository root. The mobile checks cover TypeScript, calendar boundaries, missing readings, journal logic, habits and interactions with the exported web app.

```sh
cd mobile
npm ci
npm run check
npm test
npx expo export --platform ios
```

The Python tests call the ASGI app directly and verify that the bundled rules match Python. The workflow uses Python 3.11.

```sh
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m unittest
```

[API example and data flow](docs/architecture.md) · [GitHub Actions workflow](.github/workflows/checks.yml) · [Device checklist](docs/iphone.md#device-checks)

**Status** · v0.8.0 development build tested on iPhone 16 Pro. Overnight automation verification and App Store distribution remain open.

Built by [Sanjay Premkumar](https://github.com/sanjay-premkumar).
