// ロードマップシート：授業を見たあとに、ワーク1〜4を書いていくページ（#road）とホームのカード
// 書いた内容は、Discordでログインした人ごとにスプレッドシート（Apps Script）へ保存する。GitHubには書かない。
(function(){
  var D=window.RMC, X=window.RMCSheet;
  if(!X) return;
  var API=D.roadmapApi||"";
  var S={data:undefined,loading:false,error:"",tab:0,state:""}; // state: saving / saved / failed
  var pendF={}, pendT=false, timer=null, inflight=false;
  var TABS=["はじめに"].concat(X.works.map(function(w){return w.short;})).concat(["ワーク4"]);
  var ALLIDS=[]; X.works.forEach(function(w){w.steps.forEach(function(s){s.items.forEach(function(it){ALLIDS.push(it.id);});});});

  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function btn(cls,text,fn){var b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);return b;}
  function user(){return window.RMCUser||null;}
  function go(id){if(window.RMCGo)window.RMCGo(id);}
  function fields(){return (S.data&&S.data.fields)||{};}
  function tasks(){
    if(!S.data) S.data={fields:{},tasks:null};
    if(!S.data.tasks) S.data.tasks=X.roadEx.map(function(x){return {proj:x.proj,t:x.t,s:x.s,p:x.p,a:"",d:"",l:x.l,m:x.m};});
    return S.data.tasks;
  }

  // ---- 保存先とのやりとり ----
  function call(body){
    body.token=(user()||{}).token;
    return fetch(API,{method:"POST",body:JSON.stringify(body)}).then(function(r){return r.json();}).then(function(j){
      if(!j.ok){var e=new Error(j.error||"error");e.code=j.error;throw e;}
      return j;
    });
  }
  function load(){
    if(!API||!user()||!user().token||S.loading) return;
    S.loading=true; S.error=""; renderAll();
    call({action:"get"}).then(function(j){if(!j.sheet){S.old=true;return;}S.data=j.data||{fields:{},tasks:null};})
      .catch(function(e){S.error=e.code==="login"?"login":"net";})
      .then(function(){S.loading=false;renderAll();});
  }
  // 書くたびに少し待ってから、変わった所だけ送る
  function queue(){clearTimeout(timer);timer=setTimeout(flush,1200);setState("saving");}
  function flush(){
    if(inflight){queue();return;}
    var f=pendF, t=pendT; pendF={}; pendT=false;
    if(!Object.keys(f).length&&!t){setState("saved");return;}
    var body={action:"save",fields:f}; if(t) body.tasks=tasks();
    inflight=true;
    call(body).then(function(j){
      inflight=false;
      if(j.data){S.data.startedAt=j.data.startedAt;S.data.updatedAt=j.data.updatedAt;}
      setState(Object.keys(pendF).length||pendT?"saving":"saved"); renderHome();
    }).catch(function(e){
      inflight=false;
      Object.keys(f).forEach(function(k){if(!(k in pendF))pendF[k]=f[k];}); if(t)pendT=true; // 次に送り直す
      if(e.code==="login") S.error="login";
      setState("failed");
    });
  }
  function setField(id,v){fields()[id]=v;pendF[id]=v;queue();}
  function touchTasks(){pendT=true;queue();}
  function setState(s){S.state=s;var n=document.getElementById("sheet-state");if(n){n.textContent=stateText();n.className="note"+(s==="failed"?" warn":"");}}
  function stateText(){return S.state==="saving"?"保存しています…":S.state==="saved"?"保存しました":S.state==="failed"?"保存できませんでした。電波のよいところで、もう一度書き足すか「もう一度保存」を押してください":"";}
  window.addEventListener("pagehide",function(){if(timer){clearTimeout(timer);flush();}});

  // ---- 数え方 ----
  function filled(w){var c=0,n=0;w.steps.forEach(function(s){s.items.forEach(function(it){n++;if((fields()[it.id]||"").trim())c++;});});return [c,n];}
  function filledAll(){var c=0;ALLIDS.forEach(function(id){if((fields()[id]||"").trim())c++;});return c;}
  function taskCount(){var t=(S.data&&S.data.tasks)||[],n=0,d=0;t.forEach(function(k){if(!k.proj){n++;if(k.s==="完了")d++;}});return [d,n];}

  // ---- 状態の案内（ログイン・準備中・読み込み） ----
  function gateMsg(box){
    var u=user();
    if(!API||S.old){box.appendChild(el("p","nt","ロードマップシートは準備中です"));return true;}
    if(!u||!u.token||S.error==="login"){
      box.appendChild(el("p","tt","Discordでログインすると、あなたのシートに書けます"));
      box.appendChild(btn("btn","Discordでログイン",function(){
        try{localStorage.removeItem("rmc-session-v1");}catch(_){}
        if(window.RMCLogin)window.RMCLogin();
      }));
      var sa=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true;
      if(sa) box.appendChild(el("p","nt","ホーム画面のアプリからログインできないときは、SafariやChromeでこのページを開いてください"));
      return true;
    }
    if(S.data===undefined){box.appendChild(el("p","nt",S.error?"読み込めませんでした。電波のよいところで開き直してください":"読み込んでいます…"));if(S.error)box.appendChild(btn("btn sub","もう一度読み込む",load));return true;}
    return false;
  }

  // ---- ホームのカード ----
  function renderHome(){
    var root=document.getElementById("road-home"); if(!root) return; root.textContent="";
    if(!API||S.old) return; // 保存先がまだ前の形（90日ロードマップ）のあいだはホームに出さない
    var card=el("div","next"); root.appendChild(card);
    card.appendChild(el("p","lab","ロードマップシート"));
    if(gateMsg(card)) return;
    var c=filledAll(), td=taskCount();
    if(!c&&!(S.data&&S.data.updatedAt)){
      card.appendChild(el("p","tt","授業を見たら、ワークに書いていきましょう"));
      card.appendChild(el("p","nt","「次に何をやるか」を自分で決めるためのシートです。授業を1つ見たら、ワークを1つ。"));
      card.appendChild(btn("btn","シートを開く",function(){S.tab=0;go("road");}));
      return;
    }
    card.appendChild(el("p","tt","ワーク1〜3："+c+" / "+ALLIDS.length+" 項目"));
    card.appendChild(el("p","nt","ワーク4：タスク "+td[0]+" / "+td[1]+" 完了"));
    var next=0; X.works.some(function(w,i){var f=filled(w);if(f[0]<f[1]){next=i+1;return true;}return false;});
    card.appendChild(btn("btn",next?X.works[next-1].short+"の続きを書く":"ワーク4を開く",function(){S.tab=next||4;go("road");}));
  }

  // ---- シートのページ ----
  function tabsBar(root){
    var t=el("div","wtabs");
    TABS.forEach(function(n,i){t.appendChild(btn("chip"+(i===S.tab?" on":""),n,function(){S.tab=i;renderSheet();window.scrollTo(0,0);}));});
    root.appendChild(t);
  }
  function intro(root){
    var c=el("div","next");
    c.appendChild(el("p","tt","「次に何をやるか」を、自分で決めるためのシートです"));
    c.appendChild(el("p","nt","授業を1つ見たら、つながるワークを1つ。全部を一度に埋めなくて大丈夫です。"));
    root.appendChild(c);
    root.appendChild(el("h2","sec","使い方"));
    var ul=el("ul","plain");
    ["各ワークの「見る授業」を見る","見終わったら、そのワークの欄を埋める（記入例も参考に）","決めたことは「ワーク4」にプロジェクトとタスクで書いて、進み具合を記録する"].forEach(function(t,i){ul.appendChild(el("li",null,(i+1)+". "+t));});
    root.appendChild(ul);
    root.appendChild(el("p","note","書いた内容は自動で保存されます。講師も見られるので、相談や添削のときにそのまま使えます。"));
    X.works.forEach(function(w,i){var f=filled(w);root.appendChild(btn("btn sub",w.short+"："+w.name+"（"+f[0]+" / "+f[1]+"）",function(){S.tab=i+1;renderSheet();window.scrollTo(0,0);}));});
    var td=taskCount();
    root.appendChild(btn("btn sub","ワーク4：ロードマップ（タスク "+td[0]+" / "+td[1]+" 完了）",function(){S.tab=4;renderSheet();window.scrollTo(0,0);}));
  }
  function work(root,w){
    root.appendChild(el("h2","sec first",w.title));
    root.appendChild(el("p","note",w.desc));
    var c=el("div","next"); c.appendChild(el("p","lab","見る授業")); var ls=el("div","lessons");
    w.lessons.forEach(function(l){var a=el("a",null,"▶ "+l.name);a.href=l.url;a.target="_blank";a.rel="noopener";ls.appendChild(a);});
    c.appendChild(ls); root.appendChild(c);
    w.steps.forEach(function(s){
      root.appendChild(el("h2","sec",s.head));
      s.items.forEach(function(it){
        var f=el("div","field"), l=el("label",null,it.label), t=el("textarea");
        t.value=fields()[it.id]||""; t.rows=Math.min(6,Math.max(2,it.ex.split("\n").length+1));
        t.addEventListener("input",function(){setField(it.id,t.value);});
        f.appendChild(l);f.appendChild(t);
        var ex=el("p","ex"); ex.appendChild(el("b",null,"記入例：")); ex.appendChild(document.createTextNode(it.ex)); f.appendChild(ex);
        root.appendChild(f);
      });
    });
    var i=X.works.indexOf(w);
    root.appendChild(btn("btn sub",(i<X.works.length-1?X.works[i+1].short:"ワーク4")+"へ進む",function(){S.tab=i+2;renderSheet();window.scrollTo(0,0);}));
  }
  function road(root){
    root.appendChild(el("h2","sec first","ワーク4　ロードマップ（やることの記録）"));
    root.appendChild(el("p","note","授業を見て決めたことを「プロジェクト」と「タスク」で書きます。最初は記入例が入っているので、書き換えるか消して使ってください。"));
    var list=tasks(), box0=el("div");
    list.forEach(function(k,i){
      var box=el("div","task"+(k.proj?" proj":""));
      var t=el("input","t");t.value=k.t;t.placeholder=k.proj?"プロジェクト名":"タスク";t.oninput=function(){k.t=t.value;touchTasks();};box.appendChild(t);
      var g=el("div","row3");
      function sel(opts,v,on,label){var w=el("div");w.appendChild(el("span","flabel",label));var s=el("select");opts.forEach(function(o){var op=el("option",null,o||"ー");op.value=o;if(o===v)op.selected=true;s.appendChild(op);});s.onchange=function(){on(s.value);touchTasks();};w.appendChild(s);g.appendChild(w);}
      function dt(v,on,label){var w=el("div");w.appendChild(el("span","flabel",label));var d=el("input");d.type="date";d.value=v||"";d.onchange=function(){on(d.value);touchTasks();};w.appendChild(d);g.appendChild(w);}
      sel(X.status,k.s,function(v){k.s=v;},"ステータス");
      sel(["A","B","C"],k.p,function(v){k.p=v;},"優先度");
      dt(k.a,function(v){k.a=v;},"始めた日");
      dt(k.d,function(v){k.d=v;},"やった日");
      box.appendChild(g);
      var lw=el("div","lw"); lw.appendChild(el("span","flabel","参考にした授業"));
      var ls=el("select"); [""].concat(X.lessons.map(function(l){return l.name;})).forEach(function(o){var op=el("option",null,o||"ー");op.value=o;if(o===k.l)op.selected=true;ls.appendChild(op);});
      ls.onchange=function(){k.l=ls.value;touchTasks();}; lw.appendChild(ls); box.appendChild(lw);
      var m=el("textarea");m.placeholder="感想・メモ";m.value=k.m||"";m.oninput=function(){k.m=m.value;touchTasks();};box.appendChild(m);
      box.appendChild(btn("del","この行を消す",function(){list.splice(i,1);touchTasks();renderSheet();}));
      box0.appendChild(box);
    });
    root.appendChild(box0);
    var add=el("div","grid2");
    add.appendChild(btn("btn sub","プロジェクトを足す",function(){list.push({proj:true,t:"",s:"未着手",p:"B",a:"",d:"",l:"",m:""});touchTasks();renderSheet();}));
    add.appendChild(btn("btn sub","タスクを足す",function(){list.push({proj:false,t:"",s:"未着手",p:"B",a:"",d:"",l:"",m:""});touchTasks();renderSheet();}));
    root.appendChild(add);
  }
  function renderSheet(){
    var root=document.getElementById("road-root"); if(!root) return; root.textContent="";
    var top=el("div","next"); if(gateMsg(top)){root.appendChild(top);return;}
    tabsBar(root);
    var body=el("div"); root.appendChild(body);
    if(S.tab===0) intro(body); else if(S.tab<=X.works.length) work(body,X.works[S.tab-1]); else road(body);
    var st=el("p","note",stateText()); st.id="sheet-state"; if(S.state==="failed") st.className="note warn"; root.appendChild(st);
    if(S.state==="failed") root.appendChild(btn("btn sub","もう一度保存",function(){flush();}));
  }

  function renderAll(){renderHome();renderSheet();}
  document.addEventListener("rmc-auth",function(){load();});
  document.addEventListener("rmc-screen",function(e){if(e.detail==="road")renderSheet();});
  window.RMCSheetState=S; // 確認用
  renderAll(); load();
})();
