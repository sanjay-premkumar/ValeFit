const { JSDOM } = require("jsdom"),
  fs = require("fs"),
  { getByText, getByLabelText, fireEvent } = require("@testing-library/dom");
const portable = process.argv.includes("--portable");
const w = new JSDOM(
  portable
    ? fs.readFileSync("dist/ValeFit.html", "utf8")
    : '<div id="root"></div>',
  {
    url: "http://localhost/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  },
).window;
Object.assign(w, {
  matchMedia: () => ({
    matches: false,
    addListener() {},
    addEventListener() {},
    removeEventListener() {},
  }),
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
  TextDecoder,
  TextEncoder,
  devicePixelRatio: 3,
  innerWidth: 402,
  innerHeight: 874,
});
let dir = "dist/_expo/static/js/web/";
w.eval(
  portable
    ? w.document.querySelector("script").textContent
    : fs.readFileSync(dir + fs.readdirSync(dir)[0], "utf8"),
);
const root = w.document.body,
  wait = (n = 75) => new Promise((r) => setTimeout(r, n));
async function tap(t, label = false) {
  let node = (label ? getByLabelText : getByText)(root, t);
  fireEvent.click(node);
  await wait();
}
(async () => {
  await wait(1400);
  console.log(root.textContent);
  fireEvent.change(getByLabelText(root, "First name"), {
    target: { value: "Sanjay" },
  });
  await wait();
  await tap("Explore my week");
  console.log(root.textContent);
  getByText(root, "Weekly review");
  getByText(root, "1 of 7 recorded days on target");
  await tap("Review Sleep", true);
  getByText(root, /Compare bedtime/);
  await tap("Check in on habits →");
  await tap("Complete Plan a walk", true);
  getByText(root, "1 day in a row");
  await tap("Home");
  await tap("Check in on habits →");
  await tap("Undo Plan a walk", true);
  getByText(root, "0 / 3");
  await tap("Home");
  await tap("Edit Water", true);
  await tap("Plus", true);
  await tap("Save changes");
  await tap("View trends");
  console.log(root.textContent);
  await tap("Mon");
  await tap("Goals");
  await tap("Change Steps goal", true);
  await tap("Plus", true);
  await tap("Save changes");
  await tap("Profile");
  getByText(root, /Expo Go and web support sample data only/);
  await tap("Dark");
  const state = JSON.parse(w.localStorage.getItem("valefit.preview.v2"));
  const assert = require("node:assert/strict");
  assert.equal(state.name, "Sanjay");
  assert.equal(state.theme, "Dark");
  assert.equal(state.water, 1750);
  assert.equal(state.goals.Steps, 8500);
  await tap("Home");
  getByText(root, "76%");
  await tap("Edit Sleep", true);
  await tap("Minus", true);
  await tap("Save changes");
  getByText(root, "7h 0m");
  await tap("Profile");
  getByText(root, /Expo Go and web support sample data only/);
  await tap("Restore sample values & goals");
  await tap("Home");
  getByText(root, "80%");
  getByText(root, "7h 15m");
  await tap("Log");
  await tap("+250 ml");
  getByText(root, "250 ml");
  await tap("Undo");
  getByText(root, "0 ml");
  await tap("30 days");
  await tap("Sleep");
  await tap("‹ Prev");
  await tap("Save sleep");
  getByText(root, "8h 0m");
  await tap("Body");
  for (const [name, value] of [
    ["Height · cm", "180"],
    ["Weight · kg", "81"],
  ]) {
    fireEvent.change(getByLabelText(root, name), { target: { value } });
    await wait();
  }
  await tap("Save measurement");
  getByText(root, /BMI · 25.0/);
  console.log("Preview interaction checks passed");
  w.close();
})().catch((e) => {
  console.error(e.message.slice(0, 240));
  process.exit(1);
});
