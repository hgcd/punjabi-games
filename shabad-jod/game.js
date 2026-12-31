"use strict";

const $ = id => document.getElementById(id);
const levels = { easy: "ਸੌਖਾ", medium: "ਦਰਮਿਆਨਾ", hard: "ਔਖਾ", practice: "ਅਭਿਆਸ" };
const digits = n => String(n).replace(/\d/g, d => "੦੧੨੩੪੫੬੭੮੯"[d]);
const key = "shabad-jod-v1";
const pending = new Map(); // Board position -> original rack slot
const highlights = new Set();
let match, selected = null, timer;
const rack = () => match.hands[0];
const used = slot => [...pending.values()].includes(slot);
const placements = () => new Map([...pending].map(([i, slot]) => [i, rack()[slot]]));

function save() {
  try {
    if (match.finished) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(match));
  } catch { /* Storage may be disabled for local files. */ }
}

try {
  match = JSON.parse(localStorage.getItem(key));
  $("resume").hidden = !match;
} catch { /* The game works without saving. */ }

function element(type, cls, label) {
  const node = document.createElement(type);
  node.className = cls;
  if (label != null) node.textContent = label;
  return node;
}

function tile(letter, cls = "", type = "button") {
  const el = element(type, "tile " + cls);
  const wide = /[ਿੀਾ੍]/u.test(letter);
  el.append(element("span", wide ? "wide" : "", letter), element("small", "", digits(points(letter))));
  el.setAttribute("aria-label", letter + " · " + digits(points(letter)) + " ਅੰਕ");
  return el;
}

const cells = premiums.map((bonus, i) => {
  const cell = element("button", "cell " + (bonus === "." ? "" : Number(bonus) ? "letter" : "word"));
  if (i === CENTER) cell.classList.add("center");
  cell.dataset.position = i;
  cell.onclick = () => {
    if (pending.has(i)) {
      selected = null;
      pending.delete(i);
      updateDraft();
    } else if (selected !== null) place(selected, i);
    else say("ਪਹਿਲਾਂ ਹੇਠਾਂ ਦਿੱਤੇ ਅੱਖਰਾਂ ਵਿੱਚੋਂ ਇੱਕ ਚੁਣੋ।");
  };
  $("board").append(cell);
  return cell;
});

function render() {
  const busy = !!match.turn || match.finished;
  $("game").classList.toggle("practice", match.level === "practice");
  $("board").classList.toggle("placing", selected !== null);
  $("mine").textContent = digits(match.scores[0]);
  $("hers").textContent = digits(match.scores[1]);
  $("level").textContent = levels[match.level];
  $("bag").lastElementChild.textContent = digits(match.bag.length);
  $("backs").replaceChildren(...match.hands[1].map(() => element("i", "")));

  cells.forEach((cell, i) => {
    const bonus = premiums[i];
    const mark = i === CENTER ? "★" : bonus === "." ? "" : "×" + digits(Number(bonus) || (bonus === "T" ? 3 : 2));
    const slot = pending.get(i);
    const letter = match.board[i] || rack()[slot];
    cell.classList.toggle("target", highlights.has(i));
    cell.disabled = busy || !!match.board[i];
    cell.setAttribute("aria-label", "ਕਤਾਰ " + digits(1 + Math.floor(i / SIZE)) + " ਖਾਨਾ " + digits(1 + i % SIZE) + " " + (letter || mark));
    if (!letter) cell.textContent = mark;
    else {
      const piece = tile(letter, slot != null ? "pending" : match.last.includes(i) ? "fresh" : "", "span");
      if (slot != null) piece.dataset.slot = slot;
      cell.replaceChildren(piece);
    }
  });

  $("rack").replaceChildren(...rack().map((letter, slot) => {
    if (used(slot)) return element("div", "slot");
    const piece = tile(letter, selected === slot ? "selected" : "");
    piece.dataset.slot = slot;
    piece.disabled = busy;
    piece.setAttribute("aria-pressed", selected === slot);
    piece.onclick = () => {
      selected = selected === slot ? null : slot;
      updateDraft();
    };
    return piece;
  }));
  $("play").textContent = match.turn ? "…" : pending.size ? "ਖੇਡੋ" : "ਵਾਰੀ ਛੱਡੋ";
  for (const id of ["shuffle", "exchange", "recall", "play", "hint", "radar", "wild", "swap", "menu", "dictionary"]) {
    $(id).disabled = busy;
  }
  $("recall").disabled ||= !pending.size;
  $("exchange").disabled ||= !match.bag.length;
  $("swap").disabled ||= !match.free || !match.bag.length;
  $("wild").disabled ||= !match.wild;
  $("swap").querySelector("sup").textContent = match.free ? "੧" : "੦";
  $("wild").querySelector("sup").textContent = match.wild ? "੧" : "੦";
}

