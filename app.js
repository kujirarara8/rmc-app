(function(){
  var D=window.RMC, DOW=["日","月","火","水","木","金","土"];
  function ymd(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  var now=new Date(), today=ymd(now);
  function parse(e){var p=e.date.split("-"),h=e.time?e.time.split(":"):[23,59];return new Date(+p[0],p[1]-1,+p[2],+h[0],+h[1]);}
  function endOf(e){var s=parse(e);if(e.end){var q=e.end.split(":");return new Date(s.getFullYear(),s.getMonth(),s.getDate(),+q[0],+q[1]);}return e.time?new Date(s.getTime()+90*60000):s;}
  function label(date){var p=date.split("-"),d=new Date(+p[0],p[1]-1,+p[2]);return {md:(+p[1])+"/"+(+p[2]),w:DOW[d.getDay()]};}
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function link(cls,text,url){var a=el("a",cls,text);a.href=url;a.target="_blank";a.rel="noopener";return a;}
  function roomUrl(id){return "https://discord.com/channels/"+D.guild+"/"+id;}

  // Zoom：zoomが入っている予定にだけ出す。zoomRolesがあれば、その役割の人だけ
  function zoomFor(e){
    if(!e.zoom) return null;
    if(e.zoomRoles&&e.zoomRoles.length){
      var roles=(window.RMCUser&&window.RMCUser.roles)||[];
      if(!e.zoomRoles.some(function(r){return roles.indexOf(r)>=0;})) return null;
    }
    return e.zoom;
  }
  var events=D.events.slice().sort(function(a,b){return parse(a)-parse(b);});

  // 募集が出ている時だけ、ホームのいちばん上に出す
  var hm=document.getElementById("home"); hm.insertBefore(window.RMCMeetups.banner("rmc"), hm.firstChild);

  // 次の予定
  var nc=document.getElementById("next-card"), next=events.filter(function(e){return endOf(e)>=now;})[0];
  if(next){
    var l=label(next.date), np=next.date.split("-");
    var nh=el("div","nhead"), nd=el("div","nd"); nd.appendChild(el("small",null,(+np[1])+"月")); nd.appendChild(el("b",null,String(+np[2]))); nh.appendChild(nd);
    var nb=el("div","nb"); nb.appendChild(el("p","lab","次の予定"));
    nb.appendChild(el("p","tt",next.title));
    nb.appendChild(el("p","dt",l.w+"曜日"+(next.time?"　"+next.time+(next.end?"〜"+next.end:""):"")+"　担当："+next.who));
    nh.appendChild(nb); nc.appendChild(nh);
    if(next.note) nc.appendChild(el("p","nt",next.note));
    var z=zoomFor(next);
    if(z) nc.appendChild(link("zoom","Zoomで参加する",z));
    else if(next.bands&&next.bands.length){
      var bw=el("div","bandrow"); bw.appendChild(el("span","bl","Zoomは、自分の売上の部屋で"));
      next.bands.forEach(function(k){var b=D.bandRooms[k]; if(b) bw.appendChild(link("band",b.label+"の部屋 ›",roomUrl(b.id)));});
      nc.appendChild(bw);
    } else nc.appendChild(el("span","zoom off","Zoomのリンクは、各部屋の案内で"));
  } else {
    nc.appendChild(el("p","lab","次の予定"));
    nc.appendChild(el("p","tt","いまの予定はすべて終わりました"));
    nc.appendChild(el("p","nt","次の月の予定が決まったら載せます"));
  }

  // 最新のアーカイブ
  function md(date){var p=date.split("-");return (+p[1])+"/"+(+p[2]);}
  function isNew(a){return (now-new Date(a.posted+"T00:00:00"))/86400000<=7;}
  function archiveRow(a){
    var li=el("li"), k=link("",""  ,a.url);
    var th=el("span","thumb");
    var ph=el("span","ph"); var pp=a.date.split("-"); ph.appendChild(el("span",null,(+pp[1])+"/"+(+pp[2]))); ph.appendChild(el("small",null,"RMC")); th.appendChild(ph);
    if(a.yt){var im=document.createElement("img"); im.alt=""; im.loading="lazy"; im.decoding="async"; im.src="https://i.ytimg.com/vi/"+a.yt+"/mqdefault.jpg"; im.addEventListener("error",function(){im.remove();}); th.appendChild(im);}
    th.appendChild(el("span","pl")); k.appendChild(th);
    var box=el("span"); var b=el("b",null,a.title); box.appendChild(b);
    var sm=el("small"); if(isNew(a)) sm.appendChild(el("span","new","新着")); sm.appendChild(document.createTextNode(md(a.date)+" の授業")); box.appendChild(sm);
    k.appendChild(box); li.appendChild(k); return li;
  }
  var ac=document.getElementById("archive-card"), ah=el("div","chead"); ah.appendChild(el("span",null,"最新のアーカイブ"));
  var seeAll=el("a","when","すべて ›"); seeAll.href="#board"; seeAll.addEventListener("click",function(e){e.preventDefault();go("board");}); ah.appendChild(seeAll);
  ac.appendChild(ah);
  var aul=el("ul","rows"); D.archives.slice(0,3).forEach(function(a){aul.appendChild(archiveRow(a));}); ac.appendChild(aul);
  var aall=document.getElementById("archive-all"); D.archives.forEach(function(a){aall.appendChild(archiveRow(a));});
  var more=el("li"); more.appendChild(link("more-link","Discordのアーカイブ部屋を開く ›",roomUrl(D.archivesRoom))); aall.appendChild(more);

  // 作業会・朝夜活のいま
  var wc=document.getElementById("worknow-card"), wh=el("div","chead"); wh.appendChild(el("span",null,"作業会のいま")); wh.appendChild(el("span","when",md(D.workNow.asOf)+"時点")); wc.appendChild(wh);
  var mnow=el("p","meta-l now-line"); mnow.hidden=true; wc.appendChild(mnow); // メタ空間のいまの人数（取れた時だけ出す）
  D.workNow.lines.forEach(function(t){wc.appendChild(el("p","meta-l",t));});
  var wr=el("div","chips"); 
  var w1=link("chip","メタ空間に入る",D.community[1].url||"#"); var w2=link("chip","朝・夜活の部屋",roomUrl(D.roomIds.morning)); var w3=link("chip","作業会の部屋",roomUrl(D.roomIds.work));
  [w1,w2,w3].forEach(function(x){x.style.textDecoration="none";wr.appendChild(x);}); wc.appendChild(wr);

  // 日報のつづき（何日つづけて出したか。数えるのは streak.js）
  (function(){
    if(!window.RMCStreak) return;
    var sc=el("div","card streakcard");
    var sh=el("div","chead"); sh.appendChild(el("span",null,"日報のつづき"));
    var sa=el("a","when","わたしの記録 ›"); sa.href="#mylog";
    sa.addEventListener("click",function(e){ e.preventDefault(); go("mylog"); });
    sh.appendChild(sa); sc.appendChild(sh);
    var holder=el("div"); sc.appendChild(holder);
    function draw(){ holder.textContent=""; holder.appendChild(RMCStreak.box({})); }
    draw();
    if(window.RMCDB){ RMCDB.on("auth",draw); RMCDB.on("rep",draw); }
    document.getElementById("home").insertBefore(sc, document.getElementById("tiles"));
  })();

  // ポイント（次の予定のすぐ下。押すと内訳の画面へ）
  (function(){
    if(!window.RMCPoints) return;
    document.getElementById("home").insertBefore(RMCPoints.card(), document.getElementById("road-home"));
  })();

  // 4つのボタン（日報・月報・予定・メタ・動画教材・Discord）
  var tiles=document.getElementById("tiles");
  function tile(text,onclick,main){var b=el("button","tile"+(main?" main":""),text);b.type="button";b.addEventListener("click",onclick);tiles.appendChild(b);}
  function tileLink(text,url){if(url)tiles.appendChild(link("tile",text,url));else tiles.appendChild(el("span","tile off",text+"（準備中）"));}
  tile("日報を書く",function(){go("nippo");},true);
  tile("月報を出す",function(){go("geppo");},true);
  tile("授業をさがす",function(){go("lessons");});
  tile("わたしの記録",function(){go("mylog");});
  tile("今月のスケジュール",function(){go("schedule");});
  tile("メタ作業会に入る",function(){go("meta");});
  var vid=D.links.filter(function(x){return x.label==="動画教材";})[0];
  tileLink("動画教材を探す",vid&&vid.url);
  tileLink("Discordを開く",D.community[0]&&D.community[0].url);
  tile("資料室",function(){go("shiryo");});
  tileLink("ラジオを聴く",D.radioRoom&&roomUrl(D.radioRoom));

  // 資料室（コピーして使うテンプレ）
  (function(){
    var root=document.getElementById("shiryo-root"); if(!root) return;
    var c=el("div","next");
    c.appendChild(el("p","tt","コピーして使えるテンプレ"));
    c.appendChild(el("p","nt","開いたら、パソコンは「ファイル → コピーを作成」、スマホのアプリは「…」→「共有とエクスポート」→「コピーを作成」で、自分用のシートを作ってから書いてください。"));
    root.appendChild(c);
    var ul=el("ul","plain shiryo");
    (D.templates||[]).forEach(function(t){
      var li=el("li"); li.appendChild(el("div","t",t.title)); if(t.note) li.appendChild(el("div","s",t.note));
      li.appendChild(t.url?link("btn sub","開く",t.url):el("span","btn sub off","準備中"));
      ul.appendChild(li);
    });
    root.appendChild(ul);
  })();

  // お知らせ
  var nu=document.getElementById("notices"); var ns=RMCDB.live(D.notices); ns.forEach(function(t){nu.appendChild(el("li",null,t.text||t));});
  if(!ns.length) nu.appendChild(el("li",null,"いまのお知らせはありません"));

  // チャット（Discordの部屋）
  var rl=document.getElementById("rooms");
  function drawRooms(q){
    rl.textContent="";
    D.rooms.filter(function(r){return !q||r.label.indexOf(q)>=0||r.note.indexOf(q)>=0;}).forEach(function(r){
      var li=el("li"), a=link("","",roomUrl(r.id));
      a.appendChild(el("span","hash","#"));
      var box=el("span"); box.appendChild(el("b",null,r.label)); box.appendChild(el("small",null,r.note)); a.appendChild(box);
      li.appendChild(a); rl.appendChild(li);
    });
  }
  drawRooms("");
  document.getElementById("room-q").addEventListener("input",function(e){drawRooms(e.target.value.trim());});

  // 掲示板
  var pb=document.getElementById("posts");
  RMCDB.live(D.posts).forEach(function(p){var a=el("article","post");a.appendChild(el("span","tag",p.tag));a.appendChild(el("h3",null,p.title));a.appendChild(el("p",null,p.body));pb.appendChild(a);});

  // 予定
  document.getElementById("month-title").textContent=D.month+"の授業・添削会・月報会";
  var ev=document.getElementById("events");
  events.forEach(function(e){
    var l=label(e.date), li=el("li", endOf(e)<now?"past":(e.date===today?"today":""));
    var d=el("div","d",l.md); d.appendChild(el("span",null,l.w+"曜日"+(e.time?"　"+e.time+(e.end?"〜"+e.end:""):"")));
    var b=el("div"); b.appendChild(el("div","t",e.title)); b.appendChild(el("div","s","担当："+e.who+(e.note?"　"+e.note:"")));
    li.appendChild(d); li.appendChild(b);
    var z=zoomFor(e); if(z) li.appendChild(link("zl","Zoom",z));
    else if(e.bands&&e.bands.length&&endOf(e)>=now){
      var bx=el("div","bandcol"); e.bands.forEach(function(k){var bb=D.bandRooms[k]; if(bb) bx.appendChild(link("zl",bb.label+"の部屋",roomUrl(bb.id)));}); li.appendChild(bx);
    }
    ev.appendChild(li);
  });

  // メタ空間
  var mc=document.getElementById("meta-card"), m=D.community[1], card=el("div","card");
  var mh=el("div","chead"); mh.appendChild(el("span",null,"売上別メタ作業会")); card.appendChild(mh);
  var mnow2=el("p","meta-l now-line"); mnow2.hidden=true; card.appendChild(mnow2);
  card.appendChild(el("p","meta-l",m.note));
  card.appendChild(m.url?link("go",m.button,m.url):el("div","go off","準備中"));
  var kb=el("button","btn sub","服をきせかえる"); kb.type="button";
  kb.addEventListener("click",function(){go("kisekae");});
  card.appendChild(kb);
  mc.appendChild(card);

  // ログインの行（置き場の鍵が入っている時だけ出す）
  var signRow=el("div","signrow");
  function drawSign(){
    signRow.textContent="";
    if(!window.RMCDB||!RMCDB.cloud) return;
    if(RMCDB.user){
      signRow.appendChild(el("span","sgname",RMCDB.user.name+" でログイン中"));
      var out=el("button","sgbtn","ログアウト"); out.type="button";
      out.addEventListener("click",function(){ RMCDB.signOut().then(function(){ drawSign(); }); });
      signRow.appendChild(out);
    } else {
      signRow.appendChild(el("span","sgname","ログインすると、ポイントと日報のつづきが出ます"));
      var inb=el("button","sgbtn","Discordでログイン"); inb.type="button";
      inb.addEventListener("click",function(){ RMCDB.signIn(); });
      signRow.appendChild(inb);
    }
  }
  document.getElementById("home").appendChild(signRow);
  if(window.RMCDB){ RMCDB.on("auth",drawSign); (RMCDB.ready||Promise.resolve()).then(drawSign); drawSign(); }

  // ブライトアップにも入っている人は、ここから合言葉を入れるとブライトアップ側も開く
  var buRow=el("div","signrow");
  function drawBU(){
    buRow.textContent="";
    var G=window.RMCGate; if(!G) return;
    if(G.buOpen()){ buRow.appendChild(el("span","sgname","ブライトアップも開いています（上の切り替えから）")); return; }
    buRow.appendChild(el("span","sgname","ブライトアップの受講生の方へ"));
    var b=el("button","sgbtn","合言葉を入れる"); b.type="button";
    b.addEventListener("click",function(){ window.RMCGate.ask("bu"); });
    buRow.appendChild(b);
  }
  document.getElementById("home").appendChild(buRow);
  window.RMCApp = { refresh: drawBU };
  drawBU();

  // メタ空間に、いま何人いるか（名前は出さず人数だけ。メタ空間のサーバーの /presence/count を読む）
  function metaNow(){
    if(!D.metaPresence||document.hidden) return;
    var ctl=window.AbortController?new AbortController():null, t=setTimeout(function(){if(ctl)ctl.abort();},60000);
    fetch(D.metaPresence,{cache:"no-store",signal:ctl&&ctl.signal}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
      var n=+j.total||0, txt=n?"メタ空間：いま"+n+"人が作業中です":"メタ空間：いまは誰もいません";
      [mnow,mnow2].forEach(function(x){x.textContent=txt;x.hidden=false;x.classList.toggle("on",n>0);});
    }).catch(function(){[mnow,mnow2].forEach(function(x){x.hidden=true;});}).then(function(){clearTimeout(t);});
  }
  metaNow(); setInterval(metaNow,60000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)metaNow();});

  // 画面の切り替え
  var titles={home:"",chat:"チャット",board:"お知らせ・アーカイブ",schedule:"スケジュール",meta:"メタ空間",kisekae:"きせかえ",shopadmin:"お店の管理",
    geppo:"月報を出す",nippo:"日報を書く",lessons:"授業をさがす",mylog:"わたしの記録",points:"ポイント",
    road:"はじめの12ステップ",sheet:"ロードマップシート",shiryo:"資料室"};
  var ALIAS={goal:"road",quiz:"road",ayumi:"road"}; // 前のLINEのリンク（#goal など）も、はじめの12ステップへ
  var TABS=["home","chat","board","schedule","meta"],
      ALL=TABS.concat(["geppo","nippo","lessons","mylog","road","sheet","shiryo","kisekae","shopadmin","points"]), from="home";
  function go(id){
    ALL.forEach(function(k){document.getElementById(k).hidden=(k!==id);});
    var tabId=TABS.indexOf(id)>=0?id:from;
    document.querySelectorAll(".tabs button").forEach(function(b){b.classList.toggle("on",b.dataset.go===tabId);});
    document.getElementById("screen-title").textContent=titles[id];
    if(TABS.indexOf(id)>=0) from=id;
    if(id==="geppo") window.RMCComposer.renderGeppo(document.getElementById("geppo-root"));
    if(id==="nippo") window.RMCComposer.renderNippo(document.getElementById("nippo-root"));
    if(id==="lessons") window.RMCLibrary.render(document.getElementById("lessons-root"));
    if(id==="mylog") window.RMCMyLog.render(document.getElementById("mylog-root"));
    if(id==="points" && window.RMCPoints) window.RMCPoints.renderDetail(document.getElementById("points-root"));
    if(id==="meta") window.RMCMeetups.render(document.getElementById("meetups-root"));
    window.scrollTo(0,0);
    try{history.replaceState(null,"","#"+id);}catch(_){}
    document.dispatchEvent(new CustomEvent("rmc-screen",{detail:id}));
  }
  window.RMCGo=go;
  document.querySelectorAll("[data-go]").forEach(function(b){b.addEventListener("click",function(){go(b.dataset.go);});});
  document.querySelectorAll("[data-back]").forEach(function(b){b.addEventListener("click",function(){go(from);});});
  var h=(location.hash||"").slice(1); h=ALIAS[h]||h; if(h&&titles.hasOwnProperty(h)) go(h);
})();
