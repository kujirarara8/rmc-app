// ブライトアップのポイント（RMCのポイントとは別に数える）。数えるのは置き場の my_bu_points。ここは読んで出すだけ。
(function(){
  var B=window.BU, DB=window.RMCDB; if(!B || !DB) return;
  // max … 1ヶ月の上限。点数を変える時は supabase/migration-bu-points.sql もそろえる
  var ITEMS=[
    { k:"nippo",   t:"日報を出した",           s:"日報",           u:"日", max:200, how:"1日10点・月200点まで", room:"1256758046068179109", go:"日報タスク✍" },
    { k:"sheet",   t:"面談前シートを作った",   s:"面談前シート",   u:"",   max:250, how:"月1回で250点", student:true },
    { k:"jisseki", t:"実績報告部屋に書いた",   s:"実績報告",       u:"",   max:50,  how:"月1回で50点", room:"1256762380860395521", go:"実績報告部屋🎉" },
    { k:"output",  t:"アウトプット部屋に書いた", s:"アウトプット", u:"日", max:100, how:"1日10点・月100点まで", room:"1515181755768770620", go:"アウトプット部屋" }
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
  function head(big,title,sub){
    var w=el("div","streak bupt"), n=el("div","snum"), t=el("div","stx");
    n.appendChild(el("b",null,big)); n.appendChild(el("small",null,"点"));
    t.appendChild(el("p","sl",title)); if(sub) t.appendChild(el("p","note-s",sub));
    w.appendChild(n); w.appendChild(t); return w;
  }

  // ホームに出す1枚
  function card(){
    var c=el("div","card"), h=el("div","chead"), b=el("button","when","くわしく見る ›"), box=el("div");
    b.type="button"; b.addEventListener("click",function(){ BUApp.show("points"); });
    h.appendChild(el("span",null,"今月のポイント")); h.appendChild(b); c.appendChild(h); c.appendChild(box);
    fetch().then(function(p){
      box.appendChild(p ? head(String(p.sum), done(p), "満点は"+full()+"点") : head("ー", why()));
    });
    return c;
  }

  // 「くわしく見る」の画面
  var turn=0;
  function render(root){
    var my=++turn; root.textContent="";
    fetch().then(function(p){
      if(my!==turn) return;
      var m=new Date().getMonth()+1;
      root.appendChild(p ? head(String(p.sum), m+"月のポイント", "満点は"+full()+"点。月が変わると0から数えます") : head("ー", why()));
      if(!p && DB.needLogin()) root.appendChild(DB.loginButton());
      var ul=el("ul","plain ptlist");
      items().forEach(function(x){
        var r=p && p.by[x.k], n=r ? r.n|0 : 0, li=el("li", p && !n ? "off" : null), t=el("span","pn",x.t+(n && x.u ? "　"+n+x.u : ""));
        t.appendChild(el("small","bupt-how",x.how)); li.appendChild(t);
        li.appendChild(el("span","pp", p ? (r ? r.pt|0 : 0)+" 点" : "")); ul.appendChild(li);
      });
      root.appendChild(ul);
      if(p) root.appendChild(el("p","bupt-total","ためた点　"+p.total+"点"));
      root.appendChild(el("p","note",(p ? "ためた点は、月が変わっても消えません。" : "")+"使い道は、決まったらお知らせします。RMCのポイントとは別に数えています。"));
      var ch=el("div","chips");
      items().forEach(function(x){ if(!x.room) return;
        var a=el("a","chip",x.go); a.href="https://discord.com/channels/"+B.guild+"/"+x.room; a.target="_blank"; a.rel="noopener"; a.style.textDecoration="none"; ch.appendChild(a); });
      root.appendChild(ch);
      root.appendChild(el("p","note-s","Discordに書いた分は、数時間後に入ります。実績報告とアウトプットは、ほかの方への返信は数えません。"
        +(alum() ? "" : "面談前シートは、アプリで作って「コピー」か「控えだけ残す」を押すと入ります。")));
    });
  }
  window.BUPoints={ card:card, render:render };
})();
