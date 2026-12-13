import React, { useContext, useEffect, useState } from "react";
import { View, AppState } from "react-native";
import { Card, T, Tap, Palette, between, row, Choices } from "./ui";
import { Icon } from "./Art";
import { format, metrics, Metric, Preferences, sample } from "./data";
import { dateKey, weeklyJournal } from "./journal";
import { importedSleep, readJournal } from "./JournalView";
import type { Week } from "./activity";
import { summarize, Values } from "./report";
import rules from "./coach.json";

type Props = {
  week?: Week;
  live: boolean;
  prefs: Preferences;
  open: (m: Metric | "Habits") => void;
  edit: (m: Metric) => void;
};
export function Coach({ week, live, prefs, open, edit }: Props) {
  const p = useContext(Palette);
  const [metric, choose] = useState<Metric>("Steps");
  const [history, set] = useState<Record<string, number>>({});
  const [failed, warn] = useState(false);
  const [book, load] = useState(() => (live ? readJournal() : null));
  useEffect(() => {
    if (!live) return;
    let seq = 0;
    function refresh() {
      const id = ++seq;
      const latest = readJournal();
      load(latest);
      set({});
      warn(false);
      if (latest?.extra)
        importedSleep()
          .then((data) => {
            if (seq === id) set(data);
          })
          .catch(() => {
            if (seq === id) warn(true);
          });
    }
    refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    return () => {
      seq++;
      sub.remove();
    };
  }, [live, week]);
  if (live && !week) return null;
  const dates = week?.dates.map(dateKey) ?? [];
  const series: Record<Metric, Values> = live
    ? {
        Steps: week?.values.Steps ?? [],
        ...weeklyJournal(dates, book, history),
      }
    : {
        Steps: sample.Steps,
        Water: [...sample.Water.slice(0, 6), prefs.water],
        Sleep: [...sample.Sleep.slice(0, 6), prefs.sleep],
      };
  const summary = (m: Metric) => summarize(series[m], prefs.goals[m]);
  const { recorded, met } = summary(metric);
  const insight = rules[metric][recorded][met];
  return (
    <>
      <Card style={{ backgroundColor: p.panel }}>
        <View style={row}>
          <Icon name="Coach" color={p.accent} />
          <T size={19} bold>
            ValeFit Coach
          </T>
        </View>
        <Choices items={metrics} current={metric} change={choose} />
        <T bold size={21}>
          {recorded
            ? met + " of " + recorded + " recorded days on target"
            : "No " + metric.toLowerCase() + " readings yet"}
        </T>
        <T style={{ lineHeight: 22 }}>{insight.tip}</T>
        <View style={between}>
          <Tap onPress={() => open(metric)}>
            <T color={p.accent} bold>
              {metric === "Steps"
                ? "Step trends"
                : live
                  ? "Log " + metric.toLowerCase()
                  : "Sample trends"}
            </T>
          </Tap>
          <Tap onPress={() => edit(metric)}>
            <T color={p.accent} bold>
              Edit target
            </T>
          </Tap>
        </View>
      </Card>
      <Card>
        <T bold size={20}>
          Weekly review
        </T>
        <T color={p.muted} size={13}>
          {live
            ? dates[0] + " – " + dates[6] + " · Today in progress"
            : "Monday – Sunday · Sample week"}
        </T>
        {metrics.map((m) => {
          const { average, recorded, met } = summary(m);
          return (
            <Tap
              key={m}
              label={"Review " + m}
              selected={m === metric}
              onPress={() => choose(m)}
              style={{ gap: 8, paddingVertical: 5 }}
            >
              <View style={between}>
                <T bold color={metric === m ? p.accent : p.ink}>
                  {m}
                </T>
                <T bold>
                  {average === undefined ? "—" : format(m, average) + " avg"}
                </T>
              </View>
              <View style={{ ...row, gap: 5 }}>
                {Array.from({ length: 7 }, (_, i) => {
                  const n = series[m][i];
                  return (
                    <View
                      key={i}
                      style={{
                        flex: 1,
                        height: 9,
                        borderRadius: 6,
                        backgroundColor:
                          n == null
                            ? p.line
                            : n >= prefs.goals[m]
                              ? p.accent
                              : "#ce9142",
                      }}
                    />
                  );
                })}
              </View>
              <T size={13} color={p.muted}>
                {met} at goal · {recorded - met} below · {7 - recorded} missing
              </T>
            </Tap>
          );
        })}
        {live && !book && (
          <T>Journal unavailable. Unlock your phone and reopen Home.</T>
        )}
        {failed && (
          <T>Apple Health sleep unavailable. Showing saved nights only.</T>
        )}
        <T size={13} color={p.muted} style={{ lineHeight: 19 }}>
          Averages skip missing days.{" "}
          {live
            ? "Water uses your journal. Saved nights take priority over imported sleep. "
            : ""}
          Targets are your preferences. Coach offers routine ideas only.
        </T>
        <Tap onPress={() => open("Habits")}>
          <T bold color={p.accent}>
            Check in on habits →
          </T>
        </Tap>
      </Card>
    </>
  );
}
