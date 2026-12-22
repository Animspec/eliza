import "./style.css";
import { chooseScene, displays, type Mode, type Scene } from "./screens";
import { display } from "./portrait";
import { Conversation, reflect, type Answer } from "./engine";
import {
  createElement,
  BookOpen,
  Cpu,
  ArrowUpRight,
  Pause,
  Play,
  Download,
  FileText,
  Volume2,
  VolumeX,
  RotateCcw,
  Monitor,
  ChevronDown,
  ChevronRight,
  CornerDownLeft,
  LockKeyhole,
  Activity,
  X,
  ScanLine,
  ArrowRight,
  type IconNode,
} from "lucide";
const icons: Record<string, IconNode> = {
  monitor: Monitor,
  down: ChevronDown,
  book: BookOpen,
  cpu: Cpu,
  out: ArrowUpRight,
  download: Download,
  receipt: FileText,
  mute: VolumeX,
  reset: RotateCcw,
  chevron: ChevronRight,
  enter: CornerDownLeft,
  lock: LockKeyhole,
  wave: Activity,
  close: X,
};
function icon(node: IconNode) {
  const el = createElement(node);
  el.setAttribute("aria-hidden", "true");
  return el;
}
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
for (const mark of document.querySelectorAll<HTMLElement>("[data-i]"))
  mark.replaceWith(icon(icons[mark.dataset.i!]));
const input = document.querySelector("input")!,
  log = $("#log"),
  modal = document.querySelector("dialog")!,
  body = $("#content");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches,
  sound = false,
  audio: AudioContext | undefined;
let state = "Listening",
  character = 0;
const greeting = "Hello, I’m ELIZA. What’s on your mind?";
const selector = document.querySelector<HTMLSelectElement>("#display")!;
const canvas = document.querySelector("canvas")!;
for (const [key, name] of Object.entries(displays))
  selector.add(new Option(name, key));
let auto: Scene = "portrait",
  screenText = greeting;
function currentScene(): Scene {
  const mode = selector.value as Mode;
  return mode === "auto" ? auto : mode;
}
const { freeze, refresh } = display(canvas, () => {
  const draft = state === "Reading" && !!input.value.trim();
  return {
    state,
    character,
    scene: currentScene(),
    draft,
    text: draft ? input.value : screenText,
  };
});
function syncDisplay() {
  const active = currentScene();
  $("#display-name").textContent = displays[selector.value as Mode];
  canvas.setAttribute("aria-label", "ELIZA display · " + displays[active]);
  canvas.dataset.scene = active;
  refresh();
}
selector.onchange = syncDisplay;
const requested = new URLSearchParams(location.search).get("display");
selector.value =
  requested && Object.hasOwn(displays, requested) ? requested : "portrait";
