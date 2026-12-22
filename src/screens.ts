import type { AnimSpec, SignalFrame } from "animspec";

// Frame labels carry conversation text. The specs contain no user input.
export const displays = {
  portrait: "Portrait",
  terminal: "Terminal",
  rain: "Digital rain",
  hypercube: "Hypercube",
  horizon: "Horizon",
  scope: "Oscilloscope",
  globe: "Globe",
  auto: "Auto",
};
export type Mode = keyof typeof displays;
export type Scene = Exclude<Mode, "auto">;
export const scenes: Record<Exclude<Scene, "portrait">, AnimSpec> = {
  terminal: {
    background: "black",
    accent: "#85ffd2",
    layers: [
      {
        type: "code-block",
        gutter: false,
        framesPerLine: 0,
        fontSize: 64,
        highlight: 0,
        x: 0.07,
        y: 0.235,
        w: 0.86,
        drive: "none",
      },
    ],
  },
  rain: { background: "black", layers: [{ type: "rain" }] },
  hypercube: {
    background: "black",
    accent: "#ff9759",
    layers: [
      {
        type: "hypercube",
        dims: 4,
        plane: "xw",
        tilt: 0.34,
        size: 0.58,
        y: 0.54,
        speed: 0.065,
        drive: "none",
        thickness: 3,
      },
    ],
  },
  horizon: {
    background: "black",
    accent: "#ffad63",
    layers: [{ type: "gridhorizon", speed: 0.72 }],
  },
  scope: {
    background: "black",
    accent: "#7fffd3",
    layers: [
      { type: "lissajous", scale: 0.86, thickness: 4 },
      { type: "lissajous", scale: 0.79, thickness: 2 },
      { type: "lissajous", scale: 0.72, thickness: 1.5 },
    ],
  },
  globe: {
    background: "black",
    accent: "#94e9ff",
    layers: [{ type: "mesh3d", mode: "globe", rotate: 0.36 }],
  },
};

// Auto reads the same matched keyword as the rule inspector.
export function chooseScene(key: string, turn: number): Scene {
  if (!turn) return "portrait";
  if (/dream/i.test(key)) return "horizon";
  if (/computer|machine|robot|chatbot|turing|\bai\b/i.test(key))
    return "hypercube";
  if (/remember/i.test(key)) return "rain";
  if (/feel/i.test(key)) return "scope";
  if (/hello|hey|\bhi\b|eliza/i.test(key)) return "portrait";
  return (["globe", "terminal", "portrait"] as const)[(turn - 1) % 3];
}

export interface ScreenData {
  state: string;
  character: number;
  scene: Scene;
  text: string;
  draft: boolean;
}

// Keep words together, break overlong tokens and show the newest rows.
// The full exchange remains available in the paper transcript.
export function terminalLines(text: string, columns: number, rows: number) {
  const lines: string[] = [];
  let current = "";
  for (const word of text.trim().split(/\s+/u)) {
    if (current && Array.from(current + " " + word).length > columns) {
      lines.push(current);
      current = "";
    }
    const chars = Array.from(word);
    while (chars.length > columns)
      lines.push(chars.splice(0, columns).join(""));
    current += (current ? " " : "") + chars.join("");
  }
  if (current) lines.push(current);
  return lines.slice(-rows);
}

// Evenly distributed points on a sphere. Rotation and projection belong
// to AnimSpec's mesh3d layer, which accepts normalised lon/lat coordinates.
const globe = Array.from({ length: 540 }, (_, i) => ({
  x: (0.61803398875 * i) % 1,
  y: Math.acos(1 - ((i + 0.5) * 2) / 540) / Math.PI,
}));
export function screenFrame(
  frame: SignalFrame,
  data: ScreenData,
  ratio: number,
  frozen: boolean,
  rows = 5,
): SignalFrame {
  const { scene, text, draft } = data;
  const result = { ...frame };
  if (scene === "terminal") {
    // Reserve a cursor cell even when it is invisible so wrapping stays fixed.
    const cursor = !frozen && frame.index % 24 < 12;
    const cols = Math.floor(((0.86 * ratio * 1080) / 64 - 0.9) / 0.61);
    const lines = terminalLines(text + "_", Math.max(10, cols), rows);
    if (!cursor) lines[lines.length - 1] = lines[lines.length - 1].slice(0, -1);
    result.labels = [draft ? "YOU >" : "ELIZA >", ...lines];
  } else if (scene === "rain") {
    // rain samples by UTF-16 code unit, so keep astral symbols intact in the
    // transcript and replace them with a single dot on the animated display.
    result.labels = [
      text.replace(/[\u{10000}-\u{10FFFF}]/gu, "·").trim() || "ELIZA",
    ];
  } else if (scene === "globe") result.coords = globe;
  else if (scene === "horizon" || scene === "scope") {
    const pulse =
      data.state === "Replying"
        ? 0.38
        : data.state === "Reading"
          ? 0.24
          : data.state === "Matching"
            ? 0.32
            : 0;
    result.amplitude =
      0.18 +
      0.1 * Math.sin(frame.t * 2) +
      pulse * (0.75 + 0.25 * Math.sin(frame.t * 8));
  }
  return result;
}
