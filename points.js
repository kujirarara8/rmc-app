// ポイント（見るだけ。買うのは2月のお店オープンから）
// 3つの時期がある。
//   お試し前（〜12/21）  … 数字は出さず「1月1日から」とだけ出す
//   お試し中（12/22〜31）… 12/22からの分を出す。1月1日に0から数えなおす。ためた点には入らない
//   本番（1/1〜）        … その月の点。月が変わると0から。ためた点は消えず、服はそこから買う
// 数えるのは置き場の中（my_points_trial / my_points / my_points_all）。アプリは読むだけ。
(function(){
  var TRIAL_FROM = "2026-12-22";  // お試しが始まる日
  var START      = "2027-01";     // 本番。ためた点もここから
  var SHOP       = "2027-02";     // きせかえのお店がオープンする月
  // 点を入れる仕組みができているもの。準備中のものは画面に「準備中」と出し、満点にも入れない
  // （できたら true にするだけで、表示と満点がいっしょに変わる）
  var READY = { geppo:true, nippo:true, tensaku:false, zoom:false, henshin:false };
  var MAX   = { geppo:250, nippo:200, tensaku:null, zoom:null, henshin:100 };  // null は回数しだい
  var ALLREADY = READY.tensaku && READY.zoom && READY.henshin;
  var FULL  = ALLREADY ? 840      // 1ヶ月ぜんぶやったときの点
            : Object.keys(READY).reduce(function(s,k){ return s+(READY[k] ? (MAX[k]||0) : 0); },0);
  var LABEL = { nippo:"日報を出した", geppo:"月報を出した", tensaku:"添削に出した",
                zoom:"Zoomに出た", henshin:"クラスメイトへの返信" };
  var SHORT = { nippo:"日報", geppo:"月報", tensaku:"添削", zoom:"Zoom", henshin:"返信" };
  var UNIT  = { nippo:"日", geppo:"回", tensaku:"回", zoom:"回", henshin:"件" };
  var ORDER = ["geppo","nippo","tensaku","zoom","henshin"];

  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function ymd(d){ d=d||new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function ym(d){ return ymd(d).slice(0,7); }
  function monthLabel(k){ var p=String(k).split("-"); return (+p[1])+"月"; }
  function sum(rows){ return (rows||[]).reduce(function(s,r){ return s+(r.pt|0); },0); }

  // いまはどの時期か
  function phase(){
    if(ym() >= START) return "live";
    if(ymd() >= TRIAL_FROM) return "trial";
    return "before";
  }
  function shopOpen(){ return ym() >= SHOP; }

  // 「月報・日報18日・添削2回」のような一言
  function line(rows){
    var by={}; (rows||[]).forEach(function(r){ by[r.kind]=r; });
    var out=[];
    ORDER.forEach(function(k){
      var r=by[k]; if(!r || !(r.n|0)) return;
      out.push(k==="geppo" ? "月報" : (SHORT[k] + (r.n|0) + UNIT[k]));
    });
    return out.length ? out.join("・") : null;
  }

  // 置き場から読む（お試し中は my_points_trial、本番は my_points）
  function fetchRows(){
    var DB=window.RMCDB;
    if(!DB || !DB.points) return Promise.resolve([null,null]);
    var p = phase();
    if(p==="before") return Promise.resolve([null,null]);
    return Promise.all([ p==="trial" ? DB.points.trial() : DB.points.mine(),
                         p==="trial" ? Promise.resolve(0) : DB.points.total() ]);
  }

  // 点が出せない理由
  function why(){
    var DB=window.RMCDB;
    if(DB && DB.needLogin()) return { t:"ログインすると点が見られます", login:true,
      s: phase()==="trial" ? "いまはお試し中です。日報・月報は、ログインする前に出した分も数えています"
                           : "日報・月報は、ログインする前に出した分も数えています" };
    if(DB && !DB.settled) return { t:"読み込んでいます" };
    return { t:"ポイントを読み込めませんでした", s:"通信を確かめて、もう一度ひらいてください" };
  }

  // ホームに出す1かたまり（日報のつづきと同じ形にして、2枚並んでも浮かないようにする）
  function card(){
    var c = el("div","card ptcard");
    var h = el("div","chead"); h.appendChild(el("span",null,"ポイント"));
    var a = el("a","when","くわしく ›"); a.href="#points";
    a.addEventListener("click",function(e){ e.preventDefault(); if(window.RMCGo) RMCGo("points"); });
    h.appendChild(a); c.appendChild(h);

    var box = el("div","streak"); c.appendChild(box);
    var foot = el("p","pt-line"); c.appendChild(foot);

    function waiting(){
      box.textContent="";
      var n=el("div","snum"); n.appendChild(el("b",null,"1/1")); n.appendChild(el("small",null,"から"));
      var t=el("div","stx");
      t.appendChild(el("p","sl","ポイントは1月1日から"));
      t.appendChild(el("p","note-s",(ALLREADY?"日報・月報・添削・Zoom・クラスメイトへの返信でたまります":"日報・月報でたまります。添削・Zoom・返信は準備中です")));
      t.appendChild(el("p","note-s","ためた点で、きせかえの服が買えます（お店は2月オープン）"));
      box.appendChild(n); box.appendChild(t);
    }
    function draw(rows,total){
      box.textContent="";
      var trial = phase()==="trial", pt=sum(rows);
      var n=el("div","snum"); n.appendChild(el("b",null,String(pt))); n.appendChild(el("small",null,"点"));
      var t=el("div","stx");
      t.appendChild(el("p","sl", trial ? "お試し中のポイント" : "今月のポイント"));
      var one=line(rows);
      t.appendChild(el("p","note-s", one ? one
        : (trial ? "12/22からの分を数えています" : "今月はまだ点が入っていません")));
      t.appendChild(el("p","note-s", trial
        ? "1月1日に0から数えなおします。お試しの点では服は買えません"
        : (total==null ? "満点は"+FULL+"点です" : "ためた点 "+total+"点　満点は"+FULL+"点です")));
      box.appendChild(n); box.appendChild(t);
    }

    // 点が読めない時：ログインしていない／つながらない／読み込み中 を分けて出す
    function locked(){
      var w=why();
      box.textContent="";
      var n=el("div","snum"); n.appendChild(el("b",null,"–")); n.appendChild(el("small",null,"点"));
      var t=el("div","stx");
      t.appendChild(el("p","sl",w.t));
      if(w.s) t.appendChild(el("p","note-s",w.s));
      if(w.login) t.appendChild(RMCDB.loginButton());
      box.appendChild(n); box.appendChild(t);
    }
    function fill(){
      if(phase()==="before"){ waiting(); return; }
      fetchRows().then(function(r){
        if(r[0]==null){ locked(); return; }
        draw(r[0], r[1]);
      }, locked);
    }
    fill();
    if(window.RMCDB){ RMCDB.on("auth",fill); RMCDB.on("points",fill); }

    // クラス対抗は2月から（1月はクラスの点を動かさない）
    foot.appendChild(el("span",null, shopOpen() ? "クラス対抗" : "クラス対抗は2月から"));
    var g=el("a","pt-go","作戦会議 1/21 ›"); g.href="#schedule";
    g.addEventListener("click",function(e){ e.preventDefault(); if(window.RMCGo) RMCGo("schedule"); });
    foot.appendChild(g);
    return c;
  }

  // 「くわしく」の画面：何で何点入ったかと、たまっている点
  function renderDetail(root){
    if(!root) return;
    root.textContent="";
    root.appendChild(el("p","note","何で点が付いたかと、たまっている点"));

    var head = el("div","next");
    var hn = el("div","nhead");
    var hd = el("div","nd");
    hn.appendChild(hd);
    var hb = el("div","nb");
    hn.appendChild(hb); head.appendChild(hn); root.appendChild(head);

    var list = el("ul","plain ptlist"); root.appendChild(list);
    var note = el("p","note"); root.appendChild(note);

    function headLine(small,big,lab,tt,dt){
      hd.textContent=""; hd.appendChild(el("small",null,small)); hd.appendChild(el("b",null,big));
      hb.textContent="";
      hb.appendChild(el("p","lab",lab));
      hb.appendChild(el("p","tt",tt));
      hb.appendChild(el("p","dt",dt));
    }
    function row(name,n,unit,pt,off){
      var li=el("li", off?"off":null);
      li.appendChild(el("span","pn", name + (n ? "　"+n+unit : "")));
      li.appendChild(el("span","pp", pt==null ? "準備中" : pt + " 点"));
      return li;
    }

    function waiting(){
      headLine("1月","1","ポイント","1月1日から数えはじめます","12月までの日報・月報は点にしません");
      rules();
    }
    // 何をすると何点か（自分の点が出せない時に見せる）
    function rules(){
      list.textContent="";
      ORDER.forEach(function(k){
        var pt = k==="geppo" ? "250" : k==="nippo" ? "10" : k==="tensaku" ? "50" : k==="zoom" ? "20" : "10";
        var ex = k==="nippo" ? "（1日ごと・200点まで）" : k==="henshin" ? "（1件ごと・100点まで）"
               : k==="geppo" ? "（25日〜翌月5日に1回でも出せば）" : "（1日1回まで・QRで押す）";
        list.appendChild(READY[k] ? row(LABEL[k]+ex, 0, "", pt) : row(LABEL[k], 0, "", null, true));
      });
      note.textContent = "1ヶ月ぜんぶやると"+FULL+"点です。ためた点で、きせかえの服が買えます（お店は2月オープン）。";
    }

    function draw(rows,total){
      var trial = phase()==="trial";
      var by={}; (rows||[]).forEach(function(r){ by[r.kind]=r; });
      var pt=sum(rows);
      headLine(trial ? "お試し" : monthLabel(ym()), String(pt),
        trial ? "お試し中のポイント" : "今月のポイント",
        pt+" 点",
        trial ? "12/22から12/31までの分です。1月1日に0から数えなおします"
              : "満点は"+FULL+"点　月が変わると0から数えなおします");
      list.textContent="";
      ORDER.forEach(function(k){
        var r=by[k], n=r?(r.n|0):0, p=r?(r.pt|0):0;
        list.appendChild(READY[k] || n ? row(LABEL[k], n, UNIT[k], p, !n) : row(LABEL[k], 0, "", null, true));
      });
      note.textContent = trial
        ? "これは1月の本番前のお試しです。この点は「ためた点」には入らないので、服は買えません。1ヶ月ぜんぶやると"+FULL+"点になります。"
        : (total==null ? "" : "ためた点は "+total+"点。これは月が変わっても消えません。")
          + "きせかえの服はためた点で買えます（お店は2月オープン）。";
    }

    function locked(){
      var w=why();
      headLine("ポイント","–",phase()==="trial" ? "お試し中のポイント" : "今月のポイント",w.t,w.s||"");
      if(w.login) hb.appendChild(RMCDB.loginButton());
      rules();
    }

    if(phase()==="before"){ waiting(); return; }
    function fill(){
      fetchRows().then(function(r){
        if(r[0]==null){ locked(); return; }
        draw(r[0], r[1]);
      }, locked);
    }
    fill();
    // 直接この画面を開いた時は、ログインの確認が終わってからもう一度出す
    if(window.RMCDB && !RMCDB.settled && RMCDB.ready) RMCDB.ready.then(fill);
  }

  window.RMCPoints = { card: card, renderDetail: renderDetail, phase: phase, full: FULL };
})();
