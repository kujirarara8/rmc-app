/**
 * RMCアプリ「ロードマップシート」の保存先（Googleスプレッドシート＋Apps Script）
 * スプレッドシートの「拡張機能 → Apps Script」に貼りつけて、ウェブアプリとしてデプロイして使う。
 * 受講生が書いた内容はスプレッドシートの「シート」タブに1人1行で溜まり、GitHubには入らない。
 *
 * 本人確認：アプリはDiscordのログインで受け取った合言葉（アクセストークン）を送る。
 * ここでDiscordに問い合わせて、本人のIDと、RMCサーバーのメンバーかを確かめてから読み書きする。
 */
var GUILD = "1400630282964701254";
var SHEET = "シート";
var STATUS = ["未着手", "進行中", "完了", "相談したい"];

// [アプリでの項目id, スプレッドシートの見出し]（アプリの roadmap-data.js と合わせる）
var FIELDS = [["w1_life", "ワーク1 1-1. 暮らしの目標（ハンドメイドで、どんな毎日を送りたい？）"], ["w1_biz", "ワーク1 1-2. それを叶えるための、ハンドメイドの目標"], ["w1_link", "ワーク1 1-3. 2つはどうつながっている？"], ["w1_all", "ワーク1 2-1. 困っていることを思いつくだけ書く（1行に1つ）"], ["w1_big", "ワーク1 2-2a. 大きな困りごと（誰に・何を売るか など）"], ["w1_mid", "ワーク1 2-2b. 中くらいの困りごと（売上・価格・時間 など）"], ["w1_small", "ワーク1 2-2c. 毎日の困りごと（投稿・撮影・発送 など）"], ["w1_model", "ワーク1 3-1. 何で売上を作るか（売り方を決める）"], ["w1_top3", "ワーク1 3-2. いちばん大事な困りごと3つ"], ["w1_tsubo", "ワーク1 3-3. 売上が伸びる「ツボ」はどこ？"], ["w1_pin", "ワーク1 3-4. いちばん大事な1つ"], ["w1_check", "ワーク1 3-5. その1つで、3つの困りごとが本当に動く？"], ["w1_todo", "ワーク1 3-6. やることを「何を・いつまでに・どれだけ」まで書く"], ["w2_ig", "ワーク2 インスタのURL"], ["w2_make", "ワーク2 作っているもの"], ["w2_time", "ワーク2 1週間に作業できる時間"], ["w2_weak", "ワーク2 苦手なこと・しんどいこと"], ["w2_good", "ワーク2 得意なこと・人にほめられること"], ["w2_now", "ワーク2 いまの月商／フォロワー数"], ["w2_where", "ワーク2 どこで売れているか"], ["w2_worry", "ワーク2 いまの正直な悩み・わからないこと"], ["w2_why", "ワーク2 なぜそうなっていると思う？"], ["w2_m12", "ワーク2 月商：1年後"], ["w2_m6", "ワーク2 月商：半年後"], ["w2_m3", "ワーク2 月商：3ヶ月後"], ["w2_s12", "ワーク2 どんな自分になっていたい？：1年後"], ["w2_s6", "ワーク2 どんな自分になっていたい？：半年後"], ["w2_s3", "ワーク2 どんな自分になっていたい？：3ヶ月後"], ["w2_gap", "ワーク2 いまと、なりたい状態の差（足りないこと）"], ["w3_purpose", "ワーク3 目的（最終的になりたい姿）"], ["w3_goal", "ワーク3 目標（目的に近づいたとわかる数字）"], ["w3_plan", "ワーク3 作戦（目標までの大きな道すじ）"], ["w3_kpi", "ワーク3 作戦の数字（作戦を分けた、それぞれの数字）"], ["w3_action", "ワーク3 やること（数字を出すための具体的な行動）"], ["w3_order", "ワーク3 順番（どれからやるか）"], ["w3_env", "ワーク3 作業の環境（続けるための自分ルール）"]];

var HEAD = ["DiscordユーザーID", "表示名", "書き始めた日", "最終更新"]
  .concat(FIELDS.map(function (f) { return f[1]; }))
  .concat(["ワーク4 ロードマップ（読む用）", "ワーク4 タスクの数", "ワーク4 完了したタスク", "ワーク4 データ（アプリ用・さわらない）"]);
