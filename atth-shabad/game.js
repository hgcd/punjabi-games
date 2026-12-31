const WORD_LENGTH = 4;
const GUESS_LIMIT = 10;
const VISIBLE_ROWS = 3;
const rows = ["ੳਅੲਸਹ", "ਕਖਗਘਙ", "ਚਛਜਝਞ", "ਟਠਡਢਣ", "ਤਥਦਧਨ", "ਪਫਬਭਮ", "ਯਰਲਵੜ"];
const vowels = {
  ਉ: ["ੳ", "ੁ"], ਊ: ["ੳ", "ੂ"], ਓ: ["ੳ", "ੋ"],
  ਆ: ["ਅ", "ਾ"], ਐ: ["ਅ", "ੈ"], ਔ: ["ਅ", "ੌ"],
  ਇ: ["ੲ", "ਿ"], ਈ: ["ੲ", "ੀ"], ਏ: ["ੲ", "ੇ"]
};
const carrier = letter => vowels[letter]?.[0] || letter;
const alphabet = rows.join("");

// Vowel signs, nasal signs, addak, and subjoined letters stay in the same tile.
function tiles(word) {
  return word.match(/[ਅ-ਹੜੲੳ]਼?(?:੍[ਅ-ਹੜੲੳ]਼?)*[ਾਿੀੁੂੇੈੋੌਂੰੱ]*/gu) || [];
}
const baseLetters = word => tiles(word).map(tile => carrier(tile[0])).join("");
// Keep just one dictionary answer per sequence of base letters.
const candidates = "ਕਬੂਤਰ ਕਲਾਕਾਰ ਇਮਾਰਤ ਦੁਪਹਿਰ ਪਰਿਵਾਰ ਅਸਮਾਨ ਇਨਸਾਨ ਇਨਸਾਫ ਸਰਦਾਰ ਬਹਾਦਰ ਅਦਾਲਤ ਤਲਵਾਰ ਅਚਾਨਕ ਸਜਾਵਟ ਮਿਹਨਤ ਬਰਾਬਰ ਕਮਜ਼ੋਰ ਕਪਤਾਨ ਕਬਾਇਲੀ ਕਮਾਉਣਾ ਕਰਤਾਰ ਪਰਦੇਸ ਪਰਦੇਸੀ ਗੁਰਮੁਖੀ ਗੁਰਬਾਣੀ ਹੁਸ਼ਿਆਰ ਨਿਰਮਲ ਨਿਰਭਉ ਜਨਵਰੀ ਨਵੰਬਰ ਦਸੰਬਰ ਅਗਸਤ ਸੋਮਵਾਰ ਐਤਵਾਰ ਬੁੱਧਵਾਰ ਜਲੰਧਰ ਸਮੁੰਦਰ ਰਾਜਧਾਨੀ ਸਰਕਾਰ ਦਰਬਾਰ ਅਲਮਾਰੀ ਤਕਲੀਫ਼ ਅਫ਼ਸੋਸ ਤਿਉਹਾਰ ਬਰਸਾਤ ਕਸਰਤ ਕਸਤੂਰੀ ਦਵਾਖਾਨਾ ਡਾਕਟਰ ਚੌਕੀਦਾਰ ਥਾਣੇਦਾਰ ਦਰਿਆਈ ਕਿਤਾਬਚਾ ਪੁਸਤਕ ਭਗਵਾਨ ਜਾਨਵਰ ਸਹਾਇਤਾ ਅਨਾਨਾਸ ਮੂੰਗਫਲੀ ਕਾਮਯਾਬ ਕਾਮਯਾਬੀ ਕਲਪਨਾ ਅਲਵਿਦਾ ਰੁਜ਼ਗਾਰ ਟਮਾਟਰ ਅਦਰਕ ਹਰਜਾਨਾ ਮਹਿਮਾਨ ਮਤਲਬ ਹਲਚਲ ਕਰਵਟ ਸਰਕਸ ਜਗਮਗ ਚਮਚਮ ਤਜਰਬਾ ਵਰਤਾਰਾ ਵਿਗਿਆਨ ਸਵਾਗਤ ਅਨੁਮਾਨ ਵਿਸ਼ਵਾਸ ਇਤਬਾਰ ਸ਼ਰਾਰਤ ਮਜ਼ਾਕੀਆ ਦੁਸ਼ਮਣ ਸਰਹੱਦ ਪਹਿਰਾਵਾ ਦਸਤਾਰ ਪਰਛਾਵਾਂ".normalize().split(" ");
const pool = [...new Map(candidates.filter(word => vocabulary.includes(word)).map(word => [baseLetters(word), word])).values()];
const $ = selector => document.querySelector(selector);
const num = n => String(n).replace(/\d/g, d => "੦੧੨੩੪੫੬੭੮੯"[d]);
const dialog = $("dialog");
const storageKey = "atth-v2";
let state = { daily:null, practice:null, stats:[0,0] };
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) state = saved;
  else {
    const previous = JSON.parse(localStorage.getItem("atth-v1"));
    if (previous?.stats) state.stats = previous.stats;
  }
} catch {}
let game, mode, input = "", timer;
function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { notify("ਖੇਡ ਸੰਭਾਲੀ ਨਹੀਂ ਜਾ ਸਕੀ"); }
}

