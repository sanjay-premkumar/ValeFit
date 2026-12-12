import React, { createContext, useContext } from "react";
import { Pressable, Text, View, ViewStyle, TextStyle } from "react-native";
import { Icon, SymbolName } from "./Art";
export const light = {
  bg: "#f3f6f2",
  panel: "#ffffff",
  ink: "#103b34",
  muted: "#546e68",
  accent: "#05735b",
  soft: "#dff4e6",
  line: "#dde8e2",
  dark: false,
};
export const night = {
  bg: "#081b19",
  panel: "#122d29",
  ink: "#eefaf4",
  muted: "#a9c4bb",
  accent: "#99edbd",
  soft: "#21483b",
  line: "#294640",
  dark: true,
};
export const Palette = createContext(light);
export const row: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 10,
};
export const between: ViewStyle = { ...row, justifyContent: "space-between" };
export const center: ViewStyle = {
  alignItems: "center",
  justifyContent: "center",
};
export function T({
  children,
  size = 15,
  color,
  bold = false,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  style?: TextStyle;
}) {
  const p = useContext(Palette);
  return (
    <Text
      style={[
        {
          color: color ?? p.ink,
          fontSize: size,
          fontWeight: bold ? "700" : "500",
          letterSpacing: size >= 28 ? -1.1 : -0.2,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const p = useContext(Palette);
  return (
    <View
      style={[
        { backgroundColor: p.panel, borderRadius: 24, gap: 14, padding: 18 },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Tap({
  children,
  onPress,
  label,
  style,
  selected,
  disabled,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label?: string;
  style?: ViewStyle;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 44,
          justifyContent: "center",
          opacity: disabled ? 0.36 : pressed ? 0.67 : 1,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Button({
  text,
  onPress,
}: {
  text: string;
  onPress: () => void;
}) {
  return (
    <Tap
      onPress={onPress}
      style={{
        ...center,
        ...row,
        minHeight: 56,
        backgroundColor: "#c4f88e",
        borderRadius: 30,
      }}
    >
      <T size={17} bold color="#083d32">
        {text}
      </T>
      <Icon name="Arrow" color="#083d32" />
    </Tap>
  );
}
export function Chip({ name }: { name: SymbolName }) {
  const p = useContext(Palette);
  const [fg, bg] =
    name === "Water"
      ? ["#155c91", "#d8efff"]
      : name === "Sleep"
        ? ["#5b4798", "#ece5ff"]
        : [p.accent, p.soft];
  return (
    <View
      style={{
        ...center,
        width: 40,
        height: 40,
        borderRadius: 16,
        backgroundColor: bg,
      }}
    >
      <Icon name={name} color={fg} />
    </View>
  );
}
export function Choices<T extends string>({
  items,
  current,
  change,
}: {
  items: readonly T[];
  current: T;
  change: (x: T) => void;
}) {
  const p = useContext(Palette);
  return (
    <View
      style={{
        ...row,
        gap: 2,
        padding: 4,
        borderRadius: 20,
        backgroundColor: p.line,
      }}
    >
      {items.map((item) => (
        <Tap
          key={item}
          selected={current === item}
          onPress={() => change(item)}
          style={{
            ...center,
            flex: 1,
            borderRadius: 16,
            backgroundColor: current === item ? p.panel : "transparent",
          }}
        >
          <T bold size={14} color={current === item ? p.accent : p.muted}>
            {item}
          </T>
        </Tap>
      ))}
    </View>
  );
}
