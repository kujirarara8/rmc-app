// RMCとブライトアップの切り替え、ブライトアップ側の画面の出し入れ。
(function(){
  var M = window.BUModule, B = window.BU;
  var MODE="rmc.mode";
  var TABS=["home","curriculum","meeting","schedule","chat"];
  var SUBS=["nippo","sheet","lessons","mylog","numbers","grad","meta","points"];
  var TITLES={ home:"", curriculum:"4ヶ月の地図", meeting:"個別面談", schedule:"スケジュール", chat:"チャット",
               nippo:"日報を書く", sheet:"面談前シートを作る", lessons:"授業をさがす", mylog:"わたしの記録",
               numbers:"わたしの数字", grad:"修了", meta:"メタ空間", points:"ポイント" };
  var cur="home", from="home";

  function $(id){ return document.getElementById(id); }
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }

  function mode(){ try{ return localStorage.getItem(MODE)||"rmc"; }catch(_){ return "rmc"; } }
  function setMode(m){ try{ localStorage.setItem(MODE,m); }catch(_){} }

  // 上の切り替えは、両方の合言葉を入れた人にだけ出す（料金が別なので、入っている側だけ見せる）
  var G=function(){ return window.RMCGate; };
  function bothOpen(){ return G() ? G().bothOpen() : true; }
  function onlyBU(){ return G() ? (G().buOpen() && !G().rmcOpen()) : false; }

  function paintSwitch(){
    document.querySelectorAll("#modeswitch button").forEach(function(b){
      b.classList.toggle("on", b.dataset.mode===mode());
    });
    var sw=$("modeswitch");
    if(sw){ sw.hidden = !bothOpen(); sw.style.display = bothOpen() ? "" : "none"; }
    var lock=$("bu-lockmark");
    if(lock) lock.hidden = M.isOpen();
  }

  // ヘッダーの名前。ブライトアップだけの人もいるので、いる場所の名前を出す
  function paintBrand(m){
    var b=document.querySelector(".brand");
    if(b) b.textContent = (m==="bu") ? "Bright Up" : "RMC";
    document.title = (m==="bu") ? "ブライトアップ" : "RMC";
  }
  function toRMC(){
    if(G() && !G().rmcOpen()){ toBU(); return; }   // RMCの合言葉を入れていない人には、RMC側を出さない
    setMode("rmc");
    $("bu-main").hidden=true; $("bu-tabs").hidden=true;
    document.querySelector("main").hidden=false;
    document.querySelector("nav.tabs").hidden=false;
    $("hello").hidden=false;
    document.body.classList.remove("bu");
    paintBrand("rmc");
    paintSwitch();
    M.rmcNote();
    window.scrollTo(0,0);
  }
  function toBU(){
    setMode("bu");
    document.querySelector("main").hidden=true;
    document.querySelector("nav.tabs").hidden=true;
    $("hello").hidden=true;
    $("bu-main").hidden=false;
    document.body.classList.add("bu");
    paintBrand("bu");
    paintSwitch();
    if(!M.isOpen()){ $("bu-tabs").hidden=true; showGate(); }
    else { $("bu-tabs").hidden=false; show(cur||"home"); }
    window.scrollTo(0,0);
  }
  function showGate(){
    SUBS.concat(TABS).forEach(function(k){ var e=$("bu-"+k); if(e)e.hidden=true; });
    $("bu-gate").hidden=false;
    $("bu-title").textContent="";
    M.renderGate($("bu-gate"));
  }

  function show(id){
    if(!M.isOpen()){ showGate(); return; }
    $("bu-gate").hidden=true;
    $("bu-tabs").hidden=false;
    TABS.concat(SUBS).forEach(function(k){ var e=$("bu-"+k); if(e)e.hidden=(k!==id); });
    var tabId = TABS.indexOf(id)>=0 ? id : from;
    document.querySelectorAll("#bu-tabs button").forEach(function(b){ b.classList.toggle("on", b.dataset.bugo===tabId); });
    $("bu-title").textContent=TITLES[id]||"";
    if(TABS.indexOf(id)>=0) from=id;
    cur=id;
    var root=$("bu-"+id+"-root")||$("bu-"+id);
    if(id==="home") M.renderHome(root);
    if(id==="curriculum") M.renderCurriculum(root);
    if(id==="meeting") M.renderMeeting(root);
    if(id==="schedule") M.renderSchedule(root);
    if(id==="chat") M.renderChat(root);
    if(id==="numbers") M.renderNumbers(root);
    if(id==="meta") M.renderMeta(root);
    if(id==="grad") M.renderGrad(root);
    if(id==="points") window.BUPoints.render(root);
    if(id==="nippo") window.RMCComposer.renderNippo(root,{bu:true});
    if(id==="sheet") window.RMCComposer.renderGeppo(root,{bu:true});
    if(id==="lessons") window.RMCLibrary.render(root, M.lessons);
    if(id==="mylog") window.RMCMyLog.render(root,{bu:true});
    window.scrollTo(0,0);
  }
  function refresh(){ paintSwitch(); show(cur); }

  // 画面の組み立て
  function build(){
    var head=document.querySelector("header.top");
    var sw=el("div","modeswitch"); sw.id="modeswitch";
    var b1=el("button",null,"RMC"); b1.type="button"; b1.dataset.mode="rmc";
    var b2=el("button",null,"BU"); b2.type="button"; b2.dataset.mode="bu";
    b2.setAttribute("aria-label","ブライトアップ");
    var lk=el("span","lockmark","🔒"); lk.id="bu-lockmark"; b2.appendChild(lk);
    b1.addEventListener("click",toRMC); b2.addEventListener("click",toBU);
    sw.appendChild(b1); sw.appendChild(b2);
    head.insertBefore(sw, head.querySelector(".bell"));

    var main=el("main"); main.id="bu-main"; main.hidden=true;
    main.appendChild((function(){ var t=el("h1","stitle"); t.id="bu-title"; return t; })());
    var gate=el("section","screen"); gate.id="bu-gate"; gate.hidden=true; main.appendChild(gate);
    TABS.forEach(function(k){ var s=el("section","screen"); s.id="bu-"+k; s.hidden=true; main.appendChild(s); });
    SUBS.forEach(function(k){
      var s=el("section","screen"); s.id="bu-"+k; s.hidden=true;
      var back=el("button","back","‹ 戻る"); back.type="button";
      back.addEventListener("click",function(){ show(from); });
      s.appendChild(back);
      var r=el("div"); r.id="bu-"+k+"-root"; s.appendChild(r);
      main.appendChild(s);
    });
    document.body.insertBefore(main, document.querySelector("nav.tabs"));

    var nav=el("nav","tabs"); nav.id="bu-tabs"; nav.hidden=true;
    nav.setAttribute("aria-label","ブライトアップのメニュー");
    [["home","ホーム","M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"],
     ["curriculum","地図","M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2zM9 3v16M15 5v16"],
     ["meeting","面談","M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"],
     ["schedule","予定","M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"],
     ["chat","チャット","M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"]
    ].forEach(function(t){
      var b=document.createElement("button"); b.type="button"; b.dataset.bugo=t[0];
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+t[2]+'"/></svg>';
      b.appendChild(el("span",null,t[1]));
      b.addEventListener("click",function(){ show(t[0]); });
      nav.appendChild(b);
    });
    document.body.appendChild(nav);
  }

  window.BUApp = { show:show, refresh:refresh, toRMC:toRMC, toBU:toBU, paint:paintSwitch };

  build();
  paintSwitch();
  // ログインの確認が終わったら、ホーム・記録・募集の画面を描き直す（ログイン前の表示のまま残さない）
  if(window.RMCDB) RMCDB.on("auth",function(){
    if(mode()!=="bu" || !M.isOpen()) return;
    if(cur==="meta") M.renderMeta($("bu-meta-root"));
    if(cur==="points") window.BUPoints.render($("bu-points-root"));
    if(cur==="home") M.renderHome($("bu-home"));   // 日報のつづきも数え直す
    if(cur==="mylog") window.RMCMyLog.render($("bu-mylog-root"),{bu:true});
  });
  // 「…/#bu」で開くと、最初からブライトアップの画面で始まる（案内文のリンクに使う）
  var wantBU = onlyBU() || ((location.hash==="#bu") || mode()==="bu");
  if(wantBU) toBU(); else M.rmcNote();
})();
