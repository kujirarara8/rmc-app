// 日報を何日つづけて出したかを数える。
// RMC：Discordの日報タスク部屋に貼った分＋このアプリで作った控え。
// ブライトアップ：いまはアプリで作った控えだけ（日報タスク✍はまだつないでいない）。
// 数え方：1日に何件出しても1日。記録から外した投稿は数えない。
//         今日まだ出していなくても、昨日まで続いていれば連続は生きている（今日出すと1日のびる）。
(function(){
  function ymd(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function dayNo(key){ var p=String(key).split("-"); return Math.round(Date.UTC(+p[0],p[1]-1,+p[2])/86400000); }
  function keyOf(iso){ var d=new Date(iso); return isNaN(d) ? null : ymd(d); }   // 端末の時計（日本時間）で日付にする

  // 日付（YYYY-MM-DD）の並びから、いまの連続・いちばん長い連続・ぜんぶの日数を出す
  function calc(keys){
    var seen={}, nums=[];
    (keys||[]).forEach(function(k){
      if(!k || !/^\d{4}-\d{2}-\d{2}$/.test(k) || seen[k]) return;
      seen[k]=1; nums.push(dayNo(k));
    });
    nums.sort(function(a,b){ return a-b; });
    var has={}; nums.forEach(function(n){ has[n]=1; });

    var best=0, run=0;
    for(var i=0;i<nums.length;i++){
      run = (i>0 && nums[i]-nums[i-1]===1) ? run+1 : 1;
      if(run>best) best=run;
    }

    var today=dayNo(ymd(new Date()));
    var start = has[today] ? today : (has[today-1] ? today-1 : null);
    var cur=0;
    if(start!==null){ var n=start; while(has[n]){ cur++; n--; } }

    var lastNo = nums.length ? nums[nums.length-1] : null;
    return {
      total: nums.length,
      now: cur,
      best: best,
      writtenToday: !!has[today],
      // 最後に出した日から今日までの日数（今日出していれば0、昨日までなら1）
      gap: lastNo===null ? null : (today - lastNo),
      last: lastNo===null ? null : ymd(new Date(lastNo*86400000))
    };
  }

  // 置き場から日付を集めて数える。読めなかったときも、空っぽのまま返す。
  function load(opt){
    opt=opt||{};
    var kind = opt.bu ? "bu-nippo" : "nippo";
    var jobs = [
      (window.RMCDB && RMCDB.reports ? RMCDB.reports.list(kind) : Promise.resolve([]))
        .then(function(rs){ return (rs||[]).map(function(r){ return r.key; }); }, function(){ return []; })
    ];
    if(!opt.bu && window.RMCDB && RMCDB.discordPosts && RMCDB.discordPosts.dates){
      jobs.push(RMCDB.discordPosts.dates("nippo").then(function(a){
        return (a||[]).map(keyOf);
      }, function(){ return []; }));
    }
    return Promise.all(jobs).then(function(res){
      var keys=[]; res.forEach(function(a){ keys=keys.concat(a||[]); });
      return calc(keys);
    });
  }

  // 画面に出す1かたまり（ホームと「わたしの記録」で同じものを使う）。中身はあとから入る
  var DOW=["日","月","火","水","木","金","土"];
  function el(t,c,x){ var e=document.createElement(t); if(c)e.className=c; if(x!=null)e.textContent=x; return e; }
  function md(key){ var p=key.split("-"), d=new Date(+p[0],p[1]-1,+p[2]);
    return (+p[1])+"月"+(+p[2])+"日（"+DOW[d.getDay()]+"）"; }

  function box(opt){
    opt=opt||{};
    var wrap=el("div","streak");
    load(opt).then(function(s){
      wrap.textContent="";
      // 連続が途切れている時は、大きい数字を「何日間出していないか」に変えて色も変える
      var broken = (s.now===0 && s.total>0);
      var need = !opt.bu && !!window.RMCDB && RMCDB.needLogin();   // ログインしていないRMCの人
      wrap.className = "streak" + (broken ? " off" : "");
      var n=el("div","snum");
      n.appendChild(el("b",null,String(broken ? s.gap : s.now)));
      n.appendChild(el("small",null,"日"));
      var t=el("div","stx");
      if(s.now>0){
        t.appendChild(el("p","sl","つづけて日報を出しています"));
        if(s.writtenToday) t.appendChild(el("p","note-s","今日の分は出しました。"));
        else {
          t.appendChild(el("p","warnline","今日はまだ出していません"));
          t.appendChild(el("p","note-s","今日出すと"+(s.now+1)+"日目です。"));
          if(!opt.bu && window.RMCDB && RMCDB.user) t.appendChild(el("p","note-s","もう出した方は、数時間後に入ります。"));
        }
      } else if(s.total>0){
        t.appendChild(el("p","sl","出していません"));
        t.appendChild(el("p","note-s","最後に出したのは"+md(s.last)+"です。今日出すと、また1日目から。"));
      } else {
        t.appendChild(el("p","sl", need ? "ログインすると日数が出ます" : "まだ日報がありません"));
        t.appendChild(el("p","note-s", opt.bu
          ? "日報を書くと、ここで数えはじめます。"
          : need ? "日報タスク部屋に出した分を数えます。"
          : "日報タスク部屋に出すと、数時間後に数えはじめます。"));
      }
      if(s.total>0) t.appendChild(el("p","note-s","いちばん長いのは"+s.best+"日　ぜんぶで"+s.total+"日"));
      if(need){
        if(s.total>0) t.appendChild(el("p","note-s","いまは、この端末で作った控えだけの日数です。ログインすると、日報タスク部屋に出した分も数えます。"));
        t.appendChild(RMCDB.loginButton());
      }
      wrap.appendChild(n); wrap.appendChild(t);
      if(opt.onDone) opt.onDone(s);
    },function(){});
    return wrap;
  }

  window.RMCStreak = { load: load, calc: calc, box: box, ymd: ymd };
})();
