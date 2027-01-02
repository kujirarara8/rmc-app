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
  var events=D.events.filter(function(e){return (D.hideMonths||[]).indexOf(e.date.slice(0,7))<0;}).sort(function(a,b){return parse(a)-parse(b);});

  // 絵のアイコン（ホームとわたしの部屋で同じものを使う）
  var ICON={
    zoom:"M3 6h12v12H3zM16.5 10.5 21 7.5v9l-4.5-3z", star:"m12 2.5 2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z",
    pen:"m4 16.5-1 4.5 4.5-1L18 9.5 14.5 6zM15.8 4.7l3.5 3.5 1.6-1.6a1.5 1.5 0 0 0 0-2.1l-1.4-1.4a1.5 1.5 0 0 0-2.1 0z",
    play:"M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM10 8l6 4-6 4z", moon:"M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    mic:"M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 0 0 7 0v-6A3.5 3.5 0 0 0 12 2zM5.5 11a6.5 6.5 0 0 0 5.5 6.4V21h2v-3.6a6.5 6.5 0 0 0 5.5-6.4h-2a4.5 4.5 0 0 1-9 0z",
    find:"M10.5 3a7.5 7.5 0 1 0 4.6 13.4l4.2 4.2 1.5-1.5-4.2-4.2A7.5 7.5 0 0 0 10.5 3zm0 2.2a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6z",
    house:"M12 3 2.5 11H5v9h5v-6h4v6h5v-9h2.5z", folder:"M3 5h7l2 2.5h9V20H3z",
    book:"M3 4.5c3-1 6-.6 8.3 1v14c-2.3-1.5-5.3-1.9-8.3-1zM21 4.5c-3-1-6-.6-8.3 1v14c2.3-1.5 5.3-1.9 8.3-1z"
  }, NS="http://www.w3.org/2000/svg";
  function icon(k){var s=document.createElementNS(NS,"svg"),p=document.createElementNS(NS,"path");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");s.setAttribute("class","nvi");p.setAttribute("d",ICON[k]);p.setAttribute("fill-rule","evenodd");s.appendChild(p);return s;}
  function inner(cls,text,fn){var b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);return b;}
  function head(title,more,fn){var h=el("div","nvh");h.appendChild(el("h2",null,title));if(more)h.appendChild(inner("nvmore",more,fn));return h;}
  // 1行：アイコン＋題＋小さい一言＋>。to は画面の中の動き（関数）か、外のリンク（文字）
  function row(ic,title,small,to,isnew){
    var r=typeof to==="string"?link("nvrow",null,to):inner("nvrow",null,to), p=el("span","rt",title);
    if(isnew) p.appendChild(el("em",null,"新着"));
    if(small) p.appendChild(el("small",null,small));
    r.appendChild(icon(ic)); r.appendChild(p); r.appendChild(el("s")); return r;
  }
  function dayDiff(key,at){var p=key.split("-");return Math.round((new Date(+p[0],p[1]-1,+p[2])-new Date(at.getFullYear(),at.getMonth(),at.getDate()))/86400000);}
  // 月報は25日〜翌月5日。5日を過ぎたら、次の締切は来月の5日
  function geppoDue(at){return ymd(new Date(at.getFullYear(),at.getMonth()+(at.getDate()>5?1:0),5));}
  D.events=events;   // ほかの画面（12ステップの添削会の日程など）にも、出さない月を渡さない
  function off(e){return /（(延期|中止)）/.test(e.title);}
  // 一覧に出す短い題：「全体授業」は外して中身だけ。添削会は誰の回かを付ける
  function shortTitle(e){
    var m=/^(?:全体|特別)?授業「(.+)」$/.exec(e.title);
    if(m) return m[1];
    return e.kind==="添削会"&&e.who&&!/^クラス/.test(e.title)&&e.title.indexOf(e.who)<0?e.who+" "+e.title:e.title;
  }
  function sumBox(label,big,unit,tag,more,fn,small){
    var d=el("div"), p=el("p",small?"t":null,big); if(unit) p.appendChild(el("span",null,unit));
    d.appendChild(el("small",null,label)); d.appendChild(p); if(tag) d.appendChild(el("i",null,tag)); if(more) d.appendChild(inner("u",more,fn)); return d;
  }

  // ───────── ホーム ─────────
  function drawHome(at){
    var t=at||new Date(), tk=ymd(t), future=events.filter(function(e){return !off(e)&&e.kind!=="作業会"&&endOf(e)>=t;}), next=future[0];
    // 次のZoomと、月報の締切
    var sum=document.getElementById("sum"), l, n; sum.textContent="";
    if(next){
      l=label(next.date); n=dayDiff(next.date,t);
      sum.appendChild(sumBox("次のZoom",l.md,"("+l.w+")",(n>1?"あと"+n+"日":n===1?"明日":"今日")+(next.time?" "+next.time+"〜":""),shortTitle(next),function(){go("schedule");}));
    } else sum.appendChild(sumBox("次のZoom","準備中","","もうすぐ出ます","予定を見る",function(){go("schedule");},true));
    var due=geppoDue(t); l=label(due); n=dayDiff(due,t);
    sum.appendChild(sumBox("月報の締切",l.md,"("+l.w+")",n?"あと"+n+"日":"今日まで","月報を書く",function(){go("geppo");}));

    // 当日だけ：Zoomのボタン、または売上別の部屋
    var tl=document.getElementById("today-links"), z=next&&next.date===tk&&zoomFor(next); tl.textContent="";
    if(z) tl.appendChild(link("nvbtn","Zoomで参加する",z));
    else if(next&&next.date===tk&&next.bands&&next.bands.length){
      tl.appendChild(el("small",null,"Zoomは、自分の売上の部屋で"));
      next.bands.forEach(function(k){var b=D.bandRooms[k]; if(b) tl.appendChild(link("nvbtn sub",b.label+"の部屋",roomUrl(b.id)));});
    }
    tl.hidden=!tl.firstChild;

    // RMC掲示板（上から3件）
    var hb=document.getElementById("home-board"), PI={"資料":"folder","わたしの部屋":"pen","月報":"pen","ポイント":"star","授業":"play"}; hb.textContent="";
    var ps=RMCDB.live(D.posts,t); hb.hidden=!ps.length;
    hb.appendChild(head("RMC掲示板","すべて見る",function(){go("board");}));
    ps.slice(0,3).forEach(function(p){hb.appendChild(row(PI[p.tag]||"zoom",p.title,p.lead||"",function(){go("board");var a=document.getElementById("post-"+D.posts.indexOf(p));if(a)a.scrollIntoView({block:"center"});}));});

    // これからの予定（今週の日曜から3週間）
    var hc=document.getElementById("home-cal"), rest=future.slice(1,4), wk=el("div","nvwk"); hc.textContent="";
    hc.appendChild(head("これからの予定",rest.length?(+rest[0].date.split("-")[1])+"月の予定":"すべて見る",function(){go("schedule");}));
    DOW.forEach(function(w){wk.appendChild(el("u",null,w));});
    for(var i=0;i<21;i++){
      var d=new Date(t.getFullYear(),t.getMonth(),t.getDate()-t.getDay()+i), k=ymd(d), on=future.some(function(e){return e.date===k;}), isDue=k===due, c=el("span"), q=el("b",null,(i===0||d.getDate()===1?(d.getMonth()+1)+"/":"")+d.getDate());
      c.className=(k<tk?"past ":"")+(on?"on ":"")+(isDue?"due ":"")+(k===tk?"now":"");
      if(on||isDue||k===tk) q.setAttribute("aria-label",(d.getMonth()+1)+"月"+d.getDate()+"日"+(k===tk?" 今日":"")+(on?" Zoom":"")+(isDue?" 月報の締切":""));
      c.appendChild(q); wk.appendChild(c);
    }
    hc.appendChild(wk);
    var lg=el("div","nvlg"); lg.appendChild(el("span","on")); lg.appendChild(document.createTextNode("Zoom")); lg.appendChild(el("span","due")); lg.appendChild(document.createTextNode("締切")); hc.appendChild(lg);
    rest.forEach(function(e){
      var x=label(e.date), r=inner("nvev",null,function(){go("schedule");}), p=el("b",null,x.md); p.appendChild(el("span",null,"("+x.w+")"));
      r.appendChild(p); r.appendChild(el("span","et",shortTitle(e))); r.appendChild(el("small",null,e.time||"")); hc.appendChild(r);
    });
  }
  drawHome();
  // 開いたままでも、日が変わったり予定が終わったりしたら入れ替わるように
  setInterval(function(){if(!document.hidden)drawHome();},60000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)drawHome();});

  // アーカイブ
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
  var ac=document.getElementById("archive-card");
  ac.appendChild(head("新しいアーカイブ","すべて見る",function(){go("board");document.getElementById("archive-title").scrollIntoView();}));
  D.archives.slice(0,3).forEach(function(a){
    var m=/^(.*?)[「【](.+)[」】]$/.exec(a.title);   // 「おとよ授業「〇〇」」は、中身を題に、誰の何かを2行目に
    ac.appendChild(row("play",m?m[2]:a.title,(m?m[1].trim()+"　":"")+md(a.date),a.url,isNew(a)));
  });
  if(D.radioRoom) ac.appendChild(row("mic","ラジオを聴く","",roomUrl(D.radioRoom)));
  var aall=document.getElementById("archive-all"); D.archives.forEach(function(a){aall.appendChild(archiveRow(a));});
  var more=el("li"); more.appendChild(link("more-link","Discordのアーカイブ部屋を開く ›",roomUrl(D.archivesRoom))); aall.appendChild(more);

  // 動画教材は「授業をさがす」の下、Discordは「チャット」の下に置く
  var vid=D.links.filter(function(x){return x.label==="動画教材";})[0];
  if(vid&&vid.url) document.getElementById("lessons-more").appendChild(link("btn sub","動画教材のサイトを見る",vid.url));
  if(D.community[0]&&D.community[0].url) document.getElementById("chat-more").appendChild(link("btn sub","Discordを見る",D.community[0].url));

  // 資料室（使い方ごとに分けて出す）
  (function(){
    var root=document.getElementById("shiryo-root"); if(!root) return;
    [["","コピーして使うシート","開いたら、パソコンは「ファイル → コピーを作成」、スマホのアプリは「…」→「共有とエクスポート」→「コピーを作成」で、自分用のシートを作ってから書いてください。"],
     ["print","印刷して使うシート","開いて印刷するか、タブレットに取り込んで書き込んでください。"],
     ["read","見て参考にする資料","見るだけの資料です。自分の発信を考える時の参考にしてください。"]].forEach(function(g){
      var items=(D.templates||[]).filter(function(t){return (t.kind||"")===g[0];}); if(!items.length) return;
      var c=el("div","next");
      c.appendChild(el("p","tt",g[1])); c.appendChild(el("p","nt",g[2]));
      root.appendChild(c);
      var ul=el("ul","plain shiryo");
      items.forEach(function(t){
        var li=el("li"); li.appendChild(el("div","t",t.title)); if(t.note) li.appendChild(el("div","s",t.note));
        li.appendChild(t.url?link("btn sub","開く",t.url):el("span","btn sub off","準備中"));
        ul.appendChild(li);
      });
      root.appendChild(ul);
    });
  })();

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
  RMCDB.live(D.posts).forEach(function(p){var a=el("article","post");a.id="post-"+D.posts.indexOf(p);a.appendChild(el("span","tag",p.tag));a.appendChild(el("h3",null,p.title));a.appendChild(el("p",null,p.body));pb.appendChild(a);});

  // 予定
  // 終わった予定は、その月のあいだだけ淡く残す。月の最後の日になったら（次の月に入っても）一覧から消す
  function inList(e,t){
    if(endOf(e)>=t) return true;
    var last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate()===t.getDate();
    return !last&&e.date.slice(0,7)===ymd(t).slice(0,7);
  }
  function monthLabel(list){
    var y="";
    return list.map(function(e){return e.date.slice(0,7);}).filter(function(m,i,a){return a.indexOf(m)===i;}).map(function(m){
      var p=m.split("-"), s=(p[0]===y?"":p[0]+"年")+(+p[1])+"月"; y=p[0]; return s;
    }).join("・");
  }
  var ev=document.getElementById("events");
  function drawSchedule(at){
  var now=at||new Date(), today=ymd(now), list=events.filter(function(e){return inList(e,now);});
  ev.textContent="";
  document.getElementById("month-title").textContent=list.length?monthLabel(list)+"の授業・添削会・月報会":"次の予定は、もうすぐ出ます";
  list.forEach(function(e){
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
  }
  drawSchedule();
  window.RMCDrawSchedule=drawSchedule;   // 日付を変えて確かめる時に使う
  // 開いたままでも、日や月が変わったら入れ替わるように（ホームと同じ）
  setInterval(function(){if(!document.hidden)drawSchedule();},60000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)drawSchedule();});

  // メタ空間：いまの服を見て、きせかえるか、そのまま入る
  var mc=document.getElementById("meta-card"), m=D.community[1], card=el("div","nvmeta");
  var wearRow=el("div","nvwear"); card.appendChild(wearRow);
  function drawWear(){
    wearRow.textContent="";
    var w=window.RMCKisekaeNow&&RMCKisekaeNow(), t=el("div");
    t.appendChild(el("small",null,"いまの服")); t.appendChild(el("p",null,w||"準備中"));
    wearRow.appendChild(t); wearRow.appendChild(inner("nvout","きせかえる",function(){go("kisekae");}));
  }
  var mnow2=el("p","meta-l now-line"); mnow2.hidden=true; card.appendChild(mnow2);
  card.appendChild(m.url?link("nvbtn",m.button,m.url):el("div","go off","準備中"));
  card.appendChild(el("p","note",m.note));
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
  document.getElementById("mr-login").appendChild(signRow);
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
  document.getElementById("mr-login").appendChild(buRow);
  window.RMCApp = { refresh: drawBU };
  drawBU();

  // メタ空間に、いま何人いるか（名前は出さず人数だけ。メタ空間のサーバーの /presence/count を読む）
  function metaNow(){
    if(!D.metaPresence||document.hidden) return;
    var ctl=window.AbortController?new AbortController():null, t=setTimeout(function(){if(ctl)ctl.abort();},60000);
    fetch(D.metaPresence,{cache:"no-store",signal:ctl&&ctl.signal}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
      var n=+j.total||0, txt=n?"メタ空間：いま"+n+"人が作業中です":"メタ空間：いまは誰もいません";
      mnow2.textContent=txt;mnow2.hidden=false;mnow2.classList.toggle("on",n>0);
      document.dispatchEvent(new CustomEvent("rmc-metanow",{detail:n}));
    }).catch(function(){mnow2.hidden=true;document.dispatchEvent(new CustomEvent("rmc-metanow",{detail:0}));}).then(function(){clearTimeout(t);});
  }
  metaNow(); setInterval(metaNow,60000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)metaNow();});

  // 画面の切り替え
  var titles={home:"",myroom:"",chat:"チャット",board:"RMC掲示板・アーカイブ",schedule:"予定",meta:"メタ空間",kisekae:"きせかえ",shopadmin:"お店の管理",
    geppo:"月報を出す",nippo:"日報を書く",lessons:"授業をさがす",mylog:"わたしの記録",points:"ポイント",
    road:"はじめの12ステップ",sheet:"ロードマップシート",shiryo:"資料室",wish:""};
  var ALIAS={goal:"road",quiz:"road",ayumi:"road"}; // 前のLINEのリンク（#goal など）も、はじめの12ステップへ
  // 直接リンクで来た時に、戻る先と光るタブ。書いていないものは「わたしの部屋」
  var PARENT={board:"home"};
  var TABS=["home","myroom","schedule","chat"],
      ALL=TABS.concat(["board","meta","geppo","nippo","lessons","mylog","road","sheet","shiryo","kisekae","shopadmin","points","wish"]), from="home", cur="home";
  function go(id){
    if(id==="meta") from="myroom";
    cur=id;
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
    if(id==="meta") drawWear();
    if(id==="meta") window.RMCMeetups.render(document.getElementById("meetups-root"));
    window.scrollTo(0,0);
    if(id==="schedule"){var up=document.querySelector("#events li:not(.past)");if(up&&up.previousElementSibling)up.scrollIntoView();}   // 終わった分は飛ばして、次の予定から見せる（上に戻ると見られる）
    try{history.replaceState(null,"","#"+id);}catch(_){}
    document.dispatchEvent(new CustomEvent("rmc-screen",{detail:id}));
  }
  window.RMCGo=go;
  document.querySelectorAll("[data-go]").forEach(function(b){b.addEventListener("click",function(){go(b.dataset.go);});});
  document.querySelectorAll("[data-back]").forEach(function(b){b.addEventListener("click",function(){go(cur==="kisekae"?"meta":from);});});
  var h=(location.hash||"").slice(1); h=ALIAS[h]||h; 
  if(h&&titles.hasOwnProperty(h)&&TABS.indexOf(h)<0) from=PARENT[h]||"myroom";
  window.RMCUI={el:el,link:link,inner:inner,head:head,icon:icon,row:row,sumBox:sumBox,roomUrl:roomUrl,geppoDue:geppoDue,label:label,ymd:ymd,drawHome:drawHome};
  if(h&&titles.hasOwnProperty(h)){
    go(h);
    // リンクで直接来た時：ほかの部品がそろってから描き直し、画面の上から見せる
    window.addEventListener("load",function(){if(cur===h)go(h);});
  }
})();
