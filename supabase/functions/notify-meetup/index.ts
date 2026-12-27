// 募集が出たら、Discordに1行流す。RMC＝朝and夜活部屋／ブライトアップ＝雑談部屋（2026-12-27 はなさん）。
// 送り先は side で分かれる。ブライトアップの分がRMCの部屋に流れることはない（送り先が未設定なら何も送らない）。
// 置き場：Supabase → Edge Functions → notify-meetup
// 必要な設定：Edge Functions の Secrets に DISCORD_WEBHOOK_URL と DISCORD_WEBHOOK_URL_BU
// デプロイ： npx supabase functions deploy notify-meetup

// アプリ（別のドメイン）のブラウザから呼ぶので、この許可を返さないと届かない
const CORS = {
  "Access-Control-Allow-Origin": "https://kujirarara8.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const DOW = ["日", "月", "火", "水", "木", "金", "土"];

function when(iso: string, minutes: number): string {
  // 日本時間に直して「12/15（月）22:00〜23:00」にする
  const s = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const e = new Date(s.getTime() + (minutes || 60) * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${s.getUTCMonth() + 1}/${s.getUTCDate()}（${DOW[s.getUTCDay()]}）` +
    ` ${p(s.getUTCHours())}:${p(s.getUTCMinutes())}〜${p(e.getUTCHours())}:${p(e.getUTCMinutes())}`;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("ok", { headers: CORS });

  let m: Record<string, unknown>;
  let bu = false;
  try {
    const body = await req.json();
    m = body.meetup || {};
    bu = body.side === "bu";
  } catch {
    return reply({ error: "bad body" }, 400);
  }
  if (!m.starts_at) return reply({ error: "no starts_at" }, 400);

  const hook = Deno.env.get(bu ? "DISCORD_WEBHOOK_URL_BU" : "DISCORD_WEBHOOK_URL");
  if (!hook) return reply({ skipped: "no webhook", side: bu ? "bu" : "rmc" });

  const name = String(m.name || (bu ? "ブライトアップ生" : "RMC生"));
  const place = String(m.place || "メタ空間");
  const note = String(m.note || "").slice(0, 120);
  const text =
    `🙋 **${name}さんが作業の仲間を募集中**\n` +
    `${when(String(m.starts_at), Number(m.minutes) || 60)}　/　${place}\n` +
    (note ? `「${note}」\n` : "") +
    `ホーム画面のアプリを開くと、いちばん上に出ています\n` +
    `アイコンがない方はこちら → https://kujirarara8.github.io/rmc-app/${bu ? "#bu-meet" : "#meet"}`;

  const res = await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }),
  });

  return reply({ ok: res.ok }, res.ok ? 200 : 502);
});
