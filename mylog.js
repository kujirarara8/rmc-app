// 「わたしの記録」画面。自分が出した日報・月報の控えを、新しい順に見る。
// 置き場は db.js（鍵が入っていればSupabase、無ければこの端末の中）。
(function(){
  var DOW=["日","月","火","水","木","金","土"];
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }

  var state={ kind:"nippo", openKey:null };

  function label(kind,key){
    if(key&&key.length===7){ var m=key.split("-"); return (+m[0])+"年"+(+m[1])+"月分"; }
    var p=key.split("-"), d=new Date(+p[0],p[1]-1,+p[2]);
    return (+p[1])+"月"+(+p[2])+"日（"+DOW[d.getDay()]+"）";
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

  function render(root,opt){
    opt=opt||{};
    var KINDS = opt.bu ? [["bu-nippo","日報"],["bu","面談前シート"]] : [["nippo","日報"],["geppo","月報"]];
    var names = KINDS.map(function(p){return p[0];});
    if(names.indexOf(state.kind)<0){ state.kind=names[0]; state.openKey=null; }
    root.textContent="";

    var seg=el("div","seg");
    KINDS.forEach(function(p){
      var b=el("button",state.kind===p[0]?"on":"",p[1]);
      b.type="button";
      b.addEventListener("click",function(){ state.kind=p[0]; state.openKey=null; render(root,opt); });
      seg.appendChild(b);
    });
    root.appendChild(seg);
    var kindLabel=(KINDS.filter(function(p){return p[0]===state.kind;})[0]||["",""])[1];

    var where=el("p","note-s", RMCDB.user
      ? "Discordでログイン中なので、どの端末からでも同じ記録が出ます"
      : (RMCDB.cloud ? "いまはこの端末の中だけに残しています。ログインすると、ほかの端末でも見られます"
                     : "この端末の中に残しています"));
    root.appendChild(where);

    var body=el("div"); root.appendChild(body);

    RMCDB.reports.list(state.kind).then(function(rows){
      body.textContent="";
      if(!rows.length){
        body.appendChild(el("p","note-s","まだ控えがありません。「"+kindLabel+"」を作ると、ここに残ります。"));
        return;
      }
      var card=el("div","card");
      var hd=el("div","chead");
      hd.appendChild(el("span",null,kindLabel+"の控え"));
      hd.appendChild(el("span","when",rows.length+"件"));
      card.appendChild(hd);

      var ul=el("ul","lrows");
      rows.forEach(function(r){
        var li=el("li","logrow");
        var btn=el("button","ltext");
        btn.type="button";
        btn.appendChild(el("b",null,label(r.kind,r.key)));
        btn.appendChild(el("small",null,head(r.body)));
        btn.addEventListener("click",function(){
          state.openKey = (state.openKey===r.key ? null : r.key);
          render(root,opt);
        });
        li.appendChild(btn);

        if(state.openKey===r.key){
          var box=el("div","logbody");
          box.appendChild(el("pre","out",r.body||"（空っぽです）"));
          var cp=el("button","btn","コピーする"); cp.type="button";
          var msg=el("p","note-s","");
          cp.addEventListener("click",function(){ copy(r.body||"",function(){ msg.textContent="コピーしました"; }); });
          box.appendChild(cp);
          var rm=el("button","btn sub","この控えを消す"); rm.type="button";
          rm.addEventListener("click",function(){
            if(!confirm(label(r.kind,r.key)+"の控えを消します。Discordに出したものは消えません。")) return;
            RMCDB.reports.remove(r.kind,r.key).then(function(){ state.openKey=null; render(root,opt); });
          });
          box.appendChild(rm);
          box.appendChild(msg);
          li.appendChild(box);
        }
        ul.appendChild(li);
      });
      card.appendChild(ul);
      body.appendChild(card);
    }, function(){
      body.textContent="";
      body.appendChild(el("p","note-s","記録を読み込めませんでした。通信を確かめて、もう一度開いてください。"));
    });
  }

  window.RMCMyLog = { render: render };
})();