function say(message, error = false) {
  $("status").textContent = message;
  $("status").classList.toggle("error", error);
}

function resetDraft() {
  selected = null;
  pending.clear();
  highlights.clear();
}

function updateDraft() {
  render();
  if (pending.size) {
    const result = evaluate(match.board, placements());
    say(result.error ? "ਹੋਰ ਅੱਖਰ ਜੋੜੋ ਜਾਂ ਖੇਡੋ।" : result.words[0] + " · " + digits(result.score) + " ਅੰਕ");
  } else if (!match.board[CENTER]) say("ਪਹਿਲਾ ਸ਼ਬਦ ਤਾਰੇ ਉੱਤੇ ਬਣਾਓ।");
  else say(selected === null ? "ਤੁਹਾਡੀ ਵਾਰੀ" : "ਖ਼ਾਲੀ ਖਾਨਾ ਚੁਣੋ।");
}

function place(slot, i) {
  if (match.board[i] || pending.has(i)) return;
  for (const [pos, s] of pending) if (slot === s) pending.delete(pos);
  pending.set(i, slot);
  selected = null;
  highlights.clear();
  updateDraft();
}

// Taps select and place. Dragging uses the same slots and works with a mouse or touch.
let drag;
$("surface").addEventListener("pointerdown", event => {
  const source = event.target.closest("[data-slot]");
  if (!source || event.button || !event.isPrimary || match.turn || match.finished) return;
  drag = { source, slot: Number(source.dataset.slot), x: event.clientX, y: event.clientY };
});
document.addEventListener("pointermove", event => {
  if (!drag || !event.isPrimary) return;
  const x = event.clientX, y = event.clientY;
  if (!drag.ghost) {
    if (Math.hypot(x - drag.x, y - drag.y) < 6) return;
    drag.ghost = tile(rack()[drag.slot], "drag", "div");
    drag.ghost.style.width = drag.source.offsetWidth + "px";
    document.body.append(drag.ghost);
  }
  drag.ghost.style.left = x + "px";
  drag.ghost.style.top = y + "px";
  drag.over?.classList.remove("over");
  drag.over = document.elementFromPoint(x, y)?.closest(".cell:enabled");
  drag.over?.classList.add("over");
});

function endDrag(event) {
  if (!drag || !event.isPrimary) return;
  const { ghost, over, slot } = drag;
  drag = null;
  if (!ghost) return;
  ghost.remove();
  over?.classList.remove("over");
  if (event.type === "pointercancel") return;
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const cell = target?.closest(".cell:enabled");
  if (cell) place(slot, Number(cell.dataset.position));
  else if (target?.closest("#rack") && used(slot)) {
    for (const [i, s] of pending) if (s === slot) pending.delete(i);
    updateDraft();
  }
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);

const popup = $("popup");
function modal(title, buttons, cls = "") {
  $("question").textContent = title;
  popup.className = "diamonds " + cls;
  $("content").replaceChildren();
  $("actions").replaceChildren(...buttons.map(([label, handler]) => {
    const action = element("button", "button", label);
    action.onclick = () => {
      popup.close();
      handler?.();
    };
    return action;
  }));
  if (!popup.open) popup.showModal();
  popup.scrollTop = 0;
  return $("content");
}
popup.oncancel = e => { if (match?.finished && !$("game").hidden) e.preventDefault(); };
function confirmAction(title, handler) {
  modal(title, [["ਹਾਂ", handler], ["ਨਹੀਂ"]], "confirm");
}

function start(level) {
  clearTimeout(timer);
  if (level) match = newMatch(level);
  $("home").hidden = true;
  $("game").hidden = false;
  resetDraft();
  save();
  updateDraft();
  if (match.turn) scheduleOpponent();
}
function home() {
  $("home").hidden = false;
  $("game").hidden = true;
  $("resume").hidden = !match || match.finished;
}
for (const button of document.querySelectorAll("[data-level]")) {
  button.onclick = () => {
    const begin = () => start(button.dataset.level);
    if (match && !match.finished) confirmAction("ਚੱਲ ਰਹੀ ਖੇਡ ਛੱਡ ਕੇ ਨਵੀਂ ਖੇਡ ਸ਼ੁਰੂ ਕਰਨੀ ਹੈ?", begin);
    else begin();
  };
}
$("resume").onclick = () => start();

