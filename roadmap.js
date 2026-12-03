// 90日ロードマップ：はじめの質問・今週のカード・わたしの90日・わたしの目標
// 答えと記録は、Discordでログインした人ごとにスプレッドシート（Apps Script）へ保存する。GitHubには書かない。
(function(){
  var D=window.RMC, R=window.RMCRoad;
  if(!R) return;
  var API=D.roadmapApi||"";
  var S={data:undefined,me:null,loading:false,error:"",week:0,saving:{}};
  var quiz={i:0,a:{},sent:false};

  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function link(cls,text,url){var a=el("a",cls,text);a.href=url;a.target="_blank";a.rel="noopener";return a;}
  function btn(cls,text,fn){var b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);return b;}
  function md(d){if(!d)return "";var p=String(d).split(/[-\/]/);return (+p[1])+"/"+(+p[2]);}
  function ymdJa(d){if(!d)return "";var p=String(d).split(/[-\/]/);return p[0]+"年"+(+p[1])+"月"+(+p[2])+"日";}
  function user(){return window.RMCUser||null;}
  function road(){return S.data&&R.roads[S.data.road];}
  function go(id){if(window.RMCGo)window.RMCGo(id);}

  // ---- 保存先とのやりとり ----
  function call(action,body){
    body=body||{}; body.action=action; body.token=(user()||{}).token;
    return fetch(API,{method:"POST",body:JSON.stringify(body)}).then(function(r){return r.json();}).then(function(j){
      if(!j.ok){var e=new Error(j.error||"error");e.code=j.error;throw e;}
      S.me=j.me; S.data=j.data; S.week=j.data?j.data.week:0; return j;
    });
  }
  function load(){
    if(!API||!user()||!user().token||S.loading) return;
    S.loading=true; S.error=""; renderAll();
    call("get").catch(function(e){S.error=e.code==="login"?"login":"net";}).then(function(){S.loading=false;renderAll();});
  }
  function save(key,action,body,after){
    S.saving[key]=true; renderAll();
    call(action,body).then(function(){S.saving[key]=false; if(after)after(); renderAll();})
      .catch(function(e){S.saving[key]=false; S.error=e.code==="login"?"login":(e.code==="empty"?"":"save"); renderAll();});
  }

  // ---- 週ごとの状態 ----
  function doneOf(n){var d=S.data;if(!d)return false;if(n===1)return !!d.posted;if(n===2)return !!d.goal2;return !!(d.weeks&&d.weeks[n]);}
  function doneCount(){var c=0;for(var n=1;n<=13;n++)if(doneOf(n))c++;return c;}
  function dueReviews(){var out=[];[30,60,90].forEach(function(d){if(S.week>=R.reviewWeek[d]&&!(S.data.reviews&&S.data.reviews[d]))out.push(d);});return out;}
  function goalNow(){var d=S.data,g=d.goal2;return g?{vision:g.vision,final:g.final,ninety:g.ninety}:{vision:d.answers.q5,final:d.answers.q6a,ninety:d.answers.q6b};}

  // ---- 週の部品（ホームとわたしの90日で同じもの） ----
  function videoButtons(w,box){
    w.links.forEach(function(n,i){var u=R.url(n);if(u)box.appendChild(link("btn",w.links.length>1?"動画を見る（"+n.replace(/^.*について/,"")+"）":"動画を見る",u));});
    if(w.more.length){var p=el("p","note","余裕があれば：");w.more.forEach(function(n,i){if(i)p.appendChild(document.createTextNode("／"));var u=R.url(n);p.appendChild(u?link("",n,u):document.createTextNode(n));});box.appendChild(p);}
  }
  function parts(n,box){
    var w=road().weeks[n-1], d=S.data;
    if(n===1){
      box.appendChild(link("btn","投稿する","https://discord.com/channels/"+D.guild+"/"+R.introRoom));
      box.appendChild(el("p","note","投稿したら押してください"));
      var on=!!d.posted;
      box.appendChild(btn("btn sub"+(on?" done":""),S.saving.w1?"保存しています…":(on?"✓ 投稿しました":"投稿した"),function(){save("w1","posted",{value:!on});}));
      return;
    }
    videoButtons(w,box);
    if(n===2){
      var g=goalNow();
      var f1=el("div","field"),l1=el("label",null,"ハンドメイドで、最終的になりたい姿"),t1=el("textarea");t1.value=g.vision||"";f1.appendChild(l1);f1.appendChild(t1);
      var gr=el("div","grid2");
      function num(label,v){var f=el("div","field"),l=el("label",null,label),i=el("input");i.type="text";i.inputMode="decimal";i.value=v||"";f.appendChild(l);f.appendChild(i);gr.appendChild(f);return i;}
      var i1=num("最終的に目指す月の売上（万円）",g.final), i2=num("この90日で目指す月の売上（万円）",g.ninety);
      var wrap=el("div","edit"); wrap.appendChild(f1); wrap.appendChild(gr); box.appendChild(wrap);
      var b=btn("btn",S.saving.w2?"保存しています…":"書き直して保存する",function(){
        var v={vision:t1.value.trim(),final:i1.value.trim(),ninety:i2.value.trim()};
        if(!v.vision&&!v.final&&!v.ninety){msg.textContent="3つとも空では保存できません";return;}
        save("w2","goal",{goal:v});
      });
      box.appendChild(b);
      var msg=el("p","note",d.goal2?"✓ "+md(d.goal2.at)+"に保存しました":""); box.appendChild(msg);
      return;
    }
    var rec=d.weeks&&d.weeks[n];
    var f=el("div","field"),l=el("label",null,"やったこと・決めたことを書く"),t=el("textarea");
    t.placeholder="例：決めたこと、やってみたこと、数字など"; t.value=rec?rec.text:"";
    f.appendChild(l);f.appendChild(t);box.appendChild(f);
    var m=el("p","note",rec?"✓ 記録しました（"+md(rec.at)+"）":"");
    box.appendChild(btn("btn",S.saving["w"+n]?"保存しています…":"記録する",function(){
      var v=t.value.trim(); if(!v){m.textContent="書いてから押してください";return;}
      save("w"+n,"week",{n:n,text:v});
    }));
    box.appendChild(m);
  }
  function reviewBlock(d,box,showAnswered){
    var r=S.data.reviews&&S.data.reviews[d];
    if(r){
      if(showAnswered){
        box.appendChild(el("p","note","答え："+r.value+"（"+md(r.at)+"）"));
        if(d===90){if(r.sales)box.appendChild(el("p","note","90日目の月商："+r.sales+"万円"));box.appendChild(btn("btn sub","わたしの90日のあゆみを見る",function(){go("ayumi");}));}
      }
      return;
    }
    var extra=null;
    if(d===90){ // 90日目だけ、いまの月商とひとことも聞く（あゆみのページに出す）
      extra={};
      var f1=el("div","field"),i1=el("input");i1.type="text";i1.inputMode="decimal";i1.placeholder="万円";
      f1.appendChild(el("label",null,"いまの月商（直近1ヶ月・万円）"));f1.appendChild(i1);box.appendChild(f1);
      var f2=el("div","field"),t2=el("textarea");t2.rows=3;t2.placeholder="できるようになったこと、うれしかったことなど";
      f2.appendChild(el("label",null,"90日をやってみて、ひとこと"));f2.appendChild(t2);box.appendChild(f2);
      extra.get=function(){return {sales:i1.value.replace(/[０-９．]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248);}).replace(/[^\d.]/g,""),note:t2.value.trim()};};
    }
    var row=el("div","grid2");
    ["できた","まだ"].forEach(function(v){row.appendChild(btn(v==="できた"?"btn":"btn sub",S.saving["r"+d]?"…":v,function(){
      var body={day:d,value:v}; if(extra){var x=extra.get();body.sales=x.sales;body.note=x.note;}
      save("r"+d,"review",body,d===90?function(){go("ayumi");window.scrollTo(0,0);}:null);
    }));});
    box.appendChild(row);
  }
  function dayOf(){ // 答えた日を1日目として、今日は何日目か（90まで）
    var p=String(S.data.answeredAt||"").split(/[-\/]/); if(p.length<3) return 0;
    var a=new Date(+p[0],+p[1]-1,+p[2]), t=new Date(); t=new Date(t.getFullYear(),t.getMonth(),t.getDate());
    return Math.max(1,Math.min(90,Math.round((t-a)/86400000)+1));
  }
  function day90(){var p=String(S.data.answeredAt||"").split(/[-\/]/);var a=new Date(+p[0],+p[1]-1,+p[2]+89);return a.getFullYear()+"-"+(a.getMonth()+1)+"-"+a.getDate();}
  function finished(){return !!(S.data&&S.data.reviews&&S.data.reviews[90]);}

  // ---- 状態の案内（ログイン・準備中・読み込み） ----
  function gateMsg(box){
    var u=user();
    if(!API){box.appendChild(el("p","nt","90日ロードマップは準備中です"));return true;}
    if(!u||!u.token||S.error==="login"){
      box.appendChild(el("p","tt","Discordでログインすると、あなた専用の90日が使えます"));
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

  // ---- ホーム ----
  function renderHome(){
    var root=document.getElementById("road-home"); if(!root) return; root.textContent="";
    if(!API) return; // 保存先が決まるまでホームには出さない
    var card=el("div","next"); root.appendChild(card);
    card.appendChild(el("p","lab","90日ロードマップ"));
    if(gateMsg(card)) return;
    if(!S.data){
      card.appendChild(el("p","tt","6つの質問に答えると、あなた専用の90日が出ます"));
      card.appendChild(el("p","nt","2分くらいで終わります"));
      card.appendChild(btn("btn","質問に答える",function(){quiz={i:0,a:{},sent:false};go("quiz");}));
      return;
    }
    var rd=road(), n=S.week, w=rd.weeks[n-1];
    if(finished()){
      card.querySelector(".lab").textContent=rd.name+"のロードマップ";
      card.appendChild(el("p","tt","90日、やり切りました"));
      card.appendChild(el("p","nt",md(S.data.answeredAt)+"から始めた90日の記録を、まとめて見られます"));
      card.appendChild(btn("btn","わたしの90日のあゆみを見る",function(){go("ayumi");}));
      homeTiles(root); return;
    }
    card.querySelector(".lab").textContent="今週（"+n+"週目）・"+rd.name+"のロードマップ";
    card.appendChild(el("p","tt",w.v));
    card.appendChild(el("p","nt","やること："+w.todo));
    var box=el("div","wkparts"); parts(n,box); card.appendChild(box);
    if(S.error==="save") card.appendChild(el("p","nt","保存できませんでした。もう一度押してください"));
    dueReviews().forEach(function(d){
      var c=el("div","card"); c.appendChild(el("div","chead",d+"日目の振り返り"));
      c.appendChild(el("p","meta-l",rd.reviews[d])); reviewBlock(d,c,false); root.appendChild(c);
    });
    homeTiles(root);
  }
  function homeTiles(root){
    var tl=el("div","tiles"); tl.style.marginTop="12px";
    tl.appendChild(btn("tile","わたしの90日",function(){go("road");}));
    tl.appendChild(btn("tile","わたしの目標",function(){go("goal");}));
    root.appendChild(tl);
  }

  // ---- はじめの質問 ----
  function renderQuiz(){
    var root=document.getElementById("quiz-root"); if(!root) return; root.textContent="";
    var tmp=el("div","next"); if(gateMsg(tmp)){root.appendChild(tmp);return;}
    if(S.data&&!quiz.sent){quiz.sent=true;}
    if(quiz.sent&&S.data){ // 結果
      var rd=road(), q3=S.data.answers.q3, v=R.pick[q3];
      root.appendChild(el("h2","sec first","ありがとうございました！"));
      var c=el("div","next");
      c.appendChild(el("p","lab","あなたのロードマップ")); c.appendChild(el("p","tt",rd.name));
      c.appendChild(el("p","lab","あなたの90日のテーマ")); c.appendChild(el("p","meta-l",rd.theme));
      c.appendChild(el("p","lab","90日後のゴール")); c.appendChild(el("p","meta-l",rd.goal));
      root.appendChild(c);
      if(v){var p=el("p","meta-l","「"+q3+"」に困っているあなたへ：まずは動画「");var u=R.url(v);p.appendChild(u?link("",v,u):document.createTextNode(v));p.appendChild(document.createTextNode("」もおすすめです"));root.appendChild(p);}
      root.appendChild(btn("btn","わたしの90日を見る",function(){go("road");}));
      return;
    }
    var Q=R.questions, i=quiz.i, q=Q[i];
    var head=el("div","chead"); head.appendChild(el("span",null,(i+1)+" / "+Q.length)); root.appendChild(head);
    var bar=el("div","qbar"), fill=el("i"); fill.style.width=((i+1)/Q.length*100)+"%"; bar.appendChild(fill); root.appendChild(bar);
    root.appendChild(el("p","big-t",q.text));
    var next;
    function ok(){var a=quiz.a;if(q.type==="money")return !!(String(a.q6a||"").trim()&&String(a.q6b||"").trim());return !!String(a[q.key]||"").trim();}
    if(q.type==="one"){
      var box=el("div","opts");
      q.options.forEach(function(o){box.appendChild(btn("chip"+(quiz.a[q.key]===o?" on":""),o,function(){quiz.a[q.key]=o;renderQuiz();}));});
      root.appendChild(box);
    } else if(q.type==="text"){
      var f=el("div","field"),t=el("textarea");t.placeholder=q.hint;t.value=quiz.a.q5||"";t.rows=5;
      t.addEventListener("input",function(){quiz.a.q5=t.value;next.disabled=!ok();});
      f.appendChild(el("label",null,q.hint));f.appendChild(t);root.appendChild(f);
    } else {
      var g=el("div","grid2");
      [["q6a","最終的に目指す月の売上"],["q6b","この90日で目指す月の売上"]].forEach(function(x){
        var f=el("div","field"),i2=el("input");i2.type="text";i2.inputMode="decimal";i2.placeholder="万円";i2.value=quiz.a[x[0]]||"";
        i2.addEventListener("input",function(){quiz.a[x[0]]=i2.value.replace(/[^\d.０-９．]/g,"").replace(/[０-９．]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248);});next.disabled=!ok();});
        f.appendChild(el("label",null,x[1]+"（万円）"));f.appendChild(i2);g.appendChild(f);
      });
      root.appendChild(g);
    }
    var nav=el("div","grid2");
    nav.appendChild(btn("btn sub","戻る",function(){if(i>0){quiz.i--;renderQuiz();}else go("home");}));
    var last=i===Q.length-1;
    next=btn("btn",last?(S.saving.start?"送っています…":"答えを送る"):"次へ",function(){
      if(!ok())return;
      if(!last){quiz.i++;renderQuiz();window.scrollTo(0,0);return;}
      quiz.sent=true;
      save("start","start",{answers:quiz.a},function(){window.scrollTo(0,0);});
    });
    next.disabled=!ok()||!!S.saving.start; nav.appendChild(next); root.appendChild(nav);
    if(S.error==="save") root.appendChild(el("p","note","送れませんでした。もう一度「答えを送る」を押してください"));
  }

  // ---- わたしの90日 ----
  function renderRoad(){
    var root=document.getElementById("road-root"); if(!root) return; root.textContent="";
    var top=el("div","next"); root.appendChild(top);
    if(gateMsg(top)) return;
    if(!S.data){top.appendChild(el("p","tt","まだ質問に答えていません"));top.appendChild(btn("btn","質問に答える",function(){quiz={i:0,a:{},sent:false};go("quiz");}));return;}
    var rd=road();
    top.appendChild(el("p","lab",rd.name+"のロードマップ"));
    top.appendChild(el("p","tt",rd.theme));
    top.appendChild(el("p","nt","90日後のゴール："+rd.goal));
    top.appendChild(el("p","nt","できた週："+doneCount()+" / 13"));
    top.appendChild(btn("btn sub","わたしの90日のあゆみを見る",function(){go("ayumi");}));
    var ul=el("ul","wk");
    function reviewRow(d){
      var li=el("li","rv"+(S.week>=R.reviewWeek[d]?"":" future"));
      var hd=el("div","wh"); hd.appendChild(el("div","d",d+"日目")); var b=el("div"); b.appendChild(el("div","t","振り返り")); b.appendChild(el("div","s",rd.reviews[d])); hd.appendChild(b); li.appendChild(hd);
      if(S.week>=R.reviewWeek[d]){var bx=el("div","wkparts");reviewBlock(d,bx,true);li.appendChild(bx);}
      ul.appendChild(li);
    }
    rd.weeks.forEach(function(w,k){
      var n=k+1, cls=n===S.week?"now":(n>S.week?"future":"");
      var li=el("li",cls);
      var hd=el("div","wh");
      var d=el("div","d",n+"週目"); if(doneOf(n)) d.appendChild(el("span","mk","✓ できた")); else if(n===S.week) d.appendChild(el("span","mk","今週"));
      hd.appendChild(d);
      var b=el("div"); b.appendChild(el("div","t",w.v)); b.appendChild(el("div","s","やること："+w.todo)); hd.appendChild(b);
      li.appendChild(hd);
      if(n<=S.week){var bx=el("div","wkparts");parts(n,bx);li.appendChild(bx);}
      ul.appendChild(li);
      [30,60,90].forEach(function(dd){if(R.reviewAfter[dd]===n)reviewRow(dd);});
    });
    root.appendChild(ul);
    if(S.error==="save") root.appendChild(el("p","note","保存できませんでした。もう一度押してください"));
  }

  // ---- わたしの目標 ----
  function renderGoal(){
    var root=document.getElementById("goal-root"); if(!root) return; root.textContent="";
    var tmp=el("div","next"); if(gateMsg(tmp)){root.appendChild(tmp);return;}
    if(!S.data){tmp.appendChild(el("p","tt","まだ質問に答えていません"));tmp.appendChild(btn("btn","質問に答える",function(){quiz={i:0,a:{},sent:false};go("quiz");}));root.appendChild(tmp);return;}
    var d=S.data, a=d.answers, g=goalNow(), rd=road();
    function item(ul,label,val){var li=el("li");li.appendChild(el("span","flabel",label));li.appendChild(el("div",null,val||"ー"));ul.appendChild(li);}
    root.appendChild(el("h2","sec first","目標"));
    var u1=el("ul","plain goal");
    item(u1,"ハンドメイドで、最終的になりたい姿",g.vision);
    item(u1,"最終的に目指す月の売上",g.final?g.final+"万円":"");
    item(u1,"この90日で目指す月の売上",g.ninety?g.ninety+"万円":"");
    root.appendChild(u1);
    if(d.goal2) root.appendChild(el("p","note",md(d.goal2.at)+"に書き直した目標です"));
    root.appendChild(el("h2","sec","入会時の答え"));
    var u2=el("ul","plain goal");
    item(u2,"入会時の月商（直近3ヶ月の平均）",a.q1); item(u2,"期間を決めた販売会",a.q2); item(u2,"いちばん困っていること",a.q3); item(u2,"商品を作っている人",a.q4);
    root.appendChild(u2);
    root.appendChild(el("h2","sec","毎週の記録"));
    var u3=el("ul","plain goal");
    if(S.week<3) u3.appendChild(el("li",null,"3週目から、毎週の記録がここに溜まっていきます"));
    for(var n=3;n<=S.week;n++){var r=d.weeks&&d.weeks[n];item(u3,n+"週目："+rd.weeks[n-1].v,r?r.text:"まだ記録していません");}
    root.appendChild(u3);
    root.appendChild(el("h2","sec","振り返りの記録"));
    var u4=el("ul","plain goal");
    [30,60,90].forEach(function(dd){var r=d.reviews&&d.reviews[dd];item(u4,dd+"日目",r?r.value+"（"+md(r.at)+"）":"まだ届いていません");});
    root.appendChild(u4);
    root.appendChild(el("p","note","答えた日："+ymdJa(d.answeredAt)));
  }

  // ---- わたしの90日のあゆみ（本人だけが見る、90日のまとめ） ----
  function renderAyumi(){
    var root=document.getElementById("ayumi-root"); if(!root) return; root.textContent="";
    var top=el("div","next"); root.appendChild(top);
    if(gateMsg(top)) return;
    if(!S.data){top.appendChild(el("p","tt","まだ質問に答えていません"));top.appendChild(btn("btn","質問に答える",function(){quiz={i:0,a:{},sent:false};go("quiz");}));return;}
    var d=S.data, a=d.answers, rd=road(), done=finished(), r90=d.reviews&&d.reviews[90], day=dayOf();
    top.appendChild(el("p","lab",rd.name+"のロードマップ"));
    top.appendChild(el("p","tt",done?"90日、やり切りました":day+"日目まで来ました"));
    top.appendChild(el("p","nt",md(d.answeredAt)+" 〜 "+md(day90())+(done?"":"（ゴールまで、あと"+(90-day)+"日）")));
    top.appendChild(el("p","nt","テーマ："+rd.theme));
    // 13週の印
    var ol=el("ol","marks");
    for(var n=1;n<=13;n++){var li=el("li",doneOf(n)?"on":(n>S.week?"future":""));li.appendChild(el("span","n",String(n)));li.appendChild(el("span","c",doneOf(n)?"✓":""));ol.appendChild(li);}
    root.appendChild(el("h2","sec first","できた週　"+doneCount()+" / 13"));
    root.appendChild(ol);
    function item(ul,label,val){var li=el("li");li.appendChild(el("span","flabel",label));li.appendChild(el("div",null,val||"ー"));ul.appendChild(li);}
    // はじめと、いま
    root.appendChild(el("h2","sec","はじめと、いま"));
    var u1=el("ul","plain goal");
    item(u1,"はじめの月商（直近3ヶ月の平均）",a.q1);
    item(u1,"90日目の月商",r90&&r90.sales?r90.sales+"万円":(done?"ー":"90日目の振り返りで書きます"));
    var target=(d.goal2&&d.goal2.ninety)||a.q6b;
    item(u1,"この90日で目指した月の売上",target?target+"万円":"");
    if(r90&&r90.sales&&target&&Number(r90.sales)>=Number(target)) u1.appendChild(el("li",null,"目指した売上に届きました"));
    item(u1,"はじめに書いた、なりたい姿",a.q5);
    if(d.goal2&&d.goal2.vision&&d.goal2.vision!==a.q5) item(u1,"2週目に書き直した、なりたい姿",d.goal2.vision);
    root.appendChild(u1);
    // 振り返り
    root.appendChild(el("h2","sec","振り返り"));
    var u2=el("ul","plain goal");
    [30,60,90].forEach(function(dd){var r=d.reviews&&d.reviews[dd];item(u2,dd+"日目："+rd.reviews[dd],r?r.value+"（"+md(r.at)+"）":(S.week>=R.reviewWeek[dd]?"まだ答えていません":"これから"));});
    root.appendChild(u2);
    if(r90&&r90.note){root.appendChild(el("h2","sec","90日をやってみて"));var u3=el("ul","plain goal");item(u3,md(r90.at),r90.note);root.appendChild(u3);}
    // 毎週の記録
    var recs=[]; if(d.posted) recs.push([1,"自己紹介を投稿して、表示名を変えました"]);
    if(d.goal2) recs.push([2,"目標を書き直しました（"+md(d.goal2.at)+"）"]);
    for(var k=3;k<=13;k++){var w=d.weeks&&d.weeks[k];if(w)recs.push([k,w.text]);}
    root.appendChild(el("h2","sec","毎週の記録　"+recs.length+"件"));
    var u4=el("ul","plain goal");
    if(!recs.length) u4.appendChild(el("li",null,"記録すると、ここに溜まっていきます"));
    recs.forEach(function(x){item(u4,x[0]+"週目："+rd.weeks[x[0]-1].v,x[1]);});
    root.appendChild(u4);
    if(!done) root.appendChild(btn("btn sub","わたしの90日にもどる",function(){go("road");}));
  }

  function renderAll(){renderHome();renderQuiz();renderRoad();renderGoal();renderAyumi();}
  document.addEventListener("rmc-auth",function(){load();});
  document.addEventListener("rmc-screen",function(e){if(e.detail==="quiz"&&S.data&&!quiz.sent)quiz.sent=true;renderAll();});
  window.RMCRoadState=S; // 確認用
  renderAll(); load();
})();
