const GAME_MODES = [
  { id: "classic", name: "Классика", short: "Классика", badge: "35:1", tag: "Европейская рулетка 0–36", rules: "Прямая 35:1 · Сплит 17:1 · Каре 8:1 · Дюжина 2:1 · Цвет 1:1", color: "#10B981", spinMs: 7400, defaultSec: 25 },
  { id: "lightning", name: "Молния", short: "Молния", badge: "до 499:1", tag: "2–5 золотых чисел каждый спин", rules: "Золотая прямая ×50–×500 (со ставкой) · Обычная прямая 29:1", color: "#F2D675", spinMs: 8000, defaultSec: 25 },
  { id: "double_ball", name: "Два шарика", short: "2 шарика", badge: "1300:1", tag: "2 физических шарика в одном спине", rules: "Прямая 17:1 / 1300:1 · Дюжина 8:1 · Цвет 3:1 (оба шара)", color: "#38BDF8", spinMs: 8400, defaultSec: 25 },
  { id: "french", name: "Французская", short: "La Partage", badge: "½ на 0", tag: "Защита от Зеро: возврат 50%", rules: "Если выпал 0 — половина внешних ставок вернётся", color: "#A855F7", spinMs: 7400, defaultSec: 25 },
  { id: "turbo", name: "Турбо", short: "Турбо", badge: "10 сек", tag: "Сверхбыстрые раунды и спин", rules: "Классика 35:1 · Сплит 17:1 · Цвет 1:1 · Быстрый спин 4.2с", color: "#FB923C", spinMs: 4200, defaultSec: 10 },
  { id: "mini", name: "Мини 0–12", short: "Мини", badge: "13 сект.", tag: "Компактное колесо, выше шанс", rules: "Прямая 11:1 · Сплит 5:1 · Каре 2:1 · ½ возврат всех ставок на 0", color: "#F43F5E", spinMs: 6000, defaultSec: 20 }
];
const modeMeta = (id) => GAME_MODES.find(m => m.id === id) || GAME_MODES[0];

const RED_SET = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const pocketColor = (n) => n === 0 ? "green" : (RED_SET.has(n) ? "red" : "black");

// Parse any bet key cleanly
function parseBet(key, mode) {
  if (typeof key !== "string" || key.length > 24) return null;
  const isMini = mode === "mini";
  const maxN = isMini ? 12 : 36;
  if (key === "red_black" && mode === "double_ball") return { type: "red_black", key, nums: Array.from({length:36},(_,i)=>i+1), label: "Красн + Чёрн (×2)" };
  if (key === "any_double" && mode === "double_ball") return { type: "any_double", key, nums: Array.from({length:37},(_,i)=>i), label: "Любой дубль (×35)" };
  if (key === "red") return { type: "red", key, nums: Array.from({length:maxN},(_,i)=>i+1).filter(n=>RED_SET.has(n)), label: "Красное" };
  if (key === "black") return { type: "black", key, nums: Array.from({length:maxN},(_,i)=>i+1).filter(n=>!RED_SET.has(n)), label: "Чёрное" };
  if (key === "even") return { type: "even", key, nums: Array.from({length:maxN},(_,i)=>i+1).filter(n=>n%2===0), label: "Чётное" };
  if (key === "odd") return { type: "odd", key, nums: Array.from({length:maxN},(_,i)=>i+1).filter(n=>n%2===1), label: "Нечётное" };
  if (key === "low") return { type: "low", key, nums: Array.from({length:maxN/2},(_,i)=>i+1), label: isMini ? "1–6" : "1–18" };
  if (key === "high") return { type: "high", key, nums: Array.from({length:maxN/2},(_,i)=>i+1+maxN/2), label: isMini ? "7–12" : "19–36" };
  const [p, rest, extra] = key.split(":");
  if (extra !== undefined || !/^(?:0|[1-9]\d?)(?:-(?:0|[1-9]\d?))*$/.test(rest || "")) return null;
  const nums = rest.split("-").map(Number).sort((a,b)=>a-b);
  if (nums.some(n => n > maxN) || new Set(nums).size !== nums.length) return null;
  const [first, second, third, fourth] = nums;
  const rowStart = first % 3 === 1;
  if (p === "straight" && nums.length === 1) return { type: "straight", key, nums, label: first===0 ? "Зеро (0)" : `Число ${first}` };
  if (p === "column" && nums.length === 1 && first >= 1 && first <= 3) return { type: "column", key, nums: Array.from({length:maxN/3},(_,i)=>first+i*3), label: `Колонна ${first} (2:1)` };
  if (p === "dozen" && !isMini && nums.length === 1 && first >= 1 && first <= 3) { const start=(first-1)*12+1; return { type: "dozen", key, nums: Array.from({length:12},(_,i)=>start+i), label: `${first}-я 12` }; }
  if (p === "half" && isMini && nums.length === 1 && first >= 1 && first <= 3) { const start=(first-1)*3+1; return { type: "half", key, nums: Array.from({length:6},(_,i)=>start+i), label: `${start}–${start+5}` }; }
  if (p === "sixline" && nums.length === 2 && rowStart && second === first+5) return { type: "sixline", key: `${p}:${first}-${second}`, nums: Array.from({length:6},(_,i)=>first+i), label: `Сикс-лайн ${first}–${second}` };
  const split = p === "split" && nums.length === 2 && (first === 0 ? second <= 3 : second === first+3 || (second === first+1 && first%3 !== 0));
  const street = p === "street" && nums.length === 3 && (first === 0 ? third === second+1 && third <= 3 : rowStart && second === first+1 && third === first+2);
  const corner = p === "corner" && nums.length === 4 && (first === 0 ? fourth === 3 : first%3 !== 0 && second === first+1 && third === first+3 && fourth === first+4);
  if (split || street || corner) {
    const lbl = p==="split" ? `Сплит ${nums.join("/")}` : p==="street" ? `Стрит ${nums.join("/")}` : `Каре ${nums.join("/")}`;
    return { type: p, key: `${p}:${nums.join("-")}`, nums, label: lbl };
  }
  return null;
}

