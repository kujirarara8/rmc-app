// きせかえ（お店）
// 服をえらんで、ポイントで買って、その姿でメタ空間に入る。
// 顔や髪の細かい調整はメタ空間の編集画面にまかせ、ここは「服のお店」に徹する。
(function(){
  var K = window.RMCKisekae; if(!K) return;
  var WEAR_KEY = "rmc-kisekae-wear", OWNED_KEY = "rmc-kisekae-owned";
  var root = document.getElementById("kisekae-root"); if(!root) return;

  function load(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(_){ return d; } }
  function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }

  var wearing = load(WEAR_KEY, K.free[0].id);
  var owned = load(OWNED_KEY, []);

  // 売り物は、お店の表（Supabase）が読めればそれを使い、読めなければファイルのまま。
  // 管理画面で変えた内容が、ここに出る。
  var items = K.items;
  function syncItems(){
    var DB = window.RMCDB; if(!DB || !DB.ready) return;
    DB.ready.then(function(){ return DB.shop.list(); }).then(function(list){
      if(!list) return;
      items = list.filter(function(r){ return r.on_sale !== false; })
                  .map(function(r){ return {id:r.id, label:r.label, folder:r.folder, price:r.price||0}; });
      render();
    }).catch(function(){});
  }

  function priceOf(id){ for(var i=0;i<items.length;i++) if(items[i].id===id) return items[i].price||0; return 0; }
  function points(){ return K.points - owned.reduce(function(s,id){ return s+priceOf(id); },0); }
  function has(id){ return owned.indexOf(id)>=0; }

  // 服の絵。Space に置いてあるものをそのまま見せる
  function pic(outfit){
    var img = new Image();
    img.className = "ks-pic";
    img.loading = "lazy"; img.alt = outfit.label;
    img.src = K.space + "/avatar-illustration/" + outfit.folder + "/front_top.png";
    img.addEventListener("error", function(){ img.classList.add("ks-pic-off"); });
    return img;
  }

  function card(outfit, note, locked, nopic){
    var b = el("button", "ks-card" + (wearing===outfit.id ? " on" : "") + (locked ? " locked" : ""));
    b.type = "button";
    // 絵を出さないときは、同じ大きさの空の枠だけ置く（並びがそろう）
    b.appendChild(nopic ? el("div","ks-pic") : pic(outfit));
    b.appendChild(el("span","ks-name",outfit.label));
    b.appendChild(el("span","ks-note",note));
    return b;
  }

  function render(){
    root.textContent = "";

    var pt = el("p","ks-points");
    pt.appendChild(el("span",null,"持っているポイント　"));
    pt.appendChild(el("b",null,points()+" pt"));
    root.appendChild(pt);

    // いまある服（ぜんぶ無料）
    root.appendChild(el("h2","sec first","服"));
    root.appendChild(el("p","note","カミングスーン。デザインは変わるかもしれません。"));
    var g1 = el("div","ks-grid");
    K.free.forEach(function(o){
      var c = card(o, wearing===o.id ? "えらんでいます" : "準備中", false, true);
      c.addEventListener("click", function(){ wearing=o.id; save(WEAR_KEY,wearing); render(); });
      g1.appendChild(c);
    });
    root.appendChild(g1);

    // ポイントで買う服
    root.appendChild(el("h2","sec","ポイントで買える服"));
    if(!items.length){
      root.appendChild(el("p","note","準備中です。新しい服ができたら、ここに並びます。"));
    } else {
      var g2 = el("div","ks-grid");
      items.forEach(function(o){
        var mine = has(o.id), poor = !mine && points() < o.price;
        var c = card(o, mine ? (wearing===o.id?"着ています":"持っています") : o.price+" pt", poor);
        c.addEventListener("click", function(){
          if(mine){ wearing=o.id; save(WEAR_KEY,wearing); render(); return; }
          if(points() < o.price) return;
          if(!confirm(o.label+" を "+o.price+" pt で買いますか？")) return;
          owned = owned.concat([o.id]); save(OWNED_KEY, owned);
          wearing = o.id; save(WEAR_KEY, wearing);
          render();
        });
        g2.appendChild(c);
      });
      root.appendChild(g2);
    }

    // メタ空間へ
    var go = el("a","btn","この服でメタ空間に入る");
    go.href = metaUrl(); go.target="_blank"; go.rel="noopener";
    root.appendChild(go);
    root.appendChild(el("p","note","顔や髪は、メタ空間の「アバターをつくる・編集する」でととのえられます。"));
  }

  // メタ空間に、えらんだ服を着た状態で入る
  function metaUrl(){
    var look = {
      renderMode: "lab3d",
      labAppearance: {
        illustratedFace: true,
        illustrationOutfit: wearing,
        illustrationTop: wearing,
        illustrationBottom: wearing,
        illustrationShoes: wearing
      }
    };
    // 持っている服（無料のぶん＋買ったぶん）を渡す。Space はこれ以外の服に鍵をかける
    var mine = K.free.map(function(o){ return o.id; }).concat(owned);
    return K.space + "/?avatar=" + encodeURIComponent(JSON.stringify(look))
         + "&owned=" + encodeURIComponent(mine.join(","));
  }

  document.addEventListener("rmc-screen", function(e){ if(e.detail==="kisekae"){ render(); syncItems(); } });
  render();
  syncItems();
})();
