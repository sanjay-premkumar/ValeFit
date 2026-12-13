import { Coach } from "./src/Coach";
import { JournalView } from "./src/JournalView";
import { useHealth, Connection, Live } from "./src/Health";
import type { Activity } from "./src/activity";
import React, { useState, useEffect, useRef } from "react";
import {
  Animated,
  View,
  Image,
  ScrollView,
  Modal,
  TextInput,
  useColorScheme,
  Platform,
} from "react-native";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Valley, Ring, Icon } from "./src/Art";
import { Welcome } from "./src/Welcome";
import { Trends } from "./src/Trends";
import {
  T,
  Tap,
  Chip,
  Button,
  Choices,
  Palette,
  night,
  light,
  between,
  center,
  row,
  Card,
} from "./src/ui";
import {
  format,
  metrics,
  defaults,
  limits,
  sample,
  Metric,
  Preferences,
} from "./src/data";

const tabs = ["Home", "Trends", "Log", "Goals", "Profile"] as const;
type Tab = (typeof tabs)[number];
const key = "valefit.preview.v2";
type Edit = { type: "goal" | "log"; metric: Metric; value: number };
export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}
function Main() {
  const inset = useSafeAreaInsets();
  const health = useHealth();
  const [activity, choose] = useState<Activity>("Steps");
  const [prefs, set] = useState<Preferences>(defaults),
    [loaded, load] = useState(false),
    [error, warn] = useState(false);
  const [tab, go] = useState<Tab>("Home"),
    [metric, change] = useState<Metric>("Steps"),
    [edit, show] = useState<Edit | null>(null);
  const system = useColorScheme(),
    p =
      prefs.theme === "Dark" || (prefs.theme === "System" && system === "dark")
        ? night
        : light;
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(key),
      new Promise((r) => setTimeout(r, 650)),
    ])
      .then(([data]) => {
        if (active && data) set(JSON.parse(data));
      })
      .catch(() => warn(true))
      .finally(() => {
        if (active) load(true);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (loaded)
      AsyncStorage.setItem(key, JSON.stringify(prefs)).catch(() => warn(true));
  }, [prefs, loaded]);
  useEffect(() => {
    fade.setValue(0);
    const motion = Animated.timing(fade, {
      toValue: 1,
      duration: 280,
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start();
    return () => motion.stop();
  }, [tab, prefs.ready, loaded]);
  const today = {
    Steps: sample.Steps[6],
    Water: prefs.water,
    Sleep: prefs.sleep,
  };
  const series = [...sample[metric].slice(0, 6), today[metric]];
  const steps = today.Steps,
    goal = prefs.goals.Steps,
    progress = steps / goal;
  const trends = (m: Metric) => {
    change(m);
    go("Trends");
  };
  function save() {
    if (!edit) return;
    const { metric: m, value, type } = edit;
    if (type === "goal")
      set({ ...prefs, goals: { ...prefs.goals, [m]: value } });
    else set({ ...prefs, [m === "Water" ? "water" : "sleep"]: value });
    show(null);
  }
  const [low, high, step] = edit ? limits[edit.metric] : limits.Steps;
  const min = edit?.type === "log" ? 0 : low;
  const accent = p.accent;
  const title =
    tab === "Home" ? (prefs.name ? "Hi, " + prefs.name : "Your day") : tab;
  const [logMode, setLogMode] = useState("Water");
  return (
    <Palette.Provider value={p}>
      <View style={{ flex: 1, backgroundColor: loaded ? p.bg : "#083e36" }}>
        <StatusBar style={p.dark || !loaded ? "light" : "dark"} />
        {!loaded ? (
          <View style={{ flex: 1, ...center, gap: 12 }}>
            <Image
              source={require("./assets/splash.png")}
              style={{ width: 94, height: 94 }}
            />
            <T size={32} color="white" bold>
              ValeFit
            </T>
          </View>
        ) : !prefs.ready ? (
          <Welcome finish={(name) => set({ ...prefs, name, ready: true })} />
        ) : (
          <>
            <ScrollView
              key={tab}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
              contentContainerStyle={{
                paddingTop: inset.top + 12,
                paddingHorizontal: 18,
                paddingBottom: 126 + inset.bottom,
              }}
            >
              <View style={{ ...row, marginBottom: 14 }}>
                <Image
                  source={require("./assets/icon.png")}
                  style={{ height: 34, width: 34, borderRadius: 11 }}
                />
                <T size={21} bold>
                  ValeFit
                </T>
                <View
                  style={{
                    backgroundColor: p.soft,
                    borderRadius: 14,
                    paddingVertical: 6,
                    paddingHorizontal: 10,
                  }}
                >
                  <T color={accent} size={12} bold>
                    {tab === "Log"
                      ? "Journal"
                      : health.live
                        ? "Apple Health"
                        : "Sample data"}
                  </T>
                </View>
              </View>
              <Animated.View
                style={{
                  gap: 15,
                  opacity: fade,
                  transform: [
                    {
                      translateY: fade.interpolate({
                        inputRange: [0, 1],
                        outputRange: [8, 0],
                      }),
                    },
                  ],
                }}
              >
                <T size={32} bold>
                  {title}
                </T>
                {error && (
                  <T>Device storage unavailable. Changes may not persist.</T>
                )}
                {tab === "Log" && (
                  <JournalView
                    initialMode={logMode}
                    connected={health.live}
                    goals={prefs.goals}
                    edit={(m) =>
                      show({ type: "goal", metric: m, value: prefs.goals[m] })
                    }
                  />
                )}
                {health.live && tab !== "Log" && tab !== "Profile" && (
                  <Live
                    health={health}
                    tab={tab}
                    goal={goal}
                    metric={activity}
                    choose={choose}
                    open={(m) => {
                      choose(m);
                      go("Trends");
                    }}
                    edit={() =>
                      show({ type: "goal", metric: "Steps", value: goal })
                    }
                  />
                )}
                {!health.live && tab === "Home" && (
                  <>
                    <Tap
                      onPress={() => trends("Steps")}
                      label="View step trends"
                      style={{
                        overflow: "hidden",
                        borderRadius: 30,
                        padding: 20,
                        minHeight: 258,
                        justifyContent: "flex-start",
                      }}
                    >
                      <Valley />
                      <View style={between}>
                        <View style={{ flex: 1, gap: 6 }}>
                          <View style={row}>
                            <Icon name="Steps" color="#c6f986" />
                            <T color="white" bold>
                              Sun · Steps
                            </T>
                          </View>
                          <T size={43} bold color="white">
                            {format("Steps", steps)}
                          </T>
                          <T color="#e1fff1">
                            of {format("Steps", goal)} steps
                          </T>
                        </View>
                        <View style={center}>
                          <Ring size={105} progress={progress} />
                          <T
                            style={{ position: "absolute" }}
                            color="white"
                            size={20}
                            bold
                          >
                            {Math.round(progress * 100)}%
                          </T>
                        </View>
                      </View>
                    </Tap>
                    <View style={between}>
                      <T size={20} bold>
                        Daily log
                      </T>
                      <Tap onPress={() => trends("Water")} style={row}>
                        <T color={accent} bold>
                          View trends
                        </T>
                        <Icon name="Arrow" size={17} color={accent} />
                      </Tap>
                    </View>
                    <View style={{ ...row, alignItems: "stretch" }}>
                      {(["Water", "Sleep"] as const).map((m) => (
                        <Tap
                          key={m}
                          label={"Edit " + m}
                          onPress={() =>
                            show({ type: "log", metric: m, value: today[m] })
                          }
                          style={{ flex: 1 }}
                        >
                          <Card style={{ flex: 1, padding: 15, gap: 10 }}>
                            <View style={between}>
                              <Chip name={m} />
                              <Icon name="Plus" color={accent} size={20} />
                            </View>
                            <T color={p.muted}>{m}</T>
                            <T size={23} bold>
                              {format(m, today[m])}
                            </T>
                            <View
                              style={{
                                height: 6,
                                borderRadius: 6,
                                backgroundColor: p.line,
                              }}
                            >
                              <View
                                style={{
                                  height: 6,
                                  borderRadius: 6,
                                  backgroundColor:
                                    m === "Water" ? "#58a9e6" : "#a293e6",
                                  width: (Math.min(
                                    100,
                                    (today[m] / prefs.goals[m]) * 100,
                                  ) + "%") as `${number}%`,
                                }}
                              />
                            </View>
                          </Card>
                        </Tap>
                      ))}
                    </View>
                  </>
                )}
                {tab === "Home" && (
                  <Coach
                    key={health.live ? "live" : "sample"}
                    live={health.live}
                    week={health.week}
                    prefs={prefs}
                    edit={(m) =>
                      show({ type: "goal", metric: m, value: prefs.goals[m] })
                    }
                    open={(m) => {
                      if (m === "Habits" || (health.live && m !== "Steps")) {
                        setLogMode(m);
                        go("Log");
                      } else {
                        choose("Steps");
                        trends(m);
                      }
                    }}
                  />
                )}
                {health.live &&
                  tab === "Goals" &&
                  (["Water", "Sleep"] as const).map((m) => (
                    <Tap
                      key={m}
                      label={"Change " + m + " goal"}
                      onPress={() =>
                        show({ type: "goal", metric: m, value: prefs.goals[m] })
                      }
                    >
                      <Card>
                        <View style={between}>
                          <Chip name={m} />
                          <T bold>{m}</T>
                          <T color={accent} bold>
                            {format(m, prefs.goals[m])} ›
                          </T>
                        </View>
                      </Card>
                    </Tap>
                  ))}
                {!health.live && tab === "Trends" && (
                  <Trends
                    metric={metric}
                    change={change}
                    values={series}
                    goals={prefs.goals}
                  />
                )}
                {!health.live && tab === "Goals" && (
                  <>
                    <T color={p.muted}>
                      Tap a daily target to adjust it for this sample week.
                    </T>
                    {metrics.map((m) => (
                      <Tap
                        key={m}
                        label={"Change " + m + " goal"}
                        onPress={() =>
                          show({
                            type: "goal",
                            metric: m,
                            value: prefs.goals[m],
                          })
                        }
                      >
                        <Card>
                          <View style={between}>
                            <View style={row}>
                              <Chip name={m} />
                              <T bold size={18}>
                                {m}
                              </T>
                            </View>
                            <Icon name="Next" color={accent} />
                          </View>
                          <View style={between}>
                            <T size={23} bold>
                              {format(m, prefs.goals[m])}
                            </T>
                            <T color={p.muted}>
                              {
                                sample[m]
                                  .slice(0, 6)
                                  .concat(today[m])
                                  .filter((v) => v >= prefs.goals[m]).length
                              }
                              /7 days met
                            </T>
                          </View>
                        </Card>
                      </Tap>
                    ))}
                    <T size={13} color={p.muted}>
                      Targets are editable examples, not medical
                      recommendations.
                    </T>
                  </>
                )}
                {tab === "Profile" && (
                  <>
                    <Connection health={health} />
                    <Card>
                      <T bold>First name</T>
                      <TextInput
                        accessibilityLabel="First name"
                        value={prefs.name}
                        onChangeText={(name) => set({ ...prefs, name })}
                        maxLength={20}
                        placeholder="Add a name"
                        placeholderTextColor={p.muted}
                        style={{
                          color: p.ink,
                          fontSize: 18,
                          padding: 14,
                          backgroundColor: p.bg,
                          borderRadius: 16,
                        }}
                      />
                    </Card>
                    <Card>
                      <T bold>Appearance</T>
                      <Choices
                        items={["System", "Light", "Dark"]}
                        current={prefs.theme}
                        change={(theme) => set({ ...prefs, theme })}
                      />
                    </Card>
                    <Card>
                      <View style={row}>
                        <Chip name="Lock" />
                        <T bold>Privacy & data</T>
                      </View>
                      <T color={p.muted} style={{ lineHeight: 22 }}>
                        {health.live
                          ? "Activity totals are read on this device only. Disconnecting clears them from this screen. It does not revoke system permissions."
                          : "Sample edits and preferences stay on your device. No Health readings are displayed."}
                      </T>
                      {!health.live && (
                        <Tap
                          onPress={() =>
                            set({
                              ...prefs,
                              water: defaults.water,
                              sleep: defaults.sleep,
                              goals: defaults.goals,
                            })
                          }
                        >
                          <T color={accent} bold>
                            Restore sample values & goals
                          </T>
                        </Tap>
                      )}
                    </Card>
                    <Tap
                      onPress={() => {
                        go("Home");
                        set({ ...prefs, ready: false });
                      }}
                    >
                      <T color={accent} bold>
                        Replay welcome
                      </T>
                    </Tap>
                    <T color={p.muted} size={13}>
                      ValeFit 0.8.0
                    </T>
                  </>
                )}
              </Animated.View>
            </ScrollView>
            <BlurView
              intensity={80}
              tint={p.dark ? "dark" : "light"}
              style={{
                position: "absolute",
                bottom: Math.max(12, inset.bottom),
                left: 17,
                right: 17,
                borderRadius: 34,
                overflow: "hidden",
                borderWidth: 1,
                borderColor: p.line,
              }}
            >
              <View
                style={{
                  ...row,
                  gap: 0,
                  padding: 6,
                  backgroundColor: p.dark ? "#102923dd" : "#ffffffdb",
                }}
              >
                {tabs.map((t) => (
                  <Tap
                    key={t}
                    label={t}
                    onPress={() => {
                      setLogMode("Water");
                      go(t);
                    }}
                    selected={tab === t}
                    style={{
                      ...center,
                      gap: 4,
                      flex: 1,
                      minHeight: 56,
                      borderRadius: 28,
                      backgroundColor: tab === t ? p.soft : "transparent",
                    }}
                  >
                    <Icon name={t} color={tab === t ? accent : p.muted} />
                    <T size={11} bold color={tab === t ? accent : p.muted}>
                      {t}
                    </T>
                  </Tap>
                ))}
              </View>
            </BlurView>
            {edit && (
              <Modal
                transparent
                visible
                animationType="slide"
                onRequestClose={() => show(null)}
              >
                <View
                  style={{
                    flex: 1,
                    backgroundColor: "#001c1980",
                    justifyContent: "flex-end",
                  }}
                >
                  <Card
                    style={{
                      padding: 24,
                      paddingBottom: 24 + inset.bottom,
                      borderBottomLeftRadius: 0,
                      borderBottomRightRadius: 0,
                      gap: 24,
                    }}
                  >
                    <View style={between}>
                      <T bold size={21}>
                        {edit.metric}{" "}
                        {edit.type === "goal" ? "goal" : "· Sunday sample"}
                      </T>
                      <Tap
                        label="Close"
                        onPress={() => show(null)}
                        style={{ ...center, width: 44 }}
                      >
                        <Icon name="Close" color={p.ink} />
                      </Tap>
                    </View>
                    <View style={between}>
                      {(["Minus", "Plus"] as const).map((symbol, i) => (
                        <React.Fragment key={symbol}>
                          {i === 1 && (
                            <T size={29} bold>
                              {format(edit.metric, edit.value)}
                            </T>
                          )}
                          <Tap
                            label={symbol}
                            disabled={
                              i ? edit.value >= high : edit.value <= min
                            }
                            onPress={() =>
                              show({
                                ...edit,
                                value: edit.value + (i ? step : -step),
                              })
                            }
                            style={{
                              ...center,
                              width: 52,
                              height: 52,
                              borderRadius: 26,
                              backgroundColor: p.soft,
                            }}
                          >
                            <Icon name={symbol} color={accent} />
                          </Tap>
                        </React.Fragment>
                      ))}
                    </View>
                    <Button text="Save changes" onPress={save} />
                  </Card>
                </View>
              </Modal>
            )}
          </>
        )}
      </View>
    </Palette.Provider>
  );
}
