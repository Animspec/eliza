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