function finish() {
  const [mine, hers] = match.scores;
  const solo = match.level === "practice";
  const title = solo ? "ਅਭਿਆਸ ਪੂਰਾ ਹੋਇਆ" : mine > hers ? "ਤੁਸੀਂ ਜਿੱਤ ਗਏ!" : mine === hers ? "ਮੁਕਾਬਲਾ ਬਰਾਬਰ ਰਿਹਾ" : "ਸਿਮਰਨ ਜਿੱਤ ਗਈ";
  const content = modal(title, [["ਫਿਰ ਖੇਡੋ", () => start(match.level)], ["ਮੁੱਖ ਮੀਨੂ", home]]);
  content.append(element("p", "", "ਤੁਹਾਡੇ ਅੰਕ  " + digits(mine) + (solo ? "" : "  ·  ਸਿਮਰਨ ਦੇ ਅੰਕ  " + digits(hers))));
}

function afterTurn(message) {
  resetDraft();
  save();
  render();
  say(message);
  if (match.finished) finish();
  else if (match.turn) scheduleOpponent();
}

function scheduleOpponent() {
  say("ਸਿਮਰਨ ਦੀ ਵਾਰੀ…");
  timer = setTimeout(() => {
    const hand = match.hands[1];
    const moves = movesFor(match.board, hand);
    if (!moves.length) {
      const count = Math.min(match.bag.length, hand.length);
      if (count) exchange(match, Array.from({ length: count }, (_, i) => i));
      skip(match);
      afterTurn(count ? "ਸਿਮਰਨ ਨੇ ਅੱਖਰ ਬਦਲੇ।" : "ਸਿਮਰਨ ਨੇ ਵਾਰੀ ਛੱਡੀ।");
      return;
    }
    const fraction = match.level === "hard" ? 0 : match.level === "medium" ? .22 : .82;
    const choice = moves[Math.floor(Math.random() * moves.length * fraction)];
    const result = commit(match, choice.placed);
    afterTurn("ਸਿਮਰਨ · " + result.words[0] + " · " + digits(result.score) + " ਅੰਕ");
  }, 950);
}

$("play").onclick = () => {
  if (!pending.size) {
    confirmAction("ਕੀ ਤੁਸੀਂ ਆਪਣੀ ਵਾਰੀ ਛੱਡਣੀ ਚਾਹੁੰਦੇ ਹੋ?", () => {
      skip(match);
      afterTurn("ਤੁਸੀਂ ਵਾਰੀ ਛੱਡੀ।");
    });
    return;
  }
  const result = commit(match, placements());
  if (result.error) return say(result.error, true);
  afterTurn(result.words[0] + " · " + digits(result.score) + " ਅੰਕ");
};
$("recall").onclick = () => { resetDraft(); updateDraft(); };
$("shuffle").onclick = () => {
  resetDraft();
  shuffle(rack());
  save();
  updateDraft();
};

$("menu").onclick = () => {
  modal("ਮੀਨੂ", [
    ["ਜਾਰੀ ਰੱਖੋ"], ["ਕਿਵੇਂ ਖੇਡੀਏ", help],
    ["ਨਵੀਂ ਖੇਡ", () => confirmAction("ਨਵੀਂ ਖੇਡ ਸ਼ੁਰੂ ਕਰਨੀ ਹੈ?", () => start(match.level))],
    ["ਮੁੱਖ ਮੀਨੂ", home]
  ]);
};

