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

  // 12/22〜12/31はお試し（1月1日に0から数えなおす）。本番は2027-01から、お店は2027-02オープン。
  // それまでは見るだけで、買えない。
  var TRIAL_FROM = "2026-12-22", START = "2027-01", SHOP_OPEN = "2027-02";
  function ymdNow(){ var d=new Date();
    return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function ymNow(){ return ymdNow().slice(0,7); }
  function trial(){ return ymdNow() >= TRIAL_FROM && ymNow() < START; }
  function counting(){ return ymNow() >= START; }
  function shopOpen(){ return ymNow() >= SHOP_OPEN; }

  // ためた点（置き場から読む。読めていないあいだは null）
  var earned = null;
  function syncPoints(){
    var DB = window.RMCDB; if(!DB || !DB.points || !counting()) return;
    DB.points.total().then(function(n){ if(n!=null && n!==earned){ earned=n; render(); } }, function(){});
  }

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
  function points(){ return (earned==null ? K.points : earned) - owned.reduce(function(s,id){ return s+priceOf(id); },0); }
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

  // メタ空間の画面に出す「いまの服」の名前（絵は、服のデザインが決まるまで出さない）
  window.RMCKisekaeNow = function(){
    var o = K.free.concat(items).filter(function(x){ return x.id===wearing; })[0];
    return o ? o.label : "";
  };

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
    if(trial()){
      pt.appendChild(el("b",null,"お店は2月オープン"));
      root.appendChild(pt);
      root.appendChild(el("p","note","いまはお試し期間です。点は1月1日に0から数えなおして、たまった点で2月から服が買えます。"));
    } else if(!counting()){
      pt.appendChild(el("b",null,"お店は2月オープン"));
      root.appendChild(pt);
      root.appendChild(el("p","note","ポイントは1月1日から数えはじめます。たまった点で、2月から服が買えます。"));
    } else if(!shopOpen()){
      pt.appendChild(el("span",null,"ためた点　"));
      pt.appendChild(el("b",null,points()+" pt"));
      root.appendChild(pt);
      root.appendChild(el("p","note","お店は2月オープンです。1月はたまっていくのを見る月で、服はまだ買えません。"));
    } else {
      pt.appendChild(el("span",null,"ためた点　"));
      pt.appendChild(el("b",null,points()+" pt"));
      root.appendChild(pt);
    }

    // いまある服（ぜんぶ無料）
    root.appendChild(el("h2","sec first","服"));
    root.appendChild(el("p","note","カミングスーン。デザインは変わるかもしれません。"));
    var g1 = el("div","ks-grid");
    K.free.forEach(function(o){
      // 準備中のあいだは、えらべないようにしておく
      var c = card(o, wearing===o.id ? "これで入ります" : "準備中", false, true);
      c.disabled = true;
      g1.appendChild(c);
    });
    root.appendChild(g1);

    // ポイントで買う服
    root.appendChild(el("h2","sec","ポイントで買える服"));
    if(!shopOpen()){
      root.appendChild(el("p","note","2月オープンです。1月はポイントがたまっていくのを見る月で、服はまだ買えません。"));
    } else if(!items.length){
      root.appendChild(el("p","note","準備中です。新しい服ができたら、ここに並びます。"));
    } else {
      var g2 = el("div","ks-grid");
      items.forEach(function(o){
        var mine = has(o.id), poor = !mine && points() < o.price;
        var c = card(o, mine ? (wearing===o.id?"着ています":"持っています") : o.price+" pt", poor);
        c.addEventListener("click", function(){
          if(mine){ wearing=o.id; save(WEAR_KEY,wearing); render(); return; }
          if(!shopOpen()){ alert("きせかえのお店は2月オープンです。"); return; }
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
    var go = el("a","btn","メタ空間に入る");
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

  document.addEventListener("rmc-screen", function(e){ if(e.detail==="kisekae"){ render(); syncItems(); syncPoints(); } });
  render();
  syncItems();
  syncPoints();
})();
