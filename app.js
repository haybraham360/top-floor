import { FLOORS, INTERVIEW } from "./questions.js";
import { ANSWERS, SPOKEN } from "./answers.js";
import { PAY, GOALS, TROPHIES, SHOP, buy, count, freshRewards, newTrophies, onDay, sayAloud } from "./rewards.js";
import { DECOR } from "./decor.js";
import { schedule, isLit, isDue, pickRound, shuffle } from "./progress.js";

const ROUND = 8;
const SPEED_S = 60;
const TALK_S = 90;
const RANKS = [[0, "Visitor"], [150, "Intern"], [450, "Junior"], [1000, "SDE-1"], [2000, "SDE-2"], [3500, "Lead"], [6000, "Principal"]];
const SAVE = "top-floor";
const app = document.getElementById("app");

const questions = new Map(FLOORS.flatMap((floor) => floor.questions.map((q) => [`${floor.id}/${q.id}`, { ...q, ...ANSWERS[`${floor.id}/${q.id}`], key: `${floor.id}/${q.id}`, floor }])));
const keysOf = (floor) => floor.questions.map((q) => `${floor.id}/${q.id}`);

const fresh = () => ({ cards: {}, xp: 0, streak: 0, lastDay: "", at: "lobby", sound: true, best: 0, ...freshRewards() });
let state = load();

function load() {
  try {
    return { ...fresh(), ...JSON.parse(localStorage.getItem(SAVE) ?? "{}") };
  } catch {
    return fresh();
  }
}
function save() {
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
  } catch { /* private browsing can refuse storage; the round still works */ }
}

// ---------- small helpers
function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
    else if (name === "class") node.className = value;
    else if (value === true) node.setAttribute(name, "");
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}
let stopClock = () => {};
function show(...nodes) {
  stopClock();
  window.speechSynthesis?.cancel();
  app.replaceChildren(...nodes.filter(Boolean));
  scrollTo(0, 0);
}
const say = (text) => { document.getElementById("say").textContent = text; };
const day = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toLocaleDateString("en-CA");
};
const streakNow = () => (state.lastDay === day() || state.lastDay === day(-1) ? state.streak : 0);

let audio;
function tone(...notes) {
  if (!state.sound) return;
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  audio.resume();
  notes.forEach((hz, i) => {
    const at = audio.currentTime + i * 0.09;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "triangle";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.16, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.24);
  });
}
function feel(right) {
  tone(...(right ? [523, 784] : [196, 165]));
  navigator.vibrate?.(right ? 15 : [40, 40, 40]);
}

// ---------- rewards
function toast(...lines) {
  document.querySelector(".toast")?.remove();
  const node = h("div", { class: "toast", onanimationend: () => node.remove() }, lines.map((line) => h("div", {}, line)));
  document.body.append(node);
  say(lines.join(". "));
}
function celebrate({ coins, goal }, quiet) {
  const litOn = FLOORS.map((floor) => keysOf(floor).filter((key) => isLit(state.cards[key])).length);
  const won = newTrophies(state, {
    lit: litOn.reduce((a, b) => a + b), floors: litOn.filter((lit, i) => lit === FLOORS[i].questions.length).length, allFloors: FLOORS.length, streak: streakNow() });
  save();
  const lines = [...won.map((t) => `Trophy: ${t.name}`), goal && `Daily goal done: ${goal.name}`, coins > 0 && !(quiet && !goal) && `+${coins} coins`].filter(Boolean);
  if (lines.length) toast(...lines);
}
function record(key, right) {
  const lit = isLit(state.cards[key]);
  state.cards[key] = schedule(state.cards[key], right, Date.now());
  if (!right) return save();
  const nowLit = !lit && isLit(state.cards[key]);
  const paid = PAY.right + (nowLit ? PAY.lit : 0);
  state.coins += paid;
  const { coins, goal } = count(state, "right", day());
  celebrate({ coins: coins + paid, goal }, !nowLit);
}
function finish(xp) {
  if (state.lastDay !== day()) state.coins += PAY.streak * Math.min(streakNow() + 1, 7);
  state.streak = state.lastDay === day() ? state.streak : streakNow() + 1;
  state.lastDay = day();
  state.xp += xp;
  celebrate({ coins: 0 });
}

