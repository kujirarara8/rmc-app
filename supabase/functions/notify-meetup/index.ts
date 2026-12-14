// 募集が出たら、Discordの朝and夜活部屋に1行流す。
// 置き場：Supabase → Edge Functions → notify-meetup
// 必要な設定：Edge Functions の Secrets に DISCORD_WEBHOOK_URL
// デプロイ： npx supabase functions deploy notify-meetup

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
  if (req.method !== "POST") return new Response("ok");
  const hook = Deno.env.get("DISCORD_WEBHOOK_URL");
  if (!hook) return new Response(JSON.stringify({ skipped: "no webhook" }), { status: 200 });

  let m: Record<string, unknown>;
  try {
    const body = await req.json();
    m = body.meetup || {};
  } catch {
    return new Response(JSON.stringify({ error: "bad body" }), { status: 400 });
  }
  if (!m.starts_at) return new Response(JSON.stringify({ error: "no starts_at" }), { status: 400 });

  const name = String(m.name || "RMC生");
  const place = String(m.place || "メタ空間");
  const note = String(m.note || "").slice(0, 120);
  const text =
    `🙋 **${name}さんが作業の仲間を募集中**\n` +
    `${when(String(m.starts_at), Number(m.minutes) || 60)}　/　${place}\n` +
    (note ? `「${note}」\n` : "") +
    `アプリの「メタ空間」から「行く」を押せます → https://kujirarara8.github.io/rmc-app/#meta`;

  await fetch(hook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: text, allowed_mentions: { parse: [] } }),
  });

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
});
