import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { FLOORS, INTERVIEW } from "../questions.js";
import { ANSWERS, SPOKEN } from "../answers.js";
import { buy, count, freshRewards, newTrophies, sayAloud, GOALS, PAY } from "../rewards.js";
import { schedule, isLit, isDue, pickRound, BOX_DAYS } from "../progress.js";

const all = FLOORS.flatMap((f) => f.questions.map((q) => ({ ...q, floor: f.id })));

test("every question has a unique id, a reason and enough distinct answers", () => {
  const ids = all.map((q) => `${q.floor}/${q.id}`);
  assert.equal(new Set(ids).size, ids.length);
  for (const q of all) {
    assert.ok(q.why, q.id);
    if (q.type === "pick") assert.equal(new Set([q.right, ...q.wrong]).size, 4, q.id);
    if (q.type === "order") assert.ok(new Set(q.steps).size >= 4, q.id);
  }
  assert.equal(new Set(INTERVIEW.map((q) => q.id)).size, INTERVIEW.length);
});

test("code questions print the answer they claim", () => {
  const coded = all.filter((q) => q.code);
  assert.ok(coded.length > 10);
  for (const q of coded) {
    const sql = q.code.startsWith("SQL\n");
    const script = sql
      ? `import sqlite3\nc = sqlite3.connect(':memory:')\n*setup, last = [s for s in ${JSON.stringify(q.code.slice(4))}.split(';') if s.strip()]\nfor s in setup: c.execute(s)\nprint(c.execute(last).fetchone()[0])`
      : q.code;
    assert.equal(execFileSync("python3", ["-c", script], { encoding: "utf8" }).trim(), q.right, q.id);
  }
});

const DAY = 86_400_000;

test("a right answer comes back later each time, and a wrong one starts again", () => {
  let card;
  let now = 0;
  for (const days of BOX_DAYS.slice(1)) {
    card = schedule(card, true, now);
    assert.equal(card.due - now, days * DAY);
    now = card.due;
  }
  assert.ok(isLit(card));
  card = schedule(card, false, now);
  assert.ok(!isLit(card) && isDue(card, now));
});

test("answering again before a card is due does not light its window", () => {
  let card = schedule(undefined, true, 0);
  for (let i = 0; i < 10; i++) card = schedule(card, true, 1000);
  assert.ok(!isLit(card));
});

test("a round asks what is due first, then what is new", () => {
  const cards = { a: { box: 1, due: 5 }, b: { box: 3, due: 99 }, d: { box: 0, due: 0 } };
  assert.deepEqual(pickRound(["a", "b", "c", "d"], cards, 10, 3, () => 0.5), ["d", "a", "c"]);
});

test("every question has a scene, a plain explanation and a spoken answer", () => {
  assert.deepEqual(Object.keys(ANSWERS).sort(), all.map((q) => `${q.floor}/${q.id}`).sort());
  for (const [key, a] of Object.entries(ANSWERS)) for (const part of ["scene", "easy", "spoken"]) assert.ok(a[part]?.length > 20, `${key} ${part}`);
});

test("every interview question has something to say for each key point", () => {
  assert.deepEqual(Object.keys(SPOKEN).sort(), INTERVIEW.map((q) => q.id).sort());
  for (const q of INTERVIEW) {
    assert.equal(SPOKEN[q.id].say.length, q.points.length, q.id);
    assert.ok(SPOKEN[q.id].avoid, q.id);
  }
});

test("the interview's code answers run", () => {
  const sql = `import sqlite3
c = sqlite3.connect(":memory:")
c.executescript("CREATE TABLE users(id, name); INSERT INTO users VALUES(1,'Ana'),(2,'Ben'); CREATE TABLE orders(id, user_id); INSERT INTO orders VALUES(7,1);")
print(c.execute(${JSON.stringify(SPOKEN.sql.code)}).fetchall())`;
  const run = (script) => execFileSync("python3", ["-c", script], { encoding: "utf8" }).trim();
  assert.equal(run(sql), "[(2, 'Ben')]");
  assert.equal(run(SPOKEN.code.code), "[['tea', 'eat'], ['tan']]");
});

test("saying an answer pays once a day, and a daily goal pays once", () => {
  const state = freshRewards();
  const goal = GOALS.find((g) => g.id === "said");
  for (let i = 0; i < goal.need + 2; i++) { sayAloud(state, `q${i}`, "mon"); sayAloud(state, `q${i}`, "mon"); }
  assert.equal(state.coins, (goal.need + 2) * PAY.said + goal.coins);
  assert.equal(sayAloud(state, "q0", "tue").coins, PAY.said);
  assert.equal(state.today.said, 1);
});

test("a trophy is won once, and the shop takes only what you can pay", () => {
  const state = freshRewards();
  const facts = { lit: 0, floors: 0, allFloors: 11, streak: 1 };
  count(state, "clean", "mon");
  assert.deepEqual(newTrophies(state, facts).map((t) => t.id), ["clean"]);
  assert.deepEqual(newTrophies(state, facts), []);
  assert.equal(buy(state, "lamp"), false);
  state.coins = 40;
  assert.equal(buy(state, "lamp"), true);
  assert.equal(buy(state, "lamp"), false);
  assert.equal(state.coins, 10);
});
