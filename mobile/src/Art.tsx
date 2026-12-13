import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Rect,
  G,
} from "react-native-svg";
import { View } from "react-native";

const lines = {
  Log: "M12 7V17M7 12H17M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12",
  Home: "M3 10 12 3 21 10V20H15V14H9V20H3Z",
  Trends: "M4 19V12M10 19V5M16 19V9M22 19V2",
  Goals: "M21 12A9 9 0 1 1 12 3M17 12A5 5 0 1 1 12 7M12 12 21 3M21 3V7M21 3H17",
  Profile: "M16 8A4 4 0 1 1 8 8A4 4 0 1 1 16 8 M4 21C4 12 20 12 20 21",
  Water:
    "M12 2C10 6 5 11 5 15A7 7 0 0 0 19 15C19 11 14 6 12 2Z M9 15Q9 17 11 18",
  Sleep: "M20 15A9 9 0 0 1 9 4A9 9 0 1 0 20 15Z",
  Steps:
    "M7 5Q2 4 3 13L9 14Q12 5 7 5Z M4 17L8 18 M17 2Q22 1 21 10L15 11Q12 2 17 2Z M16 15L20 14",
  Next: "M9 5L16 12L9 19",
  Arrow: "M4 12H20M14 6L20 12L14 18",
  Plus: "M5 12H19M12 5V19",
  Minus: "M5 12H19",
  Close: "M5 5L19 19M5 19L19 5",
  Coach: "M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 1V7M16 4H22",
  Check: "M4 12L10 18L21 6",
  Lock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10",
};
export type SymbolName = keyof typeof lines;
export function Icon({
  name,
  color,
  size = 22,
}: {
  name: SymbolName;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={lines[name]}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
export function Ring({
  progress,
  size = 124,
}: {
  progress: number;
  size?: number;
}) {
  const len = 2 * Math.PI * 54;
  return (
    <Svg width={size} height={size} viewBox="0 0 124 124">
      <Circle
        cx={62}
        cy={62}
        r={54}
        stroke="#ffffff30"
        fill="none"
        strokeWidth={10}
      />
      <Circle
        cx={62}
        cy={62}
        r={54}
        stroke="#ccff89"
        fill="none"
        strokeWidth={10}
        strokeLinecap="round"
        strokeDasharray={[len, len]}
        strokeDashoffset={len * (1 - Math.min(progress, 1))}
        transform="rotate(-90 62 62)"
      />
    </Svg>
  );
}
export function Valley() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0 }}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 270"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0.9" y2="1">
            <Stop offset="0" stopColor="#07372f" />
            <Stop offset="0.54" stopColor="#157969" />
            <Stop offset="1" stopColor="#bbeb97" />
          </LinearGradient>
        </Defs>
        <Rect width="360" height="270" fill="url(#sky)" />
        <Circle cx="267" cy="173" r="49" fill="#edffc4" opacity=".15" />
        <Circle cx="267" cy="173" r="36" fill="#e7ffad" />
        <Path fill="#78c99a" d="M0 215Q85 153 160 197T360 148V270H0Z" />
        <Path
          fill="#42af8c"
          d="M0 186C96 152 104 230 212 205S305 158 360 179V270H0Z"
        />
        <Path
          fill="#158574"
          d="M0 204C111 160 144 242 224 221S307 183 360 197V270H0Z"
        />
        <Path fill="#096454" d="M0 221Q64 193 163 229T360 217V270H0Z" />
        <Path fill="#073f34" d="M0 238Q80 209 151 246T360 236V270H0Z" />
        <Path
          fill="#cefab2"
          d="M224 211C115 232 322 228 171 270H130C314 229 102 235 224 211Z"
        />
        {[5, 21, 45, 57, 91, 279, 295, 316, 335, 356].map((x, i) => (
          <G
            key={x}
            transform={
              "translate(" +
              x +
              " " +
              (252 - (i % 3) * 4) +
              ") scale(" +
              (1 + (i % 4) * 0.35) +
              ")"
            }
          >
            <Path
              d="M0 -32L-6 -17H-3L-9 -5H-2V0H2V-5H9L3 -17H6Z"
              fill="#073f34"
            />
          </G>
        ))}
      </Svg>
    </View>
  );
}