function today() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}
function start(next, fresh=false) {
  mode = next;
  const day = today();
  if (fresh || !state[mode] || (mode === "daily" && state.daily.day !== day)) {
    const words = [...pool];
    let seed = mode === "daily" ? Math.imul(day, 0x9e3779b1) : Math.floor(Math.random()*2**32);
    const answers = Array.from({length:8}, () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return words.splice(Math.floor(seed / 2**32 * words.length),1)[0];
    });
    state[mode] = {day, answers, guesses:[]};
    save();
  }
  game = state[mode];
  input = "";
  for (const board of $("#boards").children) delete board.dataset.solved;
  updateKeys();
  for (const id of ["daily","practice"]) $("#"+id).setAttribute("aria-pressed",mode===id);
  $("#reset").hidden = mode==="daily";
  render(false, false, true);
}

// Reserve exact matches before allocating the remaining copies of each letter.
function score(word, answer) {
  const unused = [...answer];
  const marks = [...word].map((c,i) => {
    if (c === answer[i]) { unused[i]=null; return "hit"; }
    return "miss";
  });
  marks.forEach((mark,i) => {
    const j = unused.indexOf(word[i]);
    if (mark==="miss" && j>=0) { unused[j]=null; marks[i]="near"; }
  });
  return marks;
}
// Older saves may contain independent vowels in their guesses.
const submitted = () => game.guesses.map(baseLetters);
const count = () => {
  const guesses = submitted();
  return game.answers.filter(answer => guesses.includes(baseLetters(answer))).length;
};
const finished = () => count()===8 || game.guesses.length >= GUESS_LIMIT;
function grid(answer, full, reveal=false, pop=false) {
  const guesses = submitted();
  const answerTiles = tiles(answer);
  const letters = baseLetters(answer);
  const solved = guesses.indexOf(letters);
  const end = solved>=0 ? solved+1 : guesses.length;
  const active = solved<0 && !finished();
  const usedRows = end + Number(active);
  const size = Math.max(full ? 1 : VISIBLE_ROWS, usedRows);
  let html = '<div class="grid">';
  for(let r=0;r<size;r++) {
    const current = r===end && active;
    const word = r<end ? guesses[r] : current ? input : "";
    const marks = r<end ? score(word,letters) : [];
    for(let i=0;i<WORD_LENGTH;i++){
      let style = marks[i] || (current ? "active" : "");
      if (reveal && r === guesses.length - 1 && r < end) {
        style += r === solved ? " jump" : " flip";
      }
      if(pop && current && i===input.length-1) style+=" pop";
      const answerTile = answerTiles[i];
      const signs = (vowels[answerTile[0]]?.[1] || "") + answerTile.slice(1);
      const letter = word[i] || (current && signs ? "◌" : "");
      const tile = word[i] === letters[i] ? answerTile : letter ? letter + signs : "";
      if (!word[i] && tile) style += " prefilled";
      html += '<i class="' + style + '" style="--n:' + i + '">' + tile + '</i>';
    }
  }
  return html+"</div>";
}
function render(reveal=false,pop=false,followHistory=reveal) {
  $("#tries").textContent=num(Math.min(game.guesses.length, GUESS_LIMIT) + "/" + GUESS_LIMIT);
  $("#found").textContent=num(count()+"/8");
  $("#word").textContent=input;
  $("#keys").hidden=finished();
  $("#result").hidden=!finished();
  game.answers.forEach((answer,i)=>{
    const board = $("#boards").children[i];
    if (board.dataset.solved === answer) return;
    const done = submitted().includes(baseLetters(answer));
    board.classList.toggle("done", done);
    const history = board.firstElementChild;
    const scrollTop = history.scrollTop;
    history.innerHTML = grid(answer, false, reveal, pop);
    history.scrollTop = followHistory ? history.scrollHeight : scrollTop;
    if (done) {
      board.dataset.solved = answer;
      if (reveal) celebrate(board);
    }
  });
}
function celebrate(board) {
  const field = document.createElement("span");
  field.className = "sparkles";
  field.setAttribute("aria-hidden", "true");
  const positions = [[7, 50], [17, 12], [34, 4], [63, 8], [82, 16], [94, 48], [76, 78], [26, 82]];
  positions.forEach(([x, y], index) => {
    const spark = document.createElement("span");
    spark.textContent = "✦";
    spark.style.setProperty("--x", x + "%");
    spark.style.setProperty("--y", y + "%");
    spark.style.setProperty("--n", index);
    field.append(spark);
  });
  board.append(field);
  setTimeout(() => field.remove(), 1000);
}
const feedbackNames = {
  miss: "ਸ਼ਬਦ ਵਿੱਚ ਨਹੀਂ",
  near: "ਹੋਰ ਥਾਂ ’ਤੇ",
  hit: "ਸਹੀ ਥਾਂ ’ਤੇ"
};
const feedbackRank = { miss: 1, near: 2, hit: 3 };