// ---------- the answer, broken down
const canSpeak = "speechSynthesis" in window;
function speak(text) {
  speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = "en-US";
  words.rate = 0.92;
  speechSynthesis.speak(words);
}
function sayIt(key, text) {
  const done = () => onDay(state.today, day()).keys.includes(key);
  const label = () => (done() ? "Said today" : "I said it out loud");
  const said = button(label(), () => {
    celebrate(sayAloud(state, key, day()));
    tone(659, 880);
    said.replaceChildren(label());
    said.disabled = true;
  }, "plain", done() ? "" : `+${PAY.said} coins`);
  said.disabled = done();
  return h("div", { class: "aloud" }, canSpeak && button("Listen", () => speak(text), "plain"), said);
}
const breakdown = (q) => h("div", { class: "explain" },
  h("section", {}, h("h3", {}, "Why"), h("p", {}, q.why)),
  h("section", {}, h("h3", {}, "In plain words"), h("p", {}, q.easy)),
  h("section", { class: "speech" }, h("h3", {}, "Say it like this"), h("p", {}, q.spoken), sayIt(q.key, q.spoken)));
function spokenBreakdown(item, tick) {
  const { say: lines, avoid, code } = SPOKEN[item.id];
  return [
    h("ul", { class: "points" }, item.points.map((point, i) => h("li", {},
      tick ? h("label", {}, h("input", { type: "checkbox" }), h("strong", {}, point)) : h("strong", {}, point),
      h("p", { class: "line" }, lines[i])))),
    code && h("pre", { tabindex: "0" }, code),
    h("div", { class: "explain" }, h("section", {}, h("h3", {}, "Avoid"), h("p", {}, avoid)), h("section", {}, h("h3", {}, "Tip"), h("p", {}, item.tip))),
    sayIt(`talk/${item.id}`, lines.join(" "))];
}
const review = (keys) => h("div", { class: "book" }, keys.map((key) => {
  const q = questions.get(key);
  return h("details", {}, h("summary", {}, q.type === "judge" ? `True or false? ${q.q}` : q.q),
    h("p", { class: "scene" }, q.scene), codeBlock(q), h("p", { class: "truth" }, answerOf(q)), breakdown(q));
}));
function confetti() {
  const colours = ["#ffd447", "#c43d26", "#2f7d46", "#9bd7ec"];
  const bits = Array.from({ length: 36 }, (_, i) => h("i", { style: `left:${Math.random() * 100}%;background:${colours[i % 4]};animation-delay:${Math.random() * 0.5}s` }));
  const node = h("div", { class: "confetti", "aria-hidden": "true" }, bits);
  setTimeout(() => node.remove(), 2600);
  return node;
}
function countdown(seconds, tick, end) {
  stopClock();
  const until = Date.now() + seconds * 1000;
  const id = setInterval(() => {
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    tick(left);
    if (!left) { stopClock(); end(); }
  }, 200);
  stopClock = () => { clearInterval(id); stopClock = () => {}; };
}

const SVG = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.4" fill="#9bd7ec"/><circle cx="15" cy="17" r="2.4" fill="#9bd7ec"/></svg>',
};
function iconButton(icon, label, onclick) {
  const button = h("button", { class: "icon", "aria-label": label, onclick });
  button.innerHTML = SVG[icon];
  return button;
}
const button = (text, onclick, kind = "", small) => h("button", { class: `btn ${kind}`, onclick }, text, small && h("small", {}, small));
const codeBlock = (q) => q.code && q.type === "pick" && !(q.floor.id === "algo" && q.id === "nested") && h("pre", { tabindex: "0" }, q.code.replace(/^SQL\n/, ""));
const answerOf = (q) => (q.type === "pick" ? q.right : q.type === "judge" ? (q.right ? "True" : "False") : q.steps.map((s, i) => `${i + 1}. ${s}`).join("\n"));

