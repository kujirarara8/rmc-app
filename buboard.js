// ブライトアップ掲示板：RMCのホームの「次のZoom・月報の締切」のすぐ下に出す。中身は data.js の buBoard
(function(){
  var D=window.RMC, B=D.buBoard, box=document.getElementById("bu-board"); if(!B||!box) return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function link(c,x,u){var a=el("a",c,x);a.href=u;a.target="_blank";a.rel="noopener";return a;}
  // 締切の日まで、あと何日か（当日は「今日まで」）
  function left(day,now){
    var p=day.split("-"), n=Math.round((new Date(+p[0],p[1]-1,+p[2])-new Date(now.getFullYear(),now.getMonth(),now.getDate()))/86400000);
    return n>0?"あと"+n+"日":"今日まで";
  }
  // 右上の封筒の絵
  var LETTER='<svg viewBox="0 0 108 100" aria-hidden="true"><g transform="rotate(12 55 55)" stroke="#ad687a" stroke-width="1.15" stroke-linejoin="round"><path fill="#ebc5ce" d="M18 44L52 14Q55 12 58 14L91 44V88H18Z"/><rect x="26" y="26" width="57" height="55" rx="2" fill="#fffdfb"/><path d="M39 38h31M39 44h22" stroke="#d3a1a9"/><path fill="#f6dbe0" d="M18 44L55 68L91 44V87H18Z"/><path fill="#fbe7e9" d="M18 87L52 60Q55 58 58 60L91 87Z"/><circle fill="#91445d" cx="55" cy="62" r="8"/><circle fill="none" stroke="#eac0ca" stroke-width=".65" cx="55" cy="62" r="6"/><path stroke="#fff9ef" fill="none" d="M52 65l6-6m-3 3q-4 0-2-3m2 3q0 4 3 2"/></g><path d="M85 6q0 11-8 11 8 0 8 11 0-11 8-11-8 0-8-11M16 23q0 7-5 7 5 0 5 7 0-7 5-7-5 0-5-7" fill="#bc8393"/></svg>';
  // 題：「1/15（金）22:00…」で始まる行は、日付を大きく出す
  function title(t){
    var h=el("h3");
    t.split("\n").forEach(function(s){
      var m=/^(\d+\/\d+)（(.)）(\d+:\d+)(.*)$/.exec(s), r=el("span",m?"bd":"bt",m?null:s);
      if(m){r.appendChild(el("strong",null,m[1]));r.appendChild(el("em",null,"（"+m[2]+"）"));r.appendChild(document.createTextNode(m[3]));if(m[4])r.appendChild(el("em",null,m[4]));}
      h.appendChild(r);
    });
    return h;
  }
  var last="";
  function draw(at){
    var now=at||new Date(), posts=RMCDB.live(B.posts,now),
        talk=RMCDB.live(B.talks,now).filter(function(t){return t.url;}).sort(function(a,b){return (a.from||"")<(b.from||"")?1:-1;})[0];
    var key=JSON.stringify([posts,talk,posts.map(function(p){return p.deadline&&left(p.deadline,now);})]);
    if(key===last) return; last=key;
    box.textContent=""; box.hidden=!posts.length&&!talk; if(box.hidden) return;
    box.appendChild(el("h2",null,"ブライトアップ掲示板"));
    var cork=el("div","bucork"); box.appendChild(cork);
    posts.forEach(function(p){
      var c=el("article","bupost"); c.innerHTML=LETTER; c.appendChild(el("small",null,p.tag));
      if(p.deadline){var n=left(p.deadline,now), d=el("div","buleft",n==="今日まで"?"受付は":"締切まで"); d.appendChild(el("b",null,n)); c.appendChild(d);}
      c.appendChild(title(p.title)); c.appendChild(el("p",null,p.body));
      if(p.button) c.appendChild(link("bubtn",p.button,"https://discord.com/channels/"+D.guild+"/"+(p.room||B.room)));
      cork.appendChild(c);
    });
    if(talk){
      var a=link("butalk","",talk.url), th=el("span","thumb");
      if(talk.yt){var im=el("img");im.alt="";im.src="https://i.ytimg.com/vi/"+talk.yt+"/mqdefault.jpg";im.addEventListener("error",function(){im.remove();});th.appendChild(im);}
      th.appendChild(el("span","pl")); a.appendChild(th);
      var s=el("span"); s.appendChild(el("small",null,"新しい対談")); s.appendChild(el("b",null,talk.title)); a.appendChild(s); cork.appendChild(a);
    }
  }
  draw();
  // 出したままのアプリでも、時刻が来たら入れ替わるように
  setInterval(function(){if(!document.hidden)draw();},30000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden)draw();});
  window.RMCBuBoard={draw:draw};
})();
