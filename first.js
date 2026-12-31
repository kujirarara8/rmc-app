// 新しく入った期の「最初にやること」。ホームのいちばん上に出す。中身は data.js の firstSteps。
// 5期かどうかの名簿はアプリに無いので、「5期ではない方」を押すと消える。前からいる人（since より前に日報・月報がある人）には自動で出さない。
// 押した印は、この端末の中だけに残る。
(function(){
  var D=window.RMC, DB=window.RMCDB, U=window.RMCUI, F=D&&D.firstSteps, at=document.getElementById("install-card");
  if(!F||!DB||!U||!at) return;
  var el=U.el, KEY="rmc.first."+F.id, st={done:{},off:false}, open=-1, again=false, last="";
  try{var v=JSON.parse(localStorage.getItem(KEY)); if(v&&v.done) st=v;}catch(_){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(_){}}
  var box=el("section","nvse"); box.id="first-card"; box.hidden=true; at.insertAdjacentElement("afterend",box);

  function next(){for(var i=0;i<F.steps.length;i++) if(!st.done[i]) return i; return -1;}
  function count(){return F.steps.filter(function(_,i){return st.done[i];}).length;}
  function late(t){return DB.live([{until:F.due}],t).length===0;}
  function copy(text,b){
    function ok(){b.textContent="コピーしました"; setTimeout(function(){b.textContent=b.dataset.t;},2000);}
    function fb(){var a=el("textarea"),r=false;a.value=text;document.body.appendChild(a);a.select();try{r=document.execCommand("copy");}catch(_){}a.remove();if(r)ok();else b.textContent="コピーできませんでした。長押しで選んでください";}
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok,fb); else fb();
  }
  function detail(s,i){
    var d=el("div","fsin"); d.id="fs-in"+i;
    if(s.body) d.appendChild(el("p",null,s.body));
    if(s.how){var o=el("ol"); s.how.forEach(function(x){o.appendChild(el("li",null,x));}); d.appendChild(o);}
    if(s.copy){d.appendChild(el("pre",null,s.copy)); var c=U.inner("nvbtn sub",s.copyLabel,function(){copy(s.copy,c);}); c.dataset.t=s.copyLabel; d.appendChild(c);}
    if(s.button) d.appendChild(U.link("nvbtn",s.button,s.url||U.roomUrl(s.room)));
    return d;
  }
  function draw(t){
    var ended=DB.live([{until:F.until}],t).length===0;
    box.textContent=""; box.hidden=st.off||ended; if(box.hidden) return;
    var n=count(), all=n===F.steps.length, h=U.head(F.term+"のみなさんへ");
    box.appendChild(h);
    if(all&&!again){
      box.appendChild(el("p","fsbig","ありがとうございます！！"));
      box.appendChild(el("p","note",late(t)?F.thanksLate:F.thanks));
      box.appendChild(U.inner("nvmore","4つのお願いをもう一度見る",function(){again=true;draw();}));
      return;
    }
    h.appendChild(el("span","fsn",n+"／"+F.steps.length));
    box.appendChild(el("p","fslead","まずはこの"+F.steps.length+"つを、上から順番にお願いします"));
    box.appendChild(el("p","note",late(t)?F.lateText:F.dueText));
    var ul=el("ul","fsl");
    F.steps.forEach(function(s,i){
      var li=el("li",st.done[i]?"done":""), r=el("div","fsr"), k=el("input"), on=open===i;
      k.type="checkbox"; k.checked=!!st.done[i]; k.setAttribute("aria-label",s.title+"：終わった");
      k.addEventListener("change",function(){
        if(k.checked) st.done[i]=1; else delete st.done[i];
        save(); again=false; open=next(); draw();
        var f=box.querySelectorAll("input")[i]; if(f) f.focus({preventScroll:true});
      });
      var b=U.inner("fst",null,function(){open=on?-1:i;draw();var f=box.querySelectorAll(".fst")[i];if(f)f.focus({preventScroll:true});});
      b.setAttribute("aria-expanded",on); if(on) b.setAttribute("aria-controls","fs-in"+i);
      b.appendChild(el("b",null,"①②③④⑤⑥⑦⑧⑨"[i]+" "+s.title)); b.appendChild(el("small",null,s.small));
      r.appendChild(k); r.appendChild(b); li.appendChild(r); if(on) li.appendChild(detail(s,i)); ul.appendChild(li);
    });
    box.appendChild(ul);
    box.appendChild(el("p","note","終わったら、左の□を押してください"));
    DB.live(F.notes,t).forEach(function(x){box.appendChild(el("p","note",x.text));});
    box.appendChild(U.inner("nvmore",F.term+"ではない方は、ここを押すと消えます",function(){st.off=true;save();draw();}));
  }
  // 前からいる人には出さない（ログインしている時だけ分かる）
  function known(){
    if(!DB.user||st.off||count()) return;
    Promise.all([DB.discordPosts.dates("nippo"),DB.discordPosts.dates("geppo")]).then(function(r){
      var lim=new Date(F.since+"T00:00:00+09:00");
      if(r[0].concat(r[1]).some(function(x){return new Date(x)<lim;})){st.off=true;save();draw();}
    },function(){});
  }
  open=next(); draw(); DB.on("auth",known); known();
  // 開いたままでも、時刻が来たら言葉が入れ替わるように（変わった時だけ描き直す）
  function key(){return JSON.stringify([DB.live([{until:F.until}]).length,late(),DB.live(F.notes).length]);}
  last=key(); setInterval(function(){var k=key();if(k!==last){last=k;draw();}},30000);
  window.RMCFirst={draw:draw};
})();
