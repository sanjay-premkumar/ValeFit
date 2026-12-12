import React, { useContext, useState } from "react";
import { View } from "react-native";
import { T, Card, Choices, Tap, Palette, row, between } from "./ui";
import { Metric, metrics, days, format, Preferences } from "./data";
export function Trends({
  metric,
  change,
  values,
  goals,
}: {
  metric: Metric;
  change: (x: Metric) => void;
  values: number[];
  goals: Preferences["goals"];
}) {
  const p = useContext(Palette),
    [day, choose] = useState(6);
  const peak = Math.max(...values),
    mean = Math.round(values.reduce((a, b) => a + b, 0) / 7),
    best = values.indexOf(peak);
  return (
    <>
      <Choices items={metrics} current={metric} change={change} />
      <Card>
        <View style={between}>
          <T bold>
            {days[day]} · {metric}
          </T>
          <T color={p.muted} size={13}>
            Sample week
          </T>
        </View>
        <T size={36} bold>
          {format(metric, values[day])}
        </T>
        <View style={{ ...row, gap: 0 }}>
          {values.map((value, i) => (
            <Tap
              key={i}
              label={days[i] + " " + format(metric, value)}
              selected={day === i}
              onPress={() => choose(i)}
              style={{
                flex: 1,
                height: 190,
                alignItems: "center",
                justifyContent: "flex-end",
                gap: 12,
              }}
            >
              <View
                style={{
                  width: "64%",
                  height: Math.max(4, (150 * value) / peak),
                  borderRadius: 14,
                  backgroundColor: i === day ? p.accent : p.soft,
                }}
              />
              <T size={12} bold color={i === day ? p.accent : p.muted}>
                {days[i]}
              </T>
            </Tap>
          ))}
        </View>
        <T size={13} color={p.muted}>
          Tap a bar to explore that day.
        </T>
      </Card>
      <Card>
        {[
          ["Daily average", format(metric, mean)],
          ["Highest day", days[best] + " · " + format(metric, peak)],
          [
            "Goal reached",
            values.filter((n) => n >= goals[metric]).length + " of 7 days",
          ],
        ].map(([title, val]) => (
          <View key={title} style={between}>
            <T color={p.muted}>{title}</T>
            <T bold>{val}</T>
          </View>
        ))}
      </Card>
    </>
  );
}
