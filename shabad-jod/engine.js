"use strict";

const SIZE = 13;
const CENTER = 84;
const HAND = 10;
const directions = [1, SIZE];
const dictionary = new Set(vocabulary);
const trie = new Map();
const counts = new Map();

function canonical(text) {
  return text.trim().normalize().replaceAll("ਡ਼", "ੜ");
}

// A subjoined consonant belongs to the same piece, as do its vowel and nasal signs.
function pieces(word) {
  return canonical(word).match(/[ਅ-ਹੜੲੳ]਼?(?:੍[ਅ-ਹੜੲੳ]਼?)*[ਾਿੀੁੂੇੈੋੌਂੰੱ]*/gu) || [];
}

for (const word of vocabulary) {
  let node = trie;
  for (const letter of pieces(word)) {
    counts.set(letter, (counts.get(letter) || 0) + 1);
    if (!node.has(letter)) node.set(letter, new Map());
    node = node.get(letter);
  }
  node.word = true;
}

function points(letter) {
  const frequency = counts.get(letter);
  return frequency >= 1500 ? 1 : frequency >= 700 ? 2 : frequency >= 300 ? 3 :
    frequency >= 100 ? 4 : frequency >= 30 ? 5 : frequency >= 10 ? 8 : 10;
}

// Reflect the upper left quadrant. Red bonuses multiply words, blue ones multiply tiles.
const pattern = [
  "T.2...T",
  ".D..3..",
  "..D..2.",
  "...D..2",
  ".3..3..",
  "..2..2.",
  "T..2..D"
];
const premiums = Array.from({ length: SIZE ** 2 }, (_, i) => {
  const r = Math.floor(i / SIZE), c = i % SIZE;
  return pattern[Math.min(r, 12 - r)][Math.min(c, 12 - c)];
});

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

const starters = "ਪੰਜਾਬ ਖੇਡ ਰੰਗ ਹਵਾ ਪਾਣੀ ਘਰ ਦਿਨ ਸੂਰਜ ਤਾਰਾ ਰਾਤ ਰਾਣੀ ਬਾਗ ਫੁੱਲ ਸਾਗ ਰੋਟੀ ਮੇਲਾ ਚਾਹ ਅੰਬ ਬੋਲ ਦਿਲ ਮੋਰ ਦਾਲ ਦਾਦੀ ਬਾਲ ਗੀਤ ਗੱਲ ਸਾਲ ਕਿਤਾਬ ਕਮਲ ਗੁਲਾਬ ਫਲ ਦੋਸਤ ਪਿਆਰ ਨਦੀ ਕਲਮ ਬਸੰਤ ਚੰਨ ਸੋਨਾ ਕੰਮ ਮਿੱਟੀ ਖੇਤ ਮੀਂਹ ਸ਼ਬਦ ਜੋੜ ਨਾਮ ਦੁੱਧ ਲੋਕ ਸਮਾਂ ਕਲਾ ਸੁਖ ਦੇਸ ਦੀਵਾ ਸਵੇਰ ਚਿੜੀ ਰਾਹ ਸਕੂਲ ਬੱਚਾ ਪਿੰਡ".split(" ").filter(w => dictionary.has(canonical(w)));

function newMatch(level) {
  // Seed each rack with familiar, playable words before mixing in the wider vocabulary.
  const pool = shuffle([...starters]);
  const hands = [[], []];
  const activeHands = level === "practice" ? hands.slice(0, 1) : hands;
  for (const hand of activeHands) {
    while (hand.length < 8) hand.push(...pieces(pool.pop()));
  }
  const bag = [];
  while (bag.length < 100) {
    const word = vocabulary[Math.floor(Math.random() * vocabulary.length)];
    bag.push(...pieces(word));
  }
  shuffle(bag);
  for (const hand of activeHands) {
    while (hand.length < HAND) hand.push(bag.pop());
    shuffle(hand);
  }
  bag.length = 100 - activeHands.length * HAND;
  return {
    level, hands, bag, board: Array(SIZE ** 2).fill(null), scores: [0, 0],
    turn: 0, skips: 0, wild: true, free: true, last: [], finished: false
  };
}

function step(i, delta) {
  const next = i + delta;
  if (i < 0 || next < 0 || next >= SIZE ** 2) return -1;
  if (Math.abs(delta) === 1 && Math.floor(i / SIZE) !== Math.floor(next / SIZE)) return -1;
  return next;
}

function adjacent(board, i) {
  return directions.some(d => board[step(i, d)] || board[step(i, -d)]);
}

function readLine(board, placed, at, delta) {
  const get = i => board[i] || placed.get(i);
  let first = at;
  while (get(step(first, -delta))) first = step(first, -delta);
  let word = "", total = 0, multiplier = 1, length = 0;
  for (let i = first; get(i); i = step(i, delta)) {
    const tile = get(i);
    const bonus = premiums[i];
    word += tile;
    length++;
    total += points(tile) * (Number(bonus) || 1);
    if (placed.has(i)) multiplier *= bonus === "D" ? 2 : bonus === "T" ? 3 : 1;
  }
  return { word, length, score: total * multiplier };
}

