// Discordの「アーカイブ部屋」と「スケジュール」を読んで、feed.js を作る（GitHub Actionsから15分ごと）
// feed.js は data.js のあとに読まれ、アーカイブ（archives）と予定（events・month）を上書きする。
// 読めなかったときは feed.js を書き換えない（前の内容か data.js がそのまま出る）。
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const TOKEN = process.env.DISCORD_BOT_TOKEN;
const ARCHIVE = "1400788451900526702"; // アーカイブ部屋
const SCHEDULE = "1400789959803142146"; // スケジュール

async function messages(channel, limit = 100) {
  const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=${limit}`, {
    headers: { Authorization: `Bot ${TOKEN}`, "User-Agent": "rmc-app-feed (github actions)" }
  });
  if (!r.ok) throw new Error(`Discord ${channel}: ${r.status} ${await r.text()}`);
  return r.json(); // 新しい順
}
function jst(iso) { const d = new Date(new Date(iso).getTime() + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
const pad = n => String(n).padStart(2, "0");
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
// 投稿日から見て、月日の年を決める（12月に出た「1/5」は翌年、1月に出た「12/28」は前年）
function yearFor(mo, posted) { if (mo - posted.m > 6) return posted.y - 1; if (posted.m - mo > 6) return posted.y + 1; return posted.y; }
const toHalf = s => s.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/／/g, "/").replace(/：/g, ":");

// data.js を読む（手で入れた yt や、予定の上書きを使う）
const sandbox = { window: {} };
vm.runInNewContext(readFileSync("data.js", "utf8"), sandbox);
const D = sandbox.window.RMC;

// ---------- 判定（テスト用に外から呼べる） ----------
export function parseArchives(msgs) {
  const out = [];
  for (const m of msgs) {
    const text = toHalf(m.content || "");
    if (!/アーカイブ/.test(text)) continue;
    const posted = jst(m.timestamp);
    const lines = text.split("\n").map(s => s.trim());
    let start = lines.findIndex(l => /アーカイブ.*(アップ|あげ|上げ)/.test(l));
    let title = null;
    for (const l of lines.slice(start + 1)) {
      const u = l.match(/https?:\/\/\S+/);
      if (u) {
        if (title) {
          const t = title.match(/^(\d{1,2})\/(\d{1,2})\s*(.*)$/);
          const date = t ? ymd(yearFor(+t[1], posted), +t[1], +t[2]) : ymd(posted.y, posted.m, posted.d);
          out.push({ date, posted: ymd(posted.y, posted.m, posted.d), title: (t ? t[3] : title).replace(/\s*\(編集済\)$/, "").trim(), url: u[0] });
        }
        title = null;
      } else if (l && !/^@/.test(l) && !/お疲れ様/.test(l)) title = l;
    }
  }
  return out;
}

const BANDS = [["0-5", 0, 5], ["5-10", 5, 10], ["10-20", 10, 20], ["20-30", 20, 30], ["30-50", 30, 50], ["50+", 50, 999]];
function bandsOf(s) {
  const keys = new Set();
  for (const part of s.split(/[\/・、]/)) {
    let m = part.match(/(\d+)\s*[〜~～-]\s*(\d+)\s*万/);
    let lo, hi;
    if (m) { lo = +m[1]; hi = +m[2]; }
    else if ((m = part.match(/(\d+)\s*万円?以上/))) { lo = +m[1]; hi = 999; }
    else continue;
    for (const [k, a, b] of BANDS) if (a >= lo && b <= hi) keys.add(k);
  }
  return [...keys];
}
const TEACHERS = ["はな", "しほ", "おとよ", "はるな"];
const evRe = /^(\d{1,2})\/(\d{1,2})\s*[（(]\s*[日月火水木金土]\s*[)）]\s*(\d{1,2}):(\d{2})\s*[〜~～-]?\s*(.*)$/;

export function parseSchedule(msgs) {
  const all = [];
  // 古い投稿から順に読み、あとの投稿で同じ日時の予定は上書き
  for (const m of [...msgs].reverse()) {
    const posted = jst(m.timestamp);
    const lines = toHalf(m.content || "").split("\n").map(s => s.trim());
    for (let i = 0; i < lines.length; i++) {
      const x = lines[i].match(evRe);
      if (!x) continue;
      const block = [];
      for (let j = i + 1; j < lines.length && lines[j] && !evRe.test(lines[j]); j++) block.push(lines[j]);
      let head = x[5].trim();
      const rest = block.slice();
      if (!head && rest.length && !/^[【→]/.test(rest[0])) head = rest.shift();
      const brackets = [], notes = [];
      for (const l of rest) { if (/^【/.test(l)) brackets.push(l.replace(/^【|】$/g, "")); else if (/^→/.test(l)) notes.push(l.replace(/^→\s*/, "")); else if (notes.length) notes.push(l); }
      const headBr = head.match(/^【(.*)】$/); if (headBr) { brackets.unshift(headBr[1]); head = ""; }
      // 担当
      let who = "";
      for (const t of TEACHERS) if (head.startsWith(t)) { who = t; head = head.slice(t.length).trim(); break; }
      if (!who && /3人/.test(head)) who = "はな・しほ・おとよ";
      if (!who) { const w = head.match(/^(\S+)\s+(.+)$/); if (w) { who = w[1]; head = w[2]; } }
      // 長さ（30分）
      let end;
      const dur = head.match(/[（(](\d+)分[)）]/);
      const hh = +x[3], mi = +x[4];
      if (dur) { const t = hh * 60 + mi + +dur[1]; end = `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}`; head = head.replace(dur[0], "").trim(); }
      let bands = [], titleBits = [];
      for (const b of brackets) { const k = bandsOf(b); if (k.length) bands.push(...k); else titleBits.push(b); }
      const bandLabel = brackets.filter(b => bandsOf(b).length).join("・");
      let title = head || (titleBits.length ? "" : "授業");
      if (titleBits.length) title += (title ? "「" + titleBits.join("・") + "」" : titleBits.join("・"));
      if (bandLabel) title += `（${bandLabel}）`;
      if (!who && !head && titleBits.length) who = titleBits[0].replace(/^.*?\s/, "");
      const kind = /月報|報告/.test(title) ? "月報会" : /添削/.test(title) ? "添削会" : /作業会/.test(title) ? "作業会" : "授業";
      const yr = yearFor(+x[1], posted);
      const e = { date: ymd(yr, +x[1], +x[2]), time: `${pad(hh)}:${pad(mi)}`, title, who: who || "RMC", kind };
      if (end) e.end = end;
      if (notes.length) e.note = notes.join("");
      if (/延期|中止/.test(block.join(" ") + x[5])) { e.title += /中止/.test(block.join(" ") + x[5]) ? "（中止）" : "（延期）"; }
      if (bands.length) e.bands = [...new Set(bands)];
      const k = e.date + " " + e.time;
      const idx = all.findIndex(a => a.date + " " + a.time === k);
      if (idx >= 0) all[idx] = e; else all.push(e);
    }
  }
  return all;
}

// ---------- 実行 ----------
if (process.argv[1] && process.argv[1].endsWith("feed.mjs") && !process.env.FEED_TEST) {
  if (!TOKEN) { console.error("DISCORD_BOT_TOKEN がありません"); process.exit(1); }
  const now = jst(new Date().toISOString());
  const result = {};

  // アーカイブ：Discordのもの＋data.jsの手入れ（同じURLなら data.js の題名・ytを優先）
  try {
    const found = parseArchives(await messages(ARCHIVE));
    const byUrl = new Map();
    for (const a of found) byUrl.set(a.url, a);
    for (const a of D.archives || []) byUrl.set(a.url, { ...(byUrl.get(a.url) || {}), ...a });
    result.archives = [...byUrl.values()].sort((a, b) => (b.posted + b.date).localeCompare(a.posted + a.date)).slice(0, 40);
    console.log(`アーカイブ：Discordから${found.length}件`);
  } catch (e) { console.error("アーカイブを読めませんでした：" + e.message); }

  // 予定：今月から先の分。data.js の events に同じ日・同じ時間のものがあれば、そちらを優先（延期などの手直し用）
  try {
    const found = parseSchedule(await messages(SCHEDULE, 30));
    const from = ymd(now.y, now.m, 1);
    const map = new Map();
    for (const e of found) if (e.date >= from) map.set(e.date + " " + e.time, e);
    for (const e of D.events || []) if (e.date >= from) map.set(e.date + " " + (e.time || ""), e);
    const hide = D.hideMonths || []; // 出さないと決めた月（data.js）
    const events = [...map.values()].filter(e => !hide.includes(e.date.slice(0, 7))).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    if (events.length) {
      const months = [...new Set(events.map(e => e.date.slice(0, 7)))];
      const [fy, fm] = months[0].split("-").map(Number);
      result.month = `${fy}年${fm}月` + months.slice(1).map(s => {
        const [y, m] = s.split("-").map(Number); return y === fy ? `・${m}月` : `・${y}年${m}月`;
      }).join("");
      result.events = events;
    }
    console.log(`予定：Discordから${found.length}件、今月から先は${events.length}件`);
  } catch (e) { console.error("予定を読めませんでした：" + e.message); }

  if (!Object.keys(result).length) { console.log("どちらも読めなかったので、そのままにします"); process.exit(0); }
  const prevText = existsSync("feed.js") ? readFileSync("feed.js", "utf8") : "";
  // 片方だけ読めなかったときは、前回の feed.js の分を残す
  if (prevText) { const s = { window: { RMC: {} } }; try { vm.runInNewContext(prevText, s); for (const k of ["archives", "events", "month"]) if (!(k in result) && s.window.RMC.__feed && k in s.window.RMC.__feed) result[k] = s.window.RMC.__feed[k]; } catch {} }
  const out = `// 自動で作るファイル（scripts/feed.mjs）。手で書き換えない。直したいときは data.js に書く
window.RMC = window.RMC || {};
window.RMC.__feed = ${JSON.stringify(result, null, 1)};
Object.assign(window.RMC, window.RMC.__feed);
`;
  if (prevText !== out) { writeFileSync("feed.js", out); console.log("feed.js を更新しました"); }
  else console.log("変化なし");
}
