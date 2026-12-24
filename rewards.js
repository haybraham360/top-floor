// Coins for each thing that helps an answer stick. Saying it out loud pays more than tapping the right box.
export const PAY = { right: 2, retry: 1, said: 4, lit: 10, clean: 15, talk: 3, streak: 5 };

export const GOALS = [
  { id: "right", name: "Answer 10 questions right", need: 10, coins: 15 },
  { id: "said", name: "Say 5 answers out loud", need: 5, coins: 20 },
  { id: "talk", name: "Practise in the interview room", need: 1, coins: 20 },
];

export const TROPHIES = [
  { id: "first", name: "First light", how: "Light one window fully", got: (s) => s.lit >= 1 },
  { id: "voice", name: "Finding your voice", how: "Say 25 answers out loud", got: (s) => s.said >= 25 },
  { id: "clean", name: "Clean ride", how: "Finish a round with no misses", got: (s) => s.clean >= 1 },
  { id: "week", name: "Seven days", how: "Play seven days in a row", got: (s) => s.streak >= 7 },
  { id: "room", name: "Calm in the room", how: "Practise 10 times in the interview room", got: (s) => s.talk >= 10 },
  { id: "floor", name: "Floor owner", how: "Light every window on one floor", got: (s) => s.floors >= 1 },
  { id: "hundred", name: "Hundred up", how: "Answer 100 questions right", got: (s) => s.right >= 100 },
  { id: "tower", name: "Top floor", how: "Light every window in the tower", got: (s) => s.floors >= s.allFloors },
];

export const SHOP = [
  { id: "lamp", name: "Street lamp", price: 30 },
  { id: "tree", name: "Tree", price: 50 },
  { id: "cat", name: "Roof cat", price: 80 },
  { id: "flag", name: "Flag", price: 120 },
  { id: "taxi", name: "Taxi", price: 160 },
  { id: "balloon", name: "Hot-air balloon", price: 240 },
  { id: "sunset", name: "Sunset sky", price: 350 },
];

export const freshRewards = () => ({ coins: 0, done: { right: 0, said: 0, talk: 0, clean: 0 }, today: { day: "", right: 0, said: 0, talk: 0, keys: [] }, trophies: [], owned: [] });

export const onDay = (today, day) => (today.day === day ? today : { ...freshRewards().today, day });

/** Count one thing done. Returns the coins it paid and the goal it finished, if any. */
export function count(state, what, day) {
  state.today = onDay(state.today, day);
  state.done[what]++;
  if (!(what in state.today)) return { coins: 0 };
  state.today[what]++;
  const goal = GOALS.find((g) => g.id === what && state.today[what] === g.need);
  if (goal) state.coins += goal.coins;
  return { coins: goal?.coins ?? 0, goal };
}

/** An answer said out loud pays once a day, so repeating one line is not worth more than learning the next. */
export function sayAloud(state, key, day) {
  state.today = onDay(state.today, day);
  if (state.today.keys.includes(key)) return { coins: 0 };
  state.today.keys.push(key);
  state.coins += PAY.said;
  const { coins, goal } = count(state, "said", day);
  return { coins: coins + PAY.said, goal };
}

export function newTrophies(state, facts) {
  const won = TROPHIES.filter((t) => !state.trophies.includes(t.id) && t.got({ ...state.done, ...facts }));
  state.trophies.push(...won.map((t) => t.id));
  return won;
}

export function buy(state, id) {
  const item = SHOP.find((s) => s.id === id);
  if (!item || state.owned.includes(id) || state.coins < item.price) return false;
  state.coins -= item.price;
  state.owned.push(id);
  return true;
}