// ---------- the tower
function home() {
  const next = RANKS.findIndex(([xp]) => xp > state.xp);
  const [from, rank] = RANKS[(next === -1 ? RANKS.length : next) - 1];
  const to = next === -1 ? state.xp : RANKS[next][0];
  const due = [...questions.keys()].filter((key) => isDue(state.cards[key], Date.now())).length;
  const floors = FLOORS.map((floor, i) => {
    const cards = keysOf(floor).map((key) => state.cards[key]);
    const lit = cards.filter(isLit).length;
    return h("button", { class: `floor ${floor.id === state.at ? "here" : ""}`, onclick: () => choose(floor), "aria-label": `Floor ${i || "G"}, ${floor.name}: ${floor.topic}. ${lit} of ${cards.length} windows lit.` },
      h("span", { class: "no" }, i ? String(i) : "G"),
      h("span", { class: "sign" }, floor.name), h("div", {}, floor.topic),
      h("div", { class: "panes" }, cards.map((card) => h("i", { class: isLit(card) ? "lit" : card?.box ? "half" : "" }))));
  }).reverse();
  document.documentElement.classList.toggle("sunset", state.owned.includes("sunset"));
  const decor = (...ids) => ids.filter((id) => state.owned.includes(id)).map((id) => { const node = h("span", { class: `decor ${id}` }); node.innerHTML = DECOR[id]; return node; });
  const goalsLeft = GOALS.filter((g) => onDay(state.today, day())[g.id] < g.need).length;
  show(
    h("header", { class: "top" },
      h("span", {}, h("b", {}, String(streakNow())), streakNow() === 1 ? "day" : "days"),
      h("span", { class: "rank" }, h("b", {}, rank), h("div", { class: "meter", role: "img", "aria-label": `${state.xp} points` }, h("i", { style: `width:${to === from ? 100 : (100 * (state.xp - from)) / (to - from)}%` }))),
      h("button", { class: "coins", onclick: rewards, "aria-label": `${state.coins} coins. Rewards, ${goalsLeft} daily goals left` }, h("b", {}, String(state.coins)), "coins"),
      iconButton("gear", "Settings", settings)),
    h("div", { class: `roof ${state.owned.some((id) => ["cat", "flag", "balloon"].includes(id)) ? "tall" : ""}` }, decor("cat", "flag", "balloon"), h("button", { onclick: talk }, h("h2", {}, "Interview room"), "Say your answers out loud, against the clock")),
    h("div", { class: "tower" }, floors),
    h("div", { class: "street" }, decor("lamp", "tree", "taxi")),
    h("nav", { class: "dock" },
      button("Play", () => round([...questions.keys()], "Mixed round"), "go", due ? `${due} to review` : "A mix from every floor"),
      button("Speed run", speed, "plain", state.best ? `Best: ${state.best}` : "60 seconds")));
  app.querySelector(".here")?.scrollIntoView({ block: "center" });
}

