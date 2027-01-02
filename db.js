// データの置き場。data.js の supabase に url と anonKey が入っていれば Supabase を使い、
// 空のあいだは「この端末の中だけ」で同じように動く（あとから鍵を入れると、端末の中身を引き継ぐ）。
// 使い方はどのモードでも同じ： await RMCDB.favorites.list() のように Promise で返る。
(function(){
  var CFG = (window.RMC && window.RMC.supabase) || {};
  var CLOUD = !!(CFG.url && CFG.anonKey);
  var LS = { fav:"rmc.fav", rep:"rmc.reports", meet:"rmc.meetups", join:"rmc.joins", buMeet:"bu.meetups", buJoin:"bu.joins", name:"rmc.name" };

  function load(k,d){ try{ var v=localStorage.getItem(k); return v?JSON.parse(v):d; }catch(_){ return d; } }
  function save(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(_){} }
  function uid(){ return "x"+Math.random().toString(36).slice(2)+Date.now().toString(36); }
  function now(){ return new Date().toISOString(); }

  var listeners = {};
  function emit(ev){ (listeners[ev]||[]).forEach(function(f){ try{f();}catch(_){} }); }

  var DB = {
    cloud: CLOUD,
    user: null,          // {id,name,avatar} ログインしている時だけ
    ready: null,         // 読み込み完了のPromise
    on: function(ev,fn){ (listeners[ev]=listeners[ev]||[]).push(fn); },
    myName: function(){ return (DB.user && DB.user.name) || load(LS.name,"") || ""; },
    setMyName: function(n){ save(LS.name,n); }
  };

  // お知らせのうち、いま出す分だけ（from〜until。どちらも無ければいつも出す）
  // 日にちだけなら その日の0:00から／その日の23:59まで。"2027-01-15 23:00" のように時刻も書ける
  DB.live = function(list, now){
    var d=now||new Date(), p=function(n){ return String(n).padStart(2,"0"); };
    var t=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes());
    function at(x,hm){ return x.length>10 ? x : x+" "+hm; }
    return (list||[]).filter(function(x){ return !(x.from && t<at(x.from,"00:00")) && !(x.until && t>at(x.until,"23:59")); });
  };

  // ログインしていないことが確かな時だけ true（読み込み中・つながらない時は false）
  DB.settled = false;
  DB.needLogin = function(){ return !!(DB.settled && DB.sb && !DB.user); };
  DB.loginButton = function(){
    var b=document.createElement("button"); b.type="button"; b.className="sgbtn loginbtn"; b.textContent="Discordでログイン";
    b.addEventListener("click",function(){ DB.signIn(); });
    return b;
  };

  // ───────── きせかえのお店（みんな共通。管理者だけが変えられる） ─────────
  // ほかの置き場とちがって、これは「人ごと」ではなく全員で同じものを見る。
  // 読めなかったときは null を返す。呼ぶ側は kisekae-data.js の items を使う。
  DB.shop = {
    list: function(){
      if(!DB.sb) return Promise.resolve(null);
      return DB.sb.from("shop_items").select("id,label,folder,price,on_sale,sort").order("sort")
        .then(function(r){ return r.error ? null : (r.data||[]); }, function(){ return null; });
    },
    save: function(it){
      if(!DB.sb) return Promise.reject(new Error("まだつながっていません"));
      return DB.sb.from("shop_items").upsert({
        id: it.id, label: it.label, folder: it.folder,
        price: it.price|0, on_sale: it.on_sale!==false, sort: it.sort|0, updated_at: now()
      }).then(function(r){ if(r.error) throw r.error; emit("shop"); });
    },
    remove: function(id){
      if(!DB.sb) return Promise.reject(new Error("まだつながっていません"));
      return DB.sb.from("shop_items").delete().eq("id",id)
        .then(function(r){ if(r.error) throw r.error; emit("shop"); });
    },
    amAdmin: function(){
      if(!DB.sb || !DB.user) return Promise.resolve(false);
      return DB.sb.from("shop_admins").select("user_id").eq("user_id",DB.user.id).limit(1)
        .then(function(r){ return !r.error && (r.data||[]).length>0; }, function(){ return false; });
    }
  };

  // ───────── ポイント（読むだけ。数えるのは置き場の中の my_points） ─────────
  // 日報・月報・返信はDiscordから取り込んだ分を自動で、Zoomと添削はQRで押した分を数える。
  // ログインしていない時・置き場に表がまだ無い時は null を返す（画面は「1月から」と出す）。
  DB.points = {
    // 今月（または "2027-01" のような月）の内訳。[{kind,n,pt},…]
    mine: function(ym){
      if(!DB.sb || !DB.user) return Promise.resolve(null);
      return DB.sb.rpc("my_points", { ym: ym || null })
        .then(function(r){ return r.error ? null : (r.data||[]); }, function(){ return null; });
    },
    // お試し期間（2026-12-22〜12-31）の分だけ。1月1日からは使わない
    trial: function(){
      if(!DB.sb || !DB.user) return Promise.resolve(null);
      return DB.sb.rpc("my_points_trial")
        .then(function(r){ return r.error ? null : (r.data||[]); }, function(){ return null; });
    },
    // ためた点（2027-01からの合計。服はここから買う）
    total: function(){
      if(!DB.sb || !DB.user) return Promise.resolve(null);
      return DB.sb.rpc("my_points_all")
        .then(function(r){ return r.error ? null : (r.data|0); }, function(){ return null; });
    },
    // QRで押す（ev＝その回の合言葉。同じ回を二度押しても増えない）
    tap: function(ev, kind){
      if(!DB.sb || !DB.user) return Promise.reject(new Error("ログインしてください"));
      return DB.sb.from("point_taps").upsert({ user_id: DB.user.id, ev: String(ev), kind: kind })
        .then(function(r){ if(r.error) throw r.error; emit("points"); });
    }
  };

  // ───────── Discordに貼った日報・月報（読むだけ） ─────────
  // 入れるのは自動更新の読み取り役（予約は15分ごとだが、実際に動くのは数時間おき）（scripts/nippo.mjs）。ここからは自分の分しか読めない。
  // ログインしていない時・読めなかった時は、空っぽを返す。
  DB.discordPosts = {
    // 一度に取って、記録に出す分（shown）と、外した分（hidden）に分ける
    load: function(kind){
      if(!DB.sb || !DB.user) return Promise.resolve({shown:[],hidden:[]});
      var posts = DB.sb.from("discord_posts").select("message_id,kind,author,posted_at,body")
        .eq("kind",kind).order("posted_at",{ascending:false}).limit(400)
        .then(function(r){ return r.error ? [] : (r.data||[]); }, function(){ return []; });
      var hid = DB.sb.from("hidden_posts").select("message_id")
        .then(function(r){ return r.error ? [] : (r.data||[]); }, function(){ return []; });
      return Promise.all([posts,hid]).then(function(res){
        var off={}; res[1].forEach(function(h){ off[h.message_id]=1; });
        var shown=[], hidden=[];
        res[0].forEach(function(p){ (off[p.message_id] ? hidden : shown).push(p); });
        return { shown:shown, hidden:hidden };
      });
    },
    // 連続日数を数えるための、日付だけの取り出し（本文は読まないので古い分まで見られる）
    dates: function(kind){
      if(!DB.sb || !DB.user) return Promise.resolve([]);
      var posts = DB.sb.from("discord_posts").select("message_id,posted_at")
        .eq("kind",kind).order("posted_at",{ascending:false}).limit(3000)
        .then(function(r){ return r.error ? [] : (r.data||[]); }, function(){ return []; });
      var hid = DB.sb.from("hidden_posts").select("message_id")
        .then(function(r){ return r.error ? [] : (r.data||[]); }, function(){ return []; });
      return Promise.all([posts,hid]).then(function(res){
        var off={}; res[1].forEach(function(h){ off[h.message_id]=1; });
        return res[0].filter(function(p){ return !off[p.message_id]; })
                     .map(function(p){ return p.posted_at; });
      });
    },
    // 日報ではないもの（お知らせ・コメント）を記録から外す。Discordの投稿は消えない
    hide: function(messageId){
      if(!DB.sb || !DB.user) return Promise.resolve();
      return DB.sb.rpc("hide_my_post",{ mid: String(messageId) }).then(function(){}, function(){});
    },
    unhide: function(messageId){
      if(!DB.sb || !DB.user) return Promise.resolve();
      return DB.sb.from("hidden_posts").delete().eq("message_id",String(messageId))
        .then(function(){}, function(){});
    }
  };

  // ───────── 90日ロードマップ（ひとり1行。答えと「できた」の印） ─────────
  // いつもまず端末に残し、ログインしていれば置き場にも入れる。
  // 置き場に入らなかった分は pending の印を付けておき、次に読んだ時に入れ直す。
  var RK="rmc.road90";
  function roadPut(o){
    return DB.sb.from("roadmaps").upsert({ user_id:DB.user.id, data:o.data, updated_at:o.at })
      .then(function(r){ if(r.error) throw r.error; });
  }
  DB.road = {
    where: "local",      // いまの保存先。cloud／local（ログイン前）／wait（置き場に入れられなかった）
    get: function(){
      var l=load(RK,null);
      if(!DB.sb || !DB.user){ DB.road.where="local"; return Promise.resolve(l && !l.uid ? l.data : null); }
      var uid=DB.user.id, mine=l && (!l.uid || l.uid===uid) ? l : null;
      return DB.sb.from("roadmaps").select("data,updated_at").eq("user_id",uid).maybeSingle().then(function(r){
        if(r.error) throw r.error;
        var c=r.data;
        // 端末の分を置き場へ入れるのは、置き場がまだ空の時か、同じ人の入れそびれが新しい時だけ
        if(mine && (!c || (mine.uid && mine.pending && new Date(mine.at)>=new Date(c.updated_at)))){
          return roadPut(mine).then(function(){
            save(RK,{uid:uid,data:mine.data,at:mine.at}); DB.road.where="cloud"; return mine.data; });
        }
        if(c && mine && !mine.uid) save(RK+".old",mine);   // ログイン前に書いた分は消さずに別に残す
        DB.road.where="cloud";
        if(c) save(RK,{uid:uid,data:c.data,at:c.updated_at});
        return c ? c.data : null;
      }).catch(function(){ DB.road.where="wait"; return mine ? mine.data : null; });
    },
    // 戻り値：true＝置き場まで入った／false＝端末だけ
    save: function(data){
      var o={ data:data, at:now() };
      if(!DB.sb || !DB.user){ DB.road.where="local"; save(RK,o); return Promise.resolve(false); }
      o.uid=DB.user.id; o.pending=true; save(RK,o);
      return roadPut(o).then(function(){
        var l=load(RK,null); if(l && l.at===o.at){ delete l.pending; save(RK,l); }
        DB.road.where="cloud"; return true;
      }).catch(function(){ DB.road.where="wait"; return false; });
    },
    // 管理者だけ：だれが始めたか（書いた文は返ってこない）
    overview: function(){
      if(!DB.sb || !DB.user) return Promise.resolve(null);
      return DB.sb.rpc("road_overview").then(function(r){ return r.error ? null : (r.data||[]); }, function(){ return null; });
    }
  };

  // ───────── ウィッシュリスト（ひとり1年に1行） ─────────
  // 書いたらすぐ端末に残し、少し待ってから置き場へ送る。base＝最後に見た置き場の時刻。
  // 置き場がbaseから動いていたら（別の端末で書いた・ログイン前に書いていた）、上書きせずに足し合わせる。
  var WY=2027, WK="rmc.wish"+WY, wq=Promise.resolve(), wt;
  function wSame(a,b){ return !!a && !!b && new Date(a).getTime()===new Date(b).getTime(); }
  // 読み込み中・電波が無い時（だれがログイン中か分からない間）は、この端末に残っている分をそのまま見せる
  function wMine(){
    var l=load(WK,null); if(!l || !l.uid) return l;
    return DB.user ? (l.uid===DB.user.id ? l : null) : (!DB.sb || !DB.settled ? l : null);
  }
  function wMerge(mine,other){   // 自分の並びはそのまま、相手にだけあるものを後ろに足す
    var o={};
    ["goal","todo","wish"].forEach(function(k){
      var a=(mine[k]||[]).map(function(x){ return Object.assign({},x); });
      (other[k]||[]).forEach(function(y){
        var hit=a.filter(function(x){ return x.t===y.t && x.c===y.c; })[0];
        if(hit) hit.d=!!(hit.d||y.d); else a.push(y);
      });
      o[k]=a;
    });
    return o;
  }
  function wSync(){
    if(!DB.sb || !DB.user){ DB.wish.where="local"; return Promise.resolve(); }
    var uid=DB.user.id;
    return DB.sb.from("wishlists").select("data,updated_at").eq("user_id",uid).eq("year",WY).maybeSingle().then(function(r){
      if(r.error) throw r.error;
      if(!DB.user || DB.user.id!==uid) return;
      var c=r.data, l=wMine();
      if(c && (!l || (l.uid && !l.pending))){ save(WK,{uid:uid,data:c.data,at:c.updated_at,base:c.updated_at}); return; }
      if(!l) return;
      var moved=c && !wSame(c.updated_at,l.base), data=moved?wMerge(l.data,c.data):l.data, at=now(), was=l.at;
      if(moved||!l.uid) save(WK,{uid:uid,data:data,at:was,base:c?c.updated_at:null,pending:true});
      if(moved) emit("wish");   // 足し合わせた分を先に画面へ出してから送る（出す前に書くと、足した分が消えるため）
      return DB.sb.from("wishlists").upsert({ user_id:uid, year:WY, data:data, updated_at:at }).then(function(w){
        if(w.error) throw w.error;
        var n=load(WK,null); if(!n || n.uid!==uid) return;
        n.base=at; if(n.at===was) delete n.pending;      // 送っている間に書き足した分は、次で送る
        save(WK,n); if(n.pending) wLater();
      });
    }).then(function(){ DB.wish.where="cloud"; }, function(){ DB.wish.where="wait"; }).then(function(){ emit("wish"); });
  }
  function wLater(){ clearTimeout(wt); wt=setTimeout(DB.wish.sync,900); }
  DB.wish = {
    year: WY, where: "local", merge: wMerge,
    // いま端末にある分（ほかの人がログインしていた時の分・ログアウト後の分は返さない）
    get: function(){ var l=wMine(); return l ? l.data : null; },
    put: function(data){
      var l=wMine(), o={ data:data, at:now() };
      var uid=DB.user ? DB.user.id : l&&l.uid;
      if(uid){ o.uid=uid; o.base=l&&l.base; o.pending=true; }
      save(WK,o); if(DB.user) wLater();
    },
    sync: function(){ clearTimeout(wt); return wq=wq.then(wSync,wSync); }
  };

  // ───────── この端末の中だけ（鍵が無い時／ログイン前） ─────────
  // 作業の募集。RMCとブライトアップで置き場を分けて、混ざらないようにする
  function localMeetups(MK,JK){
    return {
      list: function(){ var a=load(MK,[]), j=load(JK,{}), t=Date.now()-3*3600000;
        return Promise.resolve(a.filter(function(m){ return new Date(m.starts_at).getTime()>t; })
          .sort(function(x,y){ return new Date(x.starts_at)-new Date(y.starts_at); })
          .map(function(m){ return Object.assign({},m,{joined:!!j[m.id], joins:(j[m.id]?1:0)+(m.seed||0), mine:true}); })); },
      create: function(m){ var a=load(MK,[]);
        a.push({id:uid(), name:DB.myName()||"わたし", starts_at:m.starts_at, minutes:m.minutes||60, place:m.place||"メタ空間", note:m.note||"", created_at:now(), seed:0});
        save(MK,a); emit("meet"); return Promise.resolve(); },
      remove: function(id){ save(MK, load(MK,[]).filter(function(m){return m.id!==id;})); emit("meet"); return Promise.resolve(); },
      join: function(id){ var j=load(JK,{}); j[id]=true; save(JK,j); emit("meet"); return Promise.resolve(); },
      leave: function(id){ var j=load(JK,{}); delete j[id]; save(JK,j); emit("meet"); return Promise.resolve(); }
    };
  }

  var local = {
    favorites: {
      list: function(){ var m=load(LS.fav,{}); return Promise.resolve(Object.keys(m).map(function(id){
        return {lesson_id:id, course_id:m[id].c||"", title:m[id].t||"", created_at:m[id].at||""}; })
        .sort(function(a,b){ return (b.created_at||"").localeCompare(a.created_at||""); })); },
      add: function(l){ var m=load(LS.fav,{}); m[l.lesson_id]={c:l.course_id,t:l.title,at:now()}; save(LS.fav,m); emit("fav"); return Promise.resolve(); },
      remove: function(id){ var m=load(LS.fav,{}); delete m[id]; save(LS.fav,m); emit("fav"); return Promise.resolve(); }
    },
    reports: {
      list: function(kind){ var m=load(LS.rep,{})[kind]||{};
        return Promise.resolve(Object.keys(m).sort().reverse().map(function(k){
          return {kind:kind, key:k, body:m[k].body||"", data:m[k].data||{}, updated_at:m[k].at||""}; })); },
      get: function(kind,key){ var m=(load(LS.rep,{})[kind]||{})[key];
        return Promise.resolve(m?{kind:kind,key:key,body:m.body||"",data:m.data||{},updated_at:m.at||""}:null); },
      save: function(kind,key,body,data){ var all=load(LS.rep,{}); all[kind]=all[kind]||{};
        all[kind][key]={body:body,data:data||{},at:now()}; save(LS.rep,all); emit("rep"); return Promise.resolve(); },
      remove: function(kind,key){ var all=load(LS.rep,{}); if(all[kind]) delete all[kind][key]; save(LS.rep,all); emit("rep"); return Promise.resolve(); }
    },
    meetups: localMeetups(LS.meet, LS.join),
    buMeetups: localMeetups(LS.buMeet, LS.buJoin)
  };

  // ───────── Supabase ─────────
  function cloudStore(sb){
    function me(){ return DB.user ? DB.user.id : null; }
    function rows(r){ if(r.error) throw r.error; return r.data||[]; }
    function cloudMeetups(T,J,who,side){
      return {
        list: function(){
          var from = new Date(Date.now()-3*3600000).toISOString();
          return Promise.all([
            sb.from(T).select("id,user_id,name,starts_at,minutes,place,note").gte("starts_at",from).order("starts_at").then(rows),
            sb.from(J).select("meetup_id,user_id,name").then(rows)
          ]).then(function(a){
            var list=a[0], joins=a[1], my=me();
            return list.map(function(m){
              var js=joins.filter(function(j){ return j.meetup_id===m.id; });
              return Object.assign({},m,{
                joins: js.length,
                joinNames: js.map(function(j){ return j.name; }),
                joined: js.some(function(j){ return j.user_id===my; }),
                mine: m.user_id===my
              });
            });
          });
        },
        create: function(m){ return sb.from(T).insert({
            user_id:me(), name:DB.myName()||who, starts_at:m.starts_at,
            minutes:m.minutes||60, place:m.place||"メタ空間", note:m.note||""
          }).select("id,starts_at,minutes,place,note,name").single()
          .then(function(r){ if(r.error) throw r.error; emit("meet"); notifyDiscord(sb,r.data,side); }); },
        remove: function(id){ return sb.from(T).delete().eq("id",id)
          .then(function(r){ if(r.error) throw r.error; emit("meet"); }); },
        join: function(id){ return sb.from(J).upsert({meetup_id:id, user_id:me(), name:DB.myName()||who})
          .then(function(r){ if(r.error) throw r.error; emit("meet"); }); },
        leave: function(id){ return sb.from(J).delete().eq("meetup_id",id).eq("user_id",me())
          .then(function(r){ if(r.error) throw r.error; emit("meet"); }); }
      };
    }
    return {
      favorites: {
        list: function(){ return sb.from("favorites").select("lesson_id,course_id,title,created_at")
          .order("created_at",{ascending:false}).then(rows); },
        add: function(l){ return sb.from("favorites").upsert({user_id:me(), lesson_id:l.lesson_id, course_id:l.course_id||"", title:l.title||""})
          .then(function(r){ if(r.error) throw r.error; emit("fav"); }); },
        remove: function(id){ return sb.from("favorites").delete().eq("lesson_id",id)
          .then(function(r){ if(r.error) throw r.error; emit("fav"); }); }
      },
      reports: {
        list: function(kind){ return sb.from("reports").select("kind,key,body,data,updated_at").eq("kind",kind)
          .order("key",{ascending:false}).then(rows); },
        get: function(kind,key){ return sb.from("reports").select("kind,key,body,data,updated_at")
          .eq("kind",kind).eq("key",key).maybeSingle()
          .then(function(r){ if(r.error&&r.error.code!=="PGRST116") throw r.error; return r.data||null; }); },
        save: function(kind,key,body,data){ return sb.from("reports")
          .upsert({user_id:me(), kind:kind, key:key, body:body, data:data||{}}, {onConflict:"user_id,kind,key"})
          .then(function(r){ if(r.error) throw r.error; emit("rep"); }); },
        remove: function(kind,key){ return sb.from("reports").delete().eq("kind",kind).eq("key",key)
          .then(function(r){ if(r.error) throw r.error; emit("rep"); }); }
      },
      meetups: cloudMeetups("meetups","meetup_joins","RMC生","rmc"),
      buMeetups: cloudMeetups("bu_meetups","bu_meetup_joins","ブライトアップ生","bu")
    };
  }

  // 募集ができたら、Discordの部屋にも1行流す（Edge Functionが受けて投げる）
  // side で送り先が分かれる：rmc＝RMCの朝and夜活部屋／bu＝ブライトアップの雑談部屋
  function notifyDiscord(sb,m,side){
    try{ sb.functions.invoke("notify-meetup",{body:{meetup:m, side:side}}).catch(function(){}); }catch(_){}
  }

  // 端末の中にあるものを、ログインした先へ引き継ぐ（1回だけ）
  function liftLocal(store){
    var fav=load(LS.fav,{}), rep=load(LS.rep,{}), jobs=[];
    Object.keys(fav).forEach(function(id){ jobs.push(store.favorites.add({lesson_id:id, course_id:fav[id].c, title:fav[id].t})); });
    Object.keys(rep).forEach(function(kind){ Object.keys(rep[kind]||{}).forEach(function(k){
      var r=rep[kind][k]; jobs.push(store.reports.save(kind,k,r.body||"",r.data||{}));
    });});
    if(!jobs.length) return Promise.resolve();
    return Promise.all(jobs).then(function(){
      try{ localStorage.removeItem(LS.fav); localStorage.removeItem(LS.rep); }catch(_){}
    }).catch(function(){});
  }

  function useLocal(){
    DB.mode="local";
    DB.favorites=local.favorites; DB.reports=local.reports; DB.meetups=local.meetups; DB.buMeetups=local.buMeetups;
    // Supabaseにつながっている時は、ログアウト中でも「Discordでログイン」を使えるように残す
    if(!DB.sb){
      DB.signIn=function(){ return Promise.resolve(); };
      DB.signOut=function(){ return Promise.resolve(); };
    }
  }

  function loadScript(src){
    return new Promise(function(ok,ng){
      var s=document.createElement("script"); s.src=src; s.async=true;
      s.onload=ok; s.onerror=ng; document.head.appendChild(s);
    });
  }

  if(!CLOUD){
    useLocal();
    DB.settled = true;
    DB.ready = Promise.resolve();
  } else {
    useLocal(); // 読み込みが終わるまでは端末の中で動かす
    DB.ready = loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js")
      .then(function(){
        var sb = window.supabase.createClient(CFG.url, CFG.anonKey, {
          auth:{ persistSession:true, autoRefreshToken:true, detectSessionInUrl:true, flowType:"pkce" }
        });
        DB.sb = sb; DB.mode="cloud";
        DB.signIn=function(){
          var back = location.origin + location.pathname;
          return sb.auth.signInWithOAuth({ provider:"discord", options:{ redirectTo: back } });
        };
        DB.signOut=function(){ return sb.auth.signOut().then(function(){ DB.user=null; useLocal(); emit("auth"); }); };
        function apply(session){
          if(session && session.user){
            var u=session.user, m=u.user_metadata||{};
            DB.user={ id:u.id, name:m.global_name||m.full_name||m.name||m.user_name||"RMC生", avatar:m.avatar_url||"" };
            var store=cloudStore(sb);
            DB.favorites=store.favorites; DB.reports=store.reports; DB.meetups=store.meetups; DB.buMeetups=store.buMeetups;
            return liftLocal(store).then(function(){ DB.settled=true; emit("auth"); emit("fav"); emit("rep"); emit("meet"); });
          }
          DB.user=null; useLocal(); DB.settled=true; emit("auth");
          return Promise.resolve();
        }
        sb.auth.onAuthStateChange(function(_e,session){ apply(session); });
        return sb.auth.getSession().then(function(r){ return apply(r.data&&r.data.session); });
      })
      .catch(function(){ useLocal(); DB.settled=true; emit("auth"); });   // 通信できない時も、端末の中で動く
  }

  window.RMCDB = DB;
})();
