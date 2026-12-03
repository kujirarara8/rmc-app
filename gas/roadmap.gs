/**
 * RMCアプリ「90日ロードマップ」の保存先（Googleスプレッドシート＋Apps Script）
 * このファイルは、スプレッドシートの「拡張機能 → Apps Script」に貼りつけて使う。
 * 受講生の答えはスプレッドシートにだけ溜まり、GitHubには入らない。
 *
 * 本人確認：アプリはDiscordのログインで受け取った合言葉（アクセストークン）を送る。
 * ここでDiscordに問い合わせて、本人のIDと、RMCサーバーのメンバーかを確かめてから読み書きする。
 */
var GUILD = "1400630282964701254";
var SHEET = "記録";
var WEEKS = 13;
var REVIEW_WEEK = {30: 4, 60: 9, 90: 13};

var HEAD = ["DiscordユーザーID","表示名","答えた日","ロードマップ",
  "Q1 直近3ヶ月の平均月商","Q2 期間を決めた販売会","Q3 いちばん困っていること","Q4 商品を作っている人",
  "Q5 最終的になりたい姿","Q6 最終的に目指す月の売上（万円）","Q6 この90日で目指す月の売上（万円）",
  "2週目 なりたい姿（書き直し）","2週目 最終的に目指す月の売上（万円）","2週目 この90日で目指す月の売上（万円）","2週目 書き直した日",
  "1週目 投稿した"];