const EVEN_TYPES = new Set(["red","black","even","odd","low","high","half"]);
function calcPayout(bet, n1, n2, mode, bolts) {
  const { type, nums, amount } = bet;
  if (mode === "double_ball") {
    const b2 = n2 ?? n1;
    if (type === "any_double") return n1 === b2 ? amount * 36 : 0; // 35:1 + stake
    if (type === "red_black") {
      const c1 = pocketColor(n1), c2 = pocketColor(b2);
      return ((c1==="red"&&c2==="black")||(c1==="black"&&c2==="red")) ? amount * 2 : 0; // 1:1 + stake
    }
    const hits = (nums.includes(n1)?1:0) + (nums.includes(b2)?1:0);
    if (!hits) return 0;
    if (type === "straight") return hits === 2 ? amount * 1301 : amount * 18; // 17:1 / 1300:1 + stake
    if (type === "split") return hits === 2 ? amount * 17 : amount * 9; // 8:1 / 16:1 + stake
    if (type === "street") return hits === 2 ? amount * 11 : amount * 6; // 5:1 / 10:1 + stake
    if (type === "corner") return hits === 2 ? amount * 8 : Math.floor(amount * 4.5); // 3.5:1 / 7:1 + stake
    if (type === "sixline") return hits === 2 ? amount * 5 : amount * 3; // 2:1 / 4:1 + stake
    if (type === "column" || type === "dozen") return hits === 2 ? amount * 9 : 0; // 8:1 both balls
    return hits === 2 ? amount * 4 : 0; // 3:1 both balls
  }
  if (mode === "mini") {
    // Official Playtech Mini Roulette: 50% back on ALL losing non-zero bets when 0 lands
    if (!nums.includes(n1)) return n1 === 0 ? Math.floor(amount / 2) : 0;
    const m = { straight:12, split:6, street:4, corner:3, column:3 }[type] || 2;
    return amount * m;
  }
  if (!nums.includes(n1)) return (mode === "french" && n1 === 0 && EVEN_TYPES.has(type)) ? Math.floor(amount / 2) : 0;
  if (type === "straight") {
    if (mode === "lightning") {
      const hit = (bolts || []).find(b => b.num === n1);
      return amount * (hit ? hit.mult : 30);
    }
    return amount * 36;
  }
  return amount * ({ split:18, street:12, corner:9, sixline:6, column:3, dozen:3 }[type] || 2);
}

const RoyalRules = { GAME_MODES, modeMeta, pocketColor, parseBet, calcPayout };

if (typeof module === "undefined") globalThis.RoyalRules = RoyalRules;

else module.exports = RoyalRules;
