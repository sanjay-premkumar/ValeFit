const { withAppDelegate } = require("expo/config-plugins");
const fs = require("fs");
module.exports = (config) =>
  withAppDelegate(config, (mod) => {
    const marker = "// ValeFit Sleep Shortcuts";
    const source = mod.modResults.contents;
    mod.modResults.contents =
      source.split(marker)[0].trimEnd() +
      "\n\n" +
      fs.readFileSync(__dirname + "/SleepActions.swift", "utf8");
    return mod;
  });