function motion() {
  const label = paused ? "Play animation" : "Pause animation";
  $("#motion").replaceChildren(icon(paused ? Play : Pause));
  $("#motion").setAttribute("aria-label", label);
  $("#motion").title = label;
  freeze(paused || document.hidden);
}
motion();
$("#motion").onclick = () => {
  paused = !paused;
  motion();
};
reduced.onchange = () => {
  paused = reduced.matches;
  motion();
};
document.addEventListener("visibilitychange", motion);
function status(text: string) {
  state = text;
  $("#mode").textContent = text;
  if (paused) refresh();
}
function click() {
  if (!audio || !sound) return;
  const t = audio.currentTime,
    osc = audio.createOscillator(),
    vol = audio.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(1080, t);
  osc.frequency.exponentialRampToValueAtTime(200, t + 0.025);
  vol.gain.setValueAtTime(0.044, t);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  osc.connect(vol).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.04);
}
$("#sound").onclick = () => {
  sound = !sound;
  if (sound) {
    audio ??= new AudioContext();
    void audio.resume();
    click();
  }
  $("#sound").setAttribute("aria-pressed", String(sound));
  $("#sound svg").replaceWith(icon(sound ? Volume2 : VolumeX));
  $("#sound span").textContent = sound ? "on" : "off";
};
function make(tag: string, text = "", cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  return el;
}
function panel(title: string, tag: string) {
  body.replaceChildren(make("small", tag), make("h2", title));
  body.children[1].id = "dialogtitle";
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function action(title: string, fn: () => void) {
  const btn = make("button", title, "key orange");
  btn.append(icon(ArrowRight));
  btn.onclick = () => {
    modal.close();
    fn();
  };
  body.append(btn);
}
function note(text: string) {
  body.append(make("p", text));
}
function link(title: string, url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener";
  a.append(title, icon(ArrowUpRight));
  body.append(a);
}
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
$("#story").onclick = () => {
  panel("A conversation in 1966", "MIT  /  Joseph Weizenbaum");
  note(
    "In 1966, MIT computer scientist Joseph Weizenbaum published ELIZA, one of the earliest chatbots. He named it after Eliza Doolittle in Pygmalion. A script called DOCTOR turned the speaker’s own words into questions, echoing the style of a Rogerian therapist.",
  );
  note(
    "People sometimes read understanding into simple responses. Today we call that the ELIZA effect. Try the same sentence twice, then inspect the replies. Does the second one feel more personal?",
  );
  note(
    "This is a modern interpretation with an original English script and an invented face. It is an educational exhibit and offers no medical advice.",
  );
  link(
    "Read Weizenbaum’s original paper",
    "https://doi.org/10.1145/365153.365168",
  );
};
$("#credits").onclick = () => {
  panel("Inside the display", "AnimSpec  /  24 frames per second");
  note(
    "Pick a screen beside the pause button. Terminal shows your draft and ELIZA’s reply. Digital rain uses their letters. Auto chooses a scene from the matched rule. Try “I dream about the future” or “Are you a computer?”",
  );
  note(
    "The built-in AnimSpec layers are code-block, rain, hypercube, gridhorizon, lissajous and mesh3d. The wave layer responds to the conversation.",
  );
  note(
    "The historical ELIZA communicated in text. Here, a custom AnimSpec drawing plugin projects a 3D face into glowing contour lines, hiding the parts turned away from you.",
  );
  note(
    "Typing draws her gaze. The matching rule sends a pulse through the waveform. During a reply, the letters drive the jaw and AnimSpec’s wave layer. No camera or microphone is involved.",
  );
  note(
    "Built with AnimSpec 1.1.1, an adapted Google MediaPipe canonical face mesh, Lucide icons, IBM Plex Mono and Inter.",
  );
  link("Explore AnimSpec on GitHub", "https://github.com/Animspec/animspec");
  body.append(make("br"));
  link("Build a character", "https://animspec.github.io/character-guide/");
  body.append(make("br"));
  link("Direct a video", "https://animspec.github.io/video-director/");
};
function row(index: number, label: string, text: string) {
  const line = make("section", "", "step");
  line.append(make("small", "0" + index + "  /  " + label), make("div", text));
  body.append(line);
}
const example = "I feel like my friends ignore me.";
let latest: Answer | undefined;
function explain(ans?: Answer) {
  const a = ans ?? new Conversation().respond(example);
  panel(
    ans ? "Why this reply?" : "How ELIZA works",
    ans ? "Rule inspector" : "Try the rule inspector",
  );
  if (!ans)
    note(
      "The greeting is fixed. Here’s how an English rule handles a sentence you might type.",
    );
  const quote = make("div", "", "quote");
  const at = a.line.indexOf(a.key);
  quote.append(
    a.line.slice(0, at),
    make("mark", a.key),
    a.line.slice(at + a.key.length),
  );
  body.append(quote);
  if (a.kind === "match") {
    row(1, "Find a keyword", a.key);
    row(2, "Keep the remaining words", a.tail || "No words follow this match.");
    row(
      3,
      "Reflect the wording",
      a.edits.join("   ·   ") ||
        (a.pattern.includes("*")
          ? "The phrase fits as written."
          : "This rule uses a fixed response."),
    );
    row(4, "Choose a template", a.pattern);
  } else if (a.kind === "memory") {
    row(1, "Recall a topic", a.tail);
    note(
      "No rule matched. A previous phrase beginning with “my” was saved in this session and used once here.",
    );
  } else
    note(
      "No rule matched and no topic was waiting in memory. ELIZA picked the next question from a short list of prompts.",
    );
  const final = make("div", a.reply, "final");
  body.append(final);
  if (a.kind === "match" && a.tail) {
    const remix = document.createElement("details");
    const label = make(
      "label",
      "Use * for the reflected words. This preview won’t change your chat.",
    );
    const editor = document.createElement("input");
    editor.value = a.pattern;
    editor.maxLength = 160;
    editor.oninput = () => {
      final.textContent = editor.value.replaceAll(
        "*",
        () => reflect(a.tail).value,
      );
    };
    label.append(editor);
    remix.append(make("summary", "Remix the reply"), label);
    remix.ontoggle = () => {
      if (!remix.open) {
        editor.value = a.pattern;
        final.textContent = a.reply;
      }
    };
    body.append(remix);
  }
  if (!ans) action("Try this sentence", () => send(example));
  else
    note(
      "The first matching rule wins. Asking again cycles through its available replies.",
    );
}
$("#how").onclick = () => explain(latest);
let bot = new Conversation(),
  lines: string[] = [],
  finish: (() => void) | undefined;
function message(who: string, text: string) {
  const entry = make("article", "", who === "You" ? "user" : "");
  const head = make("div", "", "byline"),
    words = make("div", text, "words");
  head.append(make("b", who));
  entry.append(head, words);
  log.append(entry);
  return { head, words };
}
function inspect(head: HTMLElement, a?: Answer) {
  const btn = make("button", "Why this reply?", "inspect");
  btn.prepend(icon(ScanLine));
  btn.onclick = () => explain(a);
  head.append(btn);
}
function start() {
  finish?.();
  bot = new Conversation();
  latest = undefined;
  log.replaceChildren();
  input.value = "";
  screenText = greeting;
  auto = "portrait";
  syncDisplay();
  lines = ["ELIZA: " + greeting];
  inspect(message("ELIZA", greeting).head);
  const suggestions = make("section", "", "suggestions");
  suggestions.append(make("small", "Try saying"));
  for (const line of [
    example,
    "Are you a computer?",
    "I dream about the future.",
  ]) {
    const btn = make("button", line);
    btn.append(icon(ArrowUpRight));
    btn.onclick = () => send(line);
    suggestions.append(btn);
  }
  log.append(suggestions);
  log.scrollTop = 0;
  status("Listening");
}
function send(text: string) {
  text = text.trim();
  if (!text) return;
  finish?.();
  log.querySelector(".suggestions")?.remove();
  if (input.value.trim() === text) input.value = "";
  message("You", text);
  const a = bot.respond(text);
  lines.push("You: " + text, "ELIZA: " + a.reply);
  const { head, words } = message("ELIZA", "…");
  screenText = "…";
  auto = chooseScene(a.key, (lines.length - 1) / 2);
  syncDisplay();
  status("Matching");
  click();
  log.scrollTop = log.scrollHeight;
  const started = performance.now(),
    letters = Array.from(a.reply);
  let frame = 0;
  const end = () => {
    cancelAnimationFrame(frame);
    finish = undefined;
    latest = a;
    screenText = a.reply;
    words.textContent = a.reply;
    inspect(head, a);
    status(input.value ? "Reading" : "Listening");
    $("#announcer").textContent = a.reply;
    log.scrollTop = log.scrollHeight;
  };
  finish = end;
  function type(now: number) {
    if (reduced.matches || paused) {
      end();
      return;
    }
    const n = Math.floor(
      (now - started - 380) / Math.min(24, 1700 / letters.length),
    );
    if (n >= letters.length) {
      end();
      return;
    }
    if (n >= 0) {
      status("Replying");
      character = letters[n].charCodeAt(0);
      if (n % 3 === 0) click();
      screenText = letters.slice(0, n).join("");
      words.textContent = screenText + "▍";
      log.scrollTop = log.scrollHeight;
    }
    frame = requestAnimationFrame(type);
  }
  frame = requestAnimationFrame(type);
}
input.oninput = () => {
  if (!finish) status(input.value ? "Reading" : "Listening");
  click();
};
$("#chat").onsubmit = (e) => {
  e.preventDefault();
  send(input.value);
  input.focus();
};
$("#reset").onclick = () => {
  if (lines.length === 1 && !input.value) {
    start();
    input.focus();
    return;
  }
  panel("Start a new session?", "Clear transcript");
  note(
    "This clears the conversation and ELIZA’s memory. Download the transcript first if you want to keep a copy.",
  );
  action("New session", () => {
    start();
    input.focus();
  });
};
$("#download").onclick = () => {
  finish?.();
  const a = document.createElement("a");
  a.download = "ELIZA-transcript.txt";
  a.href = URL.createObjectURL(
    new Blob(["ELIZA • AnimSpec\n\n" + lines.join("\n\n") + "\n"], {
      type: "text/plain;charset=utf-8",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
start();
