// Discordの「日報タスク部屋」「月報報告部屋」を読んで、置き場（Supabase）に入れる。
// アプリの「わたしの記録」で、本人が自分の分だけを見返せるようにするため（GitHub Actionsから1時間ごと）。
//
// ・ほかの人の日報は見えない（読めるのは本人だけ。RLSで止めている）
// ・公開リポジトリには何も書かない。中身はすべてSupabaseの中に入る
// ・鍵（SUPABASE_SERVICE_KEY）が無いあいだは、何もしないで終わる（エラーにしない）
// ・初めて動くときだけ、過去にさかのぼって全部入れる。2回目からは新しい分だけ
import { readFileSync } from "node:fs";
import vm from "node:vm";

const TOKEN = process.env.DISCORD_BOT_TOKEN;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const ROOMS = [
  { kind: "nippo", id: "1400791174687490078", label: "日報タスク部屋" },
  { kind: "geppo", id: "1408439269042950297", label: "月報報告部屋" },
  // ブライトアップ（2026-12-28 はなさん「BUの日報もつなぐ」）。読み取り役のbotが
  // bright up 講座サーバーに入るまでは読めずにエラーが出るが、ほかの部屋の取り込みは止まらない
  { kind: "bu-nippo", id: "1256758046068179109", label: "ブライトアップの日報タスク✍", from: "2024-08-01" },
  // ブライトアップのポイント用（2027-01-01）。いつ書いたかだけを使うので、本文は入れない。返信は数えない
  { kind: "bu-jisseki", id: "1256762380860395521", label: "ブライトアップの実績報告部屋", from: "2026-12-31", datesOnly: true },
  { kind: "bu-output", id: "1515181755768770620", label: "ブライトアップのアウトプット部屋", from: "2026-12-31", datesOnly: true }
];
const BACKFILL_FROM = "2025-01-01";  // さかのぼる下限
const BACKFILL_MAX = 6000;           // 1回に取る上限（長く動かしすぎないため）
const RECENT = 200;                  // ふだん取り直す件数（直しも拾えるように多めに）
// 「古い分もさかのぼる」で手動で動かした時だけ、いま入っているいちばん古いものより前を取りにいく
const MORE = process.env.BACKFILL_MORE === "1";

if (!SERVICE_KEY) {
  console.log("SUPABASE_SERVICE_KEY がまだ無いので、日報の取り込みは行いません。");
  process.exit(0);
}
if (!TOKEN) {
  console.log("DISCORD_BOT_TOKEN がありません。");
  process.exit(0);
}

// data.js から置き場のURLを読む（鍵は環境変数から。ここには書かない）
const sandbox = { window: {} };
vm.runInNewContext(readFileSync("data.js", "utf8"), sandbox);
const SUPA = (sandbox.window.RMC.supabase || {}).url;
if (!SUPA) { console.log("data.js に置き場のURLがありません。"); process.exit(0); }

const dc = (path) => fetch(`https://discord.com/api/v10${path}`, {
  headers: { Authorization: `Bot ${TOKEN}`, "User-Agent": "rmc-app-nippo (github actions)" }
});
const sb = (path, init = {}) => fetch(`${SUPA}/rest/v1/${path}`, {
  ...init,
  headers: {
    apikey: SERVICE_KEY,
    Authorization: `Bearer ${SERVICE_KEY}`,
    "Content-Type": "application/json",
    ...(init.headers || {})
  }
});

// その部屋の分がすでに入っているか（0件なら初回とみなす）
async function already(kind) {
  const r = await sb(`discord_posts?kind=eq.${kind}&select=message_id&limit=1`, {
    headers: { Prefer: "count=exact" }
  });
  if (!r.ok) throw new Error(`置き場 ${kind}: ${r.status} ${await r.text()}`);
  const range = r.headers.get("content-range") || "";
  return Number((range.split("/")[1] || "0")) || 0;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Discordは続けて読むと「混んでいます（429）」と断ってくるので、言われた時間だけ待ってやり直す
async function page(channel, before) {
  const q = before ? `&before=${before}` : "";
  for (let i = 0; i < 8; i++) {
    const r = await dc(`/channels/${channel}/messages?limit=100${q}`);
    if (r.status === 429) {
      const wait = Number((await r.json()).retry_after || 1);
      await sleep((wait + 0.5) * 1000);
      continue;
    }
    if (!r.ok) throw new Error(`Discord ${channel}: ${r.status} ${await r.text()}`);
    await sleep(350);          // 次を読むまで少し置く
    return r.json();           // 新しい順
  }
  throw new Error(`Discord ${channel}: 混み合っていて読めませんでした`);
}

// 日報として残すもの：人が書いた、本文のある投稿だけ
function keep(m, room) {
  if (m.author?.bot) return false;
  if (room.datesOnly) return m.type === 0 && ((m.content || "").trim().length >= 10 || m.attachments?.length > 0);
  if (!m.content || m.content.trim().length < 10) return false;
  if (m.type !== 0 && m.type !== 19) return false; // ふつうの投稿と、返信だけ
  return true;
}
const row = (m, { kind, datesOnly }) => ({
  message_id: m.id,
  discord_id: m.author.id,
  kind,
  author: m.author.global_name || m.author.username || "",
  posted_at: m.timestamp,
  // ヌル文字（見えない文字）が混ざっていると置き場が受け取れないので、取り除く
  body: datesOnly ? "" : m.content.replace(/\u0000/g, "")
});

async function put(rows) {
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const r = await sb("discord_posts?on_conflict=message_id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(chunk)
    });
    if (!r.ok) throw new Error(`入れられませんでした: ${r.status} ${await r.text()}`);
  }
}

// いま入っている中で、いちばん古いもののid
async function oldest(kind) {
  const r = await sb(`discord_posts?kind=eq.${kind}&select=message_id&order=message_id.asc&limit=1`);
  if (!r.ok) return null;
  const rows = await r.json();
  return rows[0] ? rows[0].message_id : null;
}

async function run(room) {
  const have = await already(room.kind);
  const digging = !have || MORE;                       // さかのぼる回かどうか
  const limit = digging ? BACKFILL_MAX : RECENT;
  const floor = digging ? new Date(room.from || BACKFILL_FROM).getTime() : null;

  const rows = [];
  let before = (MORE && have) ? await oldest(room.kind) : null;
  while (rows.length < limit) {
    const batch = await page(room.id, before);
    if (!batch.length) break;
    for (const m of batch) if (keep(m, room)) rows.push(row(m, room));
    before = batch[batch.length - 1].id;
    if (floor && new Date(batch[batch.length - 1].timestamp).getTime() < floor) break;
    if (batch.length < 100) break;
  }
  await put(rows);
  const how = !have ? "初回なのでさかのぼり" : (MORE ? "古い分をさかのぼり" : "新しい分を取り直し");
  console.log(`${room.label}：${rows.length}件（${how}／すでに ${have}件）`);
}

let bad = 0;
// どのbotで読んでいるか（部屋が読めない時の手がかり）
try {
  const me = await (await dc("/users/@me")).json();
  const gs = await (await dc("/users/@me/guilds")).json();
  console.log(`読み取り役：${me.username}（${me.id}）／入っているサーバー：` +
    (Array.isArray(gs) ? gs.map(g => g.name).join("・") : "読めませんでした"));
} catch { /* 分からなくても取り込みは続ける */ }

for (const room of ROOMS) {
  try { await run(room); }
  catch (e) { bad++; console.error(`${room.label}：${e.message}`); }
}
process.exit(bad && bad === ROOMS.length ? 1 : 0);
