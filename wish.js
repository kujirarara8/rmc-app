// ウィッシュリスト。つくった人：あゆみさん（moyulu） https://wishlist2027.netlify.app/
// 見た目と書き方はあゆみさんのもののまま。アプリ用に変えたのは、保存（db.js の DB.wish）・取り込み・わたしの部屋と月報への出し方。
(function(){
  const DB=window.RMCDB, root=document.getElementById('wish-root'), U=window.RMCUI; if(!DB||!DB.wish||!root||!U) return;
  const SHEEP="<svg viewBox=\"26 12 140 110\" role=\"img\" aria-label=\"羊\" fill=\"#fff\" stroke=\"#222\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path id=\"s-legs\" d=\"M84 86V116M96 90V118M116 90V118M128 86V116\" stroke-width=\"4\"/><path id=\"s-wool\" d=\"M150.0 58.0A9.3 9.3 0 0 1 143.8 73.5A11.4 11.4 0 0 1 127.0 84.8A13.1 13.1 0 0 1 104.0 89.0A13.1 13.1 0 0 1 81.0 84.8A11.4 11.4 0 0 1 64.2 73.5A9.3 9.3 0 0 1 58.0 58.0A9.3 9.3 0 0 1 64.2 42.5A11.4 11.4 0 0 1 81.0 31.2A13.1 13.1 0 0 1 104.0 27.0A13.1 13.1 0 0 1 127.0 31.2A11.4 11.4 0 0 1 143.8 42.5A9.3 9.3 0 0 1 150.0 58.0Z\"/><path id=\"s-head\" d=\"M36 47C36 35 46 29 56 32C66 35 69 45 66 56C63 67 55 74 47 72C39 70 36 59 36 47Z\" fill=\"#222\"/><path id=\"s-ear\" d=\"M63 40C70 34 80 36 83 42C77 48 68 49 63 46Z\" fill=\"#222\" stroke=\"#fff\"/><path id=\"s-tuft\" d=\"M42 35A8 8 0 0 1 50 25A8.500 8.500 0 0 1 64 27A8 8 0 0 1 68 38A7 7 0 0 1 57 39A8 8 0 0 1 42 35Z\"/><circle cx=\"48\" cy=\"52\" r=\"2\" fill=\"#fff\" stroke=\"none\"/></svg>";
  const plainSheep=SHEEP.replace(/ id="[^"]*"/g,'').replace('role="img" aria-label="羊"','aria-hidden="true"');
  const $=i=>document.getElementById('wl-'+i), MAX=100, LEN=200;
  const blank=()=>({goal:[],todo:[],wish:[]});
  let s=blank(),tab='goal',fil='all',timer,undo,built=false;
  const CATS=[['ブランド','世界観・アカウント','世界観を整える'],['インスタ・投稿','発信','リールを毎日投稿する'],['Discord','交流・学び','日報を毎日出す'],['時間の使い方','行動・スケジュール','朝活して時間を確保する'],['プライベート','旅・家族・自分のこと','家族で遠くに旅行する'],['そのほか','','']],ETC=5;
  const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const clean=d=>{const b=blank();if(d&&typeof d==='object')for(const k of['goal','todo','wish'])if(Array.isArray(d[k]))b[k]=d[k].filter(x=>x&&typeof x.t==='string').map(x=>k==='wish'?{t:x.t,d:!!x.d,c:Number.isInteger(x.c)&&x.c>=0&&x.c<ETC?x.c:ETC}:{t:x.t,d:!!x.d});return b};
  const words=l=>l.filter(x=>x.t.trim());

  // ───── 画面 ─────
  const addForm=(k,c,ph,lab)=>{const id='wl-n-'+k+(k==='wish'?'-'+c:'');return `<form class="add" data-k="${k}" data-c="${c}"><textarea class="txt" id="${id}" rows="1" maxlength="${LEN}" aria-label="${lab}" placeholder="${ph}"></textarea><button>追加</button></form>`};
  function build(){
    built=true;
    const f=document.createElement('link');f.rel='stylesheet';f.href='https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap';document.head.append(f);
    root.innerHTML=`<div class="hd"><div><h1>2027年<br>ウィッシュリスト100</h1><p id="wl-count" aria-live="polite"></p></div>${SHEEP.replace(/ id="s-/g,' id="wl-s-')}</div>
<p class="by">moyuluのあゆみさんが考えてくれました</p>
<div class="nav" role="tablist"><button type="button" role="tab" id="wl-t-goal" aria-controls="wl-goal">今年の目標</button><button type="button" role="tab" id="wl-t-wish" aria-controls="wl-wish">やりたいことリスト</button><button type="button" role="tab" id="wl-t-all" aria-controls="wl-all">一覧</button></div>
<div id="wl-goal" role="tabpanel" aria-labelledby="wl-t-goal"><section><h2>今年の目標</h2><p class="note ex">例：20万達成する</p>${addForm('goal','','目標を書く','今年の目標を書く')}<ul id="wl-l-goal"></ul></section>
<section><h2>そのために何をする？</h2><p class="note ex">例：毎月数字を見て分析する</p>${addForm('todo','','することを書く','することを書く')}<ul id="wl-l-todo"></ul></section></div>
<div id="wl-wish" role="tabpanel" aria-labelledby="wl-t-wish"><section><h2>やりたいことリスト</h2><p class="note">まずは、それぞれ3個から。もっと書きたい人は、全部で100個まで書けます。</p>
<div class="fil" role="group" aria-label="表示"><button type="button" data-f="all"></button><button type="button" data-f="yet"></button><button type="button" data-f="done"></button></div><p class="note" id="wl-none"></p></section>
<div id="wl-cats">${CATS.map(([t,d,p],c)=>`<section id="wl-cat-${c}"><div class="cat"><h2>${t}</h2><span class="note" id="wl-m-${c}"></span></div>${c===ETC?'':`<p class="note">${d}</p>`+addForm('wish',c,'例：'+p,t+'でやりたいことを書く')}<ul id="wl-l-wish-${c}"></ul></section>`).join('')}</div></div>
<div id="wl-all" role="tabpanel" aria-labelledby="wl-t-all"></div>
<div class="wlout"><div class="btns"><button type="button" class="main" id="wl-b-img"></button><button type="button" class="wlsec" id="wl-b-pdf">PDFにする</button><button type="button" class="wlsec" id="wl-b-copy">文字でコピー</button></div>
<div id="wl-pic" hidden><p>画像を長押しすると保存できます。A4サイズなので、そのまま印刷できます。</p><img alt="書いた内容をまとめた画像"></div>
<p class="note" id="wl-where" aria-live="polite"></p><div id="wl-login"></div>
<p class="lk"><button type="button" class="link" id="wl-b-in" aria-expanded="false" aria-controls="wl-in">前のページで書いた分を移す</button><button type="button" class="link" id="wl-b-clear">全部消してやり直す</button></p>
<div id="wl-in" hidden><p class="note">前のページの「一覧」で「文字でコピー」を押して、ここに貼ってください。いま書いてある分は消えません。</p><textarea class="txt" id="wl-in-t" rows="5" aria-label="コピーした文字を貼る" placeholder="ここに貼る"></textarea><button type="button" class="main" id="wl-b-take">取り込む</button></div></div>
<div id="wl-toast" role="status" hidden><span></span><button type="button"></button></div>`;
    wire();
  }
  const fit=()=>root.querySelectorAll('li .t,.add .txt').forEach(e=>{e.style.height='auto';if(e.scrollHeight)e.style.height=e.scrollHeight+e.offsetHeight-e.clientHeight+'px'});
  const save=()=>{DB.wish.put(s);$('pic').hidden=true;stat();where();outside()};
  function where(){
    const L=DB.user?(DB.wish.where==='wait'?'いまはこの端末に残しています。つながったら、自動で保存します。':'Discordのログインで保存しています。スマホを変えても、ログインすれば出てきます。'):'いまはこの端末の中だけに残しています。'+(DB.cloud?'Discordでログインすると、スマホを変えても残ります。':'');
    $('where').textContent=L+'ほかの会員には見えません。';
    const b=$('login');if(DB.needLogin()){if(!b.firstChild)b.append(DB.loginButton())}else b.textContent='';
  }
  function stat(){
    view();
    const w=words(s.wish),d=w.filter(x=>x.d).length;
    $('count').textContent=`叶ったこと ${d} / ${w.length}`;
    for(const b of root.querySelectorAll('.fil button')){const f=b.dataset.f;b.textContent=({all:'すべて',yet:'これから',done:'叶った'})[f]+' '+({all:w.length,yet:w.length-d,done:d})[f];b.setAttribute('aria-pressed',f===fil)}
    $('none').textContent=root.querySelector('#wl-cats li')?'':fil==='done'?'叶ったら、丸を押してチェックしてください。':fil==='yet'&&w.length?'全部叶いました。':'';
    CATS.forEach((_,c)=>{const n=w.filter(x=>x.c===c).length;$('m-'+c).textContent=c<ETC&&n<3?`あと${3-n}個`:n+'個';$('cat-'+c).hidden=c===ETC?!n:false});
  }
  const row=(k,x,i,n)=>`<li class="${k==='wish'&&x.d?'done':''}" data-i="${i}">${k==='wish'?`<span class="n">${n}</span><input type="checkbox" id="wl-c-${k}-${i}" aria-label="叶った" ${x.d?'checked':''}>`:''}<textarea class="t" rows="1" maxlength="${LEN}" id="wl-x-${k}-${i}" aria-label="内容">${esc(x.t)}</textarea><button type="button" class="x" aria-label="消す">×</button></li>`;
  function view(){
    const g=[['今年の目標',s.goal],['そのために何をする？',s.todo]].map(([t,l])=>[t,l.map(x=>[x,-1])]).concat(CATS.map(([t],c)=>[t,s.wish.map((x,i)=>[x,i]).filter(([x])=>x.c===c)])).map(([t,l])=>[t,l.filter(([x])=>x.t.trim())]).filter(x=>x[1].length);
    const n=g.reduce((a,x)=>a+x[1].length,0);
    $('t-all').textContent=n?`一覧 ${n}`:'一覧';
    $('all').innerHTML=g.map(([t,l])=>`<section><h2>${t}</h2><ul>${l.map(([x,i])=>i<0?`<li><b>・</b><span>${esc(x.t)}</span></li>`:`<li class="${x.d?'done':''}"><input type="checkbox" id="wl-v-${i}" data-i="${i}" aria-label="叶った" ${x.d?'checked':''}><span>${esc(x.t)}</span></li>`).join('')}</ul></section>`).join('')||'<section><p class="note">書いて「追加」を押すと、ここに全部まとまって並びます。</p></section>';
  }
  function list(k){
    if(k==='wish')CATS.forEach((_,c)=>{let n=0;$('l-wish-'+c).innerHTML=s.wish.map((x,i)=>x.c!==c?'':(n++,fil!=='all'&&x.d!==(fil==='done')?'':row(k,x,i,n))).join('')});
    else $('l-'+k).innerHTML=s[k].map((x,i)=>row(k,x,i)).join('');
    fit();
  }
  function draw(){
    const a=document.activeElement,id=a&&root.contains(a)&&a.id,p=id&&a.matches('textarea')?[a.selectionStart,a.selectionEnd]:null;
    for(const k of['goal','todo','wish'])list(k);stat();where();
    const b=id&&document.getElementById(id);if(b&&b!==document.activeElement){b.focus({preventScroll:true});if(p)b.setSelectionRange(...p)}
  }
  function show(t){tab=t;for(const k of['goal','wish','all']){$(k).hidden=k!==t;$('t-'+k).setAttribute('aria-selected',k===t)}$('pic').hidden=true;$('b-img').textContent=({goal:'今年の目標を画像にする',wish:'やりたいことを画像にする',all:'全部を1枚の画像にする'})[t];fit()}
  function toast(m,label,fn){clearTimeout(timer);const t=$('toast');t.firstChild.textContent=m;t.lastChild.textContent=label||'';t.lastChild.hidden=!label;undo=fn;t.hidden=false;timer=setTimeout(()=>t.hidden=true,6000)}
  const add=(k,c)=>{
    const i=$('n-'+k+(k==='wish'?'-'+c:'')),t=i.value.replace(/\s*\n\s*/g,' ').trim();if(!t)return;
    if(s[k].length>=MAX)return toast('100個までです');
    s[k].push(k==='wish'?{t,d:false,c}:{t,d:false});if(k==='wish'&&fil==='done')fil='all';i.value='';list(k);save();
  };
  // 「追加」を押し忘れた分も、画像・PDF・コピーに入れる
  const flush=()=>{for(const f of root.querySelectorAll('.add'))add(f.dataset.k,+f.dataset.c)};

  // 前のページの「文字でコピー」を読む
  function parse(text){
    const o=blank();let k=null,c=0;
    for(const line of text.split(/\r?\n/)){
      const h=/^【(.+)】\s*$/.exec(line.trim());
      if(h){const n=h[1].replace('やりたいこと・',''),i=CATS.findIndex(x=>x[0]===n);k=h[1]==='今年の目標'?'goal':h[1]==='そのために何をする？'?'todo':i>=0?'wish':null;c=i;continue}
      if(!k||!line.trim())continue;
      let t=line.trim().replace(k==='wish'?/^\d+[.．]\s*/:/^・/,'');const d=k==='wish'&&/（叶った）$/.test(t);if(d)t=t.replace(/（叶った）$/,'');
      t=t.trim().slice(0,LEN);if(t)o[k].push(k==='wish'?{t,d,c}:{t,d:false});
    }
    return o;
  }
  function take(){
    const o=parse($('in-t').value),n=o.goal.length+o.todo.length+o.wish.length;
    if(!n)return toast('読み取れませんでした。「文字でコピー」した文字を、そのまま貼ってください');
    const old=s,m=clean(DB.wish.merge(s,o));
    if(['goal','todo','wish'].some(k=>m[k].length>MAX))return toast('合わせると100個を超えます。減らしてから取り込んでください');
    s=m;$('in-t').value='';$('in').hidden=true;$('b-in').setAttribute('aria-expanded',false);show('all');draw();save();
    toast('取り込みました','元に戻す',()=>{s=old;draw();save()});
  }

  const parts=()=>[['今年の目標',s.goal.map(x=>x.t.trim()?'・'+x.t:'')],['そのために何をする？',s.todo.map(x=>x.t.trim()?'・'+x.t:'')],...CATS.map(([t],c)=>['やりたいこと・'+t,s.wish.filter(x=>x.c===c&&x.t.trim()).map((x,i)=>`${i+1}. ${x.t}${x.d?'（叶った）':''}`)])];
  const filled=()=>parts().filter((_,i)=>tab==='all'||(tab==='goal')===(i<2)).map(([h,l])=>[h,l.filter(t=>t.trim())]).filter(p=>p[1].length);
  // A4 1枚 (200dpi)。入りきるまで文字を小さくする
  async function sheet(){
  try{await document.fonts.ready}catch(e){}
  const c=document.createElement('canvas'),g=c.getContext('2d'),W=c.width=1654,H=c.height=2339,M=130,F='"Zen Kaku Gothic New","Hiragino Sans",sans-serif';
  const on=(t,l)=>tab==='all'||tab===t?l.filter(x=>x.t.trim()):[],goal=on('goal',s.goal),todo=on('goal',s.todo),wish=on('wish',s.wish);
  const plan=(k,cols)=>{
    const ops=[],fs=36*k,lh=fs*1.45,gap=60,full=W-M*2;
    const text=(t,x,y,w,size,weight,col)=>{const f=`${weight} ${size}px ${F}`;g.font=f;for(const p of t.split('\n')){if(!p.trim())continue;let l='';for(const ch of p){if(l&&!'、。，．）」』！？ー'.includes(ch)&&g.measureText(l+ch).width>w){y+=size*1.45;ops.push([0,l,x,y,f,col]);l=''}l+=ch}y+=size*1.45;ops.push([0,l,x,y,f,col])}return y};
    const head=(t,x,y,w)=>text(t,x,y,w,Math.max(26*k,20),500,'#6b6b6b')+6*k;
    const item=(t,d,n,x,y,w)=>{const r=11*k,nx=n?50*k:0;if(n)text(String(n),x,y+(fs-24*k)*1.45,nx,24*k,400,'#8a8a8a');ops.push([1,x+nx+r,y+lh-fs*.36,r,d]);return text(t,x+nx+r*2+16*k,y,w-nx-r*2-16*k,fs,400,d?'#6b6b6b':'#222')+10*k};
    const dot=(t,x,y,w)=>{text('・',x,y,fs*2,fs,400,'#222');return text(t,x+fs,y,w-fs,fs,400,'#222')+10*k};
    let y=390,a=y,b=y;
    const two=tab==='all'&&todo.length&&goal.length,hw=two?(full-gap)/2:full,rx=two?M+hw+gap:M;
    if(goal.length){a=head('今年の目標',M,a,hw);for(const x of goal)a=dot(x.t,M,a,hw);a+=26*k}
    if(todo.length){if(!two)b=a;b=head('そのために何をする？',rx,b,hw);for(const x of todo)b=dot(x.t,rx,b,hw)}
    y=Math.max(a,b);
    if(wish.length){
      if(y>390){y+=30*k;ops.push([2,y]);y+=24*k}
      y=head('やりたいことリスト',M,y,full)+6*k;
      const cw=(full-gap*(cols-1))/cols,ls=[];
      CATS.forEach(([t],c)=>{const l=wish.filter(x=>x.c===c);l.forEach((x,i)=>ls.push([i?'':t,x,i+1]))});
      const one=([t,x,n],X,z,first)=>{if(t)z=text(t,X,first?z:z+22*k,cw,30*k,700,'#222')+10*k;return item(x.t,x.d,n,X,z,cw)};
      const keep=ops.length,hs=ls.map(l=>one(l,M,0,false));ops.length=keep;
      const all=hs.reduce((a,b)=>a+b,0)/cols;let q=0,z=y,end=y,sum=0;
      ls.forEach((l,i)=>{if(q<cols-1&&z>y&&sum+hs[i]/2>all*(q+1)){q++;z=y}z=one(l,M+q*(cw+gap),z,z===y);sum+=hs[i];end=Math.max(end,z)});
      y=end;
    }
    return y<=H-90?ops:null;
  };
  let ops;
  for(let k=tab==='all'?1:1.5;k>.08&&!ops;k-=.03)ops=plan(k,wish.length>12?2:1)||plan(k,3);
  g.fillStyle='#fff';g.fillRect(0,0,W,H);
  g.fillStyle='#222';g.font=`500 64px ${F}`;g.fillText('2027年ウィッシュリスト100',M,262);
  g.save();g.translate(1130,70);g.scale(2.8,2.8);g.translate(-26,-12);g.lineCap=g.lineJoin='round';
  for(const[i,fl,st,lw]of[['legs','','#222',4],['wool','#fff','#222',2],['head','#222','#222',2],['ear','#222','#fff',2],['tuft','#fff','#222',2]]){const q=new Path2D($('s-'+i).getAttribute('d'));g.fillStyle=fl;g.strokeStyle=st;g.lineWidth=lw;if(fl)g.fill(q);g.stroke(q)}
  g.fillStyle='#fff';g.beginPath();g.arc(48,52,2,0,7);g.fill();g.restore();
  for(const o of ops||[]){
    if(o[0]===0){g.font=o[4];g.fillStyle=o[5];g.fillText(o[1],o[2],o[3])}
    else if(o[0]===1){const[,x,y,r,d]=o;g.lineWidth=r*.16;g.strokeStyle='#777';g.beginPath();g.arc(x,y,r,0,7);if(d){g.fillStyle='#dcc7b2';g.fill();g.strokeStyle='#3b2c20';g.lineWidth=r*.24;g.beginPath();g.moveTo(x-r*.45,y);g.lineTo(x-r*.1,y+r*.38);g.lineTo(x+r*.5,y-r*.35)}g.stroke()}
    else{g.fillStyle='#ddd';g.fillRect(M,o[1],W-M*2,2)}
  }
  return c;
}
  function pdf(c){
  const enc=new TextEncoder(),jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.95).split(',')[1]),x=>x.charCodeAt(0)),out=[],pos=[];let n=0;
  const put=x=>{const b=typeof x==='string'?enc.encode(x):x;out.push(b);n+=b.length},obj=(i,...x)=>{pos[i]=n;put(i+' 0 obj\n');x.forEach(put);put('\nendobj\n')};
  const draw='q 595.28 0 0 841.89 0 0 cm /I Do Q';
  put('%PDF-1.4\n');
  obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,'<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3,'<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
  obj(4,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`,jpg,'\nendstream');
  obj(5,`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  const x=n;put('xref\n0 6\n0000000000 65535 f \n'+[1,2,3,4,5].map(i=>String(pos[i]).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out,{type:'application/pdf'});
}

  function wire(){
    $('toast').lastChild.onclick=()=>{$('toast').hidden=true;undo&&undo()};
    for(const t of['goal','wish','all'])$('t-'+t).onclick=()=>show(t);
    $('all').addEventListener('change',e=>{const i=e.target.dataset.i;if(!s.wish[i])return;s.wish[i].d=e.target.checked;list('wish');save();$('v-'+i)?.focus()});
    for(const b of root.querySelectorAll('.fil button'))b.onclick=()=>{fil=b.dataset.f;list('wish');stat()};
    addEventListener('resize',fit);document.fonts?.ready.then(fit);
    for(const f of root.querySelectorAll('.add')){
      const i=f.querySelector('.txt');i.oninput=fit;
      i.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229){e.preventDefault();add(f.dataset.k,+f.dataset.c)}};
      f.onsubmit=e=>{e.preventDefault();add(f.dataset.k,+f.dataset.c);i.focus()};
    }
    for(const k of['goal','todo','wish']){
      const u=$(k==='wish'?'cats':'l-'+k),at=e=>{const l=e.target.closest('li');return l?+l.dataset.i:-1};
      u.addEventListener('input',e=>{const x=s[k][at(e)];if(!x)return;if(e.target.type==='checkbox'){x.d=e.target.checked;e.target.closest('li').classList.toggle('done',x.d)}else{x.t=e.target.value.replace(/\n/g,' ');fit()}save();if(k==='wish'&&fil!=='all'&&e.target.type==='checkbox'){list(k);stat()}});
      u.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.t')&&!e.isComposing&&e.keyCode!==229){e.preventDefault();e.target.blur()}});
      u.addEventListener('click',e=>{if(!e.target.closest('.x'))return;const i=at(e),x=s[k].splice(i,1)[0];list(k);save();toast('消しました','元に戻す',()=>{s[k].splice(i,0,x);list(k);save()})});
    }
    $('b-clear').onclick=()=>toast('書いた内容を全部消しますか？','消す',()=>{const old=s;s=blank();draw();save();toast('全部消しました','元に戻す',()=>{s=old;draw();save()})});
    $('b-in').onclick=()=>{const o=$('in').hidden;$('in').hidden=!o;$('b-in').setAttribute('aria-expanded',o)};
    $('b-take').onclick=take;
    $('b-copy').onclick=async()=>{
      flush();const p=filled();if(!p.length)return toast('まだ何も書かれていません');
      try{await navigator.clipboard.writeText('2027年ウィッシュリスト100\n\n'+p.map(([h,l])=>`【${h}】\n${l.join('\n')}`).join('\n\n'));toast('コピーしました')}catch(e){toast('コピーできませんでした。画像をお使いください')}
    };
    $('b-img').onclick=async()=>{
      flush();if(!filled().length)return toast('まだ何も書かれていません');
      const c=await sheet();$('pic').querySelector('img').src=c.toDataURL('image/png');$('pic').hidden=false;$('pic').scrollIntoView({block:'start',behavior:'smooth'});
    };
    $('b-pdf').onclick=async()=>{
      flush();if(!filled().length)return toast('まだ何も書かれていません');
      const data=pdf(await sheet()),filename=({goal:'2027年の目標',wish:'2027年のやりたいこと',all:'2027年ウィッシュリスト100'})[tab]+'.pdf';
      // ホーム画面のアイコンから開いた時は、共有メニューで保存・印刷する
      if(navigator.standalone||matchMedia('(display-mode: standalone)').matches){
        const f=new File([data],filename,{type:'application/pdf'});
        if(navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}
      }
      const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
    };
  }

  // ───── わたしの部屋の入口（まだ叶っていないものを、日ごとに1つ出す） ─────
  function card(){
    const box=document.getElementById('mr-wish');if(!box)return;
    const d=clean(DB.wish.get()),w=words(d.wish),yet=w.filter(x=>!x.d),n=w.length-yet.length,t=new Date(),day=Math.floor(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5);
    const pick=yet.length?yet[day%yet.length].t:'',sub=w.length?`叶ったこと ${n} / ${w.length}`:words(d.goal).length?'目標が書けました':'今年やりたいことを書くリスト';
    const line=pick?`<span class="wi"><i></i><em>${esc(pick)}</em></span>`:w.length?'<span class="wi"><em>全部叶いました！！</em></span>':`<span class="wi"><em>${words(d.goal).length?'やりたいことを書く':'書いてみる'}</em></span>`;
    const b=U.inner('mrwish',null,()=>window.RMCGo('wish'));
    b.innerHTML=`<span class="wt"><span><b>2027年 ウィッシュリスト</b><small class="mby">moyuluのあゆみさんが考えてくれました</small><small>${sub}</small></span>${plainSheep}</span>${line}`;
    box.replaceChildren(b);
  }
  // ───── 月報の「来月の目標」の上に、今年の目標を出す（無ければ何も出さない） ─────
  function goalBox(){
    const e=document.createElement('div');e.className='wlgoal';fill(e);return e;
  }
  function fill(e){
    const g=words(clean(DB.wish.get()).goal).slice(0,3);e.hidden=!g.length;
    e.innerHTML=g.length?`${plainSheep}<div><small>わたしの今年の目標</small>${g.map(x=>`<p>${esc(x.t)}</p>`).join('')}</div>`:'';
  }
  const outside=()=>{card();document.querySelectorAll('.wlgoal').forEach(fill)};

  // 置き場の中身が変わった時だけ、書き直す
  function pull(){
    const d=clean(DB.wish.get());outside();if(!built)return;
    if(JSON.stringify(d)!==JSON.stringify(s)){s=d;draw()}else where();
  }
  const open=()=>{const sc=document.getElementById('wish');return !!sc&&!sc.hidden};
  DB.on('wish',pull);
  DB.on('auth',()=>{pull();if(DB.user)DB.wish.sync()});
  document.addEventListener('rmc-screen',e=>{
    if(e.detail==='wish'){if(!built){build();s=clean(DB.wish.get());show('goal');draw()}else{pull();fit()}}
    else if(built)$('toast').hidden=true;
    if(['wish','myroom','geppo'].includes(e.detail)){outside();if(DB.user)DB.wish.sync()}
  });
  document.addEventListener('visibilitychange',()=>{if(DB.user&&(document.hidden||open()))DB.wish.sync()});
  window.RMCWish={goalBox,parse};
  outside();
})();