function updateKeys() {
  const guesses = submitted();
  const boardFeedback = game.answers.map(answer => {
    const letters = baseLetters(answer);
    const feedback = new Map();
    for (const guess of guesses) {
      score(guess, letters).forEach((mark, index) => {
        const letter = guess[index];
        if (feedbackRank[mark] > (feedbackRank[feedback.get(letter)] || 0)) {
          feedback.set(letter, mark);
        }
      });
      if (guess === letters) break;
    }
    return feedback;
  });
  for (const button of document.querySelectorAll("#letters button")) {
    const letter = button.dataset.letter;
    const marks = boardFeedback.map(feedback => feedback.get(letter));
    const strip = button.querySelector(".key-feedback");
    const known = marks.some(Boolean);
    strip.hidden = !known;
    // Use a solid color when every board gives this letter the same feedback.
    button.dataset.feedback = known && marks.every(mark => mark === marks[0]) ? marks[0] : "";
    strip.replaceChildren(...marks.map(mark => {
      const segment = document.createElement("span");
      if (mark) segment.className = mark;
      return segment;
    }));
    const labels = marks.flatMap((mark, index) => mark ? [num(index + 1) + " " + feedbackNames[mark]] : []);
    button.setAttribute("aria-label", [letter, ...labels].join("، "));
  }
}
function show(title, html) {
  $("article").innerHTML="<h2>"+title+"</h2>"+html;
  dialog.showModal();
  dialog.scrollTop=0;
}
function notify(message) {
  clearTimeout(timer);
  $("#toast").textContent=message;
  timer=setTimeout(()=>$("#toast").textContent="",1900);
}
function result() {
  const list=game.answers.map(a=>'<p>'+a+'　'+(submitted().includes(baseLetters(a))?"✓":"×")+'</p>').join("");
  show(count()===8?"ਸ਼ਾਬਾਸ਼!":"ਖੇਡ ਮੁੱਕ ਗਈ",num(count())+" ਸ਼ਬਦ ਲੱਭੇ · "+num(game.guesses.length)+" ਕੋਸ਼ਿਸ਼ਾਂ"+list+'<button>ਨਵਾਂ ਅਭਿਆਸ</button>');
  $("article button").onclick=()=>{dialog.close();start("practice",true)};
}
function press(key) {
  if(dialog.open || finished()) return;
  if(key==="Backspace") input=input.slice(0,-1);
  else if(key==="Enter") {
    if(input.length!==WORD_LENGTH) return notify("ਚਾਰ ਅੱਖਰ ਭਰੋ");
    if(submitted().includes(input)) return notify("ਇਹ ਸ਼ਬਦ ਪਹਿਲਾਂ ਵਰਤਿਆ ਹੈ");
    game.guesses.push(input);
    input="";
    updateKeys();
    if(finished()) {
      state.stats[0]++;
      if(count()===8) state.stats[1]++;
      const last=game;
      setTimeout(()=>{if(last===game && !dialog.open) result()},1050);
    }
    save();
  } else {
    const letter = baseLetters(key.normalize().replaceAll("ਡ਼", "ੜ"));
    if (letter.length !== 1 || !alphabet.includes(letter)) return;
    if (input.length === WORD_LENGTH) return notify("ਚਾਰੇ ਖਾਨੇ ਭਰ ਗਏ ਹਨ");
    input += letter;
  }
  notify("");
  render(key==="Enter",key!=="Backspace");
}
const historyResize = new ResizeObserver(entries => {
  for (const {target} of entries) target.scrollTop = target.scrollHeight;
});
for(let i=0;i<8;i++){
  const board = document.createElement("div");
  board.className = "board";
  const button = document.createElement("button");
  button.className = "board-history";
  button.setAttribute("aria-label","ਸ਼ਬਦ "+num(i+1)+" ਦੀਆਂ ਸਾਰੀਆਂ ਕੋਸ਼ਿਸ਼ਾਂ ਵੇਖੋ");
  button.onclick=()=>show("ਸ਼ਬਦ "+num(i+1),grid(game.answers[i],true));
  board.append(button);
  $("#boards").append(board);
  historyResize.observe(button);
}
function addKey(group, label, key, className = "") {
  const button = document.createElement("button");
  button.textContent = label;
  button.className = className;
  if (key === "Backspace") button.setAttribute("aria-label", "ਮਿਟਾਓ");
  if (alphabet.includes(key)) {
    button.dataset.letter = key;
    const strip = document.createElement("span");
    strip.className = "key-feedback";
    strip.setAttribute("aria-hidden", "true");
    button.append(strip);
  }
  button.onclick = () => press(key);
  group.append(button);
}
for (const letters of rows) {
  const row = document.createElement("div");
  row.className = "row";
  for (const letter of letters) addKey(row, letter, letter);
  $("#letters").append(row);
}
addKey($("#key-actions"), "⌫", "Backspace", "erase");
addKey($("#key-actions"), "ਭੇਜੋ", "Enter", "submit");
document.addEventListener("keydown", e=>{
  if(e.ctrlKey || e.metaKey || e.altKey || dialog.open || e.isComposing) return;
  if(!input && e.key==="Enter" && e.target.matches("button,a") && e.target.matches(":focus-visible") && !e.target.closest("#keys")) return;
  if(["Enter","Backspace"].includes(e.key) || /^[ਁ-ੵ]+$/.test(e.key)){
    e.preventDefault();
    press(e.key);
  }
});
$("#help").onclick=()=>show("ਕਿਵੇਂ ਖੇਡੀਏ?",`
<p>੧੦ ਕੋਸ਼ਿਸ਼ਾਂ ਵਿੱਚ ਅੱਠ ਸ਼ਬਦ ਲੱਭੋ। ਹਰ ਅੰਦਾਜ਼ਾ ਸਾਰੇ ਅਣਸੁਲਝੇ ਸ਼ਬਦਾਂ ਲਈ ਹੈ।</p>
<p>ਹਰ ਸ਼ਬਦ ਦੇ ਚਾਰ ਖਾਨੇ ਹਨ। ਲਗਾਂ ਮਾਤਰਾਂ ਪਹਿਲਾਂ ਹੀ ਦਿੱਤੀਆਂ ਹਨ। ਸਿਰਫ਼ ਚਾਰ ਅੱਖਰ ਚੁਣੋ। ਉ, ਊ ਅਤੇ ਓ ਲਈ ੳ ਦਬਾਓ। ਆ, ਐ ਅਤੇ ਔ ਲਈ ਅ ਦਬਾਓ। ਇ, ਈ ਅਤੇ ਏ ਲਈ ੲ ਦਬਾਓ। ਮਿਸਾਲ ਵਜੋਂ, ਕਬੂਤਰ ਲਈ ਕ, ਬ, ਤ ਅਤੇ ਰ ਦਬਾਓ।</p>
<div class="grid"><i class="active"></i><i class="active prefilled">◌ੂ</i><i class="active"></i><i class="active"></i></div>
<div class="grid example"><i class="hit">ਕ</i><i class="hit">ਬੂ</i><i class="hit">ਤ</i><i class="hit">ਰ</i></div>
<p class="legend"><i class="hit">ਪ</i> ਸਹੀ ਥਾਂ ’ਤੇ ਹੈ।</p>
<p class="legend"><i class="near">◌ੰ</i> ਸ਼ਬਦ ਵਿੱਚ ਹੈ ਪਰ ਹੋਰ ਥਾਂ ’ਤੇ।</p>
<p class="legend"><i class="miss">ਜ</i> ਸ਼ਬਦ ਵਿੱਚ ਨਹੀਂ ਜਾਂ ਵਾਧੂ ਹੈ।</p>
<p>ਅੱਖਰਾਂ ਦੇ ਹੇਠਾਂ ਅੱਠ ਰੰਗੀਨ ਖਾਨੇ ਹਨ। ਇਨ੍ਹਾਂ ਦਾ ਕ੍ਰਮ ਬੁਝਾਰਤਾਂ ਵਰਗਾ ਹੀ ਹੈ। ਹਰ ਕਤਾਰ ਨੂੰ ਖੱਬੇ ਤੋਂ ਸੱਜੇ ਪੜ੍ਹੋ।</p>
<p>ਪਿਛਲੀਆਂ ਕੋਸ਼ਿਸ਼ਾਂ ਵੇਖਣ ਲਈ ਖਾਨਿਆਂ ਦੇ ਅੰਦਰ ਉੱਪਰ ਵੱਲ ਸਕ੍ਰੋਲ ਕਰੋ ਜਾਂ ਬੁਝਾਰਤ ’ਤੇ ਦਬਾਓ। ਰੋਜ਼ਾਨਾ ਬੁਝਾਰਤ ਅੱਧੀ ਰਾਤ ਨੂੰ ਬਦਲਦੀ ਹੈ।</p>`);
$("#stats").onclick=()=>show("ਅੰਕੜੇ","<p>ਖੇਡੀਆਂ ਖੇਡਾਂ　"+num(state.stats[0])+"</p><p>ਜਿੱਤੀਆਂ ਖੇਡਾਂ　"+num(state.stats[1])+"</p>");
$("#daily").onclick=()=>start("daily");
$("#practice").onclick=()=>start("practice");
$("#result").onclick=result;
$("#reset").onclick=()=>{
  if(!game.guesses.length && !input || finished()) return start("practice",true);
  show("ਨਵੀਂ ਖੇਡ ਖੇਡੀਏ?","<p>ਇਹ ਅਭਿਆਸ ਮਿਟ ਜਾਵੇਗਾ।</p><button>ਨਵੀਂ ਖੇਡ ਸ਼ੁਰੂ ਕਰੋ</button>");
  $("article button").onclick=()=>{dialog.close();start("practice",true)};
};
$("#close").onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog) dialog.close()};
start("daily");
