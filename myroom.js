// わたしの部屋：育てているハムスター・ポイント・日報と月報・作業会のいま。自分のことをする画面
(function(){
  var U=window.RMCUI, D=window.RMC, DB=window.RMCDB; if(!U||!D||!DB) return;
  var el=U.el, inner=U.inner;
  function $(id){return document.getElementById(id);}
  function go(id){window.RMCGo(id);}

  // ───── 部屋の絵と、12ステップ ─────
  var days=null;   // 日報の数（streak.js）
  function drawRoom(){
    var s=window.RMCRoad&&RMCRoad.status(), box=$("mr-scene"), g=$("mr-grow"); if(!s) return;
    box.textContent=""; box.appendChild(s.svg);
    var t=el("div","nvtag",s.name||(s.started?s.age:"たまご")); if(s.name) t.appendChild(el("small",null,s.age)); box.appendChild(t);
    if(days&&days.now>0){var r=el("div","nvtag r","日報"); r.appendChild(el("b",null,String(days.now))); r.appendChild(document.createTextNode("日つづき")); box.appendChild(r);}
    g.textContent="";
    var h=U.head((s.name||"ハムスター")+"を育てる"); h.appendChild(el("span","k",s.n+" / 12")); g.appendChild(h);
    var sp=el("div","nvsp"); sp.setAttribute("role","img"); sp.setAttribute("aria-label","12個のうち"+s.n+"個できました");
    for(var i=1;i<=12;i++){
      var c=el("span",i<=s.n?"d":(s.started&&i===s.n+1?"n":""),i<=s.n?null:String(i));
      if(i<=s.n) c.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg>';
      sp.appendChild(c);
    }
    g.appendChild(sp);
    if(!s.loaded) return;
    var n=el("div","nvnext"), b=el("div");
    b.appendChild(el("small",null,s.started?(s.todo?"次の1つ":"はじめの12ステップ"):"はじめに"));
    b.appendChild(el("p",null,s.started?(s.todo||"12個ぜんぶ、できました！！"):"2つの質問に答える"));
    if(!s.started) b.appendChild(el("small","gf","やることを1つずつお伝えします"));
    else if(s.gift) b.appendChild(el("small","gf","できたら、"+s.gift));
    n.appendChild(b); n.appendChild(inner("nvout",s.started?(s.todo?"すすめる":"見る"):"はじめる",function(){go("road");})); g.appendChild(n);
  }

  // ───── ポイント ─────
  var turn=0;
  function drawPoints(){
    if(!window.RMCPoints) return;
    var my=++turn, box=$("mr-points");
    RMCPoints.now().then(function(p){
      if(my!==turn) return;
      box.textContent="";
      if(p.why&&p.why.login) box.appendChild(U.sumBox("自分のポイント","ー","","ログインで見られます","Discordでログイン",function(){DB.signIn();}));
      else box.appendChild(U.sumBox("自分のポイント",p.why?"ー":String(p.pt),p.why?"":"点",p.why?p.why.t:(p.line||"これからたまります"),"くわしく見る",function(){go("points");}));
      // クラスのポイントは2月から。中身ができたら、ここを本当の数字にする
      var open=RMCPoints.shopOpen();
      box.appendChild(U.sumBox("クラスのポイント",open?"準備中":"2月から","",open?"":(U.ymd(new Date())<="2027-01-21"?"1/21 作戦会議":"もうすぐ始まります"),open?"":"予定を見る",function(){go("schedule");},true));
    });
  }

  // ───── 日報・月報 ─────
  function drawAct(){
    var box=$("mr-act"), now=new Date(), d=now.getDate(), l=U.label(U.geppoDue(now)); box.textContent="";
    function big(cls,ic,title,a,b,to){
      var x=inner(cls,null,function(){go(to);}), p=el("span","at",title); if(a) p.appendChild(el("small",null,a)); if(b) p.appendChild(el("small",null,b));
      x.appendChild(U.icon(ic)); x.appendChild(p); box.appendChild(x);
    }
    var done=days&&days.writtenToday;
    big("f","pen","日報を書く",done?"今日は出しました":(days&&!DB.needLogin()?"今日はまだ":""),done?"":"10ポイントゲット","nippo");
    big("","moon","月報を出す",d>5&&d<25?"25日から":l.md+"まで","250ポイントゲット","geppo");
  }
  function loadDays(){
    if(!window.RMCStreak){drawAct();return;}
    RMCStreak.load({}).then(function(s){days=s;drawAct();drawRoom();},drawAct);
  }

  // ───── 4つの入口 ─────
  [["find","授業をさがす","lessons"],["house","メタ空間","meta"],["book","わたしの記録","mylog"],["folder","資料室","shiryo"]].forEach(function(x){
    var b=inner(null,null,function(){go(x[2]);}), s=el("span"); s.appendChild(U.icon(x[0])); b.appendChild(s); b.appendChild(document.createTextNode(x[1])); $("mr-four").appendChild(b);
  });

  // ───── 作業会のいま ─────
  var wc=$("worknow-card"), W=D.workNow||{lines:[]}, count=el("p","nvnow"), meta=el("p","nvmetanow"), list=el("div"); meta.hidden=true;
  wc.appendChild(U.head("作業会のいま"));
  (function(){
    // worknow.js の「今日は朝活6人・夜活0人、昨日は朝活5人・夜活6人」から人数を取る
    var m=/今日は朝活(\d+)人・夜活(\d+)人、昨日は朝活(\d+)人・夜活(\d+)人/.exec(W.lines[0]||"");
    if(!m){count.textContent=W.lines[0]||"";return;}
    var today=U.ymd(new Date())===W.asOf, d=U.label(W.asOf).md+"の";
    function put(t,n){count.appendChild(document.createTextNode(t+" "));count.appendChild(el("b",null,n));count.appendChild(document.createTextNode("人"));}
    put((today?"今日の":d)+"朝活",m[1]); count.appendChild(el("span"));
    if(+m[2]) put((today?"今日の":d)+"夜活",m[2]); else put((today?"昨日の":"前の日の")+"夜活",m[4]);
  })();
  wc.appendChild(count); wc.appendChild(meta); wc.appendChild(list);
  document.addEventListener("rmc-metanow",function(e){meta.hidden=!e.detail;meta.textContent="メタ空間で、いま"+e.detail+"人が作業中です";});
  var mt=0;
  function drawMeet(){
    var my=++mt;
    if(DB.cloud&&!DB.user){list.textContent="";return;}   // 募集はログインした人だけが見られる
    DB.meetups.list().then(function(rows){
      if(my!==mt) return;
      list.textContent="";
      rows.filter(RMCMeetups.alive).slice(0,3).forEach(function(x){
        var r=el("div","nvrow jo"), p=el("span","rt",RMCMeetups.when(x.starts_at,x.minutes)+"　"+(x.place||"メタ空間"));
        p.appendChild(el("small",null,(x.name||"RMC生")+"さん"+(x.note?"「"+x.note+"」":"")+"　"+(x.joins?x.joins+"人":"まだ0人")));
        r.appendChild(U.icon("moon")); r.appendChild(p);
        var b=inner("nvout",x.mine?"見る":x.joined?"行きます":"行く",function(){
          if(x.mine){go("meta");return;}
          b.disabled=true; (x.joined?DB.meetups.leave(x.id):DB.meetups.join(x.id)).then(drawMeet,function(){b.disabled=false;});
        });
        if(x.joined) b.setAttribute("aria-label","行きます（押すと取り消します）");
        r.appendChild(b); list.appendChild(r);
      });
    },function(){});   // 読めない時は、いま出ているものをそのままにする
  }
  wc.appendChild(inner("nvbtn","作業会に誘う",function(){go("meta");setTimeout(function(){var f=document.querySelector("#meetups-root .mform");if(f)f.scrollIntoView({block:"start"});},60);}));
  var lk=el("div","nvlk"); lk.appendChild(U.link(null,"朝・夜活の部屋",U.roomUrl(D.roomIds.morning))); lk.appendChild(U.link(null,"作業会の部屋",U.roomUrl(D.roomIds.work))); wc.appendChild(lk);

  function all(){drawRoom();drawPoints();loadDays();drawMeet();}
  document.addEventListener("rmc-road",drawRoom);
  document.addEventListener("rmc-screen",function(e){if(e.detail==="myroom")all();});
  DB.on("auth",all); DB.on("rep",loadDays); DB.on("points",drawPoints); DB.on("meet",drawMeet);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)all();});
  all();
})();
