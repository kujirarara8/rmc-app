// 育てるハムスターの絵。RMCHam.pet で1匹、RMCHam.scene で部屋ぜんぶのSVGを返す。画像ファイルは使わない
// 12個の「できた」ごとに何が起きるかは、下の EV にある
(function(){
 // size＝大きさ、c＝毛の色［明・中・暗］、belly＝おなか、ear＝耳、stripe＝背中の線、mark＝ほおの線、brow＝白いまゆ、spots＝ぶち、chest＝胸だけ白
 var K={
  robo:{n:"ロボロフスキー",size:.74,c:["#e9cfa4","#d3ab74","#ab8350"],belly:"#fffaf0",ear:"#c79a68",brow:1},
  djun:{n:"ジャンガリアン",size:.86,c:["#b9aa98","#93836f","#665848"],belly:"#fbf7f0",ear:"#7d6c5b",stripe:"#40362d"},
  pearl:{n:"パールホワイト",size:.86,c:["#ffffff","#f4f0ea","#d3cbc1"],belly:"#ffffff",ear:"#d9ccc2",stripe:"#b4aba2"},
  blue:{n:"ブルーサファイア",size:.86,c:["#c3cbd6","#9aa6b6","#6d7a8c"],belly:"#f8f9fb",ear:"#7f8b9c",stripe:"#556274"},
  gold:{n:"ゴールデン",size:1,c:["#e9ab64","#cf8238","#99571f"],belly:"#fffaf1",ear:"#8d6a55",mark:"#6d4326"},
  kin:{n:"キンクマ",size:1,c:["#f9d9a5","#efbd7a","#cf924c"],belly:"#fce7c6",ear:"#d9a273"},
  kuro:{n:"くろクマ",size:1,c:["#625a57","#3b3432","#1f1a19"],belly:null,chest:"#fbf7f1",ear:"#4b4240",dark:1},
  dal:{n:"ダルメシアン",size:1,c:["#ffffff","#f8f3ec","#d8cdc0"],belly:null,ear:"#4a403c",spots:"#3b3330"}
 };
 var BODY="M0-128C31-129 47-109 50-84C61-62 65-32 56-14C46 3-46 3-56-14C-65-32-61-62-50-84C-47-109-31-129 0-128Z";
 function defs(){
  return '<defs><filter id="ham-fur" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".34" numOctaves="2" seed="4" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>'
   +'<filter id="ham-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter><clipPath id="ham-hb"><path d="'+BODY+'"/></clipPath>'
   +Object.keys(K).map(function(k){var c=K[k].c;return '<radialGradient id="ham-c-'+k+'" cx=".42" cy=".28" r=".85"><stop offset="0" stop-color="'+c[0]+'"/><stop offset=".55" stop-color="'+c[1]+'"/><stop offset="1" stop-color="'+c[2]+'"/></radialGradient>'
     +'<radialGradient id="ham-e-'+k+'" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fffef9"/><stop offset=".6" stop-color="#faeedd"/><stop offset="1" stop-color="#dcc3a1"/></radialGradient>';}).join("")
   +'<linearGradient id="ham-wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcae7a"/><stop offset="1" stop-color="#bd8650"/></linearGradient></defs>';
 }
 function seed(x,y,r,s){return '<g transform="translate('+x+' '+y+') rotate('+(r||0)+') scale('+(s||1)+')"><path d="M0-9C6-4 6 5 0 9C-6 5-6-4 0-9Z" fill="#4b403a"/><path d="M-2.4-5C-4 0-3 5-1.5 7M2.4-5C4 0 3 5 1.5 7" stroke="#e9e0d3" stroke-width="1.3" fill="none"/></g>';}
 // 身につける物
 var W={
  ribbon:function(){return '<g transform="translate(0 -57)"><path d="M0 0C-9-12-24-12-24-2C-24 9-9 9 0 0C9-12 24-12 24-2C24 9 9 9 0 0Z" fill="#c9605a"/><path d="M-4 3l-7 15 8-3 3-12 3 12 8 3-7-15z" fill="#a9453f"/><circle r="5" fill="#8f3532"/></g>';},
  beret:function(){return '<g transform="translate(5 -124) rotate(9)"><path d="M-37 5C-42-19-12-29 11-26C36-23 45-6 36 5C16 12-19 12-37 5Z" fill="#6B1E2E"/><path d="M-30 4C-32-10-14-18 4-19" stroke="#94404f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-30 6C-12 12 14 12 30 5" stroke="#4f1420" stroke-width="4" fill="none"/><path d="M5-25l3-8" stroke="#4f1420" stroke-width="4" stroke-linecap="round"/></g>';},
  bag:function(){return '<path d="M-41-68C-20-46 12-32 41-25" stroke="#8a5a3c" stroke-width="3.6" fill="none"/><g transform="translate(29 -35)"><path d="M0 4h27l3 21q0 5-5 5H2q-5 0-5-5z" fill="#8fa98a"/><path d="M0 4h27l1 8q-14 7-29 0z" fill="#6f8c69"/><circle cx="13.5" cy="13" r="2.5" fill="#f3e2b8"/></g>';},
  scarf:function(){return '<path d="M-47-66C-22-50 22-50 47-66L49-55C22-39-22-39-49-55Z" fill="#7b8fae"/><path d="M14-49l17-3 5 28-15 3z" fill="#69809f"/><path d="M20-29l15-3M19-35l15-3" stroke="#dbe3ee" stroke-width="1.8"/>';},
  glasses:function(){return '<g fill="none" stroke="#6b4a34" stroke-width="2.6"><circle cx="-22" cy="-88" r="13.5"/><circle cx="22" cy="-88" r="13.5"/><path d="M-8.5-89q8.5-5 17 0M-35-91l-11-4M35-91l11-4"/></g>';},
  apron:function(){return '<path d="M-25-53h50l12 42Q0 2-37-11z" fill="#f7efe2" stroke="#d9c6ac"/><path d="M-25-53L-37-70M25-53L37-70" stroke="#d9c6ac" stroke-width="4"/><path d="M-15-29h30v14q-15 6-30 0z" fill="#efe0ca" stroke="#d1b992" stroke-dasharray="3 2"/>';}
 };
 // o={kind, asleep, cheeks, wear:[], eat}
 function pet(o){
  var k=K[o.kind],f='url(#ham-c-'+o.kind+')',dk=k.dark?"#110d0c":"#241a17",s="";
  s+='<g filter="url(#ham-fur)">';
  [-1,1].forEach(function(d){s+='<g transform="translate('+(d*35)+' -117) rotate('+(d*22)+')"><ellipse rx="15" ry="16.5" fill="'+(k.spots&&d<0?"#f8f3ec":k.ear)+'"/><ellipse cy="3" rx="9" ry="10.5" fill="#efb3a4"/></g>';});
  s+='<path d="'+BODY+'" fill="'+f+'"/>';
  if(o.cheeks) s+='<ellipse cx="-43" cy="-68" rx="19" ry="17" fill="'+k.c[1]+'"/><ellipse cx="43" cy="-68" rx="19" ry="17" fill="'+k.c[1]+'"/>';
  s+='<g clip-path="url(#ham-hb)">';
  if(k.stripe) s+='<path d="M-6-132L6-132L3.4-99Q0-93-3.4-99Z" fill="'+k.stripe+'"/>';
  if(k.belly) s+='<path d="M0-82C9-83 19-79 29-80C41-79 46-66 43-55C52-38 47-6 30 3H-30C-47-6-52-38-43-55C-46-66-41-79-29-80C-19-79-9-83 0-82Z" fill="'+k.belly+'" opacity=".96"/>';
  if(k.chest) s+='<path d="M-25-56C-12-63 12-63 25-56C27-40 14-26 0-24C-14-26-27-40-25-56Z" fill="'+k.chest+'"/>';
  if(k.spots) s+='<g fill="'+k.spots+'"><path d="M12-134C34-138 58-112 47-92C36-84 27-99 17-106C8-113 4-128 12-134Z"/><ellipse cx="-49" cy="-49" rx="13" ry="16"/><ellipse cx="46" cy="-31" rx="15" ry="12"/><ellipse cx="-29" cy="-14" rx="9" ry="7"/><circle cx="-24" cy="-117" r="6"/><circle cx="27" cy="-52" r="5"/><circle cx="-14" cy="-36" r="4"/></g>';
  if(k.mark) s+='<path d="M-52-84C-44-74-42-60-49-46M52-84C44-74 42-60 49-46" stroke="'+k.mark+'" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/>';
  s+='</g>';
  if(k.brow) s+='<ellipse cx="-20" cy="-104" rx="9" ry="6" fill="#fffaf0"/><ellipse cx="20" cy="-104" rx="9" ry="6" fill="#fffaf0"/>';
  s+='</g>';
  // 鼻まわり
  s+='<g filter="url(#ham-fur)"><ellipse cx="-8" cy="-70" rx="11.5" ry="9" fill="'+(k.dark?"#5a514d":k.belly||"#fffdf8")+'"/><ellipse cx="8" cy="-70" rx="11.5" ry="9" fill="'+(k.dark?"#5a514d":k.belly||"#fffdf8")+'"/></g>';
  s+='<ellipse cx="-34" cy="-72" rx="8" ry="5" fill="#f0968a" opacity="'+(k.dark?.28:.42)+'" filter="url(#ham-soft)"/><ellipse cx="34" cy="-72" rx="8" ry="5" fill="#f0968a" opacity="'+(k.dark?.28:.42)+'" filter="url(#ham-soft)"/>';
  s+='<g stroke="'+(k.dark?"#b5aba5":"#a8978a")+'" stroke-width="1" fill="none" opacity=".8"><path d="M-23-71L-48-75M-23-68L-47-65M23-71L48-75M23-68L47-65"/></g>';
  if(o.asleep) s+='<path d="M-29-87q7 6 14 0M15-87q7 6 14 0" stroke="'+(k.dark?"#d8cec8":dk)+'" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  else s+='<g class="r90eyes">'+[-22,22].map(function(x){return (k.dark?'<circle cx="'+x+'" cy="-88" r="9.6" fill="#7b706b"/>':'')+'<circle cx="'+x+'" cy="-88" r="8.4" fill="'+dk+'"/><circle cx="'+(x-2.6)+'" cy="-91.4" r="2.8" fill="#fff"/><circle cx="'+(x+2.8)+'" cy="-85.2" r="1.3" fill="#fff" opacity=".75"/>';}).join("")+'</g>';
  s+='<path d="M-4.6-77.5Q0-80 4.6-77.5Q3.5-72.5 0-71.8Q-3.5-72.5-4.6-77.5Z" fill="#e58d84"/><path d="M0-72v3M-7.5-68q3.7 5.5 7.5 0q3.8 5.5 7.5 0" stroke="'+(k.dark?"#1d1716":"#7a5144")+'" stroke-width="1.7" fill="none" stroke-linecap="round"/>';
  s+='<g fill="#f0b3a5"><ellipse cx="-25" cy="-2" rx="13" ry="5.5"/><ellipse cx="25" cy="-2" rx="13" ry="5.5"/></g><path d="M-32-3v4M-26-4v5M-20-3v4M20-3v4M26-4v5M32-3v4" stroke="#d58c7e" stroke-width="1.2"/>';
  (o.wear||[]).forEach(function(w){if(w==="scarf"||w==="apron"||w==="ribbon")s+=W[w]();});
  if(o.eat) s+=seed(0,-51,0,1.5);
  s+='<g stroke="'+k.c[2]+'" stroke-opacity=".35"><ellipse cx="-15" cy="-45" rx="8.5" ry="7" fill="'+k.c[1]+'" transform="rotate(32 -15 -45)"/><ellipse cx="15" cy="-45" rx="8.5" ry="7" fill="'+k.c[1]+'" transform="rotate(-32 15 -45)"/></g><ellipse cx="-9" cy="-48" rx="4.6" ry="4" fill="#f0b3a5"/><ellipse cx="9" cy="-48" rx="4.6" ry="4" fill="#f0b3a5"/>';
  (o.wear||[]).forEach(function(w){if(w==="beret"||w==="glasses"||w==="bag")s+=W[w]();});
  return s;
 }
 var EGG="M0-92C25-92 38-54 38-33C38-11 22 0 0 0S-38-11-38-33C-38-54-25-92 0-92Z";
 function egg(kind,crack){var c=K[kind],q=c.spots||c.c[1];return '<g'+(crack?' class="r90wob"':'')+'><path d="'+EGG+'" fill="url(#ham-e-'+kind+')"/><g fill="'+q+'" opacity=".55"><circle cx="-17" cy="-52" r="5"/><circle cx="13" cy="-67" r="4"/><circle cx="20" cy="-31" r="6"/><circle cx="-10" cy="-20" r="4.5"/><circle cx="-24" cy="-29" r="3"/></g>'+(crack?'<path d="M-35-46l12 8 8-12 10 13 9-14 9 11 11-8 11 4" fill="none" stroke="#7d5439" stroke-width="2.3" stroke-linejoin="round"/>':'')+'</g>';}
 function shell(kind){return '<path d="M-40-30l10 8 10-10 10 10 10-10 10 10 10-10 10 9 10-7C41-9 24 2 0 2S-41-9-40-30Z" fill="url(#ham-e-'+kind+')"/>';}
 function nest(){var s='<ellipse cx="0" cy="-4" rx="62" ry="13" fill="#c99f66"/>';for(var i=0;i<34;i++){var x=-58+i*3.5,y=-8+(i*7%13)-3;s+='<path d="M'+x+' '+y+'q'+(9+i%4)+' '+(i%2?-7:6)+' '+(19+i%5)+' '+(i%3-1)+'" stroke="'+["#e8c78f","#d9b172","#f1d9ab"][i%3]+'" stroke-width="2.3" fill="none" stroke-linecap="round"/>';}return s;}
 var H=[null,
  // 紙の箱
  '<path d="M8 60L20 46H136L148 60V150H8Z" fill="#d6ac78"/><path d="M8 60H148V70H8Z" fill="#c3955f"/><path d="M8 60L-8 40L16 34L22 46ZM148 60L163 42L140 34L134 46Z" fill="#e2bd8c"/><path d="M50 150V112a28 28 0 0 1 56 0V150Z" fill="#6a4830"/><path d="M118 88h20M118 95h13" stroke="#a97d4c" stroke-width="2.4"/><path d="M20 82q5-7 10 0q-5 9-10 0" fill="#b5524a"/>',
  // 木のおうち
  '<path d="M12 62H144V150H12Z" fill="url(#ham-wd)"/><path d="M12 84H144M12 106H144M12 128H144" stroke="#a87443" stroke-width="1.5"/><path d="M-4 66L78 2L160 66L150 76L78 20L6 76Z" fill="#b5524a"/><path d="M78 20L6 76H150Z" fill="#e7c398"/><circle cx="78" cy="54" r="11" fill="#fdf0c9" stroke="#8a5a3c" stroke-width="3"/><path d="M50 150V116a28 28 0 0 1 56 0V150Z" fill="#5f3f2a"/><path d="M104 14h15v30l-15-12z" fill="#a9764f"/>',
  // 2階建て
  '<path d="M4 76H152V150H4Z" fill="url(#ham-wd)"/><path d="M4 100H152M4 125H152" stroke="#a87443" stroke-width="1.5"/><path d="M26 14H130V70H26Z" fill="#f0d5af"/><path d="M26 32H130M26 51H130" stroke="#d6b184" stroke-width="1.3"/><path d="M-4 68H160V79H-4Z" fill="#8a5a3c"/><path d="M12 18L78-34L144 18L135 27L78-17L21 27Z" fill="#6B1E2E"/><path d="M78-17L24 25H132Z" fill="#e7c398"/><path d="M44 34h26v24H44zM86 34h26v24H86z" fill="#fdf0c9" stroke="#8a5a3c" stroke-width="3"/><path d="M57 34v24M44 46h26M99 34v24M86 46h26" stroke="#8a5a3c" stroke-width="2"/><path d="M42 58h30v5H42zM84 58h30v5H84z" fill="#8fa98a"/><path d="M50 150V118a28 28 0 0 1 56 0V150Z" fill="#5f3f2a"/><path d="M116 92h25v17h-25z" fill="#fffaf0" stroke="#8a5a3c" stroke-width="1.6"/><path d="M121 98h15M121 103h10" stroke="#6B1E2E" stroke-width="1.6"/>'];
 // o={n, kind, seen(ごはんを食べた), wear, fresh}
 function scene(o){
  var n=o.n,g=function(i,s){return n>=i?'<g'+(o.fresh===i?' class="r90new"':'')+'>'+s+'</g>':"";},hs=n>=11?3:n>=7?2:n>=4?1:0,hn=[0,4,7,11][hs];
  var s='<svg class="r90room" viewBox="0 4 390 396" role="img" aria-label="'+(o.label||"")+'"><rect width="390" height="290" fill="#f8eddf"/><path d="'+[0,1,2,3,4,5,6,7,8].map(function(i){return "M"+(22+i*44)+" 0V286";}).join("")+'" stroke="#f1e1cc" stroke-width="14"/><rect y="278" width="390" height="10" fill="#fffaf2"/><rect y="288" width="390" height="112" fill="#e9cd9f"/>';
  for(var i=0;i<64;i++){var x=(i*67)%390,y=298+(i*37)%98;s+='<path d="M'+x+' '+y+'q6 '+(i%2?-5:5)+' 13 '+(i%3-1)+'" stroke="'+["#f6e2bd","#d6b47e","#f1d7a8"][i%3]+'" stroke-width="3" fill="none" stroke-linecap="round"/>';}
  s+=g(10,'<path d="M0 26Q98 62 195 30T390 28" fill="none" stroke="#a9764f" stroke-width="1.5"/>'+[[18,33,"#c96f66"],[62,42,"#e7c98f"],[106,42,"#8fa98a"],[150,34,"#e6b3a6"],[194,26,"#7b8fae"],[238,20,"#c96f66"],[282,18,"#e7c98f"],[326,20,"#8fa98a"]].map(function(f){return '<path d="M'+f[0]+' '+f[1]+'h24l-12 21z" fill="'+f[2]+'"/>';}).join(""));
  s+=g(8,'<g transform="translate(222 96)"><path d="M0 0h30v66q0 8-8 8H8q-8 0-8-8z" fill="#dcebf0" stroke="#a9bfc8" stroke-width="2"/><path d="M2 24h26v42q0 6-6 6H8q-6 0-6-6z" fill="#a9d2de"/><path d="M-3-8h36V3H-3z" fill="#c96f66"/><path d="M15 74v10l-9 13" stroke="#98a5aa" stroke-width="5" fill="none"/><path d="M7 32v22" stroke="#fff" stroke-width="3" opacity=".7"/></g>');
  s+=g(5,'<g transform="translate(318 236)"><path d="M0 0L-30 74M0 0L30 74M-40 74H40" stroke="#8a5a3c" stroke-width="6" stroke-linecap="round"/><circle r="51" fill="#fbf3e6"/><circle r="51" fill="none" stroke="#8fa98a" stroke-width="8"/><g stroke="#c4d2bf" stroke-width="4"><path d="M0-46V46M-46 0H46M-32-32L32 32M32-32L-32 32"/></g><circle r="7" fill="#6f8c69"/></g>');
  if(hs) s+='<g transform="translate(4 176)"><g class="'+(o.fresh===hn?"r90new":"")+'">'+H[hs]+'</g></g>';
  s+=g(3,'<g transform="translate(322 366)"><ellipse cy="8" rx="38" ry="8" fill="#b98f5b" opacity=".4"/>'+seed(-15,-14,70)+seed(3,-17,-40)+seed(17,-13,20)+seed(-4,-12,10)+'<path d="M-36-10H36L28 9Q0 15-28 9Z" fill="#c96f66"/><path d="M-36-10H36" stroke="#e39a90" stroke-width="4" stroke-linecap="round"/></g>');
  var z=K[o.kind].size*(n<2?1:Math.min(1,.46+(n-2)*.054))*1.4;
  s+='<g transform="translate(216 386)">';
  if(n<2) s+=nest()+'<g transform="translate(0 -8) scale(1.35)" class="'+(o.fresh===1?"r90new":"")+'">'+egg(o.kind,n===1)+'</g><path d="M-52 0q22-12 40-3M-8 1q26-12 56-3" stroke="#e8c78f" stroke-width="4" fill="none" stroke-linecap="round"/>';
  else if(n===2) s+=nest()+'<g class="'+(o.fresh===2?"r90new":"")+'" transform="translate(0 -6)"><g transform="translate(0 -4) scale('+(z*1.12)+')">'+pet({kind:o.kind,asleep:!o.eat,cheeks:o.cheeks})+'</g>'+shell(o.kind)+'<path d="M48-2l7-13 8 6 7-9 8 14Q62 4 48-2Z" fill="url(#ham-e-'+o.kind+')"/></g>';
  else s+='<ellipse rx="'+(56*z)+'" ry="'+(8*z)+'" fill="#a87c49" opacity=".35"/><g class="r90tap"><g transform="scale('+z+')">'+pet({kind:o.kind,cheeks:o.cheeks,eat:o.eat,wear:o.wear})+'</g></g>';
  return s+'</g></svg>';
 }
 // できた数ごとに [できる前に見せる文, できた時の文, もらえるおしゃれ]
 var EV=[null,["卵にひびが入ります","卵にひびが入りました！！"],["卵から生まれます","生まれました！！"],["ごはんのお皿が来ます","ごはんのお皿が来ました！！"],["はじめての家が建ちます","紙の箱のおうちができました！！"],["回し車が来ます","回し車が来ました！！"],["リボンがもらえます","リボンをつけました！！","ribbon"],["家が新しくなります","木のおうちに引っ越しました！！"],["水のみが付きます","水のみが付きました！！"],["ベレー帽がもらえます","ベレー帽をかぶりました！！","beret"],["部屋に飾りが付きます","部屋に飾りが付きました！！"],["家が2階建てになります","2階建てのおうちになりました！！"],["バッグを持って、大人になります","バッグを持って、大人になりました！！","bag"]];
 var AGE=["たまご","ひびの入ったたまご","生まれたて","赤ちゃん","赤ちゃん","子ども","子ども","子ども","わかもの","わかもの","わかもの","もうすぐ大人","大人"];
 var WEAR={ribbon:"リボン",beret:"ベレー帽",bag:"バッグ",scarf:"マフラー",glasses:"めがね",apron:"エプロン"};
 document.body.insertAdjacentHTML("afterbegin",'<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+defs()+'</svg>');
 window.RMCHam={K:K,EV:EV,AGE:AGE,WEAR:WEAR,scene:scene,
  icon:function(kind,wear){return '<svg viewBox="-80 -162 160 170" aria-hidden="true">'+pet({kind:kind,wear:wear})+'</svg>';}};
})();
