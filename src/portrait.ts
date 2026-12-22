// A scan-line portrait for the AnimSpec external primitive API.
// MediaPipe canonical mesh + our generated cranium and neck, see NOTICE.
import {
  drawSpec,
  registerPlugin,
  type Plugin,
  type SignalFrame,
  type AnimSpec,
} from "animspec";
import { scenes, screenFrame, type ScreenData } from "./screens.ts";
import mesh from "./mesh.json" with { type: "json" };

const W = 440,
  H = 394;
const depth = new Float32Array(W * H);
const { sin, cos, abs, exp, min, max } = Math;
const vertices = mesh.points.map(([x, y, z]) => {
  const chin = z > 1 ? min(1, max(0, (-3.7 - y) * 1.2)) : 0;
  const lip =
    z > 4.5 && y < -3.95 ? exp(-((y + 4.7) ** 2) / 1.9) * exp((-x * x) / 5) : 0;
  const lid =
    z > 2.5 ? exp(-((abs(x) - 3.1) ** 2 / 2.9 + (y - 2.6) ** 2 / 0.54)) : 0;
  return { x, y, z, chin, lip, lid };
});
const screen = mesh.points.map(() => [0, 0, 0]);
function project(t: number, talk: number, interest: number) {
  const a =
    0.52 + 0.16 * sin(0.67 * t) + 0.058 * sin(1.8 * t) - interest * 0.28;
  const b = 0.023 + 0.067 * sin(0.86 * t) + 0.012 * sin(t * 8) * talk;
  const blink = Math.max(0, 1 - abs((t % 4.83) - 3.6) * 8);
  for (let i = 0; i < vertices.length; i++) {
    const { x, y, z, chin, lip, lid } = vertices[i];
    const py = y - (chin * 0.3 + lip * 0.58) * talk + (2.6 - y) * lid * blink;
    const pz = (z + 1.55) * cos(a) - x * sin(a);
    const k = 13.15 * (1 + 0.006 * pz);
    const v = screen[i];
    v[0] = W / 2 - 12 + k * (x * cos(a) + (z + 1.55) * sin(a));
    v[1] = H * 0.45 + sin(0.94 * t) * 2 - k * (py * cos(b) - pz * sin(b));
    v[2] = pz * cos(b) + py * sin(b);
  }
}
// A small, local depth buffer hides back-facing contours without WebGL.
function raster() {
  depth.fill(-100);
  for (const [a, b, c] of mesh.tri) {
    const [x, y, z] = screen[a],
      [u, v, w] = screen[b],
      [r, s, h] = screen[c];
    const dx = u - x,
      dy = v - y,
      ex = r - x,
      ey = s - y;
    const det = dx * ey - ex * dy;
    if (abs(det) < 0.01) continue;
    const x0 = max(0, Math.ceil(min(x, u, r))),
      x1 = min(W - 1, max(x, u, r));
    for (
      let j = max(0, Math.ceil(min(y, v, s)));
      j <= min(H - 1, max(y, v, s));
      j++
    ) {
      for (let i = x0; i <= x1; i++) {
        const l = ((i - x) * ey - (j - y) * ex) / det,
          m = ((j - y) * dx - (i - x) * dy) / det;
        if (l < 0 || m < 0 || l + m > 1) continue;
        const q = j * W + i;
        depth[q] = max(depth[q], z + l * (w - z) + m * (h - z));
      }
    }
  }
}
function portrait(ctx: CanvasRenderingContext2D, f: SignalFrame) {
  project(f.t, f.amplitude, f.energy);
  raster();
  const backdrop = ctx.createRadialGradient(225, 160, 0, 215, 170, 284);
  backdrop.addColorStop(0, "#0b322c");
  backdrop.addColorStop(1, "#051713");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#93ffdc15";
  for (let x = 10; x < W; x += 20)
    for (let y = 8; y < H; y += 20) ctx.fillRect(x, y, 1.2, 1.2);
  ctx.strokeStyle = "#8bffde19";
  ctx.lineWidth = 0.7;
  for (const radius of [149, 153]) {
    ctx.beginPath();
    ctx.arc(218, 166, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = "#79ffdbaa";
  ctx.lineWidth = 1;
  for (const x of [29, 411])
    for (const y of [62, 300]) {
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
  // Scan contours are displaced by the surface depth. The light falls
  // on the raised cheek, brow and lips as the head pivots.
  const lines = Array.from({ length: 10 }, () => new Path2D());
  const dots = new Path2D();
  for (let y = 6; y < 322; y += 3) {
    let last = -100,
      prev = 0;
    for (let x = 28; x < 414; x++) {
      const i = y * W + x,
        z = depth[i];
      if (z < -30) {
        last = z;
        continue;
      }
      const l = depth[i - 2],
        r = depth[i + 2],
        top = depth[i - 2 * W],
        bot = depth[i + 2 * W];
      const slope = (r - l) * 3.4,
        pitch = (bot - top) * 3.4;
      const light =
        (0.62 - 0.65 * slope + 0.56 * pitch) /
        Math.sqrt(1 + slope * slope + pitch * pitch);
      const fade = min(1, (321 - y) / 39);
      const color = min(
        9,
        max(0, Math.round(fade * (2.8 + 0.33 * z + light * 4.3))),
      );
      const at = y - z * 1.55;
      if (abs(z - last) < 1.4) {
        const line = lines[color];
        line.moveTo(x - 1, prev);
        line.lineTo(x, at);
        if (x % 6 === 0 && color >= 3)
          dots.rect(x - 0.56, at - 0.54, 1.12, 1.12);
      }
      prev = at;
      last = z;
    }
  }
  ctx.lineCap = "round";
  lines.forEach((line, index) => {
    ctx.lineWidth = 0.56 + 0.102 * index;
    ctx.strokeStyle = "rgba(115,255,205," + (0.095 + 0.094 * index) + ")";
    ctx.stroke(line);
  });
  ctx.fillStyle = "#b8ffddc9";
  ctx.fill(dots);
  ctx.lineCap = "butt";
}
export const plugin: Plugin = {
  id: "eliza",
  version: "1.0.0",
  licence: "MIT",
  primitives: [
    {
      type: "portrait",
      tier: "external",
      category: "geometry",
      description:
        "Phosphor portrait, with jaw and gaze driven by text activity.",
      params: {},
      draw(ctx, d, f) {
        const g = ctx as unknown as CanvasRenderingContext2D;
        g.save();
        g.scale(d.width / W, d.height / H);
        portrait(g, f);
        g.restore();
      },
    },
  ],
};
export const spec: AnimSpec = {
  plugins: { eliza: { version: "1.0.0" } },
  background: "black",
  layers: [{ type: "ext:eliza/portrait" }],
};
export const wave: AnimSpec = {
  background: "black",
  accent: "#87ffce",
  layers: [{ type: "wave", amp: 0.92, thickness: 2.3 }],
};
const opts = {
  seed: 1966,
  creative: true,
  reducedFlicker: true,
  onLayerError(_name: string, e: unknown) {
    throw e;
  },
};
registerPlugin(plugin);
export function signal(
  index: number,
  state: string,
  character: number,
): SignalFrame {
  const t = index / 24;
  const talk =
    state === "Replying" ? 0.16 + 0.32 * (1 + sin(t * 17 + character)) : 0;
  const gain = state === "Matching" ? 0.75 : talk || 0.13;
  const values = Float64Array.from({ length: 180 }, (_, i) => {
    const x = i / 179 - 0.5;
    return (
      0.5 +
      gain *
        0.48 *
        exp(-21 * x * x) *
        (0.62 * sin(102 * x + 7 * t) + 0.38 * sin(225 * x - 6 * t))
    );
  });
  return {
    index,
    t,
    values,
    spectrum: values,
    amplitude: talk,
    energy: state === "Matching" ? 1 : state === "Reading" ? 0.6 : 0,
  };
}
export function display(canvas: HTMLCanvasElement, read: () => ScreenData) {
  const g = canvas.getContext("2d")!;
  const host = g as unknown as Parameters<typeof drawSpec>[0];
  const scope = document.createElement("canvas");
  scope.width = 728;
  scope.height = 90;
  const pen = scope.getContext("2d")!;
  let last = -1,
    token = 0,
    paused = false,
    origin = performance.now();
  let ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight);
  let cssHeight = canvas.clientHeight;
  function draw(i: number) {
    const data = read();
    const { scene } = data;
    const frame = signal(
      i,
      paused ? "Listening" : data.state,
      paused ? 0 : data.character,
    );
    const height = scene === "rain" || scene === "horizon" ? 440 : 788;
    const width =
      scene === "portrait"
        ? 880
        : Math.round(height * Math.max(0.5, Math.min(3, ratio)));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    if (scene === "portrait") {
      drawSpec(host, canvas, frame, spec, opts);
    } else {
      // The code-block primitive sizes its font relative to 1080p. A taller
      // logical page keeps the type readable on short screens. Only send
      // enough lines to fit between the controls and the waveform.
      const pageHeight =
        scene === "terminal"
          ? Math.max(
              height,
              Math.round((height * 244) / Math.max(150, cssHeight)),
            )
          : height;
      const rowHeight = Math.round(((pageHeight * 64) / 1080) * 1.4);
      const rows = Math.max(
        2,
        Math.min(
          5,
          Math.floor((height * 0.82 - pageHeight * 0.235) / rowHeight) - 1,
        ),
      );
      const f = screenFrame(frame, data, width / pageHeight, paused, rows);
      drawSpec(host, { width, height: pageHeight }, f, scenes[scene], opts);
      // Tint the white ink of the built-in text primitives like the CRT.
      g.save();
      if (scene === "terminal" || scene === "rain") {
        g.globalCompositeOperation = "multiply";
        g.fillStyle = "#9affd1";
        g.fillRect(0, 0, width, height);
      }
      g.globalCompositeOperation = "screen";
      g.fillStyle = scene === "horizon" ? "#211727" : "#051e19";
      g.fillRect(0, 0, width, height);
      g.restore();
    }
    if (scene === "portrait" || scene === "terminal") {
      drawSpec(
        pen as unknown as Parameters<typeof drawSpec>[0],
        scope,
        frame,
        wave,
        opts,
      );
      g.save();
      g.globalCompositeOperation = "screen";
      g.drawImage(
        scope,
        width * 0.086,
        scene === "portrait" ? 625 : 657,
        width * 0.828,
        90,
      );
      g.restore();
    }
  }
  function paint(now: number) {
    const i = paused ? 0 : Math.floor((now - origin) * 0.024);
    if (i !== last) {
      draw(i);
      last = i;
    }
    if (!paused) token = requestAnimationFrame(paint);
  }
  function refresh() {
    if (paused) draw(0);
    else last = -1;
  }
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (width && height) {
      ratio = width / height;
      cssHeight = height;
      refresh();
    }
  }).observe(canvas);
  document.fonts.ready.then(refresh);
  function freeze(value: boolean) {
    cancelAnimationFrame(token);
    paused = value;
    origin = performance.now();
    last = -1;
    paint(origin);
  }
  return { freeze, refresh };
}
