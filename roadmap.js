// ロードマップシート：受講生はGoogleスプレッドシートを自分用にコピーして書く。アプリはコピーの入口と、ワークごとの「見る授業」の案内だけ。
// ホームの入口（質問といまの1つ）は road90.js。
// 書いた内容は各自のGoogleドライブにあり、アプリやGitHubには入らない。
(function(){
  var X=window.RMCSheet;
  if(!X) return;
  function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
  function link(cls,text,url){var a=el("a",cls,text);a.href=url;a.target="_blank";a.rel="noopener";return a;}

  function renderRoad(){
    var root=document.getElementById("road-root"); if(!root) return; root.textContent="";
    var c=el("div","next"); root.appendChild(c);
    c.appendChild(el("p","tt","「次に何をやるか」を、自分で決めるためのシートです"));
    c.appendChild(el("p","nt","授業を1つ見たら、つながるワークを1つ。全部を一度に埋めなくて大丈夫です。"));
    c.appendChild(el("p","nt","「はじめの12ステップ」でハムスターを育て切ってから見ると、もっと埋めやすくなります。"));
    c.appendChild(link("btn","シートを開く",X.copyUrl));

    var an=el("div"); an.id="road90-answers"; root.appendChild(an);
    root.appendChild(el("h2","sec","はじめに（1回だけ）"));
    var u1=el("ul","plain");
    ["上の「シートを開く」を押す（Googleにログインしていない時は、ログインしてから）",
     "シートのメニューの「ファイル → コピーを作成」で、あなたのGoogleドライブに自分用のシートを作ります（スマホのアプリでは「…」→「共有とエクスポート」→「コピーを作成」）",
     "できたシートをブックマークしておくと、次から開きやすくなります"].forEach(function(t,i){u1.appendChild(el("li",null,(i+1)+". "+t));});
    root.appendChild(u1);

    root.appendChild(el("h2","sec","使い方"));
    var u2=el("ul","plain");
    ["入力する前に、ワークごとの動画をタップして見る","見終わったら、自分のシートのそのワークの緑の欄を埋める（右の記入例も参考に）","ワーク3を埋めると「90日スケジュール」に予定が並ぶ。販売会がある月は「1ヵ月シート」に1日ごとの予定を書く","決めたことは「ワーク4」にプロジェクトとタスクで書いて、進み具合を記録する"].forEach(function(t,i){u2.appendChild(el("li",null,(i+1)+". "+t));});
    root.appendChild(u2);
    root.appendChild(el("p","note","講師に相談・添削をお願いするときは、自分のシートの「共有」からリンクを送ってください。"));

    X.works.forEach(function(w){
      root.appendChild(el("h2","sec",w.title));
      root.appendChild(el("p","note",w.desc));
      if(w.lessons.length){
      var box=el("div","next"); box.appendChild(el("p","lab","👇 入力する前に、この動画をタップして見てください"));
      var ls=el("div","lessons"); w.lessons.forEach(function(l){ls.appendChild(link(null,"▶ "+l.name,l.url));}); box.appendChild(ls);
      root.appendChild(box);
      }
      var u=el("ul","plain"); w.steps.forEach(function(s){s.items.forEach(function(it){u.appendChild(el("li",null,it.label));});});
      root.appendChild(u);
    });
    root.appendChild(el("h2","sec","ワーク4　ロードマップ（やることの記録）"));
    root.appendChild(el("p","note","授業を見て決めたことを「プロジェクト」と「タスク」で書き、ステータス（未着手・進行中・完了・相談したい）と、始めた日・やった日を記録します。"));
  }

  function renderAll(){renderRoad();}
  document.addEventListener("rmc-screen",function(e){if(e.detail==="sheet")renderRoad();});
  renderAll();
})();