function help() {
  const content = modal("ਕਿਵੇਂ ਖੇਡੀਏ", [["ਠੀਕ ਹੈ"]]);
  for (const line of [
    "ਅੱਖਰ ਚੁਣ ਕੇ ਖਾਨੇ ਉੱਤੇ ਛੂਹੋ ਜਾਂ ਅੱਖਰ ਖਿੱਚ ਕੇ ਰੱਖੋ। ਲਗਾਂ ਮਾਤਰਾਂ ਅੱਖਰ ਨਾਲ ਜੁੜੀਆਂ ਹੋਈਆਂ ਹਨ। ਰੱਖਿਆ ਅੱਖਰ ਚੁੱਕਣ ਲਈ ਉਸ ਨੂੰ ਦੁਬਾਰਾ ਛੂਹੋ।",
    "ਪਹਿਲਾ ਸ਼ਬਦ ਤਾਰੇ ਉੱਤੇ ਬਣਾਓ। ਅਗਲਾ ਸ਼ਬਦ ਬੋਰਡ ਦੇ ਕਿਸੇ ਅੱਖਰ ਨਾਲ ਜੋੜੋ। ਖੱਬੇ ਤੋਂ ਸੱਜੇ ਜਾਂ ਉੱਪਰੋਂ ਹੇਠਾਂ ਲਿਖੋ। ਹਰ ਨਵਾਂ ਸ਼ਬਦ ਸ਼ਬਦਕੋਸ਼ ਵਿੱਚ ਹੋਣਾ ਚਾਹੀਦਾ ਹੈ।",
    "ਨੀਲੇ ਖਾਨੇ ਹਰ ਵਾਰ ਅੱਖਰ ਦੇ ਅੰਕ ਵਧਾਉਂਦੇ ਹਨ। ਲਾਲ ਖਾਨੇ ਪਹਿਲੀ ਵਾਰ ਪੂਰੇ ਸ਼ਬਦ ਦੇ ਅੰਕ ਵਧਾਉਂਦੇ ਹਨ। ਤਾਰੇ ਉੱਤੇ ਦੁੱਗਣੇ ਅੰਕ ਮਿਲਦੇ ਹਨ।",
    "ਅੱਖਰ ਬਦਲਣ ਨਾਲ ਵਾਰੀ ਮੁੱਕ ਜਾਂਦੀ ਹੈ। ਇੱਕ ਵਾਰ ਮੁਫ਼ਤ ਬਦਲੀ ਅਤੇ ਇੱਕ ਵਾਰ ਮਨਪਸੰਦ ਅੱਖਰ ਦੀ ਸਹੂਲਤ ਮਿਲਦੀ ਹੈ।",
    "ਥੈਲਾ ਖ਼ਾਲੀ ਹੋਣ ਮਗਰੋਂ ਕਿਸੇ ਦੇ ਸਾਰੇ ਅੱਖਰ ਮੁੱਕਣ ਜਾਂ ਲਗਾਤਾਰ ਚਾਰ ਵਾਰੀਆਂ ਵਿੱਚ ਕੋਈ ਸ਼ਬਦ ਨਾ ਬਣਨ ਨਾਲ ਖੇਡ ਮੁੱਕ ਜਾਂਦੀ ਹੈ। ਅਭਿਆਸ ਵਿੱਚ ਇਹ ਹੱਦ ਦੋ ਵਾਰੀਆਂ ਹੈ।"
  ]) content.append(element("p", "help", line));
}

function findMoves() {
  const moves = movesFor(match.board, rack());
  if (!moves.length) say("ਕੋਈ ਚਾਲ ਨਹੀਂ ਮਿਲੀ। ਅੱਖਰ ਬਦਲੋ ਜਾਂ ਵਾਰੀ ਛੱਡੋ।", true);
  return moves;
}
$("hint").onclick = () => {
  const [move] = findMoves();
  if (!move) return;
  const content = modal("ਸੰਕੇਤ", [["ਰੱਖੋ", () => {
    resetDraft();
    for (const [pos, letter] of move.placed) pending.set(pos, rack().findIndex((t, i) => t === letter && !used(i)));
    updateDraft();
  }], ["ਬੰਦ ਕਰੋ"]]);
  content.append(element("p", "", move.words.join(" · ") + "\n" + digits(move.score) + " ਅੰਕ"));
};
$("radar").onclick = () => {
  const clear = highlights.size;
  resetDraft();
  if (!clear) {
    const moves = findMoves();
    for (const move of moves.slice(0, 5)) for (const i of move.placed.keys()) highlights.add(i);
    if (moves.length) say("ਹਰੇ ਖਾਨਿਆਂ ਵਿੱਚ ਸ਼ਬਦ ਬਣ ਸਕਦੇ ਹਨ।");
  } else say("ਤੁਹਾਡੀ ਵਾਰੀ");
  render();
};

function letterChoices(parent, onPick) {
  const choices = element("div", "choices");
  rack().forEach((letter, slot) => {
    const button = tile(letter);
    button.onclick = () => onPick(slot, button);
    choices.append(button);
  });
  parent.append(choices);
  return choices;
}

function swapTiles(free) {
  const slots = new Set();
  const content = modal("ਬਦਲਣ ਲਈ ਅੱਖਰ ਚੁਣੋ", [["ਬਦਲੋ", () => {
    exchange(match, slots);
    if (free) match.free = false;
    else skip(match);
    afterTurn("ਅੱਖਰ ਬਦਲੇ ਗਏ।");
  }], ["ਰੱਦ ਕਰੋ"]]);
  const confirm = $("actions").firstChild;
  confirm.disabled = true;
  letterChoices(content, (slot, button) => {
    if (slots.has(slot)) slots.delete(slot);
    else if (slots.size < match.bag.length) slots.add(slot);
    button.classList.toggle("chosen", slots.has(slot));
    confirm.disabled = !slots.size;
  });
  content.append(element("p", "", free ? "ਤੁਹਾਡੀ ਵਾਰੀ ਜਾਰੀ ਰਹੇਗੀ।" : "ਬਦਲੀ ਨਾਲ ਤੁਹਾਡੀ ਵਾਰੀ ਮੁੱਕ ਜਾਵੇਗੀ।"));
}
$("exchange").onclick = () => swapTiles(false);
$("swap").onclick = () => swapTiles(true);

