// 「授業をさがす」画面。コースごとの一覧＋お気に入り（★）。
// 授業のデータは lessons.js、お気に入りの置き場は db.js。
(function(){
  var L = window.RMC_LESSONS || {site:"",groups:[]};   // 既定はRMC。render の第2引数でブライトアップに差し替える
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function url(courseId,lessonId){ return "https://utage-system.com/members/"+L.site+"/course/"+courseId+"/lesson/"+lessonId; }

  var state = { q:"", favOnly:false, open:{}, fav:{} };

  // 日付があるものは新しい順、無いものはそのあと（登録の新しい順）
  function sorted(g){
    var list=g.items.map(function(it,i){ return {group:g, id:it[0], title:it[1], date:it[2]||"", i:i}; });
    if(!g.newest) return list;
    return list.sort(function(a,b){
      if(a.date&&b.date) return b.date.localeCompare(a.date);
      if(a.date) return -1;
      if(b.date) return 1;
      return b.i-a.i;
    });
  }
  function dateLabel(d){
    if(!d) return "";
    var p=d.split("-");
    return p[0]+"年"+(+p[1])+"月"+(+p[2])+"日";
  }
  function allItems(){
    var out=[];
    L.groups.forEach(function(g){ out=out.concat(sorted(g)); });
    return out;
  }

  function matches(x){
    if(state.favOnly && !state.fav[x.id]) return false;
    if(!state.q) return true;
    var q=state.q;
    return x.title.indexOf(q)>=0 || x.group.name.indexOf(q)>=0;
  }

  function row(x){
    var li=el("li","lrow");
    var star=el("button","star"+(state.fav[x.id]?" on":""));
    star.type="button";
    star.setAttribute("aria-label", x.title+(state.fav[x.id]?"のお気に入りを外す":"をお気に入りにする"));
    star.textContent=state.fav[x.id]?"★":"☆";
    star.addEventListener("click",function(ev){
      ev.preventDefault(); ev.stopPropagation();
      var on=!state.fav[x.id];
      state.fav[x.id]=on; star.className="star"+(on?" on":""); star.textContent=on?"★":"☆";
      var p = on ? RMCDB.favorites.add({lesson_id:x.id, course_id:x.group.id, title:x.title})
                 : RMCDB.favorites.remove(x.id);
      p.catch(function(){ state.fav[x.id]=!on; star.className="star"+(!on?" on":""); star.textContent=!on?"★":"☆"; });
    });
    var a=document.createElement("a");
    a.href=url(x.group.id,x.id); a.target="_blank"; a.rel="noopener"; a.className="ltext";
    a.appendChild(el("b",null,x.title));
    a.appendChild(el("small",null, x.date ? dateLabel(x.date)+"　"+x.group.name : x.group.name));
    li.appendChild(star); li.appendChild(a);
    return li;
  }

  function render(root,src){
    var want = src || window.RMC_LESSONS || {site:"",groups:[]};
    if(want!==L){ L=want; state.open={}; state.q=""; state.favOnly=false; }
    root.textContent="";

    var tools=el("div","lbtools");
    var f=el("div","field");
    var lb=el("label",null,"授業をさがす"); lb.setAttribute("for","lesson-q"); f.appendChild(lb);
    var q=document.createElement("input"); q.id="lesson-q"; q.type="search"; q.value=state.q;
    q.placeholder="授業の名前で検索（例：リール／価格／マルシェ）";
    q.addEventListener("input",function(){ state.q=q.value.trim(); draw(); });
    f.appendChild(q); tools.appendChild(f);

    var seg=el("div","seg");
    [["all","すべて"],["fav","お気に入り"]].forEach(function(p){
      var b=el("button",(state.favOnly?(p[0]==="fav"?"on":""):(p[0]==="all"?"on":"")),p[1]);
      b.type="button";
      b.addEventListener("click",function(){ state.favOnly=(p[0]==="fav"); render(root,L); });
      seg.appendChild(b);
    });
    tools.appendChild(seg);
    root.appendChild(tools);

    var body=el("div"); root.appendChild(body);

    function draw(){
      body.textContent="";
      var items=allItems().filter(matches);

      if(!items.length){
        var e=el("p","note-s", state.favOnly ? "まだお気に入りはありません。授業の☆を押すと、ここに集まります。" : "見つかりませんでした。別の言葉でさがしてみてください。");
        body.appendChild(e); return;
      }

      if(state.favOnly || state.q){
        var c=el("div","card");
        var hd=el("div","chead");
        hd.appendChild(el("span",null,(state.favOnly?"お気に入り":"見つかった授業")+"　"+items.length+"本"));
        c.appendChild(hd);
        var ul=el("ul","lrows"); items.forEach(function(x){ ul.appendChild(row(x)); }); c.appendChild(ul);
        body.appendChild(c); return;
      }

      L.groups.forEach(function(g){
        var list=sorted(g);
        var card=el("div","card");
        var head=el("div","chead");
        head.appendChild(el("span",null,g.name));
        head.appendChild(el("span","when",list.length+"本"));
        card.appendChild(head);

        var LIMIT=8, opened=!!state.open[g.id];
        var show=opened?list:list.slice(0,LIMIT);
        var ul=el("ul","lrows");
        show.forEach(function(x){ ul.appendChild(row(x)); });
        card.appendChild(ul);
        if(list.length>LIMIT){
          var more=el("button","more-btn",opened?"とじる":"のこり"+(list.length-LIMIT)+"本を見る");
          more.type="button";
          more.addEventListener("click",function(){ state.open[g.id]=!opened; draw(); });
          card.appendChild(more);
        }
        body.appendChild(card);
      });
    }

    RMCDB.favorites.list().then(function(rows){
      state.fav={}; rows.forEach(function(r){ state.fav[r.lesson_id]=true; });
      draw();
    }, draw);
  }

  window.RMCLibrary = { render: render };
})();
