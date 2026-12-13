import React, {
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import { View, AppState, Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  activities,
  Activity,
  Reader,
  Week,
  readWeek,
  noActivityToday,
  display,
} from "./activity";
import {
  T,
  Tap,
  Button,
  Card,
  Palette,
  row,
  between,
  center,
  Choices,
} from "./ui";
import { Ring, Valley, Icon } from "./Art";
const native =
  Platform.OS === "ios"
    ? requireOptionalNativeModule<Reader>("ValeHealth")
    : null;
const connectionKey = "valefit.health.enabled";
export function useHealth() {
  const [live, enable] = useState(false),
    [week, setWeek] = useState<Week>(),
    [busy, loading] = useState(false),
    [error, report] = useState("");
  const id = useRef(0);
  const refresh = useCallback(async (request = false) => {
    if (!native?.available()) return;
    const ticket = ++id.current;
    loading(true);
    report("");
    try {
      if (request) {
        await native.request();
        if (id.current !== ticket) return;
        await AsyncStorage.setItem(connectionKey, "yes");
      }
      if (id.current !== ticket) return;
      enable(true);
      const result = await readWeek(native, Date.now());
      if (id.current === ticket) setWeek(result);
    } catch {
      if (id.current === ticket) {
        setWeek(undefined);
        report(
          "Unable to load Apple Health. Unlock your iPhone and try again.",
        );
      }
    } finally {
      if (id.current === ticket) loading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    const initialTicket = id.current;
    AsyncStorage.getItem(connectionKey)
      .then((v) => {
        if (
          active &&
          v === "yes" &&
          native?.available() &&
          id.current === initialTicket
        )
          refresh();
      })
      .catch(() => report("Unable to restore your connection."));
    return () => {
      active = false;
      id.current++;
    };
  }, [refresh]);
  useEffect(() => {
    if (!live) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    const midnight = new Date();
    midnight.setHours(24, 0, 1, 0);
    const timer = setTimeout(() => refresh(), midnight.getTime() - Date.now());
    return () => {
      sub.remove();
      clearTimeout(timer);
    };
  }, [live, week, refresh]);
  function disconnect() {
    id.current++;
    enable(false);
    loading(false);
    setWeek(undefined);
    report("");
    AsyncStorage.removeItem(connectionKey).catch(() =>
      report("Could not save disconnect. Check your Health permissions."),
    );
  }
  return { live, busy, week, refresh, error, disconnect };
}
type Health = ReturnType<typeof useHealth>;
export function Connection({ health: h }: { health: Health }) {
  const p = useContext(Palette);
  return (
    <Card>
      <View style={row}>
        <Icon name="Lock" color={p.accent} />
        <T size={18} bold>
          Apple Health
        </T>
      </View>
      {!native ? (
        <T color={p.muted}>
          Open the ValeFit iPhone development build to connect. Expo Go and web
          support sample data only.
        </T>
      ) : !native.available() ? (
        <T>HealthKit is unavailable on this device.</T>
      ) : (
        <>
          <T color={p.muted} style={{ lineHeight: 21 }}>
            Read-only access to steps, walking and running distance, active
            energy and flights climbed. Readings stay in memory on this iPhone.
            Manage permissions in the Health app.
          </T>
          {h.busy ? (
            <T>Checking Apple Health…</T>
          ) : (
            <Button
              text={h.live ? "Refresh activity" : "Connect Apple Health"}
              onPress={() => h.refresh(!h.live)}
            />
          )}
          {h.live && (
            <Tap onPress={h.disconnect}>
              <T color={p.accent} bold>
                Disconnect & return to sample data
              </T>
            </Tap>
          )}
        </>
      )}
      {!!h.error && <T>{h.error}</T>}
    </Card>
  );
}
export function Live({
  health: h,
  tab,
  goal,
  edit,
  metric,
  choose,
  open,
}: {
  health: Health;
  tab: string;
  goal: number;
  edit: () => void;
  metric: Activity;
  choose: (m: Activity) => void;
  open: (m: Activity) => void;
}) {
  const p = useContext(Palette),
    [day, select] = useState(6);
  const w = h.week;
  if (!w)
    return (
      <Card>
        <T>{h.error || "Loading your activity…"}</T>
        {!h.busy && <Button text="Retry" onPress={() => h.refresh()} />}
      </Card>
    );
  const steps = w.values.Steps?.[6],
    data = w.values[metric];
  const value = (m: Activity) =>
    w.values[m] === null ? "Unavailable" : display(m, w.values[m]?.[6]);
  const present = (data || []).filter((x): x is number => x !== undefined);
  const max = Math.max(1, ...present);
  const label = (i: number) =>
    new Date(w.dates[i]).toLocaleDateString("en-US", { weekday: "short" });
  const empty =
    "No readable samples. Check sharing for ValeFit in Apple Health, or record activity on your iPhone.";
  return (
    <>
      {tab === "Home" && (
        <>
          <Tap
            label="View step trends"
            onPress={() => open("Steps")}
            style={{
              minHeight: 247,
              borderRadius: 30,
              padding: 20,
              overflow: "hidden",
              justifyContent: "flex-start",
            }}
          >
            <Valley />
            <View style={between}>
              <View style={{ flex: 1, gap: 6 }}>
                <T color="white" bold>
                  Today · Steps
                </T>
                <T size={steps === undefined ? 22 : 36} color="white" bold>
                  {value("Steps")}
                </T>
                <T color="white">Goal {display("Steps", goal)}</T>
              </View>
              {steps !== undefined && (
                <View style={center}>
                  <Ring progress={steps / goal} size={100} />
                  <T color="white" bold style={{ position: "absolute" }}>
                    {Math.round((steps * 100) / goal)}%
                  </T>
                </View>
              )}
            </View>
          </Tap>
          <Card>
            {activities.slice(1).map((m) => (
              <Tap key={m} onPress={() => open(m)} style={between}>
                <T>
                  {m === "Energy"
                    ? "Active energy"
                    : m === "Flights"
                      ? "Flights climbed"
                      : "Walk + run"}
                </T>
                <T color={p.accent} bold>
                  {value(m)}
                </T>
              </Tap>
            ))}
          </Card>
          {activities.some((m) => w.values[m] === null) && (
            <T>Some queries failed. Unlock your phone and refresh.</T>
          )}
          {noActivityToday(w) && (
            <T color={p.muted}>
              No activity readings today. Check sharing for ValeFit in Apple Health
              or try refreshing later.
            </T>
          )}
        </>
      )}
      {tab === "Goals" && (
        <Card>
          <T bold>Daily step goal</T>
          <T size={32} bold>
            {display("Steps", goal)}
          </T>
          <T>Today · {value("Steps")}</T>
          <Button text="Edit goal" onPress={edit} />
        </Card>
      )}
      {tab === "Trends" && (
        <>
          <Choices items={activities} current={metric} change={choose} />
          <Card>
            <T bold>
              {new Date(w.dates[day]).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}{" "}
              ·{" "}
              {metric === "Energy"
                ? "Active energy"
                : metric === "Distance"
                  ? "Walking + running"
                  : metric}
            </T>
            {!data ? (
              <T>Unable to read this metric. Unlock your phone and refresh.</T>
            ) : (
              <>
                <T size={32} bold>
                  {display(metric, data[day])}
                </T>
                <View style={{ ...row, gap: 0 }}>
                  {data.map((n, i) => (
                    <Tap
                      key={i}
                      label={label(i) + " " + display(metric, n)}
                      selected={day === i}
                      onPress={() => select(i)}
                      style={{
                        height: 174,
                        flex: 1,
                        alignItems: "center",
                        justifyContent: "flex-end",
                        gap: 10,
                      }}
                    >
                      {n === undefined ? (
                        <T color={p.muted}>–</T>
                      ) : (
                        <View
                          style={{
                            height: Math.max(3, (130 * n) / max),
                            width: "65%",
                            backgroundColor: i === day ? p.accent : p.soft,
                            borderRadius: 14,
                          }}
                        />
                      )}
                      <T size={12} bold color={i === day ? p.accent : p.muted}>
                        {label(i)}
                      </T>
                    </Tap>
                  ))}
                </View>
                <T color={p.muted}>
                  {present.length
                    ? present.length + " of 7 days recorded · Today is partial."
                    : empty}
                </T>
              </>
            )}
          </Card>
        </>
      )}
      <View style={between}>
        <T color={p.muted} size={13}>
          Checked{" "}
          {new Date(w.at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </T>
        <Tap disabled={h.busy} onPress={() => h.refresh()}>
          <T bold color={p.accent}>
            {h.busy ? "Refreshing…" : "Refresh"}
          </T>
        </Tap>
      </View>
    </>
  );
}
