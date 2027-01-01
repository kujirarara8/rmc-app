// ブライトアップのポイント（RMCのポイントとは別に数える）。数えるのは置き場の my_bu_points。ここは読んで出すだけ。
(function(){
  var B=window.BU, DB=window.RMCDB; if(!B || !DB) return;
  // max … 1ヶ月の上限。点数を変える時は supabase/migration-bu-points.sql もそろえる
  var ITEMS=[
    { k:"nippo",   t:"日報を出した",           s:"日報",           u:"日", max:200, how:"1日10点・月200点まで", room:"1256758046068179109", go:"日報タスク✍" },
    { k:"sheet",   t:"面談前シートを作った",   s:"面談前シート",   u:"",   max:250, how:"月1回で250点（「コピー」か「控えだけ残す」を押すと入ります）", student:true },
    { k:"jisseki", t:"実績報告部屋に書いた",   s:"実績報告",       u:"",   max:50,  how:"月1回で50点（返信は入りません）", room:"1256762380860395521", go:"実績報告部屋🎉" },
    { k:"output",  t:"アウトプット部屋に書いた", s:"アウトプット", u:"日", max:100, how:"1日10点・月100点まで（返信は入りません）", room:"1515181755768770620", go:"アウトプット部屋" }
  ];
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function alum(){ return !!(window.BUModule && BUModule.isAlum()); }
  // 卒業生には面談が無いので、面談前シートは出さない（満点にも入れない）
  function items(){ var a=alum(); return ITEMS.filter(function(x){ return !(a && x.student); }); }
  function full(){ return items().reduce(function(s,x){ return s+x.max; },0); }

  function rpc(name){
    return DB.sb.rpc(name).then(function(r){ if(r.error) throw r.error; return r.data; });
  }
  // {rows, total}。ログイン前・読めない時は null
  function fetch(){
    if(!DB.sb || !DB.user) return Promise.resolve(null);
    return Promise.all([rpc("my_bu_points"),rpc("my_bu_points_all")]).then(function(a){
      var by={}; (a[0]||[]).forEach(function(r){ by[r.kind]=r; });
      var sum=(a[0]||[]).reduce(function(s,r){ return s+(r.pt|0); },0);
      return { by:by, sum:sum, total:a[1]|0 };
    }).catch(function(){ return null; });
  }
  function why(){
    if(DB.needLogin()) return "ログインすると点が見られます";
    return DB.settled ? "ポイントを読み込めませんでした" : "読み込んでいます";
  }
  function done(p){
    var a=items().filter(function(x){ return p.by[x.k] && p.by[x.k].n; })
      .map(function(x){ return x.s+(x.u ? p.by[x.k].n+x.u : ""); });
    return a.length ? a.join("・") : "これからたまります";
  }
  // tag を button にすると、枠ぜんぶが押せる。sub が無い時も1行ぶん空けて、読み込みの前後で高さを変えない
  function head(big,title,sub,tag){
    var w=el(tag||"div","streak bupt"), n=el("span","snum"), t=el("span","stx");
    n.appendChild(el("b",null,big)); n.appendChild(el("small",null,"点"));
    t.appendChild(el("span","sl",title)); t.appendChild(el("span","note-s",sub||"\u00a0"));
    w.appendChild(n); w.appendChild(t);
    if(tag==="button"){ w.type="button"; var g=el("span","bupt-ar","›"); g.setAttribute("aria-hidden","true"); w.appendChild(g);
      w.addEventListener("click",function(){ BUApp.show("points"); }); }
    return w;
  }

  // ホームに出す1枚。枠のどこを押しても、くわしい画面へ
  function card(){
    var c=el("div","card"), h=el("div","chead"), b=head("ー","読み込んでいます","","button");
    h.appendChild(el("span",null,"今月のポイント")); c.appendChild(h); c.appendChild(b);
    fetch().then(function(p){
      c.replaceChild(p ? head(String(p.sum), done(p), "満点は"+full()+"点", "button") : head("ー", why(), "", "button"), b);
    });
    return c;
  }

  // くわしい画面。先に同じ形の枠を出して、数字だけをあとから入れる
  var turn=0;
  function draw(root,p,wait){
    root.textContent="";
    var m=new Date().getMonth()+1;
    root.appendChild(p ? head(String(p.sum), m+"月のポイント", "満点は"+full()+"点。月が変わると0から数えます")
                       : head("ー", wait ? "読み込んでいます" : why()));
    if(!p && !wait && DB.needLogin()) root.appendChild(DB.loginButton());
    var ul=el("ul","plain ptlist");
    items().forEach(function(x){
      var r=p && p.by[x.k], n=r ? r.n|0 : 0, li=el("li", p && !n ? "off" : null), t=el("span","pn",x.t+(n && x.u ? "　"+n+x.u : ""));
      t.appendChild(el("small","bupt-how",x.how)); li.appendChild(t);
      li.appendChild(el("span","pp", p ? (r ? r.pt|0 : 0)+" 点" : "\u00a0")); ul.appendChild(li);
    });
    root.appendChild(ul);
    root.appendChild(el("p","bupt-total","ためた点　"+(p ? p.total+"点" : "ー")));
    root.appendChild(el("p","note","使い道は、決まったらお知らせします。RMCのポイントとは別です。Discordに書いた分は、数時間後に入ります。"));
    var ch=el("div","chips");
    items().forEach(function(x){ if(!x.room) return;
      var a=el("a","chip",x.go); a.href="https://discord.com/channels/"+B.guild+"/"+x.room; a.target="_blank"; a.rel="noopener"; a.style.textDecoration="none"; ch.appendChild(a); });
    root.appendChild(ch);
  }
  function render(root){
    var my=++turn; draw(root,null,true);
    fetch().then(function(p){ if(my===turn) draw(root,p,false); });
  }
  window.BUPoints={ card:card, render:render };
})();
