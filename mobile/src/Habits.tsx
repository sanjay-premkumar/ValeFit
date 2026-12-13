import React, { useContext } from "react";
import { View } from "react-native";
import { Card, T, Tap, Palette, between, row } from "./ui";
import { habits, toggle, runLength, Checks } from "./report";
import { dateKey, offset } from "./journal";

export function Habits({
  date,
  checks,
  save,
}: {
  date: number;
  checks: Checks;
  save: (next: Checks) => void;
}) {
  const p = useContext(Palette);
  const keys = Array.from(
    { length: Math.max(7, Object.keys(checks).length + 1) },
    (_, i) => dateKey(offset(date, -i)),
  );
  const key = keys[0];
  return (
    <Card>
      <View style={between}>
        <T size={20} bold>
          Daily habits
        </T>
        <T bold color={p.accent}>
          {checks[key]?.length ?? 0} / 3
        </T>
      </View>
      <T color={p.muted}>
        Tap a habit to check it off or undo. Dots show the seven days ending on
        the selected date.
      </T>
      {habits.map((h) => {
        const done = !!checks[key]?.includes(h);
        const count = runLength(checks, keys, h);
        return (
          <Tap
            key={h}
            selected={done}
            label={(done ? "Undo " : "Complete ") + h}
            onPress={() => save(toggle(checks, key, h))}
            style={{
              gap: 10,
              backgroundColor: p.bg,
              borderRadius: 18,
              padding: 14,
            }}
          >
            <View style={between}>
              <T bold>{h}</T>
              <T color={p.accent} bold>
                {done ? "✓ Done" : "+ Check in"}
              </T>
            </View>
            <View style={between}>
              <View style={{ ...row, gap: 5 }}>
                {keys
                  .slice(0, 7)
                  .reverse()
                  .map((d) => (
                    <View
                      key={d}
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 6,
                        backgroundColor: checks[d]?.includes(h)
                          ? p.accent
                          : p.line,
                      }}
                    />
                  ))}
              </View>
              <T color={p.muted} size={13}>
                {count} day{count === 1 ? "" : "s"} in a row
              </T>
            </View>
          </Tap>
        );
      })}
      <T size={12} color={p.muted}>
        Streaks can continue from the previous day. Check-ins are separate from
        health readings.
      </T>
    </Card>
  );
}
