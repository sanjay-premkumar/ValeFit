# How ValeFit builds a weekly review

[Back to ValeFit](../README.md) · [iPhone setup](iphone.md#native-setup)

The phone combines two sources at display time. The Python service can be stopped throughout this flow.

```mermaid
flowchart TD
  subgraph Phone["iPhone"]
    H["Apple Health"] -->|read only| S["Swift Expo module"]
    S -->|activity and optional sleep| W["Seven local dates"]
    A["Shortcuts"] -->|pending times| R["Review and edit"]
    R -->|save| J["SQLite journal"]
    M["Water and manual sleep"] --> J
    J --> W
    W --> T["TypeScript summary"]
    T --> C["Weekly review and Coach"]
    B["Bundled coach.json"] --> C
  end
  subgraph Dev["Development"]
    P["Python rules"] -->|generate| B
    P --> F["FastAPI"]
  end
```

## The data contract

- **Activity** · [readWeek](../mobile/src/activity.ts) expects seven ordered local day boundaries for each metric. A failed query returns `null` for that metric. A missing daily sample becomes `undefined`. A recorded zero remains a number. Date arithmetic follows the local calendar across daylight saving changes.
- **Sleep** · [sleepHistory](../mobile/src/journal.ts) merges overlapping asleep intervals. A gap longer than 90 minutes separates sessions. A saved record wins over imported sleep for the same wake date. A Shortcuts pair stays pending until reviewed or replaced.
- **Water** · The summary counts journal entries only. Imported drinks appear separately in Log because the same drink could exist in both sources.
- **Targets** · Every report applies the current goals to all seven days, including the partial current day. Changing a goal can change the historical count.
- **Storage** · The native module saves the journal as one JSON snapshot in a backup-excluded SQLite directory. App preferences and sample edits use AsyncStorage. Pending Shortcut times use local app preferences. Disconnecting Apple Health clears the activity view and leaves manual entries intact.

## One rule set for Python and mobile

For one metric there are 36 valid pairs of recorded days and days on target. With zero recorded days only zero successes are possible. With seven recorded days there are eight possible counts. The sum from one through eight is 36. Across three metrics that gives 108 outcomes.

| First matching condition | State | Coach response |
| --- | --- | --- |
| No recorded days | `start` | How to get a first reading |
| One or two days | `building` | Wait for more observations |
| Every recorded day met the goal | `steady` | Keep a routine that works |
| At least half met the goal | `repeat` | Revisit a successful day |
| Otherwise | `plan` | Suggest a small planning step |

After changing [coach.py](../backend/coach.py), run the following in `backend` with the [Python environment](../README.md#verify-the-project) installed.

```sh
.venv/bin/python coach.py
.venv/bin/python -m unittest
```

Commit the generated [lookup table](../mobile/src/coach.json) with the rule change. The parity test compares every generated entry. This keeps the mobile path deterministic and avoids network requests for personal data.

## Try the API

From `backend`, run `.venv/bin/python -m uvicorn main:app`. Open [interactive docs](http://127.0.0.1:8000/docs) or try this synthetic example in another terminal.

```sh
curl -s http://127.0.0.1:8000/v1/insights \
  -H 'Content-Type: application/json' \
  -d '{"metric":"Steps","recorded":6,"met":4}'
```

Expected response

```json
{
  "state": "repeat",
  "tip": "Think back to a day you met your goal. Which part of that routine could you repeat?"
}
```

The endpoint accepts Steps, Water or Sleep and strict integer counts with `0 ≤ met ≤ recorded ≤ 7`. Invalid counts and extra fields return HTTP 422. The local service has no authentication. Keep it on loopback and use synthetic counts. GET `/health` reports service availability.

## Verification boundaries

[CI](../.github/workflows/checks.yml) runs the Python tests, TypeScript check, mobile logic tests, exported web interactions, portable demo interactions and iOS JavaScript export. A signed native build still needs [device checks](iphone.md#device-checks) for HealthKit permissions, reminders, persistence and overnight Shortcuts.
