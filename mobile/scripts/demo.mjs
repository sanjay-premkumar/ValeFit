// Package the tested Expo web export as one portable, sample-only file.
import { readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const page = readFileSync("dist/index.html", "utf8");
const script =
  /<script src="(\/_expo\/static\/js\/web\/[\w-]+\.js)" defer><\/script>/g;
const matches = [...page.matchAll(script)];
assert.equal(matches.length, 1, "Expected one Expo web entry");
let code = readFileSync("dist" + matches[0][1], "utf8");
const images = new Set();
code = code.replace(/\/assets\/assets\/[\w-]+\.[a-f0-9]+\.png/g, (path) => {
  images.add(path);
  return (
    "data:image/png;base64," + readFileSync("dist" + path).toString("base64")
  );
});
assert.ok(
  images.size >= 2 && !code.includes("/assets/assets/"),
  "Check Expo assets",
);
const html = page
  .replace(
    "<title>ValeFit</title>",
    `<title>ValeFit · Sample week</title>
    <style>
      body { background: #153e36; display: grid; place-items: center; }
      #root { width: min(100vw, 430px); min-height: 0; overflow: hidden; }
      @media (min-width: 480px) and (min-height: 740px) {
        #root { height: min(92vh, 900px); border-radius: 32px; box-shadow: 0 22px 70px #00171366; }
      }
    </style>`,
  )
  .replace(
    matches[0][0],
    () => "<script>" + code.replace(/<\/script/gi, "<\\/script") + "</script>",
  );
writeFileSync("dist/ValeFit.html", html);