for (var n = 3; n <= WEEKS; n++) { HEAD.push(n + "週目 記録"); HEAD.push(n + "週目 記録した日"); }
[30, 60, 90].forEach(function (d) { HEAD.push(d + "日目 振り返り"); HEAD.push(d + "日目 答えた日"); });
HEAD.push("最終更新");
// あとから足した列（既存の列の位置を変えないよう、いちばん右に足す）
HEAD.push("90日目 いまの月商（万円）"); HEAD.push("90日目 ひとこと");
function col(name) { var i = HEAD.indexOf(name); if (i < 0) throw new Error("no column " + name); return i; }

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold");
    sh.setFrozenRows(1); sh.setFrozenColumns(2);
    sh.getRange("A:A").setNumberFormat("@");
  } else if (sh.getLastColumn() < HEAD.length) { // 足した列の見出しを入れる
    if (sh.getMaxColumns() < HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEAD.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold");
  }
  return sh;
}
function today_() { return Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd"); }
function weekOf_(answered) {
  if (!answered) return 0;
  var a = new Date(answered + "T00:00:00+09:00").getTime(), t = new Date(today_() + "T00:00:00+09:00").getTime();
  return Math.min(WEEKS, Math.floor((t - a) / 86400000 / 7) + 1);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Discordに本人確認（同じ合言葉は1時間覚えておく）
function who_(token) {
  if (!token || typeof token !== "string" || token.length > 200) throw new Error("login");
  var key = "t" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  var cache = CacheService.getScriptCache(), hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var r = UrlFetchApp.fetch("https://discord.com/api/v10/users/@me/guilds/" + GUILD + "/member",
    {headers: {Authorization: "Bearer " + token}, muteHttpExceptions: true});
  if (r.getResponseCode() !== 200) throw new Error("login");
  var m = JSON.parse(r.getContentText()), u = m.user || {};
  var me = {id: String(u.id), name: m.nick || u.global_name || u.username || ""};
  cache.put(key, JSON.stringify(me), 3600);
  return me;
}

function findRow_(sh, id) {
  if (sh.getLastRow() < 2) return 0;
  var f = sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  return f ? f.getRow() : 0;
}
function readRow_(sh, row) {
  var v = sh.getRange(row, 1, 1, HEAD.length).getDisplayValues()[0], o = {};
  HEAD.forEach(function (h, i) { o[h] = v[i]; });
  return o;
}
// アプリに返す形
function view_(o) {
  if (!o) return null;
  var weeks = {};
  for (var n = 3; n <= WEEKS; n++) if (o[n + "週目 記録"]) weeks[n] = {text: o[n + "週目 記録"], at: o[n + "週目 記録した日"]};
  var reviews = {};
  [30, 60, 90].forEach(function (d) { if (o[d + "日目 振り返り"]) reviews[d] = {value: o[d + "日目 振り返り"], at: o[d + "日目 答えた日"]}; });
  if (reviews[90]) { reviews[90].sales = o["90日目 いまの月商（万円）"] || ""; reviews[90].note = o["90日目 ひとこと"] || ""; }
  return {
    answeredAt: o["答えた日"], road: o["ロードマップ"], week: weekOf_(o["答えた日"]),
    answers: {q1: o["Q1 直近3ヶ月の平均月商"], q2: o["Q2 期間を決めた販売会"], q3: o["Q3 いちばん困っていること"], q4: o["Q4 商品を作っている人"],
      q5: o["Q5 最終的になりたい姿"], q6a: o["Q6 最終的に目指す月の売上（万円）"], q6b: o["Q6 この90日で目指す月の売上（万円）"]},
    goal2: o["2週目 書き直した日"] ? {vision: o["2週目 なりたい姿（書き直し）"], final: o["2週目 最終的に目指す月の売上（万円）"], ninety: o["2週目 この90日で目指す月の売上（万円）"], at: o["2週目 書き直した日"]} : null,
    posted: o["1週目 投稿した"] === "投稿した",
    weeks: weeks, reviews: reviews
  };
}
function str_(s, max) { s = (s == null ? "" : String(s)).trim(); if (s.length > max) s = s.slice(0, max); return s.replace(/^[=+\-@]/, "'$&"); }
function num_(s) { s = String(s == null ? "" : s).replace(/[^\d.]/g, ""); return s ? String(Number(s)) : ""; }

var ROADS = {"0〜5万円": "0-10", "5〜10万円": "0-10", "10〜20万円": "10-20", "20〜30万円": "20-30", "30〜50万円": "30-50", "50万円以上": "50+"};
var OPT = {
  q2: ["まだない", "1〜2回", "3回以上"],
  q3: ["何を作ればいいか", "価格の決め方", "インスタの見せ方", "お客様が集まらない", "作る量が追いつかない"],
  q4: ["自分ひとり", "家族や外注に一部頼んでいる", "スタッフがいる"]
};

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (_) { return out_({ok: false, error: "bad"}); }
  var me;
  try { me = who_(req.token); } catch (_) { return out_({ok: false, error: "login"}); }
  var sh = sheet_(), row = findRow_(sh, me.id);
  if (req.action === "get") return out_({ok: true, me: me, data: row ? view_(readRow_(sh, row)) : null});

  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    row = findRow_(sh, me.id);
    var now = "'" + today_(); // 先頭の ' で、日付に変換されず文字のまま入る
    if (req.action === "start") {
      if (row) return out_({ok: true, me: me, data: view_(readRow_(sh, row))}); // 2回目は上書きしない
      var a = req.answers || {};
      if (!ROADS[a.q1] || OPT.q2.indexOf(a.q2) < 0 || OPT.q3.indexOf(a.q3) < 0 || OPT.q4.indexOf(a.q4) < 0 || !str_(a.q5, 1) || !num_(a.q6a) || !num_(a.q6b))
        return out_({ok: false, error: "answers"});
      var v = HEAD.map(function () { return ""; });
      v[col("DiscordユーザーID")] = me.id; v[col("表示名")] = str_(me.name, 100); v[col("答えた日")] = now; v[col("ロードマップ")] = ROADS[a.q1];
      v[col("Q1 直近3ヶ月の平均月商")] = a.q1; v[col("Q2 期間を決めた販売会")] = a.q2; v[col("Q3 いちばん困っていること")] = a.q3; v[col("Q4 商品を作っている人")] = a.q4;
      v[col("Q5 最終的になりたい姿")] = str_(a.q5, 2000); v[col("Q6 最終的に目指す月の売上（万円）")] = num_(a.q6a); v[col("Q6 この90日で目指す月の売上（万円）")] = num_(a.q6b);
      v[col("最終更新")] = new Date();
      sh.appendRow(v);
      return out_({ok: true, me: me, data: view_(readRow_(sh, sh.getLastRow()))});
    }
    if (!row) return out_({ok: false, error: "noanswer"});
    var o = readRow_(sh, row), wk = weekOf_(o["答えた日"]);
    function set(name, val) { sh.getRange(row, col(name) + 1).setValue(val); }
    if (req.action === "posted") {
      set("1週目 投稿した", req.value ? "投稿した" : "");
    } else if (req.action === "goal") {
      if (wk < 2) return out_({ok: false, error: "early"});
      var g = req.goal || {};
      if (!str_(g.vision, 1) && !num_(g.final) && !num_(g.ninety)) return out_({ok: false, error: "empty"});
      set("2週目 なりたい姿（書き直し）", str_(g.vision, 2000)); set("2週目 最終的に目指す月の売上（万円）", num_(g.final));
      set("2週目 この90日で目指す月の売上（万円）", num_(g.ninety)); set("2週目 書き直した日", now);
    } else if (req.action === "week") {
      var n = Number(req.n);
      if (!(n >= 3 && n <= WEEKS && n <= wk)) return out_({ok: false, error: "early"});
      var t = str_(req.text, 4000); if (!t) return out_({ok: false, error: "empty"});
      set(n + "週目 記録", t); set(n + "週目 記録した日", now);
    } else if (req.action === "review") {
      var d = Number(req.day);
      if (!REVIEW_WEEK[d] || wk < REVIEW_WEEK[d]) return out_({ok: false, error: "early"});
      if (req.value !== "できた" && req.value !== "まだ") return out_({ok: false, error: "bad"});
      set(d + "日目 振り返り", req.value); set(d + "日目 答えた日", now);
      if (d === 90) { set("90日目 いまの月商（万円）", num_(req.sales)); set("90日目 ひとこと", str_(req.note, 2000)); }
    } else return out_({ok: false, error: "bad"});
    set("表示名", str_(me.name, 100)); set("最終更新", new Date());
    return out_({ok: true, me: me, data: view_(readRow_(sh, row))});
  } finally { lock.releaseLock(); }
}

// 動いているかの確認用（ブラウザで開くと ok と出る）
function doGet() { return out_({ok: true, service: "rmc-roadmap"}); }