function col(name) { var i = HEAD.indexOf(name); if (i < 0) throw new Error("no column " + name); return i; }
var IDS = {}; FIELDS.forEach(function (f) { IDS[f[0]] = f[1]; });

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET, 0);
  if (sh.getLastRow() === 0) {
    if (sh.getMaxColumns() < HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEAD.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold").setWrap(true).setVerticalAlignment("top");
    sh.setFrozenRows(1); sh.setFrozenColumns(2);
    sh.getRange("A:A").setNumberFormat("@");
    sh.setColumnWidths(5, HEAD.length - 4, 220);
  }
  return sh;
}
function today_() { return Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd"); }
function now_() { return Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy-MM-dd HH:mm"); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function str_(s, max) { s = (s == null ? "" : String(s)).trim(); if (s.length > max) s = s.slice(0, max); return s; }
function cell_(s) { s = String(s); return s ? "'" + s : ""; } // 先頭の ' で、日付・数字・計算式に変換されず文字のまま入る
function date_(s) { s = str_(s, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; }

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
function view_(sh, row) {
  if (!row) return null;
  var v = sh.getRange(row, 1, 1, HEAD.length).getValues()[0], fields = {}, tasks = null;
  FIELDS.forEach(function (f) { var x = v[col(f[1])]; if (x !== "" && x != null) fields[f[0]] = String(x); });
  try { tasks = JSON.parse(v[col("ワーク4 データ（アプリ用・さわらない）")] || "null"); } catch (_) { tasks = null; }
  return {startedAt: String(v[col("書き始めた日")]), updatedAt: String(v[col("最終更新")]), fields: fields, tasks: tasks};
}
function cleanTasks_(list) {
  if (!Array.isArray(list)) return null;
  return list.slice(0, 120).map(function (k) {
    k = k || {};
    return {proj: !!k.proj, t: str_(k.t, 200), s: STATUS.indexOf(k.s) >= 0 ? k.s : "未着手", p: ["A", "B", "C"].indexOf(k.p) >= 0 ? k.p : "",
      a: date_(k.a), d: date_(k.d), l: str_(k.l, 100), m: str_(k.m, 1000)};
  });
}
function md_(s) { return s ? (+s.slice(5, 7)) + "/" + (+s.slice(8, 10)) : ""; }
function readable_(tasks) {
  return tasks.map(function (k) {
    var head = (k.proj ? "■ " : "　・") + (k.t || "（名前なし）") + "【" + k.s + (k.p ? "・" + k.p : "") + "】";
    var more = [];
    if (k.a) more.push("始めた " + md_(k.a)); if (k.d) more.push("やった " + md_(k.d));
    if (k.l) more.push("授業：" + k.l); if (k.m) more.push("メモ：" + k.m.replace(/\n/g, " "));
    return head + (more.length ? "　" + more.join("／") : "");
  }).join("\n");
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (_) { return out_({ok: false, error: "bad"}); }
  var me;
  try { me = who_(req.token); } catch (_) { return out_({ok: false, error: "login"}); }
  var sh = sheet_(), row = findRow_(sh, me.id);
  if (req.action === "get") return out_({ok: true, sheet: 1, me: me, data: view_(sh, row)});
  if (req.action !== "save") return out_({ok: false, error: "bad"});

  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    row = findRow_(sh, me.id);
    if (!row) {
      var v = HEAD.map(function () { return ""; });
      v[col("DiscordユーザーID")] = me.id; v[col("書き始めた日")] = "'" + today_();
      sh.appendRow(v); row = sh.getLastRow();
    }
    function set(name, val) { sh.getRange(row, col(name) + 1).setValue(val); }
    var f = req.fields || {};
    Object.keys(f).forEach(function (id) { if (IDS[id]) set(IDS[id], cell_(str_(f[id], 3000))); });
    var t = cleanTasks_(req.tasks);
    if (t) {
      set("ワーク4 データ（アプリ用・さわらない）", JSON.stringify(t));
      set("ワーク4 ロードマップ（読む用）", cell_(readable_(t)));
      set("ワーク4 タスクの数", t.filter(function (k) { return !k.proj; }).length);
      set("ワーク4 完了したタスク", t.filter(function (k) { return !k.proj && k.s === "完了"; }).length);
    }
    set("表示名", cell_(str_(me.name, 100))); set("最終更新", "'" + now_());
    return out_({ok: true, me: me, data: view_(sh, row)});
  } finally { lock.releaseLock(); }
}

// 動いているかの確認用（ブラウザで開くと ok と出る）
function doGet() { return out_({ok: true, service: "rmc-roadmap-sheet"}); }
