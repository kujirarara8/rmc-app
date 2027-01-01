// ブライトアップ（Bright Up）の画面。RMCと同じアプリの中にあり、合言葉で開く。
// 開く前は、RMCの人にも「こういう講座がある」と分かるロック画面が出る。
(function(){
  var B = window.BU, L = window.BU_LESSONS;
  var DOW = ["日","月","火","水","木","金","土"];
  var LS = { open:"bu.open", room:"bu.myroom", prep:"bu.prep", meet:"bu.meet", memo:"bu.memo", sub:"bu.sub",
             rmc:"bu.rmc" };   // RMCにも入っているか（true / false / 未回答）

  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function h(tag,attrs,kids){
    var e=document.createElement(tag);
    for(var k in (attrs||{})){
      if(k==="class")e.className=attrs[k];
      else if(k.indexOf("on")===0)e.addEventListener(k.slice(2),attrs[k]);
      else if(k==="text")e.textContent=attrs[k];
      else e.setAttribute(k,attrs[k]);
    }
    (kids||[]).forEach(function(c){ if(c!=null)e.appendChild(typeof c==="string"?document.createTextNode(c):c); });
    return e;
  }
  function link(cls,text,url){ var a=el("a",cls,text); a.href=url; a.target="_blank"; a.rel="noopener"; return a; }
  function room(id){ return "https://discord.com/channels/"+B.guild+"/"+id; }
  function load(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(_){ return d; } }
  function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }
  function ymd(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function parseD(s){ var p=(s||"").split("-"); return new Date(+p[0],p[1]-1,+p[2]); }
  function md(s){ var p=(s||"").split("-"); return (+p[1])+"/"+(+p[2]); }
  function yen(n){ return "¥"+Math.round(n).toLocaleString("ja-JP"); }

  // ───────── 合言葉 ─────────
  async function sha256(s){
    if(!(window.crypto&&crypto.subtle)) return "";
    var buf=await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [].map.call(new Uint8Array(buf),function(b){return b.toString(16).padStart(2,"0");}).join("");
  }
  // 「bu.open」には、入れた合言葉の期の番号が入る（7 なら7期生）。
  // 古い作りでは true だけを入れていたので、その場合は一番新しい期として扱う。
  function myNo(){
    var v=load(LS.open,null);
    if(v===true){
      // 卒業生の枠は除いて、いちばん新しい期として扱う
      var ls=B.terms.filter(function(x){ return !x.alumni; });
      return (ls[ls.length-1]||{}).no;
    }
    return (typeof v==="number")?v:null;
  }
  function isOpen(){ return myTerm()!=null; }
  function openUp(no){ save(LS.open,no); }
  function myTerm(){
    var no=myNo(), t=null;
    if(no==null) return null;
    B.terms.forEach(function(x){ if(x.no===no) t=x; });
    return t;
  }
  // 自分の期が終わっていれば修了生
  // その日の終わりまでは「まだ」とみなす
  function past(s){ return new Date() >= new Date(parseD(s).getTime()+86400000); }
  // 最後の面談が残っている期（meetUntil）は、それが終わるまで修了生の画面にしない
  function isAlum(){ var t=myTerm(); return !!(t && past(t.meetUntil||t.end)); }
  // 面談前シート・提出物の月。4ヶ月が終わったあとの最後の面談では、最後の月のまま
  function sheetMonth(){
    var t=myTerm(), d=new Date();
    if(t && !t.alumni && past(t.end)) return t.end.slice(0,7);
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");
  }
  // いま募集している（まだ始まっていない）期
  function comingTerm(){
    var now=new Date(), c=null;
    B.terms.forEach(function(x){ if(parseD(x.start)>now && (!c||parseD(x.start)<parseD(c.start))) c=x; });
    return c;
  }
  function termRoom(){
    var t=myTerm();
    // 期の部屋がまだ無いときは、全員が入れる日報タスク部屋に出す
    return (t&&t.roomTerm)?t.roomTerm:B.roomIds.nippo;
  }

  // ───────── RMCにも入っているか ─────────
  // ブライトアップだけの人もいる。RMCの部屋などは、入っている人にだけ出す（メタ空間は全員使える）。
  // RMCの合言葉を入れているかどうかで決まる（前は自己申告だった。2026-12-15 変更）
  function inRMC(){ return window.RMCGate ? window.RMCGate.rmcOpen() : (load(LS.rmc,null)===true); }

  // RMCにも入っている人が、あとからRMC側を開けるようにする
  function addRMCRow(){
    var sg=h("div",{class:"signrow"},[
      h("span",{class:"sgname",text:"RMCにも入っている方へ"}),
      h("button",{type:"button",class:"sgbtn",text:"合言葉を入れる",onclick:function(){ window.RMCGate.ask("rmc"); }})
    ]);
    return sg;
  }

  // 合言葉の打ち方のゆれをそろえる（大文字・全角・空白）。
  // 告知文の「⭐️: brightup7」のように飾りごとコピーされても通るよう、
  // 英数字いがいは落とす（合言葉はどれも英数字だけでできている）。
  function norm(s){
    return (s||"").trim()
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); })
      .toLowerCase()
      .replace(/[^a-z0-9]/g,"");
  }
  // ハッシュから期を探す
  function termByHash(hash){
    var hit=null;
    B.terms.forEach(function(t){ if(t.hash===hash) hit=t; });
    return hit;
  }
  // 期をまちがえた人が、合言葉を入れ直すところ（ホームのいちばん下）
  function changeTermRow(){
    var wrap=h("div");
    var btn=h("button",{type:"button",class:"sgbtn",text:"入れ直す"});
    wrap.appendChild(h("div",{class:"signrow"},[
      h("span",{class:"sgname",text:"期がちがうときは、合言葉を入れ直せます"}),
      btn
    ]));
    btn.addEventListener("click",function(){
      btn.disabled=true;
      var c=h("div",{class:"card"});
      c.appendChild(h("div",{class:"chead"},[h("span",{text:"合言葉を入れ直す"})]));
      c.appendChild(h("p",{class:"meta-l",text:"ご自分の期の合言葉を入れてください。入れ直すと、画面がその期のものに変わります。"}));
      var inp=h("input",{type:"text",class:"bu-code",placeholder:"合言葉",autocapitalize:"off",autocorrect:"off",spellcheck:"false"});
      var msg=h("p",{class:"note-s"});
      var ok=h("button",{type:"button",class:"btn",text:"入れ直す",onclick:function(){
        var v=norm(inp.value);
        if(!v){ msg.textContent="合言葉を入れてください"; return; }
        ok.disabled=true;
        sha256(v).then(function(hash){
          ok.disabled=false;
          var hit=termByHash(hash);
          if(hit){ openUp(hit.no); window.BUApp.paint(); window.BUApp.show("home"); }
          else { msg.textContent="合言葉がちがうようです"; }
        });
      }});
      c.appendChild(inp); c.appendChild(ok); c.appendChild(msg);
      wrap.appendChild(c);
      inp.focus();
    });
    return wrap;
  }

  // RMC側の画面のいちばん上に出す一行（ブライトアップだけの人に、ここが別の場所だと分かるように）
  function rmcNote(){
    var home=document.getElementById("home");
    var old=document.getElementById("bu-rmcnote");
    if(old) old.remove();
    if(!home || !isOpen() || inRMC()!==false) return;
    var p=h("div",{class:"card bu-xnote",id:"bu-rmcnote"},[
      h("p",{class:"tt",text:"ここはRMCの画面です"}),
      h("p",{class:"note-s",text:"RMC（Rebel Muses Craft）は、ブライトアップとは別の月額のサロンです。入っていない方は、ここのDiscordの部屋やZoomは開けません。ブライトアップは、上の「BU」から戻れます。"}),
      h("button",{type:"button",class:"btn sub",text:"ブライトアップに戻る",onclick:function(){ window.BUApp.toBU(); }})
    ]);
    home.insertBefore(p, home.firstChild);
  }

  function renderGate(root){
    root.textContent="";
    var c=h("div",{class:"card bu-gate"},[
      h("p",{class:"bu-kicker",text:"Bright Up"}),
      h("h2",{class:"bu-gt",text:"ハンドメイドを趣味から仕事へ"}),
      h("p",{class:"bu-gl",text:"4ヶ月で、売れる形をいっしょに作る講座です。"}),
      h("ul",{class:"bu-glist"},[
        h("li",{text:"はなが直接みる個別面談（毎月）"}),
        h("li",{text:"集団コンサル・添削会"}),
        h("li",{text:"1ヶ月シートで、販売会から逆算して動く"}),
        h("li",{text:"審査制・1期20名ほど"})
      ]),
      h("p",{class:"bu-note",text:B.gate.lead})
    ]);
    root.appendChild(c);

    var f=h("div",{class:"card"});
    f.appendChild(h("div",{class:"chead"},[h("span",{text:"合言葉を入れる"})]));
    var inp=h("input",{type:"text",class:"bu-code",placeholder:"合言葉",autocapitalize:"off",autocorrect:"off",spellcheck:"false"});
    var msg=h("p",{class:"note-s"});
    var btn=h("button",{type:"button",class:"btn",text:"開く",onclick:function(){
      // 大文字で打っても、全角で打っても通るようにそろえる
      var v=norm(inp.value);
      if(!v){ msg.textContent="合言葉を入れてください"; return; }
      btn.disabled=true;
      sha256(v).then(function(hash){
        btn.disabled=false;
        var hit=termByHash(hash);
        if(hit){ openUp(hit.no); window.BUApp.paint(); window.BUApp.show("home"); }
        else { msg.textContent="合言葉がちがうようです"; }
      },function(){ btn.disabled=false; msg.textContent="開けませんでした。通信を確かめてください"; });
    }});
    inp.addEventListener("keydown",function(e){ if(e.key==="Enter")btn.click(); });
    f.appendChild(inp); f.appendChild(btn); f.appendChild(msg);
    f.appendChild(h("p",{class:"note-s",text:B.gate.note}));
    root.appendChild(f);

    var nx=comingTerm(), g=h("div",{class:"card"});
    g.appendChild(h("p",{class:"note-s",text:"ブライトアップは、年に3回（1月・5月・9月）RMCの中だけで募集しています。"+
      (nx?("次は"+nx.label+"（"+nx.start.slice(0,4)+"年"+(+nx.start.slice(5,7))+"月〜）です。"):"次の期はこれから決まります。")}));
    root.appendChild(g);
  }

  // ───────── 期の進み ─────────
  function progress(){
    var t=myTerm()||B.terms[0];
    var s=parseD(t.start), e=new Date(parseD(t.end).getTime()+86400000), now=new Date();
    var all=(e-s)/86400000, done=(now-s)/86400000;
    var pct=Math.max(0,Math.min(100,Math.round(done/all*1000)/10));
    var monthN=Math.min(B.months.length,Math.max(1,(now.getFullYear()-s.getFullYear())*12+(now.getMonth()-s.getMonth())+1));
    var left=Math.ceil((e-now)/86400000);
    return { pct:pct, month:monthN, daysLeft:left, weeksLeft:Math.max(0,Math.ceil(left/7)), ended:now>=e, started:now>=s };
  }
  function progressCard(){
    var p=progress(), m=B.months[p.month-1]||B.months[0], t=myTerm()||B.terms[0];
    var c=h("div",{class:"card bu-prog"});
    var top=h("div",{class:"bu-ptop"},[
      h("span",{class:"bu-pno"},[h("b",{text:String(p.month)}),h("small",{text:"ヶ月目"})]),
      h("div",{class:"bu-pbody"},[
        h("p",{class:"lab",text:t.label+(isAlum()?" 修了生":"生")+"・"+t.note}),
        h("p",{class:"tt",text:m.title}),
        h("p",{class:"dt",text:p.ended?"4ヶ月が終わりました":("のこり "+p.weeksLeft+"週間（"+p.daysLeft+"日）")})
      ])
    ]);
    c.appendChild(top);
    var bar=h("div",{class:"bu-bar"},[h("span",{class:"bu-barin"})]);
    bar.firstChild.style.width=p.pct+"%";
    c.appendChild(bar);
    var steps=h("div",{class:"bu-steps"});
    B.months.forEach(function(x){
      steps.appendChild(h("span",{class:"bu-step"+(x.n<p.month?" past":(x.n===p.month?" now":"")),text:x.n+"ヶ月目"}));
    });
    c.appendChild(steps);
    c.appendChild(h("p",{class:"bu-goal",text:"この月のゴール：" + m.goal}));
    return c;
  }

  // ───────── 面談 ─────────
  function meetInfo(){ return load(LS.meet,{date:"",time:"",memo:""}); }
  function meetCard(){
    var mi=meetInfo(), c=h("div",{class:"card"});
    c.appendChild(h("div",{class:"chead"},[h("span",{text:"次の個別面談"})]));
    if(mi.date){
      var d=parseD(mi.date), days=Math.ceil((d-new Date())/86400000);
      c.appendChild(h("p",{class:"bu-mdate",text:md(mi.date)+"（"+DOW[d.getDay()]+"）"+(mi.time?"　"+mi.time:"")}));
      c.appendChild(h("p",{class:"note-s",text:days>0?("あと"+days+"日"):(days===0?"今日です":"終わりました")}));
    } else {
      c.appendChild(h("p",{class:"note-s",text:"まだ入っていません。"+B.meetingNote}));
    }
    var prep=load(LS.prep,{}), doneN=B.meetingPrep.filter(function(_,i){return prep[i];}).length;
    c.appendChild(h("p",{class:"flabel",text:"面談までにやること　"+doneN+"／"+B.meetingPrep.length}));
    var ul=h("ul",{class:"bu-check"});
    B.meetingPrep.forEach(function(t,i){
      ul.appendChild(h("li",{},[
        h("button",{type:"button",class:"mk"+(prep[i]?" done":""),text:prep[i]?"✓":"","aria-label":t,onclick:function(){
          prep[i]=!prep[i]; save(LS.prep,prep); window.BUApp.refresh();
        }}),
        h("span",{class:"tx",text:t})
      ]));
    });
    c.appendChild(ul);
    c.appendChild(h("button",{type:"button",class:"bu-more",text:"面談のページを開く ›",onclick:function(){ window.BUApp.show("meeting"); }}));
    return c;
  }
  function renderMeeting(root){
    root.textContent="";
    var mi=meetInfo(), alum=isAlum();

    if(!alum){
      var c1=h("div",{class:"card"});
      c1.appendChild(h("div",{class:"chead"},[h("span",{text:"自分の面談の日"})]));
      c1.appendChild(h("p",{class:"note-s",text:B.meetingNote}));
      var dz=h("input",{type:"date"}); dz.value=mi.date||"";
      var tz=h("input",{type:"time"}); tz.value=mi.time||"";
      dz.addEventListener("change",function(){ mi.date=dz.value; save(LS.meet,mi); });
      tz.addEventListener("change",function(){ mi.time=tz.value; save(LS.meet,mi); });
      c1.appendChild(h("div",{class:"grid2"},[
        h("div",{class:"field"},[h("label",{text:"日にち"}),dz]),
        h("div",{class:"field"},[h("label",{text:"時間"}),tz])
      ]));
      root.appendChild(c1);
    } else {
      root.appendChild(h("p",{class:"note-s",text:"4ヶ月が終わったので、面談の予定はもうありません。面談で決めたことと、自分の個別部屋はそのまま残ります。"}));
    }

    var prep=load(LS.prep,{});
    var c2=h("div",{class:"card"});
    c2.appendChild(h("div",{class:"chead"},[h("span",{text:"面談までにやること"})]));
    var ul=h("ul",{class:"bu-check"});
    B.meetingPrep.forEach(function(t,i){
      ul.appendChild(h("li",{},[
        h("button",{type:"button",class:"mk"+(prep[i]?" done":""),text:prep[i]?"✓":"","aria-label":t,onclick:function(){
          prep[i]=!prep[i]; save(LS.prep,prep); renderMeeting(root);
        }}),
        h("span",{class:"tx",text:t})
      ]));
    });
    c2.appendChild(ul);
    c2.appendChild(h("button",{type:"button",class:"btn sub",text:"チェックを空にする",onclick:function(){ save(LS.prep,{}); renderMeeting(root); }}));
    if(!alum) root.appendChild(c2);

    var memo=load(LS.memo,{last:"",ask:""});
    var c3=h("div",{class:"card"});
    c3.appendChild(h("div",{class:"chead"},[h("span",{text:"前回の面談で決めたこと"})]));
    c3.appendChild(h("p",{class:"note-s",text:"面談の最後に、決めたことをここに書いておくと、次の面談の前に見返せます。"}));
    var ta=h("textarea",{placeholder:"例）販売会は毎月第3金曜に固定する／リールは週2本"});
    ta.value=memo.last||"";
    ta.addEventListener("input",function(){ memo.last=ta.value; save(LS.memo,memo); });
    c3.appendChild(h("div",{class:"field"},[ta]));
    root.appendChild(c3);

    var c4=h("div",{class:"card"});
    c4.appendChild(h("div",{class:"chead"},[h("span",{text:"今回ききたいこと"})]));
    var ta2=h("textarea",{placeholder:"3つくらいまで書き出しておくと、面談が濃くなります"});
    ta2.value=memo.ask||"";
    ta2.addEventListener("input",function(){ memo.ask=ta2.value; save(LS.memo,memo); });
    c4.appendChild(h("div",{class:"field"},[ta2]));
    if(!alum) root.appendChild(c4);

    var c5=h("div",{class:"card"});
    c5.appendChild(h("div",{class:"chead"},[h("span",{text:"面談の前に出すもの"})]));
    c5.appendChild(subList());
    if(!alum) root.appendChild(c5);

    root.appendChild(myRoomCard());
  }

  // ───────── 提出物 ─────────
  function subKey(){ return sheetMonth(); }
  function subList(){
    var all=load(LS.sub,{}), mine=all[subKey()]||{};
    var ul=h("ul",{class:"bu-check"});
    B.submissions.forEach(function(s){
      ul.appendChild(h("li",{},[
        h("button",{type:"button",class:"mk"+(mine[s.key]?" done":""),text:mine[s.key]?"✓":"","aria-label":s.label,onclick:function(){
          mine[s.key]=!mine[s.key]; all[subKey()]=mine; save(LS.sub,all); window.BUApp.refresh();
        }}),
        h("span",{class:"tx"},[h("b",{text:s.label}),h("small",{text:s.note})])
      ]));
    });
    return ul;
  }

  // ───────── 自分の個別部屋 ─────────
  function myRoomCard(){
    var saved=load(LS.room,"");
    var c=h("div",{class:"card"});
    c.appendChild(h("div",{class:"chead"},[h("span",{text:"自分の個別部屋"})]));
    if(saved){
      c.appendChild(link("go","自分の個別部屋をひらく",saved));
      c.appendChild(h("button",{type:"button",class:"btn sub",text:"入れ直す",onclick:function(){ save(LS.room,""); window.BUApp.refresh(); }}));
    } else {
      c.appendChild(h("p",{class:"note-s",text:"自分の個別部屋のリンクを1回だけ貼ってください。この端末の中にだけ残ります（名前は誰にも送られません）。"}));
      var inp=h("input",{type:"url",placeholder:"https://discord.com/channels/... を貼る"});
      var msg=h("p",{class:"note-s"});
      c.appendChild(h("div",{class:"field"},[inp]));
      c.appendChild(h("button",{type:"button",class:"btn",text:"覚える",onclick:function(){
        var v=(inp.value||"").trim();
        if(v.indexOf("discord.com/channels/")<0){ msg.textContent="Discordの部屋のリンクを貼ってください"; return; }
        save(LS.room,v); window.BUApp.refresh();
      }}));
      c.appendChild(msg);
      c.appendChild(h("p",{class:"note-s",text:"※ Discordで自分の個別部屋をひらき、部屋の名前を右クリック →「リンクをコピー」で取れます。"}));
    }
    return c;
  }

  // ───────── カリキュラム ─────────
  function renderCurriculum(root){
    root.textContent="";
    var p=progress();
    root.appendChild(progressCard());
    root.appendChild(h("p",{class:"note-s",text:"4ヶ月で、どこに向かって何をやるかの地図です。"}));
    B.months.forEach(function(m){
      var state=m.n<p.month?"past":(m.n===p.month?"now":"next");
      var c=h("div",{class:"card bu-mon "+state});
      c.appendChild(h("div",{class:"chead"},[
        h("span",{text:m.n+"ヶ月目　"+m.title}),
        h("span",{class:"when",text:state==="now"?"いまここ":(state==="past"?"おわり":"これから")})
      ]));
      c.appendChild(h("p",{class:"bu-goal",text:"ゴール：" + m.goal}));
      var ul=h("ul",{class:"bu-do"});
      m.doing.forEach(function(t){ ul.appendChild(h("li",{text:t})); });
      c.appendChild(ul);
      if(m.lessons&&m.lessons.length){
        var ll=h("ul",{class:"lrows"});
        m.lessons.forEach(function(id){
          var found=null;
          L.groups.forEach(function(g){ g.items.forEach(function(it){ if(it[0]===id) found={g:g,it:it}; }); });
          if(!found) return;
          var li=h("li",{class:"lrow"});
          var a=link("ltext","",buUrl(found.g.id,id));
          a.appendChild(h("b",{text:found.it[1]}));
          a.appendChild(h("small",{text:found.g.name}));
          li.appendChild(a); ll.appendChild(li);
        });
        c.appendChild(h("p",{class:"flabel",text:"この月に見る授業"}));
        c.appendChild(ll);
      }
      root.appendChild(c);
    });
    var sc=h("div",{class:"card"});
    sc.appendChild(h("div",{class:"chead"},[h("span",{text:"今月の提出物"}),h("span",{class:"when",text:subKey().replace("-","年")+"月"})]));
    sc.appendChild(subList());
    root.appendChild(sc);
  }
  function buUrl(courseId,lessonId){ return "https://utage-system.com/members/"+L.site+"/course/"+courseId+"/lesson/"+lessonId; }

  // ───────── わたしの数字 ─────────
  function renderNumbers(root){
    root.textContent="";
    root.appendChild(h("p",{class:"note-s",text:"「面談前シート」で入れた数字が、ここに並びます。4ヶ月の動きが自分で見えます。"}));
    var body=h("div"); root.appendChild(body);
    var api=(window.RMCDB&&RMCDB.reports)?RMCDB.reports.list("bu"):Promise.resolve([]);
    api.then(function(rows){
      body.textContent="";
      var pts=rows.map(function(r){
        var f=(r.data&&r.data.geppo&&r.data.geppo.f)||{};
        var n=parseFloat(String(f.sales||"").replace(/[,，¥円]/g,""));
        return { key:r.key, sales:isNaN(n)?null:n, f:f };
      }).filter(function(x){ return x.sales!=null; }).sort(function(a,b){ return a.key.localeCompare(b.key); });

      if(!pts.length){
        body.appendChild(h("p",{class:"note-s",text:"まだ数字がありません。「面談前シートを作る」で売上を入れると、ここにグラフが出ます。"}));
        return;
      }
      var c=h("div",{class:"card"});
      c.appendChild(h("div",{class:"chead"},[h("span",{text:"売上の動き"}),h("span",{class:"when",text:pts.length+"ヶ月分"})]));
      c.appendChild(chart(pts));
      var first=pts[0].sales, last=pts[pts.length-1].sales;
      if(pts.length>1&&first>0){
        var r=Math.round(last/first*1000)/10;
        c.appendChild(h("p",{class:"bu-delta",text:"はじめ "+yen(first)+" → いま "+yen(last)+"（"+r+"%）"}));
      }
      body.appendChild(c);

      var t=h("div",{class:"card"});
      t.appendChild(h("div",{class:"chead"},[h("span",{text:"月ごとの数字"})]));
      var tb=h("table",{class:"bu-tbl"});
      tb.appendChild(h("tr",{},[h("th",{text:"月"}),h("th",{text:"売上"}),h("th",{text:"注文"}),h("th",{text:"フォロワー"})]));
      pts.slice().reverse().forEach(function(x){
        tb.appendChild(h("tr",{},[
          h("td",{text:(+x.key.slice(5,7))+"月"}),
          h("td",{text:yen(x.sales)}),
          h("td",{text:x.f.orders?x.f.orders+"件":"—"}),
          h("td",{text:x.f.followers?(+String(x.f.followers).replace(/[^0-9.]/g,"")).toLocaleString("ja-JP"):"—"})
        ]));
      });
      t.appendChild(tb);
      body.appendChild(t);
    },function(){
      body.textContent="";
      body.appendChild(h("p",{class:"note-s",text:"読み込めませんでした。通信を確かめてください。"}));
    });
  }
  function chart(pts){
    var W=320,H=150,P=28, max=Math.max.apply(null,pts.map(function(p){return p.sales;}))||1;
    var svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 "+W+" "+H); svg.setAttribute("class","bu-chart"); svg.setAttribute("role","img");
    svg.setAttribute("aria-label","売上の動きのグラフ");
    var n=pts.length, bw=Math.min(44,(W-P*2)/Math.max(n,1)*0.62), gap=(W-P*2)/Math.max(n,1);
    function mk(tag,at){ var e=document.createElementNS("http://www.w3.org/2000/svg",tag); for(var k in at)e.setAttribute(k,at[k]); return e; }
    svg.appendChild(mk("line",{x1:P-6,y1:H-24,x2:W-P+6,y2:H-24,stroke:"#CCD4E0","stroke-width":1}));
    pts.forEach(function(p,i){
      var hgt=Math.max(3,(p.sales/max)*(H-56));
      var x=P+gap*i+(gap-bw)/2, y=H-24-hgt;
      svg.appendChild(mk("rect",{x:x,y:y,width:bw,height:hgt,rx:4,fill:"#1C2C44"}));
      var t=mk("text",{x:x+bw/2,y:H-10,"text-anchor":"middle","font-size":"10",fill:"#6B6762"});
      t.textContent=(+p.key.slice(5,7))+"月"; svg.appendChild(t);
      var v=mk("text",{x:x+bw/2,y:y-5,"text-anchor":"middle","font-size":"9.5",fill:"#2C2C2A"});
      v.textContent=Math.round(p.sales/10000)+"万"; svg.appendChild(v);
    });
    return svg;
  }

  // ───────── 修了 ─────────
  function renderGrad(root){
    root.textContent="";
    var g=B.graduation, p=progress(), t=myTerm()||B.terms[0];
    var c=h("div",{class:"card bu-grad"});
    c.appendChild(h("p",{class:"bu-kicker",text:t.label+(isAlum()?" 修了生":"")+"　"+t.note}));
    c.appendChild(h("h2",{class:"bu-gt",text:g.title}));
    c.appendChild(h("p",{class:"bu-gl",text:g.body}));
    root.appendChild(c);
    root.appendChild(h("div",{class:"card"},[
      h("div",{class:"chead"},[h("span",{text:"4ヶ月でやったこと"})]),
      (function(){ var ul=h("ul",{class:"bu-do"}); B.months.forEach(function(m){ ul.appendChild(h("li",{text:m.n+"ヶ月目　"+m.title+"：" + m.goal})); }); return ul; })()
    ]));
    var n=h("div",{class:"card"});
    n.appendChild(h("div",{class:"chead"},[h("span",{text:"4ヶ月の数字"})]));
    n.appendChild(h("button",{type:"button",class:"btn",text:"わたしの数字を見る",onclick:function(){ window.BUApp.show("numbers"); }}));
    root.appendChild(n);
    var r=h("div",{class:"card"});
    r.appendChild(h("div",{class:"chead"},[h("span",{text:"このあと"})]));
    r.appendChild(h("p",{class:"note-s",text:inRMC()===false
      ? "RMCに入ると、毎月の添削会・月報会・夜の作業会が続きます。くわしくは、はなにお声がけください。"
      : "RMCは、このアプリの上の「RMC」から開けます。"}));
    if(inRMC()!==false) r.appendChild(h("button",{type:"button",class:"btn",text:g.button,onclick:function(){ window.BUApp.toRMC(); }}));
    root.appendChild(r);
    if(!p.ended) root.appendChild(h("p",{class:"note-s",text:"※ 修了は"+md(t.end)+"です。いまは"+p.month+"ヶ月目です。"}));
    else root.appendChild(h("p",{class:"note-s",text:B.graduation.note}));
  }

  // ───────── ホーム ─────────
  function renderHome(root){
    root.textContent="";
    var alum=isAlum(), T=myTerm()||B.terms[0];

    // 自分がどの期の人か（合言葉で決まる）
    var p0=progress();
    root.appendChild(h("p",{class:"bu-who",text:alum
      ? (T.label+" 修了生　"+T.note)
      : (T.label+"生　"+(p0.ended?"4ヶ月が終わりました（最後の面談まで）":p0.started?(p0.month+"ヶ月目／のこり"+p0.weeksLeft+"週間"):("開講は"+md(T.start))))}));

    // 募集が出ている時だけ、いちばん上に出す
    root.insertBefore(window.RMCMeetups.banner("bu"), root.firstChild);

    // はじめに1回だけ、RMCにも入っているかを聞く

    // ログインしていない人に、いちばん上でログインボタンを出す（2026-12-28 ボタンが募集の画面にしか無く、見つけられなかったため）
    var top=h("div",{id:"bu-login-top"}); root.appendChild(top);

    // 修了生には、まずここが終わったことを出す
    if(alum){
      var gc=h("div",{class:"card bu-grad"});
      gc.appendChild(h("p",{class:"bu-kicker",text:T.label+" 修了生"}));
      gc.appendChild(h("h2",{class:"bu-gt",text:B.graduation.title}));
      gc.appendChild(h("p",{class:"bu-gl",text:T.alumni?"ブライトアップの4ヶ月は、もう終わっています。":(T.note+"の4ヶ月が終わりました。")}));
      gc.appendChild(h("button",{type:"button",class:"bu-more",text:"修了のページを見る ›",onclick:function(){ window.BUApp.show("grad"); }}));
      root.appendChild(gc);
    }

    // 7期生だけ：卒業生への質問の答え（本文は kiita7.html に暗号で入っている。合言葉はDiscordの7期生の部屋）
    if(T.no===7){
      var kc=h("div",{class:"card"});
      kc.appendChild(h("div",{class:"chead"},[h("span",{text:"憧れの卒業生に聞いてみました"})]));
      kc.appendChild(h("p",{class:"meta-l",text:"みなさんの質問に、卒業生9人が答えてくれました。"}));
      kc.appendChild(h("a",{class:"btn",href:"kiita7.html",text:"答えを読む"}));
      root.appendChild(kc);
    }

    // 次の予定（いまの期の授業。修了生には出さない）
    var now=new Date();
    var evs=alum?[]:B.events.slice().sort(function(a,b){ return parseD(a.date)-parseD(b.date); });
    var next=evs.filter(function(e){ return parseD(e.date).getTime()+86400000>=now.getTime(); })[0];
    var nc=h("div",{class:"card next"});
    if(next){
      var d=parseD(next.date);
      nc.appendChild(h("div",{class:"nhead"},[
        h("div",{class:"nd"},[h("small",{text:(d.getMonth()+1)+"月"}),h("b",{text:String(d.getDate())})]),
        h("div",{class:"nb"},[
          h("p",{class:"lab",text:"次の予定"}),
          h("p",{class:"tt",text:next.title}),
          h("p",{class:"dt",text:DOW[d.getDay()]+"曜日"+(next.time?"　"+next.time:"")+"　担当："+next.who})
        ])
      ]));
      if(next.note) nc.appendChild(h("p",{class:"nt",text:next.note}));
      nc.appendChild(link("zoom",next.roomLabel||"ズームリンク部屋をひらく",room(next.roomId||B.roomIds.zoom)));
    } else {
      nc.appendChild(h("p",{class:"lab",text:"次の予定"}));
      nc.appendChild(h("p",{class:"tt",text:"いまの予定はすべて終わりました"}));
    }
    if(!alum) root.appendChild(nc);

    if(!alum) root.appendChild(meetCard());

    // 今月のポイント（卒業生にも出す。RMCのポイントとは別）
    if(window.BUPoints) root.appendChild(BUPoints.card());

    // 日報のつづき（何日つづけて出したか。修了生には出さない）
    if(!alum && window.RMCStreak){
      var sc=h("div",{class:"card streakcard"});
      sc.appendChild(h("div",{class:"chead"},[
        h("span",{text:"日報のつづき"}),
        h("button",{type:"button",class:"when",text:"わたしの記録 ›",onclick:function(){ window.BUApp.show("mylog"); }})
      ]));
      sc.appendChild(RMCStreak.box({bu:true}));
      root.appendChild(sc);
    }

    // ボタン
    var tiles=h("div",{class:"tiles"});
    function tile(text,fn,main,sub){ tiles.appendChild(h("button",{type:"button",class:"tile"+(main?" main":""),onclick:fn},[h("span",{text:text}),sub?h("small",{class:"tsub",text:sub}):null])); }
    if(!alum){
      tile("日報を書く",function(){ window.BUApp.show("nippo"); },true,"1日 10ポイントゲット");
      tile("面談前シートを作る",function(){ window.BUApp.show("sheet"); },true,"250ポイントゲット");
    }
    tile("授業をさがす",function(){ window.BUApp.show("lessons"); },alum);
    tile("わたしの数字",function(){ window.BUApp.show("numbers"); },alum);
    tile("わたしの記録",function(){ window.BUApp.show("mylog"); });
    var myroom=load(LS.room,"");
    if(myroom) tiles.appendChild(link("tile","自分の個別部屋",myroom));
    else tile("自分の個別部屋",function(){ window.BUApp.show("meeting"); });
    var vid=(B.links||[]).filter(function(x){ return x.label==="動画教材"; })[0];
    if(vid) tiles.appendChild(link("tile","動画教材をひらく",vid.url));
    tiles.appendChild(link("tile","Discordをひらく","https://discord.com/channels/"+B.guild));
    root.appendChild(tiles);

    // 同期
    var p=progress();
    var sc=h("div",{class:"card"});
    sc.appendChild(h("div",{class:"chead"},[h("span",{text:"同期のみんな"})]));
    sc.appendChild(h("p",{class:"meta-l",text:alum
      ? (T.label+"は"+(T.members?T.members+"人。":"")+"修了したあとも、部屋はそのまま残ります。")
      : (T.label+"は"+T.members+"人。審査を通ったメンバーで、同じ4ヶ月を走っています。")}));
    var chips=h("div",{class:"chips"});
    [link("chip",T.alumni?"卒業生部屋":(T.label+"の部屋"),room(termRoom())),
     link("chip",alum?"アーカイブ部屋":"日報タスク部屋",room(alum?B.roomIds.archive:B.roomIds.nippo)),
     link("chip","実績報告部屋",room(B.roomIds.jisseki))].forEach(function(x){ x.style.textDecoration="none"; chips.appendChild(x); });
    sc.appendChild(chips);
    root.appendChild(sc);

    // メタ空間（ブライトアップだけの人も使える。募集はRMCとは別の掲示板）
    var mc=metaCard();
    if(mc){
      mc.appendChild(h("button",{type:"button",class:"btn sub",text:"いっしょに作業する人を募集する",onclick:function(){ window.BUApp.show("meta"); }}));
      root.appendChild(mc);
    }

    // RMCに入っていない人には、どんな場所かだけ案内する（リンクは出さない）
    if(inRMC()===false){
      var rc=h("div",{class:"card"});
      rc.appendChild(h("div",{class:"chead"},[h("span",{text:"RMCについて"})]));
      rc.appendChild(h("p",{class:"meta-l",text:"RMC（Rebel Muses Craft）は、ブライトアップとは別の月額のサロンです。毎月の添削会・月報会・夜の作業会が続きます。ブライトアップが終わったあとも、ひとりにならずに続けたい方のための場所です。"}));
      rc.appendChild(h("p",{class:"note-s",text:"入っていない方は、RMCの部屋やZoomは開けません。くわしくは、はなにお声がけください。"}));
      root.appendChild(rc);
    }

    // お知らせ（いまの期の連絡なので、修了生には出さない）
    if(!alum){
      root.appendChild(h("h2",{class:"sec",text:"お知らせ"}));
      var ul=h("ul",{class:"plain"});
      var ns=RMCDB.live(B.notices); ns.forEach(function(t){ ul.appendChild(h("li",{text:t.text||t})); });
      if(!ns.length) ul.appendChild(h("li",{text:"いまのお知らせはありません"}));
      root.appendChild(ul);
    }

    if(!alum && (p.month>=4||p.ended)){
      root.appendChild(h("button",{type:"button",class:"btn sub",text:"修了のページを見る",onclick:function(){ window.BUApp.show("grad"); }}));
    }

    // RMCにも入っている人は、ここから合言葉を入れるとRMC側も開く
    if(!inRMC()) root.appendChild(addRMCRow());
    else root.appendChild(h("div",{class:"signrow"},[h("span",{class:"sgname",text:"RMCも開いています（上の切り替えから）"})]));

    // 期をまちがえて入れた人が、自分で直せるように
    root.appendChild(changeTermRow());

    // だれでログインしているか（いちばん下）
    root.appendChild(h("div",{class:"signrow",id:"bu-login-foot"}));
    fillLogin();
  }

  // ホームのログインの欄。ログインの確認が終わった時にも呼ばれる（bu-app.js）
  function fillLogin(){
    var top=document.getElementById("bu-login-top"), foot=document.getElementById("bu-login-foot"), DB=window.RMCDB;
    if(!top || !foot || !DB) return;
    top.textContent=""; foot.textContent="";
    if(DB.needLogin()){
      top.appendChild(h("div",{class:"card"},[
        h("div",{class:"chead"},[h("span",{text:"まだログインしていません"})]),
        h("p",{class:"meta-l",text:"Discordでログインすると、作業の募集が見られて、日報タスク✍に出した日報も「わたしの記録」に出ます。"}),
        DB.loginButton()
      ]));
    } else if(DB.user){
      foot.appendChild(h("span",{class:"sgname",text:DB.user.name+" でログイン中"}));
      foot.appendChild(h("button",{type:"button",class:"sgbtn",text:"ログアウト",onclick:function(){ DB.signOut(); }}));
    }
  }

  // ───────── メタ空間 ─────────
  function metaCard(){
    var meta=((window.RMC&&window.RMC.community)||[]).filter(function(x){ return x.kind==="meta"; })[0];
    if(!meta || !meta.url) return null;
    return h("div",{class:"card"},[
      h("div",{class:"chead"},[h("span",{text:"メタ空間"})]),
      h("p",{class:"meta-l",text:"黙々と作業しても、おしゃべりしながらでもOK。いつでも入れます。"}),
      link("go",meta.button,meta.url)
    ]);
  }
  function renderMeta(root){
    root.textContent="";
    var c=metaCard(); if(c) root.appendChild(c);
    var b=h("div"); root.appendChild(b);
    window.RMCMeetups.render(b,{bu:true});
  }

  // ───────── 予定 ─────────
  function renderSchedule(root){
    root.textContent="";
    if(isAlum()){
      var t0=myTerm();
      root.appendChild(h("h2",{class:"sec first",text:"予定"}));
      root.appendChild(h("p",{class:"note-s",text:(t0.alumni?"ブライトアップの4ヶ月は、もう終わっています。":(t0.label+"の4ヶ月は"+md(t0.end)+"で終わりました。"))+"ここから先の授業・面談はありません。"+(inRMC()===false?"":"RMCの予定は、上の「RMC」から見られます。")}));
      root.appendChild(link("more-link","アーカイブ部屋をひらく ›",room(B.roomIds.archive)));
      return;
    }
    root.appendChild(h("h2",{class:"sec first",text:B.month+"の授業・面談"}));
    var now=new Date(), today=ymd(now);
    var ul=h("ul",{class:"events"});
    var list=B.events.slice().sort(function(a,b){ return parseD(a.date)-parseD(b.date); });
    var mi=meetInfo();
    if(mi.date) list.push({date:mi.date,time:mi.time,title:"個別面談（じぶん）",who:"はな",kind:"面談",mine:true});
    list.sort(function(a,b){ return parseD(a.date)-parseD(b.date); });
    list.forEach(function(e){
      var d=parseD(e.date);
      var li=h("li",{class:(e.date<today?"past":(e.date===today?"today":""))+(e.mine?" mine":"")});
      li.appendChild(h("div",{class:"d",text:md(e.date)},[h("span",{text:DOW[d.getDay()]+"曜日"+(e.time?"　"+e.time:"")})]));
      li.appendChild(h("div",{},[
        h("div",{class:"t",text:e.title}),
        h("div",{class:"s",text:"担当："+e.who+(e.note?"　"+e.note:"")})
      ]));
      ul.appendChild(li);
    });
    root.appendChild(ul);
    root.appendChild(h("p",{class:"note-s",text:"授業のZoomは、ズームリンク部屋でご案内します。"}));
    root.appendChild(link("more-link","ズームリンク部屋をひらく ›",room(B.roomIds.zoom)));
  }

  // ───────── チャット ─────────
  function renderChat(root){
    root.textContent="";
    root.appendChild(myRoomCard());
    var f=h("div",{class:"field"});
    var lb=h("label",{text:"部屋をさがす"}); lb.setAttribute("for","bu-room-q"); f.appendChild(lb);
    var q=h("input",{id:"bu-room-q",type:"search",placeholder:"部屋の名前で検索"});
    f.appendChild(q); root.appendChild(f);
    var ul=h("ul",{class:"rows"}); root.appendChild(ul);
    function draw(v){
      ul.textContent="";
      B.rooms.filter(function(r){ return !v||r.label.indexOf(v)>=0||r.note.indexOf(v)>=0; }).forEach(function(r){
        var a=link("","",room(r.id));
        a.appendChild(h("span",{class:"hash",text:"#"}));
        a.appendChild(h("span",{},[h("b",{text:r.label}),h("small",{text:r.note})]));
        ul.appendChild(h("li",{},[a]));
      });
    }
    draw(""); q.addEventListener("input",function(){ draw(q.value.trim()); });
  }

  window.BUModule = { fillLogin:fillLogin, isAlum:isAlum,
    isOpen: isOpen,
    sheetMonth: sheetMonth,
    inRMC: inRMC,
    rmcNote: rmcNote,
    renderGate: renderGate,
    renderHome: renderHome,
    renderCurriculum: renderCurriculum,
    renderMeeting: renderMeeting,
    renderMeta: renderMeta,
    renderNumbers: renderNumbers,
    renderGrad: renderGrad,
    renderSchedule: renderSchedule,
    renderChat: renderChat,
    lessons: L
  };
})();