$("wild").onclick = () => {
  let slot = selected, replacement;
  const content = modal("ਮਨਪਸੰਦ ਅੱਖਰ", [["ਬਦਲੋ", () => {
    rack()[slot] = replacement;
    match.wild = false;
    afterTurn("ਮਨਪਸੰਦ ਅੱਖਰ ਮਿਲ ਗਿਆ।");
  }], ["ਰੱਦ ਕਰੋ"]]);
  const confirm = $("actions").firstChild;
  const check = () => { confirm.disabled = slot === null || !replacement || rack()[slot] === replacement; };
  check();
  content.append(element("p", "", "ਆਪਣਾ ਇੱਕ ਅੱਖਰ ਚੁਣੋ ਅਤੇ ਹੇਠੋਂ ਨਵਾਂ ਅੱਖਰ ਲਓ।"));
  const choices = letterChoices(content, (i, button) => {
    choices.querySelector(".chosen")?.classList.remove("chosen");
    button.classList.add("chosen");
    slot = i;
    check();
  });
  if (slot !== null) choices.children[slot].classList.add("chosen");
  const letters = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  const list = element("div", "wordlist");
  const bases = element("select", "");
  bases.setAttribute("aria-label", "ਮੂਲ ਅੱਖਰ");
  bases.add(new Option("ਮੂਲ ਅੱਖਰ ਚੁਣੋ", ""));
  for (const base of [...new Set(letters.map(t => t[0]))].sort()) bases.add(new Option(base, base));
  function showLetters() {
    list.replaceChildren(...letters.filter(t => !bases.value || t.startsWith(bases.value)).slice(0, bases.value ? letters.length : 36).map(t => {
      const button = element("button", "", t);
      button.onclick = () => {
        list.querySelector(".chosen")?.classList.remove("chosen");
        button.classList.add("chosen");
        replacement = t;
        check();
      };
      return button;
    }));
    list.scrollTop = 0;
    replacement = null;
    check();
  }
  bases.onchange = showLetters;
  showLetters();
  content.append(bases, list);
};

$("dictionary").onclick = () => {
  const content = modal("ਸ਼ਬਦਕੋਸ਼", [["ਬੰਦ ਕਰੋ"]]);
  const input = element("input", "");
  input.placeholder = "ਸ਼ਬਦ ਲਿਖੋ ਜਾਂ ਅੱਖਰ ਚੁਣੋ";
  input.setAttribute("aria-label", "ਸ਼ਬਦ ਲੱਭੋ");
  input.autocomplete = "off";
  input.spellcheck = false;
  input.maxLength = 50;
  const result = element("p", "");
  const list = element("div", "wordlist");
  function lookup() {
    const word = canonical(input.value);
    result.textContent = !word ? digits(dictionary.size) + " ਸ਼ਬਦ" :
      dictionary.has(word) ? "✓ ਇਹ ਸ਼ਬਦ ਖੇਡ ਸਕਦੇ ਹੋ।" : "ਇਹ ਸ਼ਬਦ ਸੂਚੀ ਵਿੱਚ ਨਹੀਂ ਹੈ।";
    const matches = [];
    if (word) {
      for (const candidate of vocabulary) {
        if (!candidate.startsWith(word) || candidate === word) continue;
        const button = element("button", "", candidate);
        button.onclick = () => { input.value = candidate; lookup(); };
        matches.push(button);
        if (matches.length === 16) break;
      }
    }
    list.replaceChildren(...matches);
  }
  input.oninput = lookup;
  content.append(input);
  const choices = letterChoices(content, slot => { input.value += rack()[slot]; lookup(); });
  const back = element("button", "erase", "⌫");
  back.setAttribute("aria-label", "ਆਖ਼ਰੀ ਅੱਖਰ ਮਿਟਾਓ");
  back.onclick = () => { input.value = pieces(input.value).slice(0, -1).join(""); lookup(); };
  choices.append(back);
  content.append(result, list);
  lookup();
  input.focus();
};