function sheet(...children) {
  const dialog = h("dialog", { onclick: (e) => e.target === dialog && dialog.close(), onclose: () => dialog.remove() }, children);
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
function choose(floor) {
  const go = (start) => () => { dialog.close(); state.at = floor.id; save(); start(); };
  const dialog = sheet(h("h2", {}, floor.name), h("p", {}, floor.topic),
    h("div", { class: "stack" },
      button("Play this floor", go(() => round(keysOf(floor), floor.name)), "go"),
      button("Flashcards", go(() => flashcards(floor))),
      button("Read the answers", go(() => book(floor.name, review(keysOf(floor)))), "plain")));
}
function talk() {
  const go = (start) => () => { dialog.close(); start(); };
  const dialog = sheet(h("h2", {}, "Interview room"), h("p", {}, "Three questions, 90 seconds each. Speak first, then compare with a model answer."),
    h("div", { class: "stack" },
      button("Start", go(interview), "go"),
      button("Read the model answers", go(() => book("Interview room", h("div", { class: "book" }, INTERVIEW.map((item) =>
        h("details", {}, h("summary", {}, item.q), spokenBreakdown(item)))))), "plain")));
}
function book(title, answers) {
  show(h("div", { class: "play" },
    h("div", { class: "bar" }, iconButton("close", "Close the answers", home), h("span", { class: "sign" }, title)),
    h("p", { class: "hint" }, "Tap a question to open its answer. Read it, close it, then say it in your own words."), answers));
}
function rewards() {
  const today = onDay(state.today, day());
  show(h("div", { class: "play" },
    h("div", { class: "bar" }, iconButton("close", "Close rewards", home), h("span", { class: "sign" }, `${state.coins} coins`)),
    h("div", { class: "done rewards" },
      h("h2", {}, "Today"),
      h("ul", { class: "rows" }, GOALS.map((g) => {
        const at = Math.min(today[g.id], g.need);
        return h("li", {}, h("div", {}, h("strong", {}, g.name), h("div", { class: "meter" }, h("i", { style: `width:${(100 * at) / g.need}%` }))), h("span", {}, at === g.need ? "Done" : `${at} of ${g.need}, +${g.coins}`));
      })),
      h("h2", {}, "Decorate your tower"),
      h("ul", { class: "shop" }, SHOP.map((item) => {
        const owned = state.owned.includes(item.id);
        const art = h("span", { class: "art" });
        art.innerHTML = DECOR[item.id];
        const get = button(owned ? "Yours" : `${item.price} coins`, () => { if (buy(state, item.id)) { save(); tone(523, 659, 784); rewards(); toast(`${item.name} added to your tower`); } }, owned ? "plain" : "go");
        get.disabled = owned || state.coins < item.price;
        get.setAttribute("aria-label", owned ? `${item.name}, yours` : `Buy ${item.name} for ${item.price} coins`);
        return h("li", {}, art, h("strong", {}, item.name), get);
      })),
      h("h2", {}, "Trophies"),
      h("ul", { class: "rows" }, TROPHIES.map((t) => {
        const won = state.trophies.includes(t.id);
        return h("li", { class: won ? "won" : "" }, h("div", {}, h("strong", {}, t.name), h("div", {}, t.how)), h("span", {}, won ? "Won" : "Not yet"));
      })),
      h("h2", {}, "How to earn coins"),
      h("p", {}, `Right answer: ${PAY.right}. Said out loud: ${PAY.said}. Window fully lit: ${PAY.lit}. Round with no misses: ${PAY.clean}. Interview point covered: ${PAY.talk}. First game of the day: ${PAY.streak} for each day in a row, up to ${PAY.streak * 7}.`))));
}
function settings() {
  const sound = button(state.sound ? "Turn sound off" : "Turn sound on", () => { state.sound = !state.sound; save(); dialog.close(); });
  const dialog = sheet(h("h2", {}, "Settings"),
    h("p", {}, "A window half lights when you answer right. It lights fully when you are right again on a later day. Progress stays on this device."),
    h("div", { class: "stack" }, sound,
      button("Erase all progress", () => { if (confirm("Erase your points, coins, streak, decorations and every lit window?")) { state = fresh(); save(); dialog.close(); home(); } }, "plain")));
}

// ---------- a round of questions
function round(keys, title) {
  const queue = pickRound(keys, state.cards, Date.now(), ROUND);
  const total = queue.length;
  const litBefore = new Set(keys.filter((key) => isLit(state.cards[key])));
  const missed = new Set();
  const coinsBefore = state.coins;
  let solved = 0, combo = 0, xp = 0;

  function next() {
    if (!queue.length) return results();
    const q = questions.get(queue.shift());
    const car = h("i", { style: `left:${(solved / total) * 100}%;translate:-${(solved / total) * 100}%` });
    const answers = h("div", { class: "answers" });
    const comboText = h("span", { class: "combo" }, combo > 1 ? `${combo} in a row` : "");
    const page = h("div", { class: "play" },
      h("div", { class: "bar" }, iconButton("close", "Leave this round", home), h("div", { class: "shaft", role: "img", "aria-label": `${solved} of ${total} done` }, car), comboText),
      h("div", { class: "ask" }, h("p", { class: "scene" }, q.scene), h("h1", {}, q.q), codeBlock(q)), answers);

    const settle = (right, shown) => {
      give.remove();
      const again = missed.has(q.key);
      if (right) {
        solved++;
        combo++;
        xp += again ? 5 : 10 + Math.min(combo - 1, 5) * 2;
        if (again) state.coins += PAY.retry;
        else record(q.key, true);
      } else {
        combo = 0;
        missed.add(q.key);
        record(q.key, false);
        queue.push(q.key);
        if (!shown) answers.classList.add("shake");
      }
      if (!shown) feel(right);
      car.style.left = `${(solved / total) * 100}%`;
      car.style.translate = `-${(solved / total) * 100}%`;
      comboText.textContent = combo > 1 ? `${combo} in a row` : "";
      const go = button("Continue", next);
      const heading = right ? "Right" : shown ? "Here is the answer" : "Not quite";
      const note = h("div", { class: `note ${right || shown ? "" : "bad"}` }, h("h2", {}, heading),
        !right && h("p", { class: "truth" }, answerOf(q)), !right && h("p", {}, "You will see this one again before the round ends."),
        breakdown(q), h("div", { class: "stick" }, go));
      page.append(note);
      say(`${heading}. ${right ? "" : answerOf(q)}. ${q.why}`);
      go.focus({ preventScroll: true });
      note.scrollIntoView({ block: "start", behavior: "smooth" });
    };
    const give = h("button", { class: "give", onclick: () => { lock(answers); settle(false, true); } }, "Show me the answer");
    page.append(give);
    ({ pick: askPick, judge: askJudge, order: askOrder })[q.type](q, answers, settle);
    show(page);
  }

  function results() {
    const clean = missed.size === 0;
    if (clean) { state.coins += PAY.clean; count(state, "clean", day()); }
    finish(xp);
    tone(523, 659, 784, 1047);
    const newlyLit = keys.filter((key) => isLit(state.cards[key]) && !litBefore.has(key)).length;
    const first = total - missed.size;
    const earned = state.coins - coinsBefore;
    show(clean && confetti(), h("div", { class: "play" },
      h("div", { class: "done" },
        h("h1", {}, first === total ? "Clean ride" : `${first} of ${total}`),
        h("p", {}, `${title}: ${first} right the first time. You earned ${xp} points and ${earned} coins${newlyLit ? `, and lit ${newlyLit} window${newlyLit > 1 ? "s" : ""}` : ""}.`),
        missed.size > 0 && [h("h2", {}, "Look at these again"), review([...missed])]),
      h("div", { class: "stack" }, button("Play another", () => round(keys, title), "go"), button("Back to the tower", home))));
  }
  next();
}

function lock(answers) {
  for (const node of answers.querySelectorAll("button")) node.disabled = true;
}
function askPick(q, answers, settle) {
  for (const text of shuffle([q.right, ...q.wrong], Math.random)) {
    const option = h("button", { class: "answer", onclick: () => {
      lock(answers);
      const right = text === q.right;
      for (const node of answers.children) if (node.textContent === q.right) node.classList.add("right");
      if (!right) option.classList.add("wrong");
      settle(right);
    } }, text);
    answers.append(option);
  }
}
function askJudge(q, answers, settle) {
  answers.classList.add("pair");
  const answer = (value) => () => {
    lock(answers);
    answers.children[Number(q.right)].classList.add("truth");
    settle(value === q.right);
  };
  answers.append(button("False", answer(false)), button("True", answer(true)));
}
function askOrder(q, answers, settle) {
  const chosen = [];
  const mixed = shuffle(q.steps, Math.random);
  if (mixed.every((step, i) => step === q.steps[i])) mixed.reverse();
  answers.append(h("p", {}, "Tap them in order. Tap again to undo."));
  const options = mixed.map((step) => {
    const n = h("span", { class: "n" }, "–");
    const option = h("button", { class: "answer", onclick: () => {
      const at = chosen.indexOf(option);
      if (at >= 0) chosen.splice(at, 1);
      else chosen.push(option);
      for (const other of options) {
        const place = chosen.indexOf(other);
        other.firstChild.textContent = place < 0 ? "–" : String(place + 1);
        other.classList.toggle("picked", place >= 0);
      }
      if (chosen.length < options.length) return;
      lock(answers);
      const right = chosen.every((node, i) => node.lastChild.textContent === q.steps[i]);
      for (const node of options) node.classList.add(chosen.indexOf(node) === q.steps.indexOf(node.lastChild.textContent) ? "right" : "wrong");
      if (!right) {
        q.steps.forEach((name, i) => { const node = options.find((o) => o.lastChild.textContent === name); node.firstChild.textContent = String(i + 1); answers.append(node); });
      }
      settle(right);
    } }, n, h("span", {}, step));
    return option;
  });
  answers.append(...options);
}

// ---------- flashcards
function flashcards(floor) {
  const queue = pickRound(keysOf(floor), state.cards, Date.now(), ROUND);
  const total = queue.length;
  let known = 0;
  (function next() {
    if (!queue.length) {
      finish(known * 4);
      return show(h("div", { class: "play" },
        h("div", { class: "done" }, h("h1", {}, `${known} of ${total}`), h("p", {}, `You knew ${known} card${known === 1 ? "" : "s"} and earned ${known * 4} points. Missed cards come back in your next round.`)),
        h("div", { class: "stack" }, button("Next cards", () => flashcards(floor), "go"), button("Back to the tower", home))));
    }
    const q = questions.get(queue.shift());
    const foot = h("div", { class: "answers" }, h("p", {}, "Answer in your head, then tap the card."));
    const card = h("button", { class: "card", onclick: () => {
      if (card.classList.contains("back")) return;
      card.classList.add("back");
      card.replaceChildren(h("span", { class: "sign", style: "white-space:pre-line" }, answerOf(q)));
      card.after(breakdown(q));
      say(`${answerOf(q)}. ${q.easy}`);
      const mark = (right) => () => { record(q.key, right); feel(right); known += right; next(); };
      foot.classList.add("pair");
      foot.replaceChildren(button("Missed it", mark(false)), button("Knew it", mark(true), "go"));
    } }, h("span", {}, q.scene), h("span", { class: "sign" }, q.type === "judge" ? `True or false? ${q.q}` : q.q), codeBlock(q));
    show(h("div", { class: "play" }, h("div", { class: "bar" }, iconButton("close", "Leave the cards", home), h("span", {}, `${total - queue.length} of ${total}, ${floor.name}`)), card, foot));
  })();
}

// ---------- speed run: is this the right answer?
function speed() {
  const deck = shuffle([...questions.values()].filter((q) => q.type !== "order" && !q.code), Math.random);
  let score = 0, slips = 0, i = 0;
  const clock = h("span", { class: "clock" }, String(SPEED_S));
  const points = h("span", { class: "shaft", style: "background:none;height:auto" }, "0 right");
  const card = h("div", { class: "card", "aria-live": "polite" });
  const slipped = new Set();
  let truth, current, startX, open = true;
  const end = () => {
    open = false;
    const best = Math.max(0, score - slips);
    const record = best > state.best;
    if (record) state.best = best;
    finish(best * 2);
    tone(523, 659, 784);
    show(h("div", { class: "play" },
      h("div", { class: "done" }, h("h1", {}, String(best)), h("p", {}, `${score} right, ${slips} wrong. ${record ? "That is your new best." : `Your best is ${state.best}.`} You earned ${best * 2} points.`),
        slipped.size > 0 && [h("h2", {}, "The ones you missed"), review([...slipped])]),
      h("div", { class: "stack" }, button("Run again", speed, "go"), button("Back to the tower", home))));
  };
  const deal = () => {
    const q = current = deck[i++ % deck.length];
    truth = q.type === "judge" ? q.right : Math.random() < 0.5;
    card.replaceChildren(h("span", {}, q.type === "judge" ? "True or false?" : q.q),
      h("span", { class: "sign" }, q.type === "judge" ? q.q : truth ? q.right : shuffle(q.wrong, Math.random)[0]));
  };
  const answer = (value) => {
    if (!open) return;
    const right = value === truth;
    right ? score++ : slips++;
    if (!right) slipped.add(current.key);
    points.textContent = `${score} right${slips ? `, ${slips} wrong` : ""}`;
    feel(right);
    deal();
  };
  card.addEventListener("pointerdown", (e) => { startX = e.clientX; card.setPointerCapture(e.pointerId); });
  card.addEventListener("pointerup", (e) => { const dx = e.clientX - startX; if (Math.abs(dx) > 60) answer(dx > 0); });
  card.style.touchAction = "pan-y";
  deal();
  show(h("div", { class: "play" },
    h("div", { class: "bar" }, iconButton("close", "Stop the run", home), points, clock), card,
    h("div", { class: "answers pair" }, button("Wrong", () => answer(false)), button("Right", () => answer(true), "go"))));
  countdown(SPEED_S, (left) => { clock.textContent = String(left); }, end);
}

// ---------- the interview room
function interview() {
  const queue = shuffle(INTERVIEW, Math.random).slice(0, 3);
  let covered = 0, possible = 0;
  (function next() {
    if (!queue.length) {
      const xp = covered * 6;
      state.coins += covered * PAY.talk;
      if (covered) celebrate(count(state, "talk", day()));
      finish(xp);
      tone(523, 659, 784, 1047);
      return show(h("div", { class: "play" },
        h("div", { class: "done" }, h("h1", {}, `${covered} of ${possible} points`), h("p", {}, `${covered / possible >= 0.7 ? "That would land well." : "Try the same questions again tomorrow, with the missing points in mind."} You earned ${xp} points and ${covered * PAY.talk} coins.`)),
        h("div", { class: "stack" }, button("Three more questions", interview, "go"), button("Back to the tower", home))));
    }
    const item = queue.shift();
    const clock = h("span", { class: "clock" }, String(TALK_S));
    const body = h("div", { class: "ask" }, h("h1", {}, item.q), h("p", {}, "Answer out loud, as if they were in front of you."));
    const reveal = button("Show the answer", () => {
      stopClock();
      reveal.remove();
      body.classList.add("told");
      body.lastChild.replaceWith(h("p", {}, "Tick what you said. The words under each point are one good way to say it; use your own."), ...spokenBreakdown(item, true).filter(Boolean));
      scrollTo(0, 0);
      page.append(button(queue.length ? "Next question" : "Finish", () => {
        covered += page.querySelectorAll("input:checked").length;
        possible += item.points.length;
        next();
      }, "go"));
    }, "go");
    const page = h("div", { class: "play" }, h("div", { class: "bar" }, iconButton("close", "Leave the interview", home), h("span", { class: "shaft", style: "background:none;height:auto" }, `${queue.length} more after this`), clock), body, reveal);
    show(page);
    countdown(TALK_S, (left) => { clock.textContent = String(left); }, () => { say("Time is up"); tone(330, 262); clock.textContent = "0"; });
  })();
}

home();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
