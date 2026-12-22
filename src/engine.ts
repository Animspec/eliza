// A new, deliberately small script inspired by DOCTOR. Order sets priority.
// A star stands for the reflected words after the matched phrase.
type Rule = [RegExp, ...string[]];
const rules: Rule[] = [
  [
    /\b(hello|hi|hey|good morning)\b/i,
    "Hello. What would you like to talk about?",
    "How have you been feeling lately?",
  ],
  [/\b(bye|goodbye)\b/i, "Goodbye. Thank you for talking with me."],
  [
    /\b(animspec|animation)\b/i,
    "If you could animate a feeling, what would it look like?",
    "What do you see when I move?",
  ],
  [
    /\b(turing|imitation game)\b/i,
    "What would convince you that a machine could think?",
  ],
  [
    /\b(computers?|machines?|robots?|chatbots?|ai)\b/i,
    "Do you think a machine could understand you?",
    "What makes you think of computers?",
    "How would you feel if a computer asked you that?",
  ],
  [
    /\b(your name|who are you|eliza)\b/i,
    "My name is ELIZA. What made you curious about me?",
  ],
  [
    /\b(do you remember|remember me)\b/i,
    "What would you like me to remember?",
    "Why do you ask about memory?",
  ],
  [
    /\bi remember\b/i,
    "What else comes to mind when you remember *?",
    "What is your earliest memory of that?",
  ],
  [
    /\b(i dream about|i dream of|i dreamed about|i dreamt about)\b/i,
    "What do you make of dreaming about *?",
    "How do you feel when you wake up?",
  ],
  [/\b(dreams?|dreamt|dreamed)\b/i, "What stands out most about that dream?"],
  [
    /\bi feel like\b/i,
    "What makes you feel like *?",
    "How often do you feel like *?",
  ],
  [
    /\bi feel\b/i,
    "How long have you felt *?",
    "What happens just before you feel *?",
    "Does it surprise you to feel *?",
  ],
  [
    /\bi (want|need) to\b/i,
    "What would it mean to you to *?",
    "What would help you *?",
  ],
  [
    /\bi (want|need|wish for)\b/i,
    "What would it mean to have *?",
    "Suppose you got *. What would change?",
  ],
  [
    /\bi (cannot|can't|can not)\b/i,
    "What makes it hard for you to *?",
    "What might happen if you could *?",
  ],
  [
    /\bi (don't|do not)\b/i,
    "Why do you suppose you don’t *?",
    "Have you ever wanted to *?",
  ],
  [
    /\bi think\b/i,
    "What leads you to think *?",
    "Could you imagine the opposite?",
  ],
  [
    /\b(i am|i'm)\b/i,
    "How does it feel to be *?",
    "When did you first notice you were *?",
  ],
  [
    /\b(mother|father|sister|brother|parents|family|mom|dad)\b/i,
    "Tell me a little more about your family.",
    "Who else in your family comes to mind?",
  ],
  [
    /\b(you are|you're)\b/i,
    "What makes you think I am *?",
    "Would you like it if I were *?",
  ],
  [/\bare you\b/i, "Would it matter to you if I were *?"],
  [/\bcan you\b/i, "Would you like me to *?"],
  [
    /\b(because|since)\b/i,
    "Is that the only reason?",
    "What other reasons come to mind?",
  ],
  [
    /\b(sorry|apologize)\b/i,
    "There’s no need to apologize. What’s on your mind?",
  ],
  [
    /\b(always|never|everyone|nobody|everybody|no one)\b/i,
    "Can you think of an exception?",
    "Could you give me a specific example?",
  ],
  [
    /\bmy\b/i,
    "Tell me more about your *.",
    "What comes to mind when you think about your *?",
  ],
  [
    /\b(yes|sure|yeah)\b/i,
    "You sound quite certain. What makes you so sure?",
    "I see. Could you say more?",
  ],
  [/\b(no|nope)\b/i, "Why do you say no?", "You seem quite sure about that."],
  [
    /\b(why|what|when|where|how|do you|who)\b|\?/i,
    "What do you think?",
    "Why do you ask?",
    "What answer would you like to hear?",
  ],
  [/\byou\b/i, "We were discussing you. What would you like me to know?"],
];
const swaps: Record<string, string> = {
  "i'm": "you’re",
  "you're": "I’m",
  "i've": "you’ve",
  "you've": "I’ve",
  "i'll": "you’ll",
  "you'll": "I’ll",
  i: "you",
  me: "you",
  my: "your",
  mine: "yours",
  myself: "yourself",
  you: "me",
  your: "my",
  yours: "mine",
  yourself: "myself",
};
export function reflect(words: string) {
  const edits = new Set<string>();
  const value = words.replace(/[a-z']+/gi, (word, index) => {
    const key = word.toLowerCase();
    const subject = words
      .slice(0, index)
      .trimEnd()
      .split(/\s+/)
      .at(-1)
      ?.toLowerCase();
    const verb =
      subject === "i"
        ? key === "am"
          ? "are"
          : key === "was"
            ? "were"
            : null
        : subject === "you"
          ? key === "are"
            ? "am"
            : key === "were"
              ? "was"
              : null
          : null;
    const sub =
      verb ??
      (key === "you" &&
      /^(are|were|can|will|might|have|think|feel|know|want)\b/i.test(
        words.slice(index + 3).trim(),
      )
        ? "I"
        : swaps[key]);
    if (!sub) return word;
    edits.add(word + " → " + sub);
    return sub;
  });
  return { value, edits: [...edits] };
}
export interface Answer {
  line: string;
  key: string;
  tail: string;
  edits: string[];
  pattern: string;
  reply: string;
  kind: "match" | "memory" | "fallback";
}
export class Conversation {
  private counts = new Map<number, number>();
  private memory = "";
  respond(input: string): Answer {
    const line = input.trim().replace(/’/g, "'").replace(/\s+/g, " ");
    const prior = this.memory;
    const topic = line.match(/\bmy ([^.!?,]+)/i);
    if (topic) this.memory = "your " + reflect(topic[1]).value;
    for (const [i, [regex, ...options]] of rules.entries()) {
      const match = regex.exec(line);
      if (!match) continue;
      const tail = line
        .slice(match.index + match[0].length)
        .replace(/^[ ,:]+|[.!?, ]+$/g, "");
      const usable = options.filter((x) => tail || !x.includes("*"));
      if (!usable.length) continue;
      const count = this.counts.get(i) ?? 0;
      this.counts.set(i, count + 1);
      const pattern = usable[count % usable.length];
      const { value, edits } = reflect(tail);
      return {
        line,
        key: match[0],
        tail,
        edits: pattern.includes("*") ? edits : [],
        pattern,
        reply: pattern.replace("*", () => value),
        kind: "match",
      };
    }
    if (prior) {
      this.memory = "";
      const pattern = "Earlier you mentioned *. What else comes to mind?";
      return {
        line,
        key: "",
        tail: prior,
        edits: [],
        pattern,
        reply: pattern.replace("*", () => prior),
        kind: "memory",
      };
    }
    const n = this.counts.get(-1) ?? 0;
    this.counts.set(-1, n + 1);
    const reply = [
      "Could you tell me more?",
      "How does that make you feel?",
      "Please go on.",
      "What comes to mind as you say that?",
    ][n % 4];
    return {
      line,
      key: "",
      tail: "",
      edits: [],
      pattern: reply,
      reply,
      kind: "fallback",
    };
  }
}
