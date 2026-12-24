const DAY = 86_400_000;
// Days until a question returns, by how many times in a row it was right when it was due.
export const BOX_DAYS = [0, 1, 3, 7, 16];
const LIT_BOX = 2;

export const isLit = (card) => !!card && card.box >= LIT_BOX;
export const isDue = (card, now) => !!card && card.due <= now;

/** The card after an answer. Practice before it is due neither helps nor hurts, unless the answer is wrong. */
export function schedule(card, right, now) {
  if (!right) return { box: 0, due: now };
  if (card && card.box > 0 && card.due > now) return card;
  const box = Math.min((card?.box ?? 0) + 1, BOX_DAYS.length - 1);
  return { box, due: now + BOX_DAYS[box] * DAY };
}

function shuffle(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Missed and due questions, the weakest first; then new ones; then those that can wait. */
export function pickRound(ids, cards, now, size, random = Math.random) {
  const mixed = shuffle(ids, random);
  const due = mixed.filter((id) => isDue(cards[id], now)).sort((a, b) => cards[a].box - cards[b].box);
  const fresh = mixed.filter((id) => !cards[id]);
  const waiting = mixed.filter((id) => cards[id] && !isDue(cards[id], now)).sort((a, b) => cards[a].due - cards[b].due);
  return [...due, ...fresh, ...waiting].slice(0, size);
}

export { shuffle };
