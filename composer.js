// 日報・月報をポチポチで作る。入力は端末の中だけに保存し、Discordへはコピーして貼る
(function(){
  var D = window.RMC;
  var DOW=["日","月","火","水","木","金","土"];
  function h(tag,attrs,kids){
    var e=document.createElement(tag);
    for(var k in (attrs||{})){
      if(k==="class")e.className=attrs[k];
      else if(k.indexOf("on")===0)e.addEventListener(k.slice(2),attrs[k]);
      else if(k==="text")e.textContent=attrs[k];
      else e.setAttribute(k,attrs[k]);
    }
    (kids||[]).forEach(function(c){if(c!=null)e.appendChild(typeof c==="string"?document.createTextNode(c):c);});
    return e;
  }
  function load(key,def){try{var v=localStorage.getItem(key);return v?JSON.parse(v):def;}catch(_){return def;}}
  function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch(_){}}
  function num(v){var n=parseFloat(String(v||"").replace(/[,，¥円]/g,""));return isNaN(n)?null:n;}
  function yen(n){return "¥"+Math.round(n).toLocaleString("ja-JP");}
  function copy(text,done){
    function fb(){var t=document.createElement("textarea");t.value=text;document.body.appendChild(t);t.select();try{document.execCommand("copy");}catch(_){}document.body.removeChild(t);done();}
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done,fb);else fb();
  }
  function room(id){return "https://discord.com/channels/"+D.guild+"/"+id;}
  function roomId(label){for(var i=0;i<D.rooms.length;i++)if(D.rooms[i].label===label)return D.rooms[i].id;}

  // ブライトアップで使うときの行き先。opt.bu が true のときだけ使う
  function buRoom(kind){
    var B=window.BU; if(!B) return null;
    if(kind==="nippo") return "https://discord.com/channels/"+B.guild+"/"+B.roomIds.nippo;
    try{ var v=localStorage.getItem("bu.myroom"); if(v) return JSON.parse(v)||null; }catch(_){}
    return null;
  }

  // ---------- 共通の入力部品 ----------
  function textField(label,get,set,opt){
    opt=opt||{};
    var inp=h(opt.area?"textarea":"input",{type:"text",placeholder:opt.ph||""});
    if(opt.numeric){inp.setAttribute("inputmode","decimal");}
    inp.value=get()||"";
    inp.addEventListener("input",function(){set(inp.value);opt.onchange&&opt.onchange();});
    return h("div",{class:"field"},[h("label",{text:label}),inp]);
  }
  function stepField(label,get,set,onchange){
    var inp=h("input",{type:"text",inputmode:"numeric",placeholder:"0"});
    inp.value=get()==null?"":get();
    inp.addEventListener("input",function(){set(inp.value);onchange&&onchange();});
    return h("div",{class:"field"},[h("label",{text:label}),inp]);
  }
  function chipRow(list,onpick,isOn){
    var row=h("div",{class:"chips"});
    list.forEach(function(t){row.appendChild(h("button",{type:"button",class:"chip"+(isOn&&isOn(t)?" on":""),onclick:function(){onpick(t);},text:t}));});
    return row;
  }
  // keep: 控えを残す関数（Promiseを返す）。渡すと、コピーのたびに「わたしの記録」へ控えが残る
  // dest: 文字列ならRMCの部屋の名前、{label,url} なら好きな行き先。url が無ければコピーだけにする
  function outputBox(getText,dest,keep){
    var pre=h("pre",{class:"out"});
    var msg=h("p",{class:"note-s"});
    var label = typeof dest==="string" ? dest : (dest&&dest.label)||"";
    var url   = typeof dest==="string" ? room(roomId(dest)) : (dest&&dest.url)||"";
    function remember(after){
      if(!keep){ msg.textContent=after; return; }
      keep(getText()).then(function(){ msg.textContent=after+"　控えも残しました"; },
                           function(){ msg.textContent=after; });
    }
    var wrap=h("div",{},[
      h("p",{class:"flabel",text:"できあがり"}),pre,
      url?h("button",{type:"button",class:"btn",text:"コピーして"+label+"を開く",onclick:function(){
        copy(getText(),function(){remember("コピーしました。Discordの入力欄に貼って送ってください。");});
        window.open(url,"_blank","noopener");
      }}):h("span"),
      h("button",{type:"button",class:"btn sub",text:"コピーだけする",onclick:function(){copy(getText(),function(){remember("コピーしました。");});}}),
      keep?h("button",{type:"button",class:"btn sub",text:"控えだけ残す",onclick:function(){
        keep(getText()).then(function(){msg.textContent="控えに残しました。ホームの「わたしの記録」で見られます";},
                             function(){msg.textContent="残せませんでした。通信を確かめてください";});
      }}):h("span"),
      msg]);
    wrap.refresh=function(){pre.textContent=getText();};
    wrap.refresh();
    return wrap;
  }
  function todayKey(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function ymOf(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); }
  // どの月の月報か。提出は毎月25日〜翌月5日なので、25日からはその月、24日までは前の月の分にする
  function monthKey(){
    var d=new Date();
    return ymOf(d.getDate()>=25 ? d : new Date(d.getFullYear(),d.getMonth()-1,1));
  }
  // 面談前シートの月（修了したあとの最後の面談では、最後の月のまま）
  function sheetKey(){ return window.BUModule&&BUModule.sheetMonth ? BUModule.sheetMonth() : ymOf(new Date()); }

  // ============ 日報 ============
  var SLOTS=["🎧","朝活","am","pm","夜活"];
  var SEED={"🎧":["ラジオ/教材"]};   // 新しい日を開いたとき、はじめから入れておくもの
  var PRESET=["フィード制作","フィード投稿","リール制作","リール投稿","ストーリーズ投稿","撮影","制作","梱包・発送","広告の確認","授業・教材","添削会に参加","資材調査","事務作業"];
  var NS="rmc-nippo-v1", nipCache={};
  var nip=null;
  function useNippo(bu){
    NS = bu ? "bu-nippo-v1" : "rmc-nippo-v1";
    if(!nipCache[NS]) nipCache[NS]=migrate(load(NS,null));
    nip=nipCache[NS];
  }
  // 前の形（今日・明日の2つだけ）を、日付ごとの形に移す。中身は捨てない
  function migrate(v){
    var base={name:"",sel:todayKey(),slot:"am",days:{},notes:"",compass:"",words:[]};
    if(!v) return base;
    base.name=v.name||""; base.notes=v.notes||""; base.compass=v.compass||"";
    base.words=v.words||[]; base.slot=v.slot||"am";
    base.at=v.at||0; base.day=v.day||""; base.prevNotes=v.prevNotes||null;
    if(v.days){ base.days=v.days; base.sel=v.sel||todayKey(); return base; }
    if(v.today && Object.keys(v.today).length) base.days[todayKey()]=v.today;
    if(v.tomorrow && Object.keys(v.tomorrow).length) base.days[shiftKey(1)]=v.tomorrow;
    return base;
  }
  function nsave(){nip.at=Date.now();if(!nip.day)nip.day=todayKey();save(NS,nip);}
  // 日付が変わってから開いたら、今日の日報に切り替える。前の日のひとことは取っておき、ボタンで戻せる。
  // 夜中に日付をまたいで書いている途中で消えないよう、最後にさわってから3時間たつまでは切り替えない
  function isStale(){
    if(!nip) return false;
    if(!nip.day) return nip.sel!==todayKey();     // この仕組みの前から使っている人（ひとことは残す）
    return nip.day!==todayKey() && Date.now()-nip.at>=3*3600000;   // day＝いま書いている日報の日
  }
  function rollDay(){
    if(!isStale()) return;
    if(nip.day && nip.notes && nip.notes.trim()){
      nip.prevNotes={key:nip.day,text:nip.notes};
      nip.notes="";
    }
    nip.sel=nip.day=todayKey(); nsave();
  }

  // ---- 日付まわり（YYYY-MM-DD で持つ。並べ替えも比較も文字のままできる） ----
  function keyOf(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function shiftKey(n){ var d=new Date(); d.setDate(d.getDate()+n); return keyOf(d); }
  function addDays(key,n){ var p=key.split("-"); var d=new Date(+p[0],+p[1]-1,+p[2]); d.setDate(d.getDate()+n); return keyOf(d); }
  function labelOf(key){ var p=key.split("-"); var d=new Date(+p[0],+p[1]-1,+p[2]); return (d.getMonth()+1)+" / "+d.getDate()+" （ "+DOW[d.getDay()]+" ）"; }
  function shortLabel(key){ var p=key.split("-"); var d=new Date(+p[0],+p[1]-1,+p[2]); return (d.getMonth()+1)+"/"+d.getDate()+"（"+DOW[d.getDay()]+"）"; }
  // ブライトアップには🎧（RMCのラジオ）は出さない
  function isBU(){ return NS==="bu-nippo-v1"; }
  function slots(){ return isBU()? SLOTS.slice(1) : SLOTS; }
  function dayData(key,create){
    if(!nip.days[key]){
      if(!create) return null;
      // ラジオ/教材は今日とこれからの日だけ最初から入れる。
      // 過ぎた日を見にきただけで日報に混ざらないようにするため
      var o={};
      if(key>=todayKey() && !isBU()) for(var s in SEED) o[s]=SEED[s].map(function(t){return {t:t,done:false};});
      nip.days[key]=o; nsave();
    }
    return nip.days[key];
  }
  function hasAny(key){
    var d=nip.days[key]; if(!d) return false;
    for(var s in d) if((d[s]||[]).length) return true;
    return false;
  }
  // 出す日＝昨日・今日・明日と、いま開いている日のうち、中身があるもの
  function outDays(){
    var set={};
    [shiftKey(-1),shiftKey(0),shiftKey(1),nip.sel].forEach(function(k){ if(hasAny(k)) set[k]=1; });
    return Object.keys(set).sort();
  }
  function nippoText(){
    var out=[];
    if(nip.name&&nip.name.trim())out.push(nip.name.trim(),"");
    var SEP="┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈";
    outDays().forEach(function(key){
      var data=nip.days[key],blocks=[];
      slots().forEach(function(s){
        var items=data[s]||[];
        if(items.length){blocks.push(s);items.forEach(function(it){blocks.push((it.done?"✔︎":"◻︎")+it.t);});}
      });
      if(blocks.length){out.push("__ "+labelOf(key)+" __");out=out.concat(blocks);out.push("");}
    });
    var tail=[];
    if(nip.compass&&String(nip.compass).trim())tail.push("2週間コンパス Day"+String(nip.compass).trim());
    if(nip.notes&&nip.notes.trim())tail.push(nip.notes.trim());
    if(tail.length){out.push(SEP);out=out.concat(tail);}
    return out.join("\n").replace(/\n+$/,"");
  }
  var lastNippo=null;
  // アプリを開いたまま日をまたいだ時も、戻ってきたら今日に切り替える
  document.addEventListener("visibilitychange",function(){
    if(document.hidden||!lastNippo||lastNippo.root.offsetParent===null) return;
    if(isStale()) renderNippo(lastNippo.root,lastNippo.opt);
  });
  // keep：書いている途中の描き直し（日付は切り替えない）
  function renderNippo(root,opt,keep){
    opt=opt||{}; useNippo(!!opt.bu);
    lastNippo={root:root,opt:opt};
    if(!keep) rollDay();
    var re=function(){ renderNippo(root,opt,true); };
    root.textContent="";
    if(slots().indexOf(nip.slot)<0) nip.slot="am";
    if(!/^\d{4}-\d{2}-\d{2}$/.test(nip.sel||"")) nip.sel=todayKey();

    var box=h("div",{class:"card"});
    box.appendChild(h("div",{class:"chead"},[h("span",{text:"自己紹介（1行）"})]));
    box.appendChild(textField("お名前・ショップ名など（毎回同じなので端末に残ります）",function(){return nip.name;},function(v){nip.name=v;nsave();refresh();},{ph:"例）〇〇のみさきです"}));
    root.appendChild(box);

    var c2=h("div",{class:"card"});
    c2.appendChild(h("div",{class:"chead"},[h("span",{text:"やること・やったこと"})]));

    function go(k){ nip.sel=k; nsave(); re(); }
    c2.appendChild(h("div",{class:"dayrow"},[
      h("button",{type:"button",class:"dnav","aria-label":"前の日へ",text:"‹",onclick:function(){go(addDays(nip.sel,-1));}}),
      h("button",{type:"button",class:"dnow",text:labelOf(nip.sel),"aria-label":labelOf(nip.sel)+"。押すと今日へ戻ります",onclick:function(){go(todayKey());}}),
      h("button",{type:"button",class:"dnav","aria-label":"次の日へ",text:"›",onclick:function(){go(addDays(nip.sel,1));}})
    ]));
    var seg=h("div",{class:"seg"});
    [[-1,"昨日"],[0,"今日"],[1,"明日"]].forEach(function(p){
      var k=shiftKey(p[0]);
      seg.appendChild(h("button",{type:"button",class:nip.sel===k?"on":"",onclick:function(){go(k);},text:p[1]}));
    });
    c2.appendChild(seg);

    var data=dayData(nip.sel,true);
    function addItem(t,remember){
      // 昨日までの分は「やったこと」なので✓付き、今日とこれからの分は「やること」なので空のまま
      (data[nip.slot]=data[nip.slot]||[]).push({t:t,done:nip.sel<todayKey()});
      if(remember){
        nip.words=nip.words||[];
        var i=nip.words.indexOf(t); if(i>=0) nip.words.splice(i,1);
        nip.words.unshift(t); if(nip.words.length>24) nip.words.length=24;
      }
      nsave();re();
    }

    var sseg=h("div",{class:"seg"});
    slots().forEach(function(s){sseg.appendChild(h("button",{type:"button",class:nip.slot===s?"on":"",onclick:function(){nip.slot=s;nsave();re();},text:s}));});
    c2.appendChild(h("p",{class:"flabel",text:"どの時間の分？"}));c2.appendChild(sseg);
    c2.appendChild(h("p",{class:"flabel",text:"タップで追加"}));
    c2.appendChild(chipRow(PRESET,function(t){addItem(t);}));
    if(nip.words&&nip.words.length){
      c2.appendChild(h("p",{class:"flabel",text:"前に書いた言葉"}));
      c2.appendChild(chipRow(nip.words,function(t){addItem(t);}));
    }
    var custom=h("input",{type:"text",placeholder:"自分の言葉で追加"});
    var addBtn=h("button",{type:"button",class:"chip on",text:"追加",onclick:function(){if(custom.value.trim()){addItem(custom.value.trim(),true);}}});
    c2.appendChild(h("div",{class:"addrow"},[custom,addBtn]));

    var any=false;
    slots().forEach(function(s){
      var items=data[s]||[];if(!items.length)return;any=true;
      c2.appendChild(h("p",{class:"slotname",text:s}));
      var ul=h("ul",{class:"items"});
      items.forEach(function(it,i){
        ul.appendChild(h("li",{},[
          h("button",{type:"button",class:"mk"+(it.done?" done":""),"aria-label":it.t+"を"+(it.done?"未完了に":"完了に"),onclick:function(){it.done=!it.done;nsave();re();},text:it.done?"✓":""}),
          h("span",{class:"tx",text:it.t}),
          h("button",{type:"button",class:"rm","aria-label":it.t+"を消す",onclick:function(){items.splice(i,1);nsave();re();},text:"×"})]));
      });
      c2.appendChild(ul);
    });
    if(!any)c2.appendChild(h("p",{class:"note-s",text:"上のボタンを押すと、ここに並びます。○を押すと「やった」になります。"}));

    var written=Object.keys(nip.days).filter(hasAny).sort().reverse();
    if(written.length>1){
      c2.appendChild(h("p",{class:"flabel",text:"書いた日"}));
      var wrow=h("div",{class:"chips"});
      written.slice(0,14).forEach(function(k){
        wrow.appendChild(h("button",{type:"button",class:"chip"+(k===nip.sel?" on":""),onclick:function(){go(k);},text:shortLabel(k)}));
      });
      c2.appendChild(wrow);
    }
    root.appendChild(c2);

    var c3=h("div",{class:"card"});
    c3.appendChild(h("div",{class:"chead"},[h("span",{text:"ひとこと・気づき"})]));
    var ta=textField("",function(){return nip.notes;},function(v){nip.notes=v;nsave();refresh();},{area:true,ph:"今日の気づき、できなかったこと、ひとこと など"});
    c3.appendChild(ta);
    if(nip.prevNotes && !(nip.notes&&nip.notes.trim()))
      c3.appendChild(chipRow([shortLabel(nip.prevNotes.key)+"のひとことを戻す"],function(){
        nip.notes=nip.prevNotes.text;nip.prevNotes=null;nsave();re();}));
    c3.appendChild(chipRow(["【今日の気づき】","【できなかったこと】","【ひとこと】","今日はここまでやれた！"],function(t){
      nip.notes=(nip.notes?nip.notes+"\n":"")+t+(t.charAt(0)==="【"?"\n":"");nsave();re();}));
    if(!opt.bu) c3.appendChild(stepField("2週間コンパス（参加中の人だけ・Day）",function(){return nip.compass;},function(v){nip.compass=v;nsave();refresh();},refresh));
    root.appendChild(c3);

    var c4=h("div",{class:"card"});
    var days=outDays();
    c4.appendChild(h("p",{class:"note-s",text:days.length?"出るのは "+days.map(shortLabel).join("・")+" の分です":"まだ何も入っていません"}));
    var dest = opt.bu ? {label:"日報タスク部屋",url:buRoom("nippo")} : "日報タスク部屋";
    var ob=outputBox(nippoText,dest,function(text){
      if(nip.name&&nip.name.trim()&&window.RMCDB) RMCDB.setMyName(nip.name.trim());
      return window.RMCDB ? RMCDB.reports.save(opt.bu?"bu-nippo":"nippo",todayKey(),text,{nippo:nip}) : Promise.resolve();
    });
    c4.appendChild(ob);root.appendChild(c4);
    function refresh(){ob.refresh();}
    root.appendChild(h("button",{type:"button",class:"btn sub",text:shortLabel(nip.sel)+"の分を空にする",onclick:function(){
      if(confirm(shortLabel(nip.sel)+" に入れたものを空にします。ひとことと自己紹介は残ります。")){delete nip.days[nip.sel];nsave();re();}
    }}));
  }

  // ============ 月報 ============
  var GS="rmc-geppo-v1", gCache={}, g=null, GBU=false;
  function useGeppo(bu,keep){
    GBU=!!bu; GS = bu ? "bu-sheet-v1" : "rmc-geppo-v1";
    if(!gCache[GS]) gCache[GS]=load(GS,{name:"",f:{},good:"",bad:"",improve:"",nextDo:"",last:""});
    g=gCache[GS];
    if(!keep||!g.month) rollMonth();              // 書いている途中の描き直しでは切り替えない
  }
  // 月が変わったら入力欄を新しくする。前の月の売上と、立てた目標は引き継ぐ
  function rollMonth(){
    var k=GBU?sheetKey():monthKey();
    if(g.month===k) return;
    if(g.month){
      save(GS+":"+g.month,g);                     // 前の月の入力は端末に残しておく
      var o=g.f||{}, f={};
      [["sales","prevSales"],["nextSales","goalSales"],["nextFeed","feedGoal"],["nextReel","reelGoal"],["nextStory","storyGoal"]]
        .forEach(function(p){ if(o[p[0]]!=null&&o[p[0]]!=="") f[p[1]]=o[p[0]]; });
      g={name:g.name||"",f:f,good:"",bad:"",improve:"",nextDo:"",last:"",carried:Object.keys(f).length>0};
    }
    // この仕組みの前に入れた数字は、何月分か分からないので消さずに確かめてもらう
    else if(!GBU && Object.keys(g.f||{}).some(function(x){return g.f[x]!=null&&g.f[x]!=="";})) g.check=true;
    g.month=k; gCache[GS]=g; gsave();
  }
  function gsave(){save(GS,g);}
  function gv(k){return num(g.f[k]);}
  function monthNum(){
    return +g.month.slice(5,7);
  }
  function mark(actual,goal){if(actual==null||goal==null)return "";return actual>=goal?"◯":"×";}
  function geppoText(){
    var M=monthNum(),N=M===12?1:M+1,L=[];
    if(g.name.trim())L.push(g.name.trim(),"");
    L.push(M+"月の振り返り","");
    L.push("▸ "+M+"月の目標・結果");
    var gs=gv("goalSales"),sa=gv("sales"),ps=gv("prevSales");
    if(sa!=null||gs!=null){
      var line="売上："+(gs!=null?yen(gs)+" → ":"")+(sa!=null?yen(sa):"");
      if(sa!=null&&gs){var r=Math.round(sa/gs*1000)/10;line+="（達成率"+r+"%・"+(sa>=gs?"達成":"未達")+"）";}
      L.push(line);
      if(sa!=null&&ps){L.push("前月（"+yen(ps)+"）比："+Math.round(sa/ps*1000)/10+"%");}
    }
    var od=gv("orders"),ap=gv("avgPrice");
    if(ap==null&&sa!=null&&od)ap=sa/od;
    if(od!=null)L.push("注文数："+od+"件"+(ap!=null?"　客単価："+yen(ap):""));
    else if(ap!=null)L.push("客単価："+yen(ap));
    var nb=gv("newBuyers"),rb=gv("repeatBuyers");
    if(nb!=null||rb!=null)L.push("新規"+(nb||0)+"人・リピーター"+(rb||0)+"人");
    [["feed","フィード","本"],["reel","リール","本"],["story","ストーリーズ","件"]].forEach(function(a){
      var ac=gv(a[0]),go=gv(a[0]+"Goal");
      if(ac!=null||go!=null)L.push(a[1]+"："+(ac!=null?ac:"")+a[2]+(go!=null?"（目標"+go+a[2]+" "+mark(ac,go)+"）":""));
    });
    var ig=[["followers","新規フォロワー","人"],["reach","リーチ",""],["views","閲覧数",""],["profile","プロフィールアクセス",""],["linkTaps","リンククリック",""]],igl=[];
    ig.forEach(function(a){var v=gv(a[0]);if(v!=null)igl.push(a[1]+"："+v.toLocaleString("ja-JP")+a[2]);});
    if(igl.length){L.push("","▸ Instagram");L=L.concat(igl);}
    if(gv("ad")!=null){L.push("","▸ 広告");L.push("広告費："+yen(gv("ad")));}
    function block(title,txt){if(txt&&txt.trim()){L.push("","▸ "+title);L.push(txt.trim());}}
    block("できたこと・頑張ったこと",g.good);
    block("できなかったこと・その理由",g.bad);
    block("改善したいこと",g.improve);
    var nl=[];
    [["nextSales","売上",null],["nextFeed","フィード","本"],["nextReel","リール","本"],["nextStory","ストーリーズ","件"],["nextAd","広告費",null]].forEach(function(a){
      var v=gv(a[0]);if(v==null)return;nl.push(a[1]+"："+(a[2]?v+a[2]:yen(v)));
    });
    if(nl.length||(g.nextDo&&g.nextDo.trim())){L.push("","▸ "+N+"月の目標");L=L.concat(nl);if(g.nextDo&&g.nextDo.trim()){L.push("","〖 やること 〗",g.nextDo.trim());}}
    if(g.last&&g.last.trim()){L.push("","【最後に】",g.last.trim());}
    return L.join("\n").replace(/\n+$/,"");
  }
  function renderGeppo(root,opt,keep){
    opt=opt||{}; useGeppo(!!opt.bu,keep);
    var reg=function(){ renderGeppo(root,opt,true); };
    root.textContent="";
    var M=monthNum(),N=M===12?1:M+1;
    var refresh=function(){ob&&ob.refresh();},ob=null;
    if(opt.bu) root.appendChild(h("p",{class:"note-s",text:"面談の前に、今月の数字と振り返りを入れてください。入れた数字は「わたしの数字」でグラフになります。"}));
    function F(k){return {get:function(){return g.f[k];},set:function(v){g.f[k]=v;gsave();}};}
    function step(label,k){var f=F(k);return stepField(label,f.get,f.set,refresh);}
    function money(label,k){var f=F(k);return textField(label,function(){return g.f[k];},f.set,{numeric:true,ph:"0",onchange:refresh});}

    var c1=h("div",{class:"card"});
    c1.appendChild(h("div",{class:"chead"},[h("span",{text:"自己紹介（1行）"})]));
    c1.appendChild(textField("お名前・ショップ名など",function(){return g.name;},function(v){g.name=v;gsave();refresh();},{ph:"例）〇〇のみさきです"}));
    root.appendChild(c1);

    var c2=h("div",{class:"card"});
    c2.appendChild(h("div",{class:"chead"},[h("span",{text:M+"月の売上"})]));
    if(g.carried) c2.appendChild(h("p",{class:"note-s",text:"前の月に入れた売上と目標を、先に入れてあります。ちがう時は直してください。"}));
    if(g.check) c2.appendChild(h("p",{class:"note-s",text:"前に入れた数字が残っています。"+M+"月分の数字か確かめてください。"}));
    c2.appendChild(h("div",{class:"grid2"},[money("目標（円）","goalSales"),money("実績（円）","sales")]));
    c2.appendChild(money("前の月の実績（円・あれば）","prevSales"));
    c2.appendChild(h("div",{class:"grid2"},[step("注文数","orders"),money("客単価（空なら自動）","avgPrice")]));
    c2.appendChild(h("div",{class:"grid2"},[step("新規のお客様","newBuyers"),step("リピーター","repeatBuyers")]));
    root.appendChild(c2);

    var c3=h("div",{class:"card"});
    c3.appendChild(h("div",{class:"chead"},[h("span",{text:"投稿の数（目標と実績）"})]));
    [["フィード","feed"],["リール","reel"],["ストーリーズ","story"]].forEach(function(a){
      c3.appendChild(h("div",{class:"grid2"},[step(a[0]+" 目標",a[1]+"Goal"),step(a[0]+" 実績",a[1])]));
    });
    root.appendChild(c3);

    var c4=h("div",{class:"card"});
    c4.appendChild(h("div",{class:"chead"},[h("span",{text:"Instagram・広告（分かるものだけ）"})]));
    c4.appendChild(h("div",{class:"grid2"},[money("新規フォロワー","followers"),money("リーチ","reach")]));
    c4.appendChild(h("div",{class:"grid2"},[money("閲覧数","views"),money("プロフィールアクセス","profile")]));
    c4.appendChild(h("div",{class:"grid2"},[money("リンククリック","linkTaps"),money("広告費（円）","ad")]));
    root.appendChild(c4);

    function reflect(title,key,chips){
      var c=h("div",{class:"card"});
      c.appendChild(h("div",{class:"chead"},[h("span",{text:title})]));
      c.appendChild(chipRow(chips,function(t){g[key]=(g[key]?g[key]+"\n":"")+t;gsave();reg();}));
      c.appendChild(textField("",function(){return g[key];},function(v){g[key]=v;gsave();refresh();},{area:true,ph:"ボタンで下書き→自分の言葉に直してください"}));
      root.appendChild(c);
    }
    reflect("できたこと・頑張ったこと","good",["目標の売上を達成できた","投稿の本数が目標を超えた","販売会を予定どおり開けた","過去最高の数字が出た","新しいことに挑戦できた","スケジュールどおりに動けた"]);
    reflect("できなかったこと・その理由","bad",["売上が目標に届かなかった。理由は","投稿の本数が足りなかった。理由は","準備の時間が足りなかった","在庫・制作が追いつかなかった","新規のお客様が少なかった","投稿が止まってしまった"]);
    reflect("改善したいこと","improve",["1ヶ月のスケジュールを先に立てる","発信の角度を増やす","広告の出し方を見直す","制作と発信の時間を分ける","振り返りを毎週やる"]);

    var c8=h("div",{class:"card"});
    c8.appendChild(h("div",{class:"chead"},[h("span",{text:N+"月の目標"})]));
    // ウィッシュリストに書いた今年の目標を、見ながら書けるように（RMCだけ・2027年の月の目標の時だけ）
    if(!opt.bu&&window.RMCWish&&+g.month.slice(0,4)+(M===12?1:0)===RMCDB.wish.year) c8.appendChild(RMCWish.goalBox());
    c8.appendChild(h("div",{class:"grid2"},[money("売上（円）","nextSales"),money("広告費（円）","nextAd")]));
    c8.appendChild(h("div",{class:"grid2"},[step("フィード","nextFeed"),step("リール","nextReel")]));
    c8.appendChild(step("ストーリーズ","nextStory"));
    c8.appendChild(chipRow(["販売会を◯回開く","広告用のリールを作る","毎日ストーリーズを出す","1ヶ月シートを作る","新作を出す"],function(t){g.nextDo=(g.nextDo?g.nextDo+"\n":"")+"・"+t;gsave();reg();}));
    c8.appendChild(textField("やること",function(){return g.nextDo;},function(v){g.nextDo=v;gsave();refresh();},{area:true}));
    c8.appendChild(textField("最後にひとこと",function(){return g.last;},function(v){g.last=v;gsave();refresh();},{area:true,ph:"意気込みなど"}));
    root.appendChild(c8);

    var c9=h("div",{class:"card"});
    var gdest = opt.bu ? {label:"自分の個別部屋",url:buRoom("sheet")} : "月報報告部屋";
    var gkey  = g.month;
    ob=outputBox(geppoText,gdest,function(text){
      if(g.name&&g.name.trim()&&window.RMCDB) RMCDB.setMyName(g.name.trim());
      return window.RMCDB ? RMCDB.reports.save(opt.bu?"bu":"geppo",gkey,text,{geppo:g}) : Promise.resolve();
    });c9.appendChild(ob);root.appendChild(c9);
    if(opt.bu&&!buRoom("sheet")) root.appendChild(h("p",{class:"note-s",text:"自分の個別部屋を「面談」のページで登録すると、ここから直接ひらけるようになります。"}));
    root.appendChild(h("button",{type:"button",class:"btn sub",text:"入力を空にする",onclick:function(){if(confirm((opt.bu?"面談前シート":"月報")+"の入力を空にします。自己紹介は残ります。")){var nm=g.name;g={name:nm,f:{},good:"",bad:"",improve:"",nextDo:"",last:"",month:g.month};gCache[GS]=g;gsave();reg();}}}));
  }

  window.RMCComposer={renderNippo:renderNippo,renderGeppo:renderGeppo};
})();