function evaluate(board, placed) {
  const cells = [...placed.keys()];
  const first = cells[0];
  if (!cells.length) return { error: "ਪਹਿਲਾਂ ਅੱਖਰ ਰੱਖੋ।" };
  if (cells.some(i => board[i] || i < 0 || i >= board.length)) return { error: "ਖ਼ਾਲੀ ਖਾਨਾ ਚੁਣੋ।" };
  const across = cells.every(i => Math.floor(i / SIZE) === Math.floor(first / SIZE));
  if (!across && !cells.every(i => i % SIZE === first % SIZE)) return { error: "ਸਾਰੇ ਅੱਖਰ ਇੱਕੋ ਕਤਾਰ ਜਾਂ ਕਾਲਮ ਵਿੱਚ ਰੱਖੋ।" };
  const dir = across ? 1 : SIZE;
  for (let i = Math.min(...cells); i <= Math.max(...cells); i += dir) {
    if (!board[i] && !placed.has(i)) return { error: "ਅੱਖਰਾਂ ਵਿਚਕਾਰ ਖ਼ਾਲੀ ਥਾਂ ਨਾ ਛੱਡੋ।" };
  }
  if (!board[CENTER] && !placed.has(CENTER)) return { error: "ਪਹਿਲਾ ਸ਼ਬਦ ਵਿਚਕਾਰਲੇ ਤਾਰੇ ਉੱਤੇ ਰੱਖੋ।" };
  if (board[CENTER] && !cells.some(i => adjacent(board, i))) return { error: "ਨਵਾਂ ਸ਼ਬਦ ਪਹਿਲਾਂ ਰੱਖੇ ਅੱਖਰ ਨਾਲ ਜੋੜੋ।" };
  const lines = [readLine(board, placed, first, dir)];
  for (const i of cells) lines.push(readLine(board, placed, i, across ? SIZE : 1));
  const words = lines.filter(line => line.length > 1);
  if (!words.length) return { error: "ਸ਼ਬਦ ਲਈ ਘੱਟੋ-ਘੱਟ ਦੋ ਅੱਖਰ ਚਾਹੀਦੇ ਹਨ।" };
  const bad = words.find(line => !dictionary.has(line.word));
  if (bad) return { error: "‘" + bad.word + "’ ਸ਼ਬਦਕੋਸ਼ ਵਿੱਚ ਨਹੀਂ ਹੈ।" };
  return { words: words.map(line => line.word), score: words.reduce((sum, line) => sum + line.score, 0) };
}

// Search only prefixes in the dictionary. A start must reach the star or a neighbour.
// Perpendicular checks are cached for the duration of one search.
function movesFor(board, rack) {
  const moves = [];
  const supply = new Map();
  for (const tile of rack) supply.set(tile, (supply.get(tile) || 0) + 1);
  const placed = new Map();
  const anchors = board.map((tile, i) => !tile && (board[CENTER] ? adjacent(board, i) : i === CENTER));

  for (const dir of directions) {
    const cross = dir === 1 ? SIZE : 1;
    const allowed = new Map();
    function fits(i, letter) {
      if (!board[step(i, cross)] && !board[step(i, -cross)]) return true;
      if (!allowed.has(i)) allowed.set(i, new Map());
      const cache = allowed.get(i);
      if (!cache.has(letter)) {
        cache.set(letter, dictionary.has(readLine(board, new Map([[i, letter]]), i, cross).word));
      }
      return cache.get(letter);
    }
    function visit(i, node, joined) {
      if (node.word && joined && !board[i]) {
        const result = evaluate(board, placed);
        if (!result.error) moves.push({ ...result, placed: new Map(placed) });
      }
      if (i === -1 || !node.size) return;
      const next = step(i, dir);
      if (board[i]) {
        const child = node.get(board[i]);
        if (child) visit(next, child, joined);
        return;
      }
      for (const [letter, count] of supply) {
        if (!count || !node.has(letter) || !fits(i, letter)) continue;
        placed.set(i, letter);
        supply.set(letter, count - 1);
        visit(next, node.get(letter), joined || anchors[i]);
        supply.set(letter, count);
        placed.delete(i);
      }
    }
    for (let start = 0; start < board.length; start++) {
      if (board[step(start, -dir)]) continue;
      let left = rack.length;
      for (let i = start; i !== -1 && left; i = step(i, dir)) {
        if (anchors[i]) {
          visit(start, trie, false);
          break;
        }
        if (!board[i]) left--;
      }
    }
  }
  return moves.sort((a, b) => b.score - a.score);
}

function commit(match, placed) {
  const result = evaluate(match.board, placed);
  if (result.error) return result;
  const hand = [...match.hands[match.turn]];
  for (const letter of placed.values()) {
    const slot = hand.indexOf(letter);
    if (slot < 0) return { error: "ਆਪਣੇ ਅੱਖਰਾਂ ਵਿੱਚੋਂ ਚੁਣੋ।" };
    hand.splice(slot, 1);
  }
  match.hands[match.turn] = hand;
  for (const [i, letter] of placed) match.board[i] = letter;
  while (hand.length < HAND && match.bag.length) hand.push(match.bag.pop());
  match.scores[match.turn] += result.score;
  match.last = [...placed.keys()];
  match.skips = 0;
  match.finished = !hand.length;
  if (match.level !== "practice") match.turn = 1 - match.turn;
  return result;
}

function skip(match) {
  match.skips++;
  match.finished = match.skips >= (match.level === "practice" ? 2 : 4);
  if (match.level !== "practice") match.turn = 1 - match.turn;
}

function exchange(match, slots) {
  const hand = match.hands[match.turn];
  const returned = [];
  for (const i of slots) {
    returned.push(hand[i]);
    hand[i] = match.bag.pop();
  }
  match.bag.push(...returned);
  shuffle(match.bag);
}
