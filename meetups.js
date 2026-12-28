// 「いっしょに作業する人を募集」。メタ空間タブに出る掲示板。
// ブライトアップ側は render(root,{bu:true}) で、置き場も並ぶ募集もRMCとは別（2026-12-27 はなさん「一緒にはしないで」）。
// 置き場は db.js。ログインしていると、立てた募集がみんなに見える。
(function(){
  var DOW=["日","月","火","水","木","金","土"];
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function pad(n){ return String(n).padStart(2,"0"); }
  function ymd(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }

  var PLACES=["メタ空間","朝・夜活部屋"], BU_PLACES=["メタ空間"];   // 朝・夜活部屋はRMCのDiscordの部屋
  var LENGTHS=[[30,"30分"],[60,"1時間"],[120,"2時間"],[180,"3時間"]];
  function blank(){ return { day:0, time:"22:00", minutes:60, place:"メタ空間", note:"" }; }
  var forms={ rmc:blank(), bu:blank() };

  // Discordのお知らせのリンク（#meet＝RMC／#bu-meet＝ブライトアップ）で来た人を、「これからの募集」まで連れていく。
  // 合言葉やログインが先に要る時は、済んだあとに連れていく。
  var JUMP={ "meet":"rmc", "bu-meet":"bu" }, KEY="rmc.jump", want=null, focus=null, focusUntil=0;
  function hashSide(){ return JUMP[(location.hash||"").slice(1)]||null; }
  function remember(side){ try{ sessionStorage.setItem(KEY,side); }catch(_){} }
  want=hashSide();
  try{ want=want||sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); }catch(_){}
  function openBoard(side){
    if(side==="bu"){ window.BUApp.toBU(); window.BUApp.show("meta"); }
    else { window.BUApp.toRMC(); window.RMCGo("meta"); }
  }
  function jump(){
    var G=window.RMCGate, side=want;
    if(!side || !G || !window.BUApp) return;
    if(!(side==="bu"?G.buOpen():G.rmcOpen())) return;   // 合言葉がまだ。入れたら entry.js からもう一度呼ばれる
    want=null;
    if(hashSide()) try{ history.replaceState(null,"",side==="bu"?"#bu":"#meta"); }catch(_){}
    openBoard(side);
    (RMCDB.ready||Promise.resolve()).then(function(){ focus=side; focusUntil=Date.now()+5000; openBoard(side); });
  }
  // ブライトアップのホームのいちばん上に出す「これからの募集」（RMCは「わたしの部屋」の「作業会のいま」に出す。myroom.js）。募集がある時だけ出る（2026-12-27）。
  // スマホのホーム画面のアイコンは、Discordのリンクから開けずログインも別になるので、アイコンを開けばすぐ見えるようにする。
  function alive(m){ return new Date(m.starts_at).getTime()+(m.minutes||60)*60000 > Date.now(); }
  function fillBanner(box){
    var side=box.dataset.side, turn=box._turn=(box._turn||0)+1;
    if(RMCDB.cloud && !RMCDB.user){ box.hidden=true; return; }
    (side==="bu"?RMCDB.buMeetups:RMCDB.meetups).list().then(function(rows){
      if(turn!==box._turn) return;   // あとから始めた読み込みを優先する
      rows=rows.filter(alive);
      box.textContent=""; box.hidden=!rows.length;
      if(!rows.length) return;
      var m=rows[0], nb=el("div","nb");
      nb.appendChild(el("p","lab","これからの募集　"+rows.length+"件"));
      nb.appendChild(el("p","tt",when(m.starts_at,m.minutes)));
      nb.appendChild(el("p","dt",(m.name||(side==="bu"?"ブライトアップ生":"RMC生"))+"さん　/　"+(m.place||"メタ空間")));
      box.appendChild(nb);
      if(m.note) box.appendChild(el("p","nt",m.note));
      var b=el("button","btn","募集を見る"); b.type="button";
      b.addEventListener("click",function(){ focus=side; focusUntil=Date.now()+5000; openBoard(side); });
      box.appendChild(b);
    },function(){});   // 読めない時は、いま出ているものをそのままにする
  }
  function banner(side){
    var box=el("div","card next meetnow"); box.dataset.side=side; box.hidden=true;
    fillBanner(box);
    return box;
  }
  function fillAll(){ document.querySelectorAll(".meetnow").forEach(fillBanner); }
  RMCDB.on("auth",fillAll); RMCDB.on("meet",fillAll);
  // アイコンのアプリは、開き直しても読み込み直しにならないことがあるので、画面に戻った時にも見にいく
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) fillAll(); });
  window.addEventListener("pageshow",function(e){ if(e.persisted) fillAll(); });

  function stopFocus(){ focus=null; }   // 自分で動かし始めたら、もう勝手に動かさない
  ["touchstart","wheel","pointerdown","keydown"].forEach(function(ev){ window.addEventListener(ev,stopFocus,{passive:true}); });
  window.addEventListener("hashchange",function(){ var s=hashSide(); if(s){ want=s; jump(); } });

  function times(){
    var out=[];
    for(var h=5;h<24;h++){ out.push(pad(h)+":00"); out.push(pad(h)+":30"); }
    return out;
  }
  function startsAt(form){
    var d=new Date(); d.setDate(d.getDate()+form.day);
    var p=form.time.split(":");
    d.setHours(+p[0],+p[1],0,0);
    return d;
  }
  function when(iso,minutes){
    var s=new Date(iso), e=new Date(s.getTime()+(minutes||60)*60000);
    var today=ymd(new Date()), d=ymd(s), tomorrow=ymd(new Date(Date.now()+86400000));
    var day = d===today ? "今日" : (d===tomorrow ? "明日" : (s.getMonth()+1)+"/"+s.getDate()+"（"+DOW[s.getDay()]+"）");
    return day+" "+pad(s.getHours())+":"+pad(s.getMinutes())+"〜"+pad(e.getHours())+":"+pad(e.getMinutes());
  }

  function render(root,opt){
    var bu=!!(opt&&opt.bu), form=forms[bu?"bu":"rmc"], places=bu?BU_PLACES:PLACES, who=bu?"ブライトアップ生":"RMC生";
    function store(){ return bu ? RMCDB.buMeetups : RMCDB.meetups; }   // ログインすると中身が入れ替わるので、使う時に取る
    root.textContent="";
    var list=el("div");
    root.appendChild(list);   // 出ている募集を先に、募集を出す欄はその下（2026-12-27 リンクから来た人がすぐ見つけられるように）

    // ── 募集を立てる ──
    var card=el("div","card mform");
    var hd=el("div","chead"); hd.appendChild(el("span",null,"いっしょに作業する人を募集")); card.appendChild(hd);

    if(RMCDB.cloud && !RMCDB.user){
      card.appendChild(el("p","note-s","募集を出すには、Discordでログインしてください。みんなに見える掲示板なので、だれの募集か分かるようにしています。"));
      var si=el("button","btn","Discordでログインする"); si.type="button";
      si.addEventListener("click",function(){ remember(bu?"bu":"rmc"); RMCDB.signIn(); });
      card.appendChild(si);
    } else {
      card.appendChild(el("p","flabel","いつから"));
      var dseg=el("div","seg");
      [[0,"今日"],[1,"明日"],[2,"あさって"]].forEach(function(p){
        var b=el("button",form.day===p[0]?"on":"",p[1]); b.type="button";
        b.addEventListener("click",function(){ form.day=p[0]; render(root,opt); });
        dseg.appendChild(b);
      });
      card.appendChild(dseg);

      var row=el("div","mrow");
      var ts=document.createElement("select"); ts.className="msel";
      times().forEach(function(t){ var o=document.createElement("option"); o.value=t; o.textContent=t; if(t===form.time)o.selected=true; ts.appendChild(o); });
      ts.addEventListener("change",function(){ form.time=ts.value; });
      var ls=document.createElement("select"); ls.className="msel";
      LENGTHS.forEach(function(p){ var o=document.createElement("option"); o.value=p[0]; o.textContent=p[1]; if(p[0]===form.minutes)o.selected=true; ls.appendChild(o); });
      ls.addEventListener("change",function(){ form.minutes=+ls.value; });
      row.appendChild(ts); row.appendChild(ls);
      card.appendChild(row);

      if(places.length>1){   // 1つしかない時（ブライトアップ）は聞かない
        card.appendChild(el("p","flabel","どこで"));
        var pseg=el("div","seg");
        places.forEach(function(p){
          var b=el("button",form.place===p?"on":"",p); b.type="button";
          b.addEventListener("click",function(){ form.place=p; render(root,opt); });
          pseg.appendChild(b);
        });
        card.appendChild(pseg);
      }

      var note=document.createElement("input");
      note.type="text"; note.className="minput"; note.value=form.note;
      note.placeholder="ひとこと（例：フィード作ります／黙々でOK）";
      note.addEventListener("input",function(){ form.note=note.value; });
      card.appendChild(note);

      var go=el("button","btn","この時間で募集する"); go.type="button";
      var msg=el("p","note-s","");
      go.addEventListener("click",function(){
        var at=startsAt(form);
        if(at.getTime() < Date.now()-60000){ msg.textContent="過ぎた時間です。日と時間を確かめてください"; return; }
        go.disabled=true; msg.textContent="出しています…";
        store().create({ starts_at:at.toISOString(), minutes:form.minutes, place:form.place, note:form.note.trim() })
          .then(function(){ form.note=""; render(root,opt); })
          .catch(function(){ go.disabled=false; msg.textContent="出せませんでした。もう一度押してください"; });
      });
      card.appendChild(go); card.appendChild(msg);
    }
    root.appendChild(card);

    // ── 出ている募集 ──
    if(RMCDB.cloud && !RMCDB.user){
      var lc=el("div","card"), lh=el("div","chead"); lh.appendChild(el("span",null,"これからの募集")); lc.appendChild(lh);
      lc.appendChild(el("p","note-s","ログインすると、いま出ている募集が見られます。"));
      list.appendChild(lc);
      return;
    }
    store().list().then(function(rows){
      rows=rows.filter(alive);   // 終わった募集は出さない
      list.textContent="";
      var c=el("div","card");
      var h2=el("div","chead");
      h2.appendChild(el("span",null,"これからの募集"));
      h2.appendChild(el("span","when",rows.length+"件"));
      c.appendChild(h2);

      if(!rows.length){
        c.appendChild(el("p","note-s","いまは募集がありません。下から出してみてください。だれかが「行く」を押してくれます。"));
      } else {
        var ul=el("ul","mlist");
        rows.forEach(function(m){
          var li=el("li","mcard");
          li.appendChild(el("p","mwhen",when(m.starts_at,m.minutes)));
          li.appendChild(el("p","mwho",(m.name||who)+"　/　"+(m.place||"メタ空間")));
          if(m.note) li.appendChild(el("p","mnote",m.note));

          var foot=el("div","mfoot");
          var count=el("span","mcount", m.joins ? "🙋 "+m.joins+"人" : "まだ0人");
          foot.appendChild(count);
          if(!RMCDB.cloud || RMCDB.user){
            var j=el("button","mjoin"+(m.joined?" on":""), m.joined?"行く（取り消す）":"行く"); j.type="button";
            j.addEventListener("click",function(){
              j.disabled=true;
              (m.joined?store().leave(m.id):store().join(m.id)).then(function(){ render(root,opt); })
                .catch(function(){ j.disabled=false; });
            });
            foot.appendChild(j);
          }
          if(m.mine){
            var rm=el("button","mdel","取り消す"); rm.type="button";
            rm.addEventListener("click",function(){
              if(!confirm("この募集を取り消します。")) return;
              store().remove(m.id).then(function(){ render(root,opt); });
            });
            foot.appendChild(rm);
          }
          li.appendChild(foot);
          ul.appendChild(li);
        });
        c.appendChild(ul);
      }
      list.appendChild(c);
      if(focus===(bu?"bu":"rmc") && Date.now()<focusUntil) list.scrollIntoView({block:"start"});
    }, function(){
      list.textContent="";
      list.appendChild(el("p","note-s","募集を読み込めませんでした。通信を確かめてください。"));
    });
  }

  window.RMCMeetups = { render: render, jump: jump, banner: banner, when: when, alive: alive };
})();
