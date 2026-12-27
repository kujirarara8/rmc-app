// いちばん最初の入口。RMCとブライトアップは料金が別なので、合言葉で入れる側を分ける。
//   ・どちらも開いていない人には、この画面だけを出す
//   ・片方だけ開いている人には、その側だけを出す（上の切り替えは出ない）
//   ・両方開いている人には、今までどおり上の切り替えが出る
// 合言葉そのものはコードに入っていない（data.js / data-bu.js には sha256 の値だけ）。
(function(){
  var D=window.RMC, B=window.BU;
  var LS={ rmc:"rmc.open", bu:"bu.open" };

  function load(k){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):null; }catch(_){ return null; } }
  function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }

  function rmcOpen(){ return load(LS.rmc)===true; }
  // ブライトアップは期の番号が入る（古い作りでは true だけ）
  function buOpen(){ var v=load(LS.bu); return v===true || typeof v==="number"; }
  function bothOpen(){ return rmcOpen() && buOpen(); }
  function anyOpen(){ return rmcOpen() || buOpen(); }

  function sha256(s){
    var b=new TextEncoder().encode(s);
    return crypto.subtle.digest("SHA-256",b).then(function(buf){
      return Array.prototype.map.call(new Uint8Array(buf),function(x){ return ("0"+x.toString(16)).slice(-2); }).join("");
    });
  }

  // ───────── 画面の出し入れ ─────────
  function panel(){
    var p=document.getElementById("entry");
    if(p) return p;
    p=el("div","entry"); p.id="entry";
    document.body.appendChild(p);
    return p;
  }
  function hideApp(on){
    ["header.top","main","nav.tabs","#hello","#bu-main","#bu-tabs"].forEach(function(sel){
      document.querySelectorAll(sel).forEach(function(e){ if(e.id!=="entry") e.style.display = on ? "none" : ""; });
    });
  }
  function close(){
    var p=document.getElementById("entry");
    if(p) p.remove();
    hideApp(false);
  }

  // ───────── 入口の中身 ─────────
  // which: null=どちらか選ぶところから／"rmc"／"bu"
  // opts.closable: 入ったあとに「もう片方を足す」ために開いた時は、閉じられるようにする
  function render(which, opts){
    opts=opts||{};
    var p=panel(); p.textContent=""; hideApp(true);
    p.className = "entry" + (which==="bu" ? " bu" : "");
    window.scrollTo(0,0);

    if(opts.closable){
      var x=el("button","entry-x","✕ とじる"); x.type="button";
      x.addEventListener("click",close);
      p.appendChild(x);
    }

    if(!which){
      var c=el("div","card entry-card");
      c.appendChild(el("p","entry-kicker","RMC ／ Bright Up"));
      c.appendChild(el("h2","entry-t","どちらに入っていますか？"));
      c.appendChild(el("p","note-s","入っている方の合言葉を入れると、その中が開きます。"));
      var g=el("div","grid2");
      var b1=el("button","btn","RMC"); b1.type="button";
      b1.addEventListener("click",function(){ render("rmc",opts); });
      var b2=el("button","btn sub","ブライトアップ"); b2.type="button";
      b2.addEventListener("click",function(){ render("bu",opts); });
      g.appendChild(b1); g.appendChild(b2);
      c.appendChild(g);
      c.appendChild(el("p","note-s","両方に入っている方は、先にどちらか一方を開いてください。もう片方は、入ったあとで足せます。"));
      p.appendChild(c);
      return;
    }

    var isRMC = which==="rmc";
    var g0 = isRMC ? (D.gate||{}) : (B.gate||{});

    var head=el("div","card entry-card");
    head.appendChild(el("p","entry-kicker", isRMC?"RMC":"Bright Up"));
    head.appendChild(el("h2","entry-t", isRMC?"Rebel Muses Craft":"ハンドメイドを趣味から仕事へ"));
    head.appendChild(el("p","note-s", isRMC
      ? "ハンドメイド作家のオンラインサロンです。毎月の添削会・月報会・夜の作業会が続きます。"
      : "4ヶ月で、売れる形をいっしょに作る講座です。"));
    head.appendChild(el("p","bu-note", g0.lead||""));
    p.appendChild(head);

    var f=el("div","card");
    var ch=el("div","chead"); ch.appendChild(el("span",null,"合言葉を入れる")); f.appendChild(ch);
    var inp=document.createElement("input");
    inp.type="text"; inp.className="bu-code"; inp.placeholder="合言葉";
    inp.autocapitalize="off"; inp.autocorrect="off"; inp.spellcheck=false;
    f.appendChild(inp);
    var msg=el("p","note-s","");
    var btn=el("button","btn","開く"); btn.type="button";

    function tryOpen(){
      // 大文字で打っても、全角で打っても通るようにそろえる。
      // 告知文の「⭐️: rebelmuses」のように飾りごとコピーされても通るよう、
      // 英数字いがいは落とす（合言葉はどれも英数字だけでできている）。
      var v=(inp.value||"").trim()
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); })
        .toLowerCase()
        .replace(/[^a-z0-9]/g,"");
      if(!v){ msg.textContent="合言葉を入れてください"; return; }
      btn.disabled=true; msg.textContent="";
      sha256(v).then(function(hash){
        btn.disabled=false;
        if(isRMC){
          if(D.gate && D.gate.hash===hash){ save(LS.rmc,true); done("rmc"); return; }
          // ブライトアップの合言葉を入れてしまった時は、そう教える
          var bu=null; (B.terms||[]).forEach(function(t){ if(t.hash===hash) bu=t; });
          msg.textContent = bu ? "それはブライトアップの合言葉です。前の画面から「ブライトアップ」を選んでください。" : "合言葉がちがうようです";
        } else {
          var hit=null; (B.terms||[]).forEach(function(t){ if(t.hash===hash) hit=t; });
          if(hit){ save(LS.bu,hit.no); done("bu"); return; }
          msg.textContent = (D.gate && D.gate.hash===hash)
            ? "それはRMCの合言葉です。前の画面から「RMC」を選んでください。"
            : "合言葉がちがうようです";
        }
      },function(){ btn.disabled=false; msg.textContent="開けませんでした。通信を確かめてください"; });
    }
    btn.addEventListener("click",tryOpen);
    inp.addEventListener("keydown",function(e){ if(e.key==="Enter") tryOpen(); });
    f.appendChild(btn); f.appendChild(msg);
    if(g0.note) f.appendChild(el("p","note-s",g0.note));

    if(!opts.closable){
      var back=el("button","back","‹ もどる"); back.type="button";
      back.addEventListener("click",function(){ render(null,opts); });
      f.appendChild(back);
    }
    p.appendChild(f);
    inp.focus();
  }

  function done(side){
    close();
    if(window.BUApp){
      if(side==="bu") window.BUApp.toBU(); else window.BUApp.toRMC();
      window.BUApp.paint();
    }
    // 開いたばかりの側を、中身ごと描き直す
    if(side==="rmc" && window.RMCApp && window.RMCApp.refresh) window.RMCApp.refresh();
    if(window.RMCMeetups) window.RMCMeetups.jump();   // 募集のリンクから来ていたら、そこへ
  }

  // 入ったあとに、もう片方を足すときに呼ぶ
  function ask(side){ render(side,{closable:true}); }

  window.RMCGate = {
    rmcOpen: rmcOpen, buOpen: buOpen, bothOpen: bothOpen, anyOpen: anyOpen,
    ask: ask, render: render, close: close
  };

  // 起動時：どちらも開いていなければ入口だけを出す。片方だけならその側に寄せる
  if(!anyOpen()){
    render(null,{});
  } else {
    if(window.BUApp){
      if(buOpen() && !rmcOpen()) window.BUApp.toBU();
      else if(rmcOpen() && !buOpen()) window.BUApp.toRMC();
      else window.BUApp.paint();
    }
    if(window.RMCApp && window.RMCApp.refresh) window.RMCApp.refresh();
    if(window.RMCMeetups) window.RMCMeetups.jump();
  }
})();
