// ロードマップシート：受講生はGoogleスプレッドシートを自分用にコピーして書く。アプリはコピーの入口と、ワークごとの「見る授業」の案内だけ。
// 書いた内容は各自のGoogleドライブにあり、アプリやGitHubには入らない。
(function(){
  var X=window.RMCSheet;
  if(!X) return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function link(cls,text,url){var a=el("a",cls,text);a.href=url;a.target="_blank";a.rel="noopener";return a;}
  function btn(cls,text,fn){var b=el("button",cls,text);b.type="button";b.addEventListener("click",fn);return b;}
  function go(id){if(window.RMCGo)window.RMCGo(id);}

  function renderHome(){
    var root=document.getElementById("road-home"); if(!root) return; root.textContent="";
    var c=el("div","next"); root.appendChild(c);
    c.appendChild(el("p","lab","ロードマップシート"));
    c.appendChild(el("p","tt","授業を見たら、自分のシートに書いていきましょう"));
    c.appendChild(el("p","nt","「次に何をやるか」を自分で決めるためのシートです。はじめに1回だけ、自分用にコピーしてください。"));
    c.appendChild(link("btn","シートを開く",X.copyUrl));
    c.appendChild(btn("btn sub","使い方と、ワークごとに見る授業",function(){go("road");}));
  }

  function renderRoad(){
    var root=document.getElementById("road-root"); if(!root) return; root.textContent="";
    var c=el("div","next"); root.appendChild(c);
    c.appendChild(el("p","tt","「次に何をやるか」を、自分で決めるためのシートです"));
    c.appendChild(el("p","nt","授業を1つ見たら、つながるワークを1つ。全部を一度に埋めなくて大丈夫です。"));
    c.appendChild(link("btn","シートを開く",X.copyUrl));

    root.appendChild(el("h2","sec","はじめに（1回だけ）"));
    var u1=el("ul","plain");
    ["上の「シートを開く」を押す（Googleにログインしていない時は、ログインしてから）",
     "シートのメニューの「ファイル → コピーを作成」で、あなたのGoogleドライブに自分用のシートを作ります（スマホのアプリでは「…」→「共有とエクスポート」→「コピーを作成」）",
     "できたシートをブックマークしておくと、次から開きやすくなります"].forEach(function(t,i){u1.appendChild(el("li",null,(i+1)+". "+t));});
    root.appendChild(u1);

    root.appendChild(el("h2","sec","使い方"));
    var u2=el("ul","plain");
    ["ワークごとの「見る授業」を見る","見終わったら、自分のシートのそのワークの緑の欄を埋める（右の記入例も参考に）","決めたことは「ワーク4」にプロジェクトとタスクで書いて、進み具合を記録する"].forEach(function(t,i){u2.appendChild(el("li",null,(i+1)+". "+t));});
    root.appendChild(u2);
    root.appendChild(el("p","note","講師に相談・添削をお願いするときは、自分のシートの「共有」からリンクを送ってください。"));

    X.works.forEach(function(w){
      root.appendChild(el("h2","sec",w.title));
      root.appendChild(el("p","note",w.desc));
      var box=el("div","next"); box.appendChild(el("p","lab","見る授業"));
      var ls=el("div","lessons"); w.lessons.forEach(function(l){ls.appendChild(link(null,"▶ "+l.name,l.url));}); box.appendChild(ls);
      root.appendChild(box);
      var u=el("ul","plain"); w.steps.forEach(function(s){s.items.forEach(function(it){u.appendChild(el("li",null,it.label));});});
      root.appendChild(u);
    });
    root.appendChild(el("h2","sec","ワーク4　ロードマップ（やることの記録）"));
    root.appendChild(el("p","note","授業を見て決めたことを「プロジェクト」と「タスク」で書き、ステータス（未着手・進行中・完了・相談したい）と、始めた日・やった日を記録します。"));
  }

  function renderAll(){renderHome();renderRoad();}
  document.addEventListener("rmc-screen",function(e){if(e.detail==="road")renderRoad();});
  renderAll();
})();
