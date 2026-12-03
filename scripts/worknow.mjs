// Discordの「朝and夜活部屋」と「作業会部屋」を読んで、worknow.js を作る（GitHub Actionsから1時間ごとに動く）
// 名前は出さず、人数と日時だけを書く。
import { writeFileSync, readFileSync, existsSync } from "node:fs";

const TOKEN = process.env.DISCORD_BOT_TOKEN;
if (!TOKEN) { console.error("DISCORD_BOT_TOKEN がありません"); process.exit(1); }
const MORNING = "1488417247331618816"; // 朝and夜活部屋
const WORK = "1523546883828748369";    // 作業会部屋
const DOW = ["日","月","火","水","木","金","土"];

async function messages(channel, limit = 100) {
  const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=${limit}`, {
    headers: { Authorization: `Bot ${TOKEN}`, "User-Agent": "rmc-app-worknow (github actions)" }
  });
  if (!r.ok) throw new Error(`Discord ${channel}: ${r.status} ${await r.text()}`);
  return r.json(); // 新しい順
}
// 日本時間に直す
function jst(iso) { const d = new Date(new Date(iso).getTime() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), w: d.getUTCDay() }; }
function key(j) { return `${j.y}-${String(j.m).padStart(2,"0")}-${String(j.d).padStart(2,"0")}`; }
const now = jst(new Date().toISOString());
const todayKey = key(now);
const y = jst(new Date(Date.now() - 86400e3).toISOString()), yKey = key(y);

const lines = [];

// 朝・夜活：その日に書いた人の数（12時より前＝朝活、あと＝夜活）
const morning = (await messages(MORNING)).filter(m => !m.author.bot);
function count(dayKey) {
  const a = new Set(), n = new Set();
  for (const m of morning) { const j = jst(m.timestamp); if (key(j) !== dayKey) continue; (j.h < 12 ? a : n).add(m.author.id); }
  return { a: a.size, n: n.size };
}
const t = count(todayKey), p = count(yKey);
lines.push(`朝・夜活の部屋：今日は朝活${t.a}人・夜活${t.n}人、昨日は朝活${p.a}人・夜活${p.n}人が宣言しました`);

// 作業会：案内の中の「12/10（水）23:00」のような日時を拾う
const work = (await messages(WORK, 50)).filter(m => !m.author.bot);
const re = /(\d{1,2})\/(\d{1,2})\s*[（(]?\s*([日月火水木金土])?\s*[)）]?\s*(\d{1,2}):(\d{2})/g;
const nowMs = Date.now();
let next = null, last = null;
for (const m of work) {
  const posted = jst(m.timestamp);
  for (const x of (m.content || "").matchAll(re)) {
    const mo = +x[1], da = +x[2], hh = +x[4], mi = +x[5];
    let yr = posted.y; if (mo < posted.m - 6) yr++; // 年をまたぐ案内
    const ms = Date.UTC(yr, mo - 1, da, hh - 9, mi);
    if (ms >= nowMs - 3 * 3600e3) { if (!next || ms < next.ms) next = { ms, mo, da, hh, mi }; }
  }
  // 「はじまります」の投稿＝実際に開いた回
  if (!last && /はじまります|始まります|スタート/.test(m.content || "")) last = posted;
}
const fmt = (mo, da, hh, mi) => { const w = new Date(Date.UTC(now.y, mo - 1, da)).getUTCDay(); return `${mo}/${da}（${DOW[w]}）${hh}:${String(mi).padStart(2,"0")}〜`; };
if (last) lines.push(`いちばん最近の夜の作業会（メタ）：${last.m}/${last.d}（${DOW[last.w]}）${last.h}:00ごろ`);
lines.push(next ? `次の作業会：${fmt(next.mo, next.da, next.hh, next.mi)}` : "次の作業会：決まり次第ここに載せます");

const out = `// 自動で作るファイル（scripts/worknow.mjs）。手で書き換えない
window.RMC = window.RMC || {};
window.RMC.workNow = ${JSON.stringify({ asOf: todayKey, lines }, null, 2)};
`;
const prev = existsSync("worknow.js") ? readFileSync("worknow.js", "utf8") : "";
if (prev !== out) { writeFileSync("worknow.js", out); console.log("更新しました\n" + lines.join("\n")); }
else console.log("変化なし");
