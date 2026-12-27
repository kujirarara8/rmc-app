// はじめの12ステップ：2つの質問に答えて育てる子を選ぶと「いまの1つ」が出る。日数は決めず、90日の計画は育て切ったあとにロードマップシートで立てる。
// 「できた」の時に決めたことを1行残す。その答えはロードマップシートの画面に並び、欄ごとにコピーできる。何をやるかは本人に聞かず、アプリが出す。中身の文は road90-data.js。
// 順番は決まっているが、遅れは数えない。できたら次へ進み、別のものを先にやってもよい。
(function(){
  var R=window.RMCRoad90, D=window.RMC, DB=window.RMCDB, H=window.RMCHam;
  if(!R||!D||!DB||!H) return;
  var data=null, loaded=false, form=null, msg="", busy=false, over=null, seq=0, an={id:"",t:""}, fresh=0, eating=false, eatT, care=false, again=false, talk=false, memo={t:"",i:-1};

  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function btn(c,x,fn){var b=el("button",c,x);b.type="button";b.addEventListener("click",fn);return b;}
  function link(c,x,u){var a=el("a",c,x);a.href=u;a.target="_blank";a.rel="noopener";return a;}
  function go(id){if(window.RMCGo)window.RMCGo(id);}
  function ymd(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
  function toD(s){var p=String(s).split("-");return new Date(+p[0],p[1]-1,+p[2]);}
  function md(s){var p=String(s).split("-");return (+p[1])+"/"+(+p[2]);}
  function url(n){var x=R.L[n];return x?"https://utage-system.com/members/"+R.site+"/course/"+x[0]+"/lesson/"+x[1]:"";}
  function worry(){return R.worries.filter(function(w){return w[0]===data.worry;})[0]||R.worries[0];}
  function roadKey(){var k="0-10";R.sales.forEach(function(s){if(s[0]===data.sales)k=s[1];});return k;}
  function road(){return R.roads[roadKey()];}

  // やることの一覧：1つ目は困りごとから出す「最初にやること」、2つ目に困りごとに合う授業、あとは売上別の順番
  function items(){
    var w=worry(), hit=-1;
    var ws=road().weeks.map(function(x,i){return x;});
    ws.forEach(function(x,i){if(x[0]===w[1])hit=i;});
    if(hit>0) ws.unshift(ws.splice(hit,1)[0]);
    return [{id:"step",todo:data.step,v:[w[3]||w[1]],more:[]}].concat(ws.map(function(x){
      return {id:x[0],todo:x[1],v:x[2]||[x[0]],more:x[3]||[]};
    }));
  }
  function current(){
    var l=items(), un=l.filter(function(x){return !data.done[x.id];});
    return un.filter(function(x){return x.id===data.pick;})[0]||un[0]||null;
  }
  // 育った数（0〜12）。売り上げの段や最初にやることを変えても、できた分は減らさない
  function doneN(){return Math.min(12,Object.keys(data.done).length);}
  // ---- 育てているハムスター ----
  function pick(h){return h&&H.K[h.kind]?h:{kind:"gold",name:"",wear:null};}
  function ham(){return pick(data.ham);}
  function hamName(){return ham().name||H.K[ham().kind].n;}
  // もらったおしゃれ。大人になって自分で選んだら、選んだものを着せる
  function wears(){
    var n=doneN(), h=ham();
    if(n>=12&&h.wear) return h.wear;
    return H.EV.filter(function(e,i){return e&&e[2]&&n>=i;}).map(function(e){return e[2];});
  }
  function room(root){
    var d=el("div"), n=data?doneN():0, x=data&&current();
    d.innerHTML=H.scene({n:n,kind:data?ham().kind:"kin",wear:data?wears():[],fresh:fresh,eat:eating,cheeks:!!(x&&data.seen[x.id]&&!eating),
      label:data?(n<2?H.AGE[n]:hamName()+"。"+H.AGE[n])+"。"+n+"個できました":"ハムスターの卵"});
    root.appendChild(d.firstChild);
    var ps=data?(data.past||[]).filter(function(p){return p.ham;}):[];
    if(ps.length){
      var f=el("div","r90pals"); f.appendChild(el("span","nt","これまでの子"));
      ps.slice(-6).forEach(function(p){var h=pick(p.ham), i=el("span","r90pal"); i.innerHTML=H.icon(h.kind,h.wear||[]); i.appendChild(el("small",null,h.name||H.K[h.kind].n)); f.appendChild(i);});
      root.appendChild(f);
    }
  }
  function kinds(now,fn){
    var g=el("div","r90kinds"); g.setAttribute("role","group"); g.setAttribute("aria-label","ハムスターの種類");
    Object.keys(H.K).forEach(function(k){var b=btn(k===now?"on":"","",function(){fn(k);}); b.innerHTML=H.icon(k); b.appendChild(el("span",null,H.K[k].n.replace("ブルー","ブルー\u200b"))); b.setAttribute("aria-pressed",k===now); g.appendChild(b);});
    return g;
  }
  function nameField(v,fn){
    var f=el("div","field"), l=el("label",null,"名前（あとからでもつけられます）"), i=el("input"); i.type="text"; i.maxLength=10; i.value=v; l.htmlFor=i.id="r90name"; i.autocomplete="off";
    i.addEventListener("input",function(){fn(i.value.trim());}); f.appendChild(l); f.appendChild(i); return f;
  }
  // お世話：名前・おしゃれ・卵からやり直す。「これでいい」を押すまでは保存しない
  var draft=null;
  function careCard(root){
    var c=el("div","next r90"), n=doneN(), h=ham();
    if(!draft) draft={kind:h.kind,name:h.name||"",wear:wears().slice()};
    c.appendChild(el("p","lab","お世話"));
    var keepHam=data.ham; data.ham=draft; room(c); data.ham=keepHam;
    c.appendChild(nameField(draft.name,function(v){draft.name=v;}));
    if(n<2){ c.appendChild(el("p","flabel","生まれるまでは、種類を変えられます")); c.appendChild(kinds(draft.kind,function(k){draft.kind=k;draw();})); }
    if(n>=12){
      c.appendChild(el("p","flabel","おしゃれ（いくつでも重ねられます）"));
      var o=el("div","r90chips"); o.setAttribute("role","group");
      Object.keys(H.WEAR).forEach(function(w){var on=draft.wear.indexOf(w)>=0, b=btn("chip"+(on?" on":""),H.WEAR[w],function(){if(on)draft.wear.splice(draft.wear.indexOf(w),1);else draft.wear.push(w);draw();});b.setAttribute("aria-pressed",on);o.appendChild(b);});
      c.appendChild(o);
    } else c.appendChild(el("p","nt","大人になると、おしゃれを自分で選べます"));
    var g=el("div","grid2");
    g.appendChild(btn("btn sub","やめる",function(){draft=null;care=again=false;window.scrollTo(0,0);draw();}));
    g.appendChild(btn("btn","これでいい",function(){data.ham={kind:draft.kind,name:draft.name,wear:n>=12?draft.wear:null};draft=null;care=again=false;window.scrollTo(0,0);keep("保存しました！！");}));
    c.appendChild(g);
    if(!again) c.appendChild(btn("r90link","卵からやり直す",function(){again=true;draw();var b=document.getElementById("r90again");if(b)b.scrollIntoView({block:"center"});}));
    else {
      var q=el("div","r90again"); q.id="r90again"; q.setAttribute("role","alert");
      q.appendChild(el("p","tt","本当に、卵からやり直しますか？"));
      q.appendChild(el("p","nt","いまの"+n+"個の「できた」は0に戻ります。"+(n<2?"":hamName()+"は「これまでの子」に残ります。")+"書いた答えも残ります。質問に答え終わるまでは、いまのままです"));
      var g2=el("div","grid2");
      g2.appendChild(btn("btn","やめておく",function(){again=false;draw();}));
      g2.appendChild(btn("btn sub","本当にやり直す",function(){draft=null;care=again=false;startForm(false);draw();window.scrollTo(0,0);}));
      q.appendChild(g2); c.appendChild(q);
    }
    root.appendChild(c);
  }
  // ---- 保存 ----
  function keep(note,news){
    seq++; busy=true; msg=""; fresh=0; draw();
    return DB.road.save(data).then(function(){busy=false;msg=note||"";fresh=news||0;draw();fresh=0;});
  }
  function reload(){
    var my=++seq;
    return DB.road.get().then(function(x){
      if(my!==seq) return;
      if(x&&!data&&form&&!form.edit) form=null;   // 置き場に続きがあった時は、出していた質問をしまう
      if(!x||!data){memo={t:"",i:-1};an={id:"",t:""};} data=x; if(data) data.seen=data.seen||{}; else care=false;
      loaded=true; safeDraw();
      if(!DB.user) over=null;
      if(DB.shop&&DB.user) DB.shop.amAdmin().then(function(ok){
        if(!ok){over=null;return;}
        if(my===seq) DB.road.overview().then(function(o){if(my===seq){over=o;safeDraw();}});
      });
    });
  }
  // 文字を打っている最中は描き直さない（キーボードが閉じてしまうため）。手が離れたら描く
  function safeDraw(){
    var a=document.activeElement, r=document.getElementById("road90-root");
    if(a&&(r.contains(a)||document.getElementById("road-home").contains(a))&&/^(TEXTAREA|SELECT|INPUT)$/.test(a.tagName)) a.addEventListener("blur",function(){setTimeout(draw,300);},{once:true});
    else draw();
  }
  function saveNote(box){
    if(DB.road.where==="cloud"||!data) return;
    if(DB.road.where==="wait"){box.appendChild(el("p","note","いまはこの端末に残しています。つながったら自動で保存し直します"));return;}
    box.appendChild(el("p","note","いまはこの端末だけに残しています。ログインすると、スマホを変えても続きから見られます"));
    if(DB.needLogin()) box.appendChild(DB.loginButton());
  }

  // ---- いまの1つ ----
  function lessonLinks(x,box){
    x.v.forEach(function(n){var u=url(n);if(u)box.appendChild(link("btn sub","▶ 授業を見る：「"+n+"」",u));});
    if(x.more.length){
      var p=el("p","note","余裕があれば：");
      x.more.forEach(function(n,i){if(i)p.appendChild(document.createTextNode("／"));p.appendChild(link("",n,url(n)));});
      box.appendChild(p);
    }
  }
  function copy(t){
    function fb(){var a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");}catch(_){}document.body.removeChild(a);}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).catch(fb);else fb();
  }
  function ask(x){
    copy("【12ステップの相談】\nいまやっていること："+(x?x.todo:"12個ぜんぶ終わりました")+"\n\n相談したいこと：\n");
    window.open("https://discord.com/channels/"+D.guild+"/"+R.askRoom,"_blank","noopener");
    if(x) data.ask[x.id]=ymd(new Date());
    keep("相談の文をコピーしました。Discordの「雑談・質問部屋」に貼って、続きを書いて送ってください");
  }
  // ---- 講師に相談してみる：その月の添削会の日程と、相談内容のメモ（メモは本人だけが見られる） ----
  function memos(){return data.memos||(data.memos=[]);}
  function talkBtn(){
    var b=btn("btn sub"+(talk?" on":""),"講師に相談してみる",function(){talk=!talk;msg="";draw();}); b.setAttribute("aria-expanded",talk); return b;
  }
  // 自分が出られる添削会だけ：全体の回と、自分の売り上げの回
  function reviewDays(){
    var k=Object.keys(D.bandRooms).filter(function(b){return D.bandRooms[b].label===data.sales;})[0];
    return D.events.filter(function(e){return e.kind==="添削会"&&(!e.bands||!e.bands.length||e.bands.indexOf(k)>=0);})
      .sort(function(a,b){return (a.date+(a.time||""))<(b.date+(b.time||""))?-1:1;});
  }
  function ended(e){var d=toD(e.date), t=(e.end||e.time||"23:59").split(":"); d.setHours(+t[0]+(e.end||!e.time?0:1),+t[1]); return d<new Date();}
  function talkBox(c,x,home){
    var ms=memos(), left=ms.filter(function(m){return !m.ok;});
    if(!talk){
      if(left.length) c.appendChild(btn("r90link","講師への相談メモが"+left.length+"件あります",function(){talk=true;draw();}));
      return;
    }
    var box=el("div","r90talk"), now=new Date(), ym=ymd(now).slice(0,7), m=now.getMonth()+1, nm=m%12+1, all=reviewDays();
    var mine=all.filter(function(e){return e.date.slice(0,7)===ym;}), later=all.filter(function(e){return e.date.slice(0,7)>ym;});
    function list(t,l){
      box.appendChild(el("p","r90k",t));
      var u=el("ul","r90days");
      l.forEach(function(e){
        var p=ended(e), li=el("li",p?"past":"");
        li.appendChild(el("b",null,md(e.date)+"（"+"日月火水木金土"[toD(e.date).getDay()]+"）"+(e.time?e.time+"〜":"")));
        li.appendChild(el("span",null,e.title+"　担当："+e.who+(p?"　終わりました":"")+(e.note?"　"+e.note:"")));
        u.appendChild(li);
      });
      box.appendChild(u);
    }
    if(mine.length) list(m+"月の添削会",mine); else box.appendChild(el("p","nt",m+"月の添削会の日程は、決まるとここに出ます"));
    if(later.length) list("このあとの添削会",later);
    else if(mine.length&&mine.every(ended)) box.appendChild(el("p","nt",m+"月の添削会はすべて終わりました。"+nm+"月の日程は、決まるとここに出ます。先にメモしておけます"));

    var f=el("div","field"), l=el("label",null,"相談したいことのメモ"), t=el("textarea"), full=memo.i<0&&ms.length>=30;
    l.htmlFor=t.id="r90memo"+(home?"H":""); t.rows=3; t.maxLength=500; t.value=memo.t; t.placeholder="例：商品の写真が暗く見えます。どこを直すといいですか？";
    var sv=btn("btn",memo.i<0?"メモを残す":"この内容で書き直す",function(){
      var v=memo.t.trim(); if(!v) return;
      if(memo.i>=0&&ms[memo.i]) ms[memo.i].t=v; else ms.push({t:v,at:ymd(new Date()),todo:x?x.todo:""});
      memo={t:"",i:-1}; keep("メモを残しました。添削会の時に、ここから見られます");
    });
    sv.disabled=busy||full||!memo.t.trim();
    t.addEventListener("input",function(){memo.t=t.value;sv.disabled=busy||full||!t.value.trim();});
    f.appendChild(l); f.appendChild(t); box.appendChild(f); box.appendChild(sv);
    if(memo.i>=0) box.appendChild(btn("r90link","書き直すのをやめる",function(){memo={t:"",i:-1};draw();}));
    if(full) box.appendChild(el("p","nt","メモは30件までです。相談できたメモを消すと、また書けます"));
    box.appendChild(el("p","nt","メモは、あなただけが見られます。添削会で講師に話す時に使ってください"));

    function row(m,to){
      var i=ms.indexOf(m), li=el("li"), g=el("div","r90acts");
      if(m.todo) li.appendChild(el("span","nt",md(m.at)+"　"+m.todo)); li.appendChild(el("div","r90memo",m.t));
      function act(n,fn){var b=btn("r90link",n,fn);b.disabled=busy;g.appendChild(b);}
      if(!m.ok){
        act("相談できた",function(){m.ok=ymd(new Date());memo={t:"",i:-1};keep("相談できました！！");});
        act("書き直す",function(){memo={t:m.t,i:i};draw();var q=document.getElementById("r90memo"+(home?"H":""));if(q)q.focus();});
      } else {
        act("まだに戻す",function(){delete m.ok;keep();});
        act("消す",function(){ms.splice(i,1);memo={t:"",i:-1};keep("メモを消しました");});
      }
      li.appendChild(g); to.appendChild(li);
    }
    if(left.length){box.appendChild(el("p","r90k","これから相談すること"));var u1=el("ul","r90memos");left.forEach(function(m){row(m,u1);});box.appendChild(u1);}
    var ok=ms.filter(function(m){return m.ok;});
    if(ok.length){var d=el("details","r90det"), u2=el("ul","r90memos");d.appendChild(el("summary",null,"相談できたメモ　"+ok.length+"件"));ok.forEach(function(m){row(m,u2);});d.appendChild(u2);box.appendChild(d);}
    box.appendChild(btn("r90link","とじる",function(){talk=false;draw();}));
    c.appendChild(box);
  }
  // ---- 1行の答え：「できた」の前に、決めたこと・やってみたことを残す ----
  function answers(){return data.ans||(data.ans={});}
  function how(x){return R.how[x.id]||R.how.step;}
  function openAns(x,k){
    var a=answers()[x.id]; an={id:x.id,t:a?a.t:""}; msg=""; draw();
    var t=document.getElementById("r90an"+k); if(t) t.focus();
  }
  function ansForm(x,c,k,first){
    var w=how(x), f=el("div","field r90an"), l=el("label",null,w[0]), t=el("textarea"), g=el("div","grid2");
    l.htmlFor=t.id="r90an"+k; t.rows=2; t.maxLength=200; t.value=an.t; t.placeholder=(w===R.how.step?"":"例：")+w[1];
    var ok=btn("btn",first?"残して、できた！":"書き直す",function(){
      var v=an.t.trim(); if(!v) return;
      answers()[x.id]={t:v,at:ymd(new Date()),q:w[0],todo:x.todo}; an={id:"",t:""};
      if(first) finish(x); else keep("書き直しました");
    });
    ok.disabled=busy||!an.t.trim();
    t.addEventListener("input",function(){an.t=t.value;ok.disabled=busy||!t.value.trim();});
    f.appendChild(l); f.appendChild(t); c.appendChild(f);
    if(first) c.appendChild(el("p","nt","1行で大丈夫です。あとでロードマップシートに写せます"));
    g.appendChild(btn("btn sub","やめる",function(){an={id:"",t:""};draw();})); g.appendChild(ok); c.appendChild(g);
  }
  function finish(x){
    var was=doneN(); clearTimeout(eatT); eating=false;
    data.done[x.id]=ymd(new Date()); delete data.ask[x.id]; if(data.pick===x.id) data.pick="";
    var n=doneN(); keep(n>was?H.EV[n][1]:"できました！！",n>was?n:0);
  }
  function watched(x){
    data.seen[x.id]=ymd(new Date());
    if(doneN()<2){keep("卵をあたためました！！");return;}
    clearTimeout(eatT); eating=true;
    keep("ひまわりの種を食べています");
    eatT=setTimeout(function(){eating=false;if(!busy&&!form&&!care){msg="ほおぶくろが、ぱんぱんになりました！！";safeDraw();}},1600);
  }
  function weekCard(root,home){
    var c=el("div","next r90"), x=current(), all=12, n=doneN();
    c.appendChild(el("p","lab","はじめの12ステップ"));
    room(c);
    var nm=el("div","r90name"); nm.appendChild(el("b",null,n<2?H.AGE[n]:hamName()+"（"+H.AGE[n]+"）")); nm.appendChild(btn("r90link","お世話",function(){draft=null;again=false;care=true;go("road");draw();window.scrollTo(0,0);})); c.appendChild(nm);
    var bar=el("div","qbar"), i=el("i"), half=x&&n<12&&data.seen[x.id]?.4:0; i.style.width=Math.round((n+half)/all*100)+"%"; bar.appendChild(i); c.appendChild(bar);
    c.appendChild(el("p","nt",all+"個のうち"+n+"個できました"));
    if(msg) c.appendChild(el("p","r90msg",msg));
    if(x){
      c.appendChild(el("p","r90k",n?"次の1つ":"まずは、この1つ"));
      c.appendChild(el("p","tt",x.todo));
      if(data.ask[x.id]) c.appendChild(el("p","nt",md(data.ask[x.id])+"に相談の文をコピーしました"));
      if(n<12) c.appendChild(el("p","nt","できると、"+H.EV[n+1][0]));
      lessonLinks(x,c);
      if(x.id==="step"){
        var os=worry()[2];
        c.appendChild(btn("r90link","ほかのことにする",function(){changeStep(os[(os.indexOf(data.step)+1)%os.length]);keep("こちらにします");}));
      }
      var sn=!!data.seen[x.id], g=el("div","grid2"), w=btn("btn sub",sn?"✓ 授業を見た":"授業を見た",function(){watched(x);}), b=btn("btn",busy?"保存しています…":"できた",function(){openAns(x,home?"H":"");});
      b.disabled=busy; w.disabled=busy||sn; g.appendChild(w); g.appendChild(b); if(an.id===x.id) ansForm(x,c,home?"H":"",true); else c.appendChild(g);
    } else {
      c.appendChild(el("p","tt",all+"個ぜんぶ、できました！！"));
      c.appendChild(el("p","nt","書いた答えを持って、ロードマップシートへ進みましょう"));
    }
    var g2=el("div","grid2 r90ask"), a=btn("btn sub","みんなに相談してみる",function(){ask(x);}); a.disabled=busy;
    g2.appendChild(a); g2.appendChild(talkBtn()); c.appendChild(g2);
    talkBox(c,x,home);
    if(home){
      c.appendChild(btn("btn sub","12個の全部を見る・順番を変える",function(){go("road");}));
      c.appendChild(el("p","nt",n<12?"ロードマップシートは、ハムスターを育て切ってから見ると、もっと埋めやすくなります":"育て切った今なら、ロードマップシートが埋めやすくなっています！！"));
      c.appendChild(btn("r90link","ロードマップシートを見る",function(){go("sheet");}));
    }
    saveNote(c); root.appendChild(c);
  }

  // ---- ロードマップシートの案内：先に12個で手を動かすと、シートに書く材料がそろう。先に見ることは止めない ----
  function sheetCard(root){
    var n=doneN(), c=el("div","next r90");
    c.appendChild(el("p","lab","ロードマップシート"));
    c.appendChild(el("p","tt",n<12?"ハムスターを育て切ってから見ると、もっと埋めやすくなります！！":"育て切った今なら、シートが埋めやすくなっています！！"));
    c.appendChild(el("p","nt",n<12?"12個で残した答えが、そのままシートの下書きになります。あと"+(12-n)+"個です。先に見ても大丈夫です":"12個で残した答えを写しながら、シートに書いてみましょう。これからの90日に何をやるかを、自分で決められるようになります"));
    c.appendChild(btn(n<12?"btn sub":"btn",n<12?"シートを見てみる":"シートを埋める",function(){go("sheet");}));
    root.appendChild(c);
  }

  // ---- 2つの質問 ----
  function blank(){return {i:0,vision:"",own:false,sales:"",worry:"",kind:"",name:"",edit:false};}
  function startForm(edit){
    form=blank(); form.edit=!!edit;
    if(data) ["vision","sales","worry"].forEach(function(k){form[k]=data[k]||"";});
    form.own=!!form.vision&&R.visions.indexOf(form.vision)<0;
    msg="";
  }
  function chips(list,key){
    var o=el("div","r90chips"); o.setAttribute("role","group");
    list.forEach(function(t){var b=btn("chip"+(form[key]===t?" on":""),t,function(){form[key]=t;draw();});b.setAttribute("aria-pressed",form[key]===t);o.appendChild(b);});
    return o;
  }
  function area(key,label,ph,next){
    var f=el("div","field"), l=el("label",null,label), t=el("textarea"); t.id="r90"+key; l.htmlFor=t.id;
    t.rows=3; t.maxLength=1000; t.placeholder=ph; t.value=form[key];
    t.addEventListener("input",function(){form[key]=t.value;next.disabled=!ready();});
    f.appendChild(l); f.appendChild(t); return f;
  }
  function ready(){
    return form.i===0?!!form.vision.trim():form.i===1?!!(form.sales&&form.worry):!!form.kind;
  }
  // 最初にやることを入れ替える。前のができていたら、育った分として残す
  function changeStep(t){
    var k="step "+data.done.step+" "+data.step;
    if(data.done.step){data.done[k]=data.done.step;if(answers()[k.slice(0,4)])data.ans[k]=data.ans.step;delete data.done.step;}
    data.step=t; delete data.ask.step; delete data.seen.step; delete answers().step;
  }
  function submit(){
    var t=ymd(new Date()), old=data;
    if(old&&form.edit){
      var moved=old.worry!==form.worry; old.vision=form.vision.trim(); old.sales=form.sales; old.worry=form.worry;
      if(moved) changeStep(worry()[2][0]);
    } else {
      var past=old?(old.past||[]).concat([{vision:old.vision,sales:old.sales,worry:old.worry,step:old.step,start:old.start,done:old.done,ans:old.ans,ham:doneN()<2?undefined:{kind:ham().kind,name:ham().name||"",wear:wears()}}]):[];
      data={v:1,vision:form.vision.trim(),sales:form.sales,worry:form.worry,step:R.worries.filter(function(w){return w[0]===form.worry;})[0][2][0],start:t,pick:"",done:{},seen:{},ask:{},ans:{},past:past,memos:old?memos():[],ham:{kind:form.kind,name:form.name,wear:null}};
    }
    var e=form.edit; form=null; window.scrollTo(0,0);
    keep(e?"書き直しました":"始まりました！！ まずは、下の1つだけで大丈夫です");
  }
  function drawForm(root){
    var c=el("div","r90form"), all=form.edit?2:3, last=form.i===all-1, next=btn("btn",last?(form.edit?"この内容で書き直す":"育て始める"):"次へ",function(){
      if(!ready()) return;
      if(last) submit(); else {form.i++;draw();window.scrollTo(0,0);}
    });
    c.appendChild(el("p","note",(form.i+1)+" / "+all));
    var bar=el("div","qbar"), i=el("i"); bar.style.margin="6px 0 18px"; i.style.width=Math.round((form.i+1)/all*100)+"%"; bar.appendChild(i); c.appendChild(bar);
    if(form.i===0){
      c.appendChild(el("p","big-t","ハンドメイドで送りたい毎日は？"));
      c.appendChild(el("p","flabel","いちばん近いものを1つ選んでください"));
      var vs=chips(R.visions,"vision");
      [].forEach.call(vs.children,function(b){b.addEventListener("click",function(){if(form.own){form.own=false;draw();}});});
      var ow=btn("chip"+(form.own?" on":""),"自分の言葉で書く",function(){if(!form.own){form.own=true;form.vision="";}draw();var t=document.getElementById("r90vision");if(t)t.focus();});
      ow.setAttribute("aria-pressed",form.own); vs.appendChild(ow); c.appendChild(vs);
      if(form.own) c.appendChild(area("vision","なりたい姿","例：子どもが帰る15時までに作業を終えて、夕方は家族と過ごす",next));
    } else if(form.i===1){
      c.appendChild(el("p","big-t","いまは、どのあたりですか？"));
      c.appendChild(el("p","flabel","直近3ヶ月の平均月商")); c.appendChild(chips(R.sales.map(function(x){return x[0];}),"sales"));
      c.appendChild(el("p","flabel","なりたい姿までに、いちばん困っていること（近いもので大丈夫です）")); c.appendChild(chips(R.worries.map(function(x){return x[0];}),"worry"));
    } else {
      c.appendChild(el("p","big-t","どの子を育てますか？"));
      c.appendChild(kinds(form.kind,function(k){form.kind=k;var y=window.scrollY;draw();window.scrollTo(0,y);}));
      c.appendChild(nameField(form.name,function(v){form.name=v;}));
    }
    next.disabled=!ready();
    var g=el("div","grid2");
    g.appendChild(btn("btn sub","戻る",function(){if(form.i>0){form.i--;draw();}else{form=null;if(!data)go("home");draw();}}));
    g.appendChild(next); c.appendChild(g);
    c.appendChild(el("p","note","書いた文は、あなただけが見られます。始めた日・できた数・「みんなに相談してみる」を押した印は、声をかけるために運営も見ます"));
    root.appendChild(c);
  }

  // ---- 12個の全部 ----
  function drawList(root){
    var cur=current(), ul=el("ul","wk");
    root.appendChild(el("h2","sec",road().name+"の順番"));
    root.appendChild(el("p","note","テーマ："+road().theme+"。気になるものがあれば、先にやっても大丈夫です"));
    items().forEach(function(x,k){
      var dn=data.done[x.id], li=el("li",cur&&cur.id===x.id?"now":""), h=el("div","wh"), d=el("div","d",String(k+1));
      if(dn) d.appendChild(el("span","mk","✓ "+md(dn))); else if(cur&&cur.id===x.id) d.appendChild(el("span","mk","いまここ"));
      h.appendChild(d);
      var b=el("div"); b.appendChild(el("div","t",x.todo));
      var s=el("div","s"); x.v.forEach(function(n,i){if(i)s.appendChild(document.createTextNode("／"));s.appendChild(link("","▶ "+n,url(n)));}); b.appendChild(s);
      var a=answers()[x.id];
      if(dn&&an.id===x.id) ansForm(x,b,"L",false);
      else if(a){ b.appendChild(el("div","r90memo",a.t)); if(dn) b.appendChild(btn("r90link","答えを書き直す",function(){openAns(x,"L");})); }
      if(dn) b.appendChild(btn("r90link","できたを取り消す",function(){delete data.done[x.id];keep();}));
      else if(!cur||cur.id!==x.id) b.appendChild(btn("r90link","これを先にやる",function(){data.pick=x.id;keep("こちらを先にやります").then(function(){window.scrollTo(0,0);});}));
      h.appendChild(b); li.appendChild(h); ul.appendChild(li);
    });
    root.appendChild(ul);
  }
  // ---- ロードマップシートの画面に、12ステップの答えを欄ごとに並べる ----
  function drawAnswers(){
    var root=document.getElementById("road90-answers"); if(!root) return; root.textContent="";
    if(!data) return;
    var src=data, past=data.past||[], last;
    if(!Object.keys(data.ans||{}).length&&past.length&&Object.keys(past[past.length-1].ans||{}).length) src=past[past.length-1];
    var S=R.sheet, rows=[], lasts=Object.keys(R.roads).map(function(k){var w=R.roads[k].weeks;return w[w.length-1][0];});
    function put(f,l,v){if(v&&v!=="まだよくわからない") rows.push([f,l,v]);}
    put(S.vision,"送りたい毎日",src.vision); put(S.worry,"いちばん困っていること",src.worry); put(S.sales,"平均月商",src.sales);
    var a=src.ans||{}, ord=src===data?items().map(function(x){return x.id;}):[];
    Object.keys(a).sort(function(p,q){var i=ord.indexOf(p),j=ord.indexOf(q);return (i<0?99:i)-(j<0?99:j);}).forEach(function(k){
      put(S[k]||(lasts.indexOf(k)>=0?S.last:S.other),/^step/.test(k)?a[k].todo:a[k].q,a[k].t);
    });
    if(!rows.length) return;
    rows=rows.map(function(w,i){return [w,i];}).sort(function(p,q){return p[0][0].slice(0,4)===q[0][0].slice(0,4)?p[1]-q[1]:p[0][0]<q[0][0]?-1:1;}).map(function(p){return p[0];});
    root.appendChild(el("h2","sec",src===data?"12ステップで書いたこと":"前の子の時に書いたこと"));
    root.appendChild(el("p","note","シートのどの欄に使えるかを、上に書いています。コピーして貼ってください"));
    var said=el("p","r90said"); said.setAttribute("role","status");
    var u=el("ul","r90memos");
    rows.forEach(function(w){
      var li=el("li"); li.appendChild(el("span","r90k",w[0])); li.appendChild(el("div","nt",w[1])); li.appendChild(el("div","r90memo",w[2]));
      var g=el("div","r90acts"), b=btn("r90link","コピーする",function(){copy(w[2]);[].forEach.call(u.querySelectorAll("button"),function(o){o.textContent="コピーする";});b.textContent="✓ コピーしました";}); g.appendChild(b); li.appendChild(g); u.appendChild(li);
    });
    root.appendChild(u);
    root.appendChild(btn("btn sub","ぜんぶまとめてコピーする",function(){copy(rows.map(function(w){return "【"+w[0]+"】\n"+w[1]+"："+w[2];}).join("\n\n"));said.textContent="コピーしました";}));
    root.appendChild(said);
  }
  function drawMine(root){
    root.appendChild(el("h2","sec","わたしが書いたこと"));
    var ul=el("ul","plain goal");
    function row(l,v){var li=el("li");li.appendChild(el("span","flabel",l));li.appendChild(el("div",null,v||"ー"));ul.appendChild(li);}
    row("なりたい姿",data.vision); row("はじめの月商",data.sales); row("いちばん困っていること",data.worry); row("最初にやること",data.step);
    root.appendChild(ul);
    root.appendChild(btn("btn sub","書き直す",function(){startForm(true);draw();window.scrollTo(0,0);}));
    if(doneN()>=12) root.appendChild(btn("btn sub","もう1匹、育てる",function(){startForm(false);draw();window.scrollTo(0,0);}));
  }
  // 管理者だけに出る：だれが始めたか
  function drawOver(root){
    if(!over) return;
    var on=over.filter(function(o){return o.started;}), off=over.filter(function(o){return !o.started;}), as=on.filter(function(o){return o.asking;});
    root.appendChild(el("h2","sec","始めた人（管理者だけに見えます）"));
    root.appendChild(el("p","meta-l","アプリにログインした"+over.length+"人のうち、"+on.length+"人が始めました"));
    function det(t,l,f){var d=el("details","r90det");d.appendChild(el("summary",null,t+"　"+l.length+"人"));var u=el("ul","plain");l.forEach(function(o){u.appendChild(el("li",null,f(o)));});d.appendChild(u);root.appendChild(d);}
    det("みんなに相談した",as,function(o){return o.name+"　"+(o.asking==="step"?"最初にやること":o.asking);});
    det("始めた",on,function(o){return o.name+"　"+md(o.started)+"から・"+o.done+"個できた";});
    det("まだの人",off,function(o){return o.name;});
  }

  function draw(){
    var h=document.getElementById("road-home"), r=document.getElementById("road90-root");
    h.textContent=""; r.textContent=""; drawAnswers();
    if(!loaded) return;
    if(!data){
      var c=el("div","next r90");
      c.appendChild(el("p","lab","はじめの12ステップ"));
      room(c);
      c.appendChild(el("p","tt","2つ答えて、ハムスターを育てる"));
      c.appendChild(el("p","nt","やることを1つずつお伝えします。日数の決まりはないので、自分のペースで大丈夫です。進めるほど、卵から大きくなっていきます"));
      c.appendChild(btn("btn","2つの質問に答える",function(){startForm(false);go("road");}));
      c.appendChild(btn("r90link","ロードマップシートを見る",function(){go("sheet");}));
      h.appendChild(c);
      if(!form) form=blank();
    } else weekCard(h,true);
    if(care&&data&&!form) careCard(r);
    else if(form) drawForm(r);
    else {
      weekCard(r,false); sheetCard(r); drawList(r); drawMine(r);
    }
    drawOver(r);
  }
  document.addEventListener("rmc-screen",function(e){if(e.detail!=="road"&&e.detail!=="sheet"&&(msg||care||talk||an.id)){msg="";an={id:"",t:""};talk=false;care=again=false;draft=null;draw();}});
  document.addEventListener("rmc-screen",function(e){if(e.detail==="sheet")drawAnswers();});
  DB.on("auth",reload);
  DB.ready.then(function(){if(!loaded)reload();});
})();
