// お店の管理（かくし画面）
// どこからもリンクしていない。アドレスの末尾に #shopadmin を付けると開く。
// ここで変えられるのは「ねだん」「売る／やめる」「並び順」。
// 服そのものを増やすときは、先に Space に絵とIDを入れる必要がある。
(function(){
  var root = document.getElementById("shopadmin-root"); if(!root) return;
  var K = window.RMCKisekae || { items: [] };

  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function field(label, node){
    var w = el("div","field"); w.appendChild(el("label",null,label)); w.appendChild(node); return w;
  }
  function input(type, value, ph){
    var i = document.createElement("input");
    i.type = type; i.value = (value==null?"":value); if(ph) i.placeholder = ph;
    return i;
  }

  var rows;            // Supabase から読んだもの。undefined = まだ読んでいない／null = 読めなかった
  var msg = null;

  function say(text, bad){
    msg.textContent = text || "";
    msg.className = bad ? "note bad" : "note";
  }

  function render(){
    root.textContent = "";

    root.appendChild(el("p","note","ここはお店の裏側です。ねだんと「売る／やめる」を変えられます。"));
    msg = el("p","note"); root.appendChild(msg);

    var DB = window.RMCDB;

    // 自分のID（Supabaseの管理者リストに入れるときに使う）
    if(DB && DB.user){
      var idbox = el("div","field");
      idbox.appendChild(el("label",null,"あなたのID（管理者にするときに使います）"));
      var ii = input("text", DB.user.id); ii.readOnly = true;
      ii.addEventListener("focus", function(){ ii.select(); });
      idbox.appendChild(ii);
      root.appendChild(idbox);
    } else {
      root.appendChild(el("p","note","Discordでログインすると、あなたのIDが出ます。"));
    }

    // いまの売り物
    root.appendChild(el("h2","sec first","いまの売り物"));
    if(rows === undefined){
      root.appendChild(el("p","note","読み込んでいます…"));
    } else if(rows === null){
      root.appendChild(el("p","note bad","お店の表がまだありません。下の「はじめの準備」を1回だけやってください。"));
    } else if(!rows.length){
      root.appendChild(el("p","note","まだ1つもありません。下の欄から足せます。"));
    } else {
      var ul = el("ul","rows");
      rows.forEach(function(r){ ul.appendChild(row(r)); });
      root.appendChild(ul);
    }

    // 足す・直す
    root.appendChild(el("h2","sec","足す・直す"));
    root.appendChild(form());

    root.appendChild(el("h2","sec","はじめの準備（1回だけ）"));
    var ol = el("ol","note");
    [ "Supabaseの管理画面 → SQL Editor を開く",
      "supabase/migration-shop.sql の中身を貼って実行する",
      "上に出ている「あなたのID」をコピーする",
      "同じファイルの一番下にある1行を、IDを入れて実行する"
    ].forEach(function(t){ ol.appendChild(el("li",null,t)); });
    root.appendChild(ol);
  }

  function row(r){
    var li = document.createElement("li");
    var box = el("div","off");
    var txt = el("div");
    txt.appendChild(el("b",null,r.label + "（" + r.price + " pt）"));
    txt.appendChild(el("small",null,
      r.id + " / " + r.folder + " / " + (r.on_sale===false ? "やめています" : "売っています")));
    box.appendChild(txt);
    li.appendChild(box);

    var edit = el("button","back","直す"); edit.type="button";
    edit.addEventListener("click", function(){ fill(r); });
    var sale = el("button","back", r.on_sale===false ? "売る" : "やめる"); sale.type="button";
    sale.addEventListener("click", function(){
      write({ id:r.id, label:r.label, folder:r.folder, price:r.price, sort:r.sort, on_sale: r.on_sale===false });
    });
    var del = el("button","back","消す"); del.type="button";
    del.addEventListener("click", function(){
      if(!confirm(r.label + " をお店から消しますか？")) return;
      act(window.RMCDB.shop.remove(r.id), r.label + " を消しました");
    });
    var bar = el("div","ks-admin-bar");
    bar.appendChild(edit); bar.appendChild(sale); bar.appendChild(del);
    li.appendChild(bar);
    return li;
  }

  var fIn = {};
  function form(){
    var box = document.createElement("div");
    fIn.id     = input("text","","sakura_coat");
    fIn.label  = input("text","","さくらのコート");
    fIn.folder = input("text","","outfits/sakura_coat");
    fIn.price  = input("number",500); fIn.price.min = 0;
    fIn.sort   = input("number",0);

    box.appendChild(field("ID（Space に足したもの）", fIn.id));
    box.appendChild(field("名前", fIn.label));
    box.appendChild(field("絵のフォルダ", fIn.folder));
    box.appendChild(field("ねだん（ポイント）", fIn.price));
    box.appendChild(field("並び順（小さいほど前）", fIn.sort));

    var ok = el("button","btn","保存する"); ok.type="button";
    ok.addEventListener("click", function(){
      var it = {
        id: fIn.id.value.trim(), label: fIn.label.value.trim(),
        folder: fIn.folder.value.trim(), price: parseInt(fIn.price.value,10)||0,
        sort: parseInt(fIn.sort.value,10)||0, on_sale: true
      };
      if(!it.id || !it.label || !it.folder){ say("ID・名前・フォルダは必ず入れてください", true); return; }
      write(it);
    });
    box.appendChild(ok);
    return box;
  }

  function fill(r){
    fIn.id.value=r.id; fIn.label.value=r.label; fIn.folder.value=r.folder;
    fIn.price.value=r.price; fIn.sort.value=r.sort||0;
    fIn.id.scrollIntoView({block:"center"});
  }

  function write(it){
    act(window.RMCDB.shop.save(it), it.label + " を保存しました");
  }

  function act(promise, done){
    say("保存しています…");
    promise.then(function(){ say(done); return reload(); })
      .catch(function(e){
        var m = (e && (e.message||e.hint)) || "";
        say(/row-level|policy|permission/i.test(m)
          ? "保存できませんでした。まだ管理者に入っていないようです（下の準備を見てください）"
          : "保存できませんでした：" + m, true);
      });
  }

  function reload(){
    var DB = window.RMCDB; if(!DB) return Promise.resolve();
    return DB.ready.then(function(){ return DB.shop.list(); }).then(function(list){
      rows = list;            // null のときは「読めなかった」
      var keep = msg ? msg.textContent : "";
      var bad = msg ? /できません|入れて/.test(keep) : false;
      render(); say(keep, bad);
    });
  }

  document.addEventListener("rmc-screen", function(e){ if(e.detail==="shopadmin") reload(); });
  // app.js はこれより先に動くので、最初の rmc-screen は受け取れない。自分で読む。
  render();
  reload();
})();
