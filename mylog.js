// 「わたしの記録」画面。自分が出した日報・月報を、新しい順に見る。
// 2とおりある：Discordの部屋に貼ったもの（数時間おきに自動で入る）と、このアプリで作った控え。
// 置き場は db.js（鍵が入っていればSupabase、無ければこの端末の中）。
(function(){
  var DOW=["日","月","火","水","木","金","土"];
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }

  var state={ kind:"nippo", openKey:null, showHidden:false };
  var ROOM={ nippo:"日報タスク部屋", geppo:"月報報告部屋", "bu-nippo":"日報タスク✍" };

  function label(kind,key){
    if(key&&key.length===7){ var m=key.split("-"); return (+m[0])+"年"+(+m[1])+"月分"; }
    var p=key.split("-"), d=new Date(+p[0],p[1]-1,+p[2]);
    return (+p[1])+"月"+(+p[2])+"日（"+DOW[d.getDay()]+"）";
  }
  function when(iso){
    var d=new Date(iso);
    return (d.getMonth()+1)+"月"+d.getDate()+"日（"+DOW[d.getDay()]+"）";
  }
  function head(body){
    var t=(body||"").split("\n").filter(function(s){return s.trim();});
    return t.slice(0,2).join(" / ").slice(0,48);
  }
  function copy(text,done){
    try{
      var ta=document.createElement("textarea"); ta.value=text;
      ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta);
      ta.focus(); ta.select(); var ok=document.execCommand("copy"); document.body.removeChild(ta);
      if(ok){ done(); return; }
    }catch(_){}
    if(navigator.clipboard) navigator.clipboard.writeText(text).then(done,function(){});
  }

  // 開いたときに出る中身（本文＋コピー、消せるものには消すボタン）
  function openBox(text,onRemove,removeLabel,confirmText,redraw){
    var box=el("div","logbody");
    box.appendChild(el("pre","out",text||"（空っぽです）"));
    var msg=el("p","note-s","");
    var cp=el("button","btn","コピーする"); cp.type="button";
    cp.addEventListener("click",function(){ copy(text||"",function(){ msg.textContent="コピーしました"; }); });
    box.appendChild(cp);
    if(onRemove){
      var rm=el("button","btn sub",removeLabel); rm.type="button";
      rm.addEventListener("click",function(){
        if(!confirm(confirmText)) return;
        onRemove().then(function(){ state.openKey=null; redraw(); });
      });
      box.appendChild(rm);
    }
    box.appendChild(msg);
    return box;
  }

  function card(title,count,note){
    var c=el("div","card");
    var hd=el("div","chead");
    hd.appendChild(el("span",null,title));
    hd.appendChild(el("span","when",count+"件"));
    c.appendChild(hd);
    if(note) c.appendChild(el("p","note-s",note));
    return c;
  }

  function render(root,opt){
    opt=opt||{};
    var KINDS = opt.bu ? [["bu-nippo","日報"],["bu","面談前シート"]] : [["nippo","日報"],["geppo","月報"]];
    var names = KINDS.map(function(p){return p[0];});
    if(names.indexOf(state.kind)<0){ state.kind=names[0]; state.openKey=null; }
    root.textContent="";
    var redraw=function(){ render(root,opt); };

    var seg=el("div","seg");
    KINDS.forEach(function(p){
      var b=el("button",state.kind===p[0]?"on":"",p[1]);
      b.type="button";
      b.addEventListener("click",function(){ state.kind=p[0]; state.openKey=null; state.showHidden=false; redraw(); });
      seg.appendChild(b);
    });
    root.appendChild(seg);
    var kindLabel=(KINDS.filter(function(p){return p[0]===state.kind;})[0]||["",""])[1];

    // Discordの部屋から入ってくるもの（RMCの日報・月報と、ブライトアップの日報）
    var fromDiscord = !!ROOM[state.kind];

    var where=el("p","note-s", RMCDB.user
      ? "Discordでログイン中です。"+(fromDiscord ? "Discordの"+ROOM[state.kind]+"に出した"+kindLabel+"も、ここに出ます。" : "どの端末からでも同じ記録が出ます。")
      : (RMCDB.cloud ? "いまはこの端末の中だけに残しています。Discordでログインすると、"+(fromDiscord ? "部屋に出した"+kindLabel+"も" : "ほかの端末でも")+"見られます。"
                     : "この端末の中に残しています。"));
    root.appendChild(where);
    if(opt.bu && RMCDB.needLogin()) root.appendChild(RMCDB.loginButton());

    // 連続日数は、日報のときだけ（月報・面談前シートは日ごとではないので出さない）。
    // ブライトアップの修了生にも出さない（「90日 出していません」と出てしまうため）
    var alum=!!(opt.bu && window.BUModule && BUModule.isAlum());
    if((state.kind==="nippo"||state.kind==="bu-nippo") && !alum && window.RMCStreak)
      root.appendChild(RMCStreak.box({bu:!!opt.bu}));

    var body=el("div"); root.appendChild(body);

    Promise.all([
      RMCDB.reports.list(state.kind),
      fromDiscord ? RMCDB.discordPosts.load(state.kind) : Promise.resolve({shown:[],hidden:[]})
    ]).then(function(res){
      var mine=res[0], all=res[1];
      var posts = state.showHidden ? all.hidden : all.shown;
      body.textContent="";

      if(!mine.length && !posts.length && !all.hidden.length){
        body.appendChild(el("p","note-s", fromDiscord
          ? (RMCDB.user ? "まだ何もありません。Discordの"+ROOM[state.kind]+"に出すと、数時間後にここに残ります。"
                        : "まだ何もありません。Discordでログインすると、"+ROOM[state.kind]+"に出した"+kindLabel+"がここに出ます。")
          : "まだ控えがありません。「"+kindLabel+"」を作ると、ここに残ります。"));
        return;
      }

      // ① Discordに出した分（消せない。消したいときはDiscordで消す）
      if(posts.length){
        var c1=card(
          state.showHidden ? "記録から外した"+kindLabel : "Discordに出した"+kindLabel,
          posts.length,
          state.showHidden
            ? "記録には出していません。Discordの投稿はそのまま残っています。"
            : "Discordの"+ROOM[state.kind]+"に出したものです。"+kindLabel+"でないもの（お知らせ・コメントなど）は、開いて「記録から外す」を押してください。");
        var ul1=el("ul","lrows");
        posts.forEach(function(p){
          var li=el("li","logrow");
          var btn=el("button","ltext"); btn.type="button";
          btn.appendChild(el("b",null,when(p.posted_at)));
          btn.appendChild(el("small",null,head(p.body)));
          btn.addEventListener("click",function(){
            state.openKey=(state.openKey===p.message_id ? null : p.message_id);
            redraw();
          });
          li.appendChild(btn);
          if(state.openKey===p.message_id) li.appendChild(openBox(
            p.body,
            state.showHidden
              ? function(){ return RMCDB.discordPosts.unhide(p.message_id); }
              : function(){ return RMCDB.discordPosts.hide(p.message_id); },
            state.showHidden ? "記録にもどす" : "記録から外す",
            state.showHidden
              ? "この投稿を記録にもどします。"
              : "この投稿を記録から外します。Discordの投稿は消えません。あとでもどせます。",
            redraw
          ));
          ul1.appendChild(li);
        });
        c1.appendChild(ul1);
        body.appendChild(c1);
      }

      // ② このアプリで作った控え
      if(mine.length && !state.showHidden){
        var c2=card("アプリで作った"+kindLabel+"の控え", mine.length);
        var ul2=el("ul","lrows");
        mine.forEach(function(r){
          var li=el("li","logrow");
          var btn=el("button","ltext"); btn.type="button";
          btn.appendChild(el("b",null,label(r.kind,r.key)));
          btn.appendChild(el("small",null,head(r.body)));
          btn.addEventListener("click",function(){
            state.openKey=(state.openKey===r.key ? null : r.key);
            redraw();
          });
          li.appendChild(btn);
          if(state.openKey===r.key){
            li.appendChild(openBox(
              r.body,
              function(){ return RMCDB.reports.remove(r.kind,r.key); },
              "この控えを消す",
              label(r.kind,r.key)+"の控えを消します。Discordに出したものは消えません。",
              redraw
            ));
          }
          ul2.appendChild(li);
        });
        c2.appendChild(ul2);
        body.appendChild(c2);
      }

      // 記録から外したものの出し入れ
      if(fromDiscord && (all.hidden.length || state.showHidden)){
        var sw=el("button","btn sub", state.showHidden
          ? "← 記録にもどる"
          : "記録から外したもの（"+all.hidden.length+"件）を見る");
        sw.type="button";
        sw.addEventListener("click",function(){ state.showHidden=!state.showHidden; state.openKey=null; redraw(); });
        body.appendChild(sw);
      }
    }, function(){
      body.textContent="";
      body.appendChild(el("p","note-s","記録を読み込めませんでした。通信を確かめて、もう一度開いてください。"));
    });
  }

  window.RMCMyLog = { render: render };
})();
