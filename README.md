# ValeFit · Be well. Live fit.

Phase 1 builds a watch-free iPhone preview and a separately runnable Python service. Select a weekday in the chart to change the displayed step count. All seven values are synthetic.

## Preview on iPhone

From this directory, run

```sh
cd mobile
npm ci
npm start
```

For Expo Go on iPhone, first run `npx expo login --browser` in mobile and sign in with the same Expo account on your phone. On this Mac, double-click Start ValeFit.command to handle sign-in and launch together. Use the new Terminal QR code.

On this Mac dependencies are already installed, so skip npm ci unless restoring the project. Use the same Wi-Fi network on Mac and iPhone. Scan the Terminal QR code with the iPhone Camera and open in a compatible Expo Go client. If Expo Go doesn't support this SDK, use a signed development build. Check that Sunday shows 6,420 steps and tapping Monday changes it to 4,100. No Health permission prompt should appear.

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
- The demo reads in-memory data. The independent FastAPI endpoint GET /health reports service availability. The app makes no API requests.
- Phase 2 adds navigation and screen components. Phase 3 will replace sample readings with an on-device HealthKit adapter in a native build. Missing data should remain distinct from zero. No watch required for the steps feature.
- Keep real health records out of Git, logs and test fixtures. Cloud sync is outside this phase.
