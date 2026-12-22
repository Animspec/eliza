import { test } from "node:test";
import assert from "node:assert/strict";
import { validateAnimSpec } from "animspec";
import { Conversation, reflect } from "../src/engine.ts";
import { spec, wave, signal } from "../src/portrait.ts";
test("AnimSpec accepts both layers and resolves the portrait plugin", () => {
  for (const s of [spec, wave]) {
    const result = validateAnimSpec(s);
    assert.equal(result.valid, true);
    assert.deepEqual(result.dropped, []);
  }
});
test("frame data repeats for equal inputs and reacts to typing", () => {
  const a = signal(120, "Replying", 70);
  assert.deepEqual(a, signal(120, "Replying", 70));
  assert.notDeepEqual(a.values, signal(120, "Listening", 0).values);
});
test("priority, reassembly and template cycling", () => {
  const line = "I feel like my friends ignore me.";
  const session = new Conversation();
  const a = session.respond(line);
  assert.equal(a.reply, "What makes you feel like your friends ignore you?");
  assert.deepEqual(a.edits, ["my → your", "me → you"]);
  assert.notEqual(a.reply, session.respond(line).reply);
  assert.equal(a.reply, session.respond(line).reply);
  assert.equal(session.respond("Are you a computer?").key, "computer");
});
test("reflection changes paired pronouns and verbs", () => {
  assert.equal(
    reflect("I am scared you are right").value,
    "you are scared I am right",
  );
  assert.equal(reflect("my friends are happy").value, "your friends are happy");
});
test("single-use memory is local to one session", () => {
  const old = new Conversation();
  old.respond("My brother moved away.");
  assert.equal(old.respond("...").kind, "memory");
  assert.equal(old.respond("...").kind, "fallback");
  assert.equal(new Conversation().respond("...").kind, "fallback");
});
test("template skips empty slots and treats dollar expressions literally", () => {
  const c = new Conversation();
  assert.ok(!c.respond("I feel").reply.includes("*"));
  assert.equal(c.respond("I feel $&").reply, "How long have you felt $&?");
});

import {
  scenes,
  chooseScene,
  terminalLines,
  screenFrame,
  type ScreenData,
} from "../src/screens.ts";
test("AnimSpec accepts every screen without dropping a layer", () => {
  for (const [name, scene] of Object.entries(scenes)) {
    const result = validateAnimSpec(scene);
    assert.equal(result.valid, true, name);
    assert.deepEqual(result.errors, [], name);
    assert.deepEqual(result.dropped, [], name);
    assert.deepEqual(
      result.spec.layers.map((l) => l.type),
      scene.layers.map((l) => l.type),
    );
  }
});
test("Auto uses the rule ELIZA actually matched", () => {
  const session = new Conversation();
  for (const [input, expected] of [
    ["I dream about the future.", "horizon"],
    ["Are you a computer?", "hypercube"],
    ["I feel lonely", "scope"],
    ["Do you remember me?", "rain"],
  ]) {
    assert.equal(chooseScene(session.respond(input).key, 1), expected);
  }
  assert.equal(chooseScene("", 0), "portrait");
});
test("Terminal keeps the newest rows and never splits a surrogate pair", () => {
  assert.deepEqual(terminalLines("one two three", 5, 2), ["two", "three"]);
  assert.deepEqual(terminalLines("abc🎵xyz", 4, 2), ["abc🎵", "xyz"]);
});
test("Terminal keeps its line breaks while blinking and treats text as labels", () => {
  const info: ScreenData = {
    scene: "terminal",
    text: "My message is 22 chars",
    draft: true,
    character: 0,
    state: "Reading",
  };
  const render = (i: number) =>
    screenFrame(signal(i, "Reading", 0), info, 1, false).labels!;
  assert.equal(render(0)[0], "YOU >");
  assert.equal(render(0).join("|").slice(0, -1), render(15).join("|"));
  const saved = JSON.stringify(scenes);
  assert.equal(
    screenFrame(
      signal(0, "Listening", 0),
      { ...info, draft: false, text: "<test>" },
      1,
      true,
    ).labels![1],
    "<test>",
  );
  assert.equal(JSON.stringify(scenes), saved);
});
