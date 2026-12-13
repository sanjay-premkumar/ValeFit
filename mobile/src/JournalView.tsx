import { Habits } from "./Habits";
import React, { useState, useContext, useEffect, useRef } from "react";
import { View, TextInput, AppState, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import {
  Card,
  Tap,
  T,
  Chip,
  Palette,
  Button,
  Choices,
  row,
  between,
  center,
} from "./ui";
import {
  Reading,
  Book,
  blank,
  dateKey,
  offset,
  minutes,
  clock,
  duration,
  windowFor,
  sleepHistory,
  waterDay,
  streak,
  pad,
} from "./journal";
import { format, Preferences } from "./data";
interface Bridge {
  journal(): string;
  saveJournal(json: string): string;
  pending(): number[];
  dismissWindow(): void;
  reminder(minute: number): Promise<boolean>;
  askExtras(): Promise<boolean>;
  samples(name: string): Promise<Reading[]>;
}
const mod =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<Bridge>("ValeHealth")
    : null;
const api = mod?.journal ? mod : null;
const demo = blank();
const types = ["Sleep", "Water", "Pulse", "Resting", "HRV"];
export function readJournal() {
  try {
    return { ...blank(), ...(api ? JSON.parse(api.journal()) : demo) } as Book;
  } catch {
    return null;
  }
}
function fieldLabel(key: string, unit: string) {
  return key + " · " + unit;
}
export async function importedSleep() {
  return sleepHistory(api ? await api.samples("Sleep") : []);
}
type Props = {
  initialMode: string;
  connected: boolean;
  goals: Preferences["goals"];
  edit: (m: "Water" | "Sleep") => void;
};
export function JournalView(props: Props) {
  const [initial, setInitial] = useState(readJournal);
  if (!initial)
    return (
      <Card>
        <T>Journal locked. Unlock your iPhone and retry.</T>
        <Button text="Retry" onPress={() => setInitial(readJournal())} />
      </Card>
    );
  return <Journal {...props} initial={initial} />;
}
function Journal({
  initialMode,
  connected,
  goals,
  edit,
  initial,
}: Props & { initial: Book }) {
  const p = useContext(Palette);
  const [book, set] = useState(initial),
    ref = useRef(book);
  const [now, tick] = useState(Date.now),
    [back, shift] = useState(0),
    [notice, say] = useState(""),
    [amount, ml] = useState(""),
    [bed, from] = useState("23:00"),
    [wake, to] = useState("07:00"),
    [awake, setAwake] = useState("0"),
    [note, setNote] = useState(""),
    [rating, rate] = useState("Okay"),
    [pending, suggest] = useState<number[]>([]),
    [weight, kg] = useState(""),
    [height, cm] = useState(String(book.height || "")),
    [range, period] = useState("7 days"),
    [alarm, time] = useState(
      book.alarm == null
        ? "15:00"
        : pad(Math.floor(book.alarm / 60)) + ":" + pad(book.alarm % 60),
    ),
    [source, put] = useState<Record<string, Reading[]>>({}),
    [status, report] = useState(""),
    [mode, view] = useState(initialMode);
  const date = offset(now, -back),
    k = dateKey(date),
    night = book.nights[k],
    water = waterDay(book, k),
    last = book.water.filter((w) => dateKey(w.at) === k).at(-1);
  const enabled = connected && !!api && !!book.extra;
  function save(patch: Partial<Book>, message = "") {
    const next = { ...ref.current, ...patch };
    try {
      if (api) api.saveJournal(JSON.stringify(next));
      else Object.assign(demo, next);
      ref.current = next;
      set(next);
      say(message);
      return true;
    } catch {
      say("Could not save. Unlock your phone and retry.");
      return false;
    }
  }
  useEffect(() => {
    const update = () => {
      tick(Date.now());
      suggest(api?.pending() ?? []);
    };
    update();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") update();
    });
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    const n = book.nights[k],
      window =
        pending.length === 2 && dateKey(pending[1]) === k ? pending : null;
    from(n ? clock(n.start) : window ? clock(window[0]) : "23:00");
    to(n ? clock(n.end) : window ? clock(window[1]) : "07:00");
    setAwake(String(n?.awake || 0));
    setNote(n?.note || "");
    rate(["Low", "Okay", "Great"][n?.rating ?? 1]);
    kg(String(book.weight[k] || ""));
  }, [k, pending[1]]);
  useEffect(() => {
    let valid = true,
      seq = 0;
    async function refresh() {
      if (!enabled || !api) {
        put({});
        return;
      }
      const id = ++seq;
      report("Checking Apple Health…");
      const entries = await Promise.allSettled(
        types.map((m) => api.samples(m)),
      );
      if (!valid || seq !== id) return;
      const next: Record<string, Reading[]> = {};
      entries.forEach((r, i) => {
        if (r.status === "fulfilled") next[types[i]] = r.value;
      });
      put(next);
      report(
        entries.some((r) => r.status === "rejected")
          ? "Some readings were unavailable. Unlock your phone and reopen this tab."
          : "",
      );
    }
    refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    return () => {
      valid = false;
      sub.remove();
    };
  }, [enabled]);
  const logs = React.useMemo(
    () =>
      [undefined, 3, 4, 5].map((stage) =>
        sleepHistory(enabled ? source.Sleep || [] : [], stage),
      ),
    [source, enabled],
  );
  const health = logs[0];
  const healthWater = enabled
    ? source.Water?.filter((r) => dateKey(r.start) === k)
    : [];
  const asleep = (key: string) =>
    book.nights[key] ? duration(book.nights[key]) : health[key];
  function log(n: number) {
    if (!Number.isInteger(n) || n < 1 || n > 5000)
      return say("Enter a whole number from 1 to 5,000 ml.");
    const at = offset(Date.now(), -back);
    if (
      save(
        { water: [...ref.current.water, { at, ml: n }] },
        "Added " + n + " ml",
      )
    )
      ml("");
  }
  function dismiss() {
    api?.dismissWindow();
    suggest([]);
  }
  function record() {
    const w = windowFor(date, bed, wake);
    if (!w || w.end > Date.now() || !/^\d+$/.test(awake))
      return say("Use 24-hour times, a past wake-up and whole awake minutes.");
    const n = {
      ...w,
      awake: Number(awake),
      note,
      rating: ["Low", "Okay", "Great"].indexOf(rating),
    };
    if (duration(n) <= 0)
      return say("Awake minutes must be shorter than time in bed.");
    if (
      save(
        {
          nights: { ...book.nights, [k]: n },
          timer: back ? book.timer : undefined,
        },
        "Saved " + format("Sleep", duration(n)),
      ) &&
      pending.length === 2 &&
      dateKey(pending[1]) === k
    )
      dismiss();
  }
  const field = (
    label: string,
    value: string,
    change: (x: string) => void,
    numeric = false,
  ) => (
    <View style={{ flex: 1, gap: 6 }}>
      <T size={13} color={p.muted}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        maxLength={label === "Notes" ? 200 : 7}
        keyboardType={numeric ? "decimal-pad" : "default"}
        style={{
          color: p.ink,
          padding: 13,
          fontSize: 16,
          borderRadius: 14,
          backgroundColor: p.bg,
        }}
      />
    </View>
  );
  const action = (text: string, fn: () => void) => (
    <Tap
      onPress={fn}
      style={{
        ...center,
        backgroundColor: p.soft,
        borderRadius: 16,
        paddingHorizontal: 10,
      }}
    >
      <T bold size={14} color={p.accent}>
        {text}
      </T>
    </Tap>
  );
  const header = (name: "Water" | "Sleep") => (
    <View style={between}>
      <Chip name={name} />
      <T size={21} bold>
        {name}
      </T>
      <Tap onPress={() => edit(name)}>
        <T color={p.accent} bold>
          {format(name, goals[name])} goal
        </T>
      </Tap>
    </View>
  );
  const series = Array.from({ length: range === "7 days" ? 7 : 30 }, (_, i) =>
    dateKey(offset(date, i - (range === "7 days" ? 6 : 29))),
  );
  const totals = series.map((d) =>
    mode === "Water" ? waterDay(book, d) || undefined : asleep(d),
  );
  const recorded = totals.filter((v): v is number => v !== undefined);
  const unit = mode === "Water" ? "Water" : "Sleep";
  const average = recorded.length
    ? format(
        unit,
        Math.round(recorded.reduce((a, b) => a + b, 0) / recorded.length),
      )
    : "—";
  async function remind(value: number) {
    if (!api) return;
    try {
      if (await api.reminder(value))
        save(
          { alarm: value === -1 ? undefined : value },
          value === -1 ? "Reminder off" : "Daily reminder saved",
        );
      else say("Notifications disabled. Check iPhone Settings.");
    } catch {
      say("Could not update reminder.");
    }
  }
  return (
    <>
      {!api && (
        <T color={p.muted}>
          Preview only · Edits last for this session. Use the updated iPhone
          build for saved logs, reminders and Shortcuts.
        </T>
      )}
      <View style={between}>
        {action("‹ Prev", () => {
          shift(back + 1);
          say("");
        })}
        <T bold>
          {back
            ? new Date(date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Today"}
        </T>
        <Tap
          disabled={!back}
          onPress={() => {
            shift(back - 1);
            say("");
          }}
        >
          <T bold color={p.accent}>
            Next ›
          </T>
        </Tap>
      </View>
      <Choices
        items={["Water", "Sleep", "Body", "Habits"]}
        current={mode}
        change={(s) => {
          view(s);
          say("");
        }}
      />
      {mode === "Habits" && (
        <Habits
          date={date}
          checks={book.checks ?? {}}
          save={(checks) => save({ checks })}
        />
      )}
      {notice && (
        <T color={p.accent} bold>
          {notice}
        </T>
      )}
      {mode === "Water" && (
        <Card>
          {header("Water")}
          <T bold size={34}>
            {water.toLocaleString()} ml
          </T>
          <View
            style={{ backgroundColor: p.line, borderRadius: 10, height: 10 }}
          >
            <View
              style={{
                height: 10,
                borderRadius: 10,
                width: `${Math.min(100, (water * 100) / goals.Water)}%`,
                backgroundColor: "#58a9e6",
              }}
            />
          </View>
          <View style={between}>
            {[150, 250, 500].map((n) => (
              <React.Fragment key={n}>
                {action("+" + n + " ml", () => log(n))}
              </React.Fragment>
            ))}
          </View>
          <View style={{ ...row, alignItems: "flex-end" }}>
            {field("Custom ml", amount, ml, true)}
            {action("Add water", () => log(Number(amount)))}
          </View>
          {last && (
            <View style={between}>
              <T color={p.muted}>Last · {last.ml} ml</T>
              {action("Undo", () =>
                save(
                  { water: book.water.filter((w) => w !== last) },
                  "Last drink removed",
                ),
              )}
            </View>
          )}
          <T color={p.muted}>
            {water >= goals.Water ? "Goal reached · " : ""}
            {streak(book, now, goals.Water)} day streak through today or
            yesterday
          </T>
          {!!healthWater?.length && (
            <T>
              Apple Health ·{" "}
              {Math.round(healthWater.reduce((a, r) => a + r.value, 0))} ml
              recorded separately. Excluded from your log to avoid duplicates.
            </T>
          )}
        </Card>
      )}
      {mode === "Sleep" && (
        <Card>
          {header("Sleep")}
          <T bold size={30}>
            {asleep(k) != null
              ? format("Sleep", asleep(k)!)
              : "No sleep logged"}
          </T>
          <T color={p.muted}>
            {night
              ? "Your journal · " + ["Low", "Okay", "Great"][night.rating]
              : health[k] != null
                ? "Apple Health · Recorded sleep"
                : "Log sleep on the day you woke up."}
          </T>
          {health[k] != null && night && (
            <T>
              Apple Health · {format("Sleep", health[k])} separately. Your
              edited entry takes priority.
            </T>
          )}
          {logs.slice(1).some((log) => log[k]) && (
            <>
              <T color={p.muted} size={13}>
                Stages recorded in Apple Health
              </T>
              <View style={between}>
                {["Core", "Deep", "REM"].map((name, i) => (
                  <View key={name} style={{ gap: 6 }}>
                    <T bold>{name}</T>
                    <T color={p.accent}>
                      {logs[i + 1][k] ? format("Sleep", logs[i + 1][k]) : "—"}
                    </T>
                  </View>
                ))}
              </View>
            </>
          )}
          {pending.length === 2 && (
            <>
              <T>
                Sleep Focus · {dateKey(pending[1])} · {clock(pending[0])} –{" "}
                {clock(pending[1])}. Review your time in bed before saving.
              </T>
              <View style={between}>
                {action("Use window", () => {
                  shift(
                    Math.round(
                      (Date.parse(dateKey(now)) -
                        Date.parse(dateKey(pending[1]))) /
                        86400000,
                    ),
                  );
                  from(clock(pending[0]));
                  to(clock(pending[1]));
                })}
                {action("Dismiss", dismiss)}
              </View>
            </>
          )}
          {!back &&
            (!book.timer
              ? action("Start bedtime timer", () =>
                  save({ timer: Date.now() }, "Timer started"),
                )
              : action("I’m awake · since " + clock(book.timer), () => {
                  from(clock(book.timer!));
                  to(clock(Date.now()));
                  save(
                    { timer: undefined },
                    "Check both times and save below.",
                  );
                }))}
          <View style={row}>
            {field("Bed · HH:MM", bed, from)}
            {field("Wake · HH:MM", wake, to)}
          </View>
          {field("Minutes awake", awake, setAwake, true)}
          <Choices
            items={["Low", "Okay", "Great"]}
            current={rating}
            change={rate}
          />
          {field("Notes", note, setNote)}
          <Button
            text={night ? "Update sleep" : "Save sleep"}
            onPress={record}
          />
          {night &&
            action("Remove journal entry", () => {
              const nights = { ...book.nights };
              delete nights[k];
              save({ nights }, "Entry removed");
            })}
          <T size={13} color={p.muted}>
            In Shortcuts, pair Sleep Focus turning on and off with Start ValeFit
            sleep window and End ValeFit sleep window. These times are
            estimates.
          </T>
        </Card>
      )}
      {mode === "Body" && (
        <Card>
          <T size={20} bold>
            Body journal
          </T>
          <View style={row}>
            {field("Height · cm", height, cm, true)}
            {field("Weight · kg", weight, kg, true)}
          </View>
          <Button
            text="Save measurement"
            onPress={() => {
              const h = Number(height),
                w = Number(weight);
              if (!(h >= 30 && h <= 300 && w > 0 && w <= 1000))
                return say("Check your height and weight.");
              save(
                { height: h, weight: { ...book.weight, [k]: w } },
                "Saved measurement",
              );
            }}
          />
          {!!book.weight[k] && !!book.height && (
            <T bold>
              BMI · {(book.weight[k] / (book.height / 100) ** 2).toFixed(1)}{" "}
              kg/m²
            </T>
          )}
          {Object.entries(book.weight)
            .sort()
            .reverse()
            .slice(0, 7)
            .map(([d, w]) => (
              <T key={d}>
                {d} · {w} kg
              </T>
            ))}
        </Card>
      )}
      {(mode === "Water" || mode === "Sleep") && (
        <Card>
          <T bold size={19}>
            {mode} history
          </T>
          <Choices
            items={["7 days", "30 days"]}
            current={range}
            change={period}
          />
          <T bold size={25}>
            {average} average
          </T>
          <T color={p.muted}>
            {recorded.length} logged days ·{" "}
            {recorded.filter((n) => n >= goals[unit]).length} goals met
          </T>
          <View style={{ ...row, gap: 2 }}>
            {totals.map((n, i) => (
              <Tap
                key={series[i]}
                label={series[i] + " " + (n ? format(unit, n) : "No entry")}
                onPress={() => shift(back + series.length - 1 - i)}
                style={{ flex: 1, height: 90, justifyContent: "flex-end" }}
              >
                <View
                  style={{
                    height: n
                      ? Math.max(4, (88 * n) / Math.max(...recorded))
                      : 3,
                    backgroundColor: n ? p.accent : p.line,
                    borderRadius: 8,
                  }}
                />
              </Tap>
            ))}
          </View>
          <View style={between}>
            <T size={12}>{series[0]}</T>
            <T size={12}>{k}</T>
          </View>
        </Card>
      )}
      {api && mode === "Water" && (
        <Card>
          <T bold>Daily water reminder</T>
          {field("Local time · HH:MM", alarm, time)}
          {action("Set reminder", () =>
            minutes(alarm) < 0
              ? say("Use a 24-hour time, e.g. 15:00")
              : remind(minutes(alarm)),
          )}
          {book.alarm != null && action("Turn off reminder", () => remind(-1))}
        </Card>
      )}
      {api && connected && (
        <Card>
          <T bold size={20}>
            Apple Health extras
          </T>
          <T color={p.muted}>
            Optional read-only sleep, water and heart data. Latest heart
            readings appear when available.
          </T>
          {enabled ? (
            <>
              {status && <T>{status}</T>}
              {types.slice(2).map((m) => {
                const r = source[m]?.[0];
                return r ? (
                  <T key={m}>
                    {fieldLabel(m, m === "HRV" ? "ms" : "bpm")} ·{" "}
                    {Math.round(r.value)} · {dateKey(r.end)} {clock(r.end)}
                  </T>
                ) : null;
              })}
              {!types.some((m) => source[m]?.length) && (
                <T>No readable samples in the past 32 days.</T>
              )}
              {action("Hide extras", () => save({ extra: false }))}
            </>
          ) : (
            <Button
              text="Review sharing"
              onPress={async () => {
                try {
                  await api.askExtras();
                  save({ extra: true });
                } catch {
                  say(
                    "Could not request access. Try again with your phone unlocked.",
                  );
                }
              }}
            />
          )}
        </Card>
      )}
    </>
  );
}
