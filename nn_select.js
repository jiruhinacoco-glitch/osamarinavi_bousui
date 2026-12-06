/* ============================================================
   ★2026-09-25b 全画面共通：選択欄（<select>）の一覧を納まりナビの自前デザインにする
   ------------------------------------------------------------
   本人の指摘「iPhone特有の灰色の選択肢枠が出る（遅れて出る）。選んでもらう場面は全部内製化して」。
   ・欄そのもの（<select> の箱）はそのまま使い、押したときに出る「一覧」だけを差し替える
     （欄を作り替えないので、各画面のレイアウト・値の読み書き・保存処理は今までどおり）
   ・押した瞬間に出す（iPhoneの一覧は指を離してから遅れて出ていた）
   ・選ぶと select.value を変えて input / change を送る（各画面の処理がそのまま動く）
   ・標準の一覧のままにしたい欄は data-nn-native を付ける。複数選択（multiple・size>1）は対象外
   ★座標：getBoundingClientRect は表示倍率（html の zoom）をかけた後、style.left はかける前（§61）。
   ============================================================ */
(function(){ 'use strict';
if(window.__nnSelect) return; window.__nnSelect=1;
var css=document.createElement('style'); css.id='nn-select-css';
css.textContent=
 '#nnSelPop{position:fixed; z-index:2147483000; background:#fff; border:2px solid #1c6b3c; border-radius:4px;'
+' box-shadow:0 4px 0 #124a28; overflow-y:auto; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; display:none;'
+' font-family:inherit; text-align:left; box-sizing:border-box;}'
+'#nnSelPop.open{display:block;}'
+'#nnSelPop .o{display:flex; align-items:center; gap:8px; padding:calc(10px * var(--nnsaf,1)) calc(12px * var(--nnsaf,1));'
+' font-size:calc(15px * var(--nnsaf,1)); line-height:1.3; border-bottom:1px solid #e3e8e1; cursor:pointer; color:#243027;'
+' -webkit-user-select:none; user-select:none; -webkit-tap-highlight-color:transparent;}'
+'#nnSelPop .o{white-space:nowrap;}'
/* ★2026-11-23p 本人（ヤフーの画面と見くらべて）「選択プルダウンの文字がでかすぎる。もっとコンパクトに」→ パソコンだけ 字 15→12.5px・上下の余白 10→4px（1行 約40→約25px）。スマホは指で押すので今までの大きさ */
+'html:not([data-nnphone="1"]) #nnSelPop .o{padding:calc(4px * var(--nnsaf,1)) calc(10px * var(--nnsaf,1)); font-size:calc(12.5px * var(--nnsaf,1)); gap:6px;}'
+'html:not([data-nnphone="1"]) #nnSelPop .o .oi{width:calc(27px * var(--nnsaf,1)); height:calc(19px * var(--nnsaf,1));}'
/* ★2026-10-05a 幅は「いちばん長い選択肢が1行に入る幅」だが画面幅−16pxが上限。上限を超える長い名前は右で切れていた（本人の指摘）→ 上限に当たったときだけ折り返す */
+'#nnSelPop.wrap .o{white-space:normal; overflow-wrap:anywhere;}'
+'#nnSelPop .o .oi{flex:none; width:calc(34px * var(--nnsaf,1)); height:calc(24px * var(--nnsaf,1)); object-fit:contain; display:inline-block;}'
+'#nnSelPop .o .tg{display:inline-block; padding:1px 8px; border:2px solid var(--tg); box-shadow:inset 4px 0 0 var(--tg); background:#fff; font-weight:800; color:#243027;}'
+'#nnSelPop .o .or{margin-left:auto; padding-left:18px; flex:none; font-size:.8em; font-weight:700; color:#5a6b5f; white-space:nowrap;}'   /* ★2026-11-16i data-right＝右に寄せて出す文字（図面の保存の窓：状態・作成日） */
+'#nnSelPop .o .or b{display:inline-block; padding:0 6px; margin-right:8px; border:1.5px solid var(--tg,#7f8f84); color:#243027; font-weight:800; background:#fff;}'
+'#nnSelPop .o:last-child{border-bottom:0;}'
+'#nnSelPop .o::before{content:""; flex:none; width:calc(14px * var(--nnsaf,1)); text-align:center; font-weight:900; color:#1c6b3c;}'
+'#nnSelPop .o.on{background:#ffe46b; font-weight:800;}'
+'#nnSelPop .o.on::before{content:"\\2713";}'
+'#nnSelPop .o:hover{background:#eef6ef;} #nnSelPop .o.on:hover{background:#ffe46b;}'
+'#nnSelPop .o:active{background:#d9eedd;}'
+'#nnSelPop .o.dis{color:#a4ada6; cursor:default;}'
+'#nnSelPop .g{padding:calc(4px * var(--nnsaf,1)) calc(10px * var(--nnsaf,1)); background:#eef3ee; font-size:calc(11px * var(--nnsaf,1));'
+' font-weight:800; color:#5a6b5f; border-bottom:1px solid #d7e0d5;}'
/* ★2026-12-06 §1837 指でなぞって選ぶ：なぞっている間は指の下の行に色（.sl）。離した行に決まる */
+'#nnSelPop.sliding .o:not(.sl), #nnSelPop.sliding .o.on:not(.sl){background:#fff;}'
+'#nnSelPop .o.sl{background:#ffe46b; box-shadow:inset 0 0 0 2px #1c6b3c; font-weight:800;}'
/* ★2026-12-06 §1838 スマホ：一覧の字が大きい（本人）→ 字 15→12.5px・上下の余白 10→6px。指の動きはなぞって選ぶのに使う（touch-action:none）。種類の見出し（optgroup）は濃い緑の帯＋絵 */
+'html[data-nnphone="1"] #nnSelPop{touch-action:none;}'
+'html[data-nnphone="1"] #nnSelPop .o{padding:calc(6px * var(--nnsaf,1)) calc(10px * var(--nnsaf,1)); font-size:calc(12.5px * var(--nnsaf,1)); gap:6px;}'
+'html[data-nnphone="1"] #nnSelPop .o .oi{width:calc(27px * var(--nnsaf,1)); height:calc(19px * var(--nnsaf,1));}'
+'#nnSelPop .g{display:flex; align-items:center; gap:6px;}'
+'#nnSelPop .g .oi{flex:none; width:calc(30px * var(--nnsaf,1)); height:calc(21px * var(--nnsaf,1)); object-fit:contain; background:#fff; border-radius:3px;}'
+'html[data-nnphone="1"] #nnSelPop .g{position:sticky; top:var(--gxh,0px); z-index:1; background:#1c6b3c; color:#fff; font-size:calc(12px * var(--nnsaf,1)); font-weight:900; padding:calc(4px * var(--nnsaf,1)) calc(8px * var(--nnsaf,1)); border-bottom:1px solid #124a28;}'
/* ★2026-12-06 §1839 種類へ飛ぶボタンの段（スマホ・種類の見出しが2つ以上ある一覧だけ）。一覧の上に張り付く。width:0＋min-width:100% ＝ 一覧の幅の計算（いちばん長い行）に影響させない */
+'#nnSelPop .gx{position:sticky; top:0; z-index:2; display:flex; flex-wrap:wrap; gap:4px; width:0; min-width:100%; box-sizing:border-box; padding:5px 6px; background:#0e3a22; border-bottom:1px solid #071a0e;}'
+'#nnSelPop .gx .gb{flex:none; padding:3px 8px; font-size:calc(11px * var(--nnsaf,1)); line-height:1.25; font-weight:900; color:#0f4a2a; background:linear-gradient(180deg,#fff,#c5e6b8); border:1.5px solid #071a0e; border-radius:6px; box-shadow:0 2px 0 #071a0e; white-space:nowrap; cursor:pointer; -webkit-user-select:none; user-select:none; -webkit-tap-highlight-color:transparent;}'
+'#nnSelPop .gx .gb.on{color:#5a2a00; background:linear-gradient(180deg,#fff27a 0%,#ffd000 50%,#ffae00 100%);}'
/* ★2026-12-07 §1843 data-cols="2" の選択欄は一覧を2列に（日付の「日」＝1〜16｜17〜31 が送らずに全部見える）。行も少し低く */
+'#nnSelPop.c2.open{display:grid; grid-auto-flow:column; grid-template-rows:repeat(var(--c2r,16),auto); grid-template-columns:1fr 1fr;}'
+'#nnSelPop.c2 .o{border-right:1px solid #cfd8cf; padding-top:calc(4.5px * var(--nnsaf,1)); padding-bottom:calc(4.5px * var(--nnsaf,1));}'
/* ★§1843 種類へ飛ぶボタン：字を小さく・その種類の件数を右に・段の右端に全部の件数 */
+'#nnSelPop .gx{align-items:center; gap:3px; padding:4px 5px;}'
+'#nnSelPop .gx .gb{padding:2px 5px; font-size:calc(9.5px * var(--nnsaf,1)); border-radius:5px; box-shadow:0 1.5px 0 #071a0e;}'
+'#nnSelPop .gx .gb i{font-style:normal; display:inline-block; margin-left:4px; padding:0 4px; min-width:1.1em; text-align:center; font-size:.92em; line-height:1.3; color:#fff; background:#17603a; border-radius:8px;}'
+'#nnSelPop .gx .gb.on i{background:#7a3c00;}'
+'#nnSelPop .gx .gn{margin-left:auto; flex:none; color:#fff; font-size:calc(9.5px * var(--nnsaf,1)); font-weight:800; white-space:nowrap; padding-left:4px;}'
/* ★2026-12-06 §1844 回す一覧（スマホ・画面に入りきらない長い一覧）：指ではじくとスロットのように上下に回り、まん中の行（.sl）で止まる。下の「決定」か、行を押して決める */
+'#nnSelPop.wh{overflow-y:hidden;}'
+'#nnSelPop.wh .ws{pointer-events:none;}'
+'#nnSelPop.wh .o{transition:opacity .12s;}'
+'#nnSelPop.wh .o:not(.sl){opacity:.62;}'
+'#nnSelPop.wh .o.on:not(.sl){background:#fff7c7;}'
+'#nnSelPop.wh .o.sl:not(.on){font-weight:inherit;}'
+'#nnSelPop.wh .o.sl{opacity:1; background:#ffe46b; box-shadow:inset 0 0 0 2px #1c6b3c, inset 0 0 0 4px #fff27a; text-shadow:.45px 0 0 currentColor, -.45px 0 0 currentColor; color:#0b2a16;}'   /* 太字にすると行が折り返して高さが変わる（覚えた行の位置がずれる）ので、影で太く見せる */
+'#nnSelPop .wk{position:sticky; bottom:0; z-index:2; display:flex; align-items:center; gap:6px; width:0; min-width:100%; box-sizing:border-box; padding:5px 6px; background:#0e3a22; border-top:1px solid #071a0e; color:#fff;}'
+'#nnSelPop .wk .wn{flex:1 1 auto; min-width:0; font-size:calc(10px * var(--nnsaf,1)); font-weight:800; line-height:1.25; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;}'
+'#nnSelPop .wk .wb{flex:none; padding:5px 18px; font-size:calc(13px * var(--nnsaf,1)); line-height:1.2; font-weight:900; color:#fff; background:linear-gradient(180deg,#ff8a7a 0%,#ee3b2b 50%,#c41e10 100%); border:1.5px solid #071a0e; border-radius:6px; box-shadow:0 2px 0 #071a0e; cursor:pointer; -webkit-user-select:none; user-select:none; -webkit-tap-highlight-color:transparent;}'
+'select.nnsel-open{outline:2px solid #1c6b3c; outline-offset:1px;}';
(document.head||document.documentElement).appendChild(css);

var pop=null, cur=null, openedAt=0;
/* ---- §1844 回す一覧 ----
   wh＝{rows:[{o,c}] 行と行の中心（一覧の中身の座標・倍率をかける前）, top:上に張り付く段の高さ, av:行が見える高さ, v:速さ(px/ms), raf}
   まん中の線＝ scrollTop + top + av/2。そこにいちばん近い行に印（.sl）。同じ近さなら上の行（並び順で決まり、ゆれない） */
var wh=null;
function whMid(){ return pop.scrollTop+wh.top+wh.av/2; }
function whNear(){ var m=whMid(), b=null, bd=1e9; for(var i=0;i<wh.rows.length;i++){ var d=Math.abs(wh.rows[i].c-m); if(d<bd-0.01){ bd=d; b=wh.rows[i]; } else if(wh.rows[i].c>m) break; } return b; }
function whMark(){ if(!wh) return; var n=whNear(), p0=pop.querySelector('.o.sl'); if(n&&p0!==n.o){ if(p0) p0.classList.remove('sl'); n.o.classList.add('sl'); } }
function whStop(){ if(wh&&wh.raf){ cancelAnimationFrame(wh.raf); wh.raf=0; } }
function whTo(y,ms){ whStop(); var a=pop.scrollTop, t0=0; y=Math.max(0,Math.min(pop.scrollHeight-pop.clientHeight,y));
  if(!ms||Math.abs(y-a)<0.5){ pop.scrollTop=y; whMark(); return; }
  wh.raf=requestAnimationFrame(function st(t){ if(!wh) return; if(!t0) t0=t; var k=Math.min(1,(t-t0)/ms); k=1-Math.pow(1-k,3); pop.scrollTop=a+(y-a)*k; whMark(); wh.raf=k<1?requestAnimationFrame(st):0; }); }
function whSnap(ms){ var n=whNear(); if(n) whTo(n.c-wh.top-wh.av/2,ms); }
function whSpin(v){ whStop(); var last=0;   /* 指を離したあと：速さがだんだん落ちて、止まったらいちばん近い行へ吸い付く */
  wh.raf=requestAnimationFrame(function st(t){ if(!wh) return; if(!last){ last=t; wh.raf=requestAnimationFrame(st); return; }
    var dt=Math.min(40,t-last), b=pop.scrollTop; last=t; pop.scrollTop=b+v*dt; v*=Math.pow(0.95,dt/16); whMark();
    if(Math.abs(v)<0.06||pop.scrollTop===b){ wh.raf=0; whSnap(160); return; } wh.raf=requestAnimationFrame(st); }); }
function whSetup(p){ wh=null; p.classList.remove('wh');
  if(document.documentElement.getAttribute('data-nnphone')!=='1'||p.classList.contains('c2')||p.scrollHeight<=p.clientHeight+1) return;
  var gx=p.querySelector('.gx'), g0=p.querySelector('.g');
  var bar=document.createElement('div'); bar.className='wk'; bar.innerHTML='<span class="wn">上下にはじいて回す → まん中の行で</span><b class="wb">決定</b>'; p.appendChild(bar);
  p.classList.add('wh');
  /* ★§1849 高さ・位置は小数まで測る（offsetTop／offsetHeight は整数に丸まる。1行 29.25px のような行が続くと丸めが積もり、止まる位置が1〜2pxずれた）。
     getBoundingClientRect は表示倍率をかけた後の値なので z で割って、かける前にそろえる（§61） */
  var pr0=p.getBoundingClientRect(), z=(pr0.height/p.offsetHeight)||1, hh=function(e){ return e?e.getBoundingClientRect().height/z:0; };
  var top=hh(gx)+hh(g0), av=Math.max(40,p.clientHeight-top-hh(bar));
  var s1=document.createElement('div'), s2=document.createElement('div'); s1.className=s2.className='ws'; s1.style.height=s2.style.height=Math.round(av/2)+'px';
  var first=gx?gx.nextSibling:p.firstChild; p.insertBefore(s1,first); p.insertBefore(s2,bar);
  var pr1=p.getBoundingClientRect(), st0=p.scrollTop, bt=p.clientTop;
  wh={rows:[].map.call(p.querySelectorAll('.o:not(.dis)'),function(o){ var r=o.getBoundingClientRect(); return {o:o,c:(r.top-pr1.top)/z-bt+st0+r.height/z/2}; }), top:top, av:av, raf:0};
  if(!wh.rows.length){ wh=null; p.classList.remove('wh'); return; }
  var on=p.querySelector('.o.on:not(.dis)'), r0=on?wh.rows.filter(function(r){ return r.o===on; })[0]:wh.rows[0]; whTo(r0.c-top-av/2,0); }
function ensurePop(){
  if(pop&&pop.isConnected) return pop;
  pop=document.createElement('div'); pop.id='nnSelPop'; pop.setAttribute('role','listbox');
  document.body.appendChild(pop);
  /* 一覧を押しても選択欄から焦点を外さない（外れると「選ばずに閉じた」扱いで作り直す画面がある） */
  pop.addEventListener('mousedown',function(e){ e.preventDefault(); });
  pop.addEventListener('click',function(e){
    /* ★2026-12-06 §1839 種類の名前のボタン（一覧の上）を押したら、その種類の先頭へ飛ぶ */
    var gb=e.target.closest('.gb'); if(gb){ var gx=pop.querySelector('.gx'), g=pop.querySelector('.g[data-g="'+gb.getAttribute('data-g')+'"]'), f1=g&&g.nextElementSibling;
      if(f1&&wh){ var r1=wh.rows.filter(function(r){ return r.o===f1; })[0]; whTo((r1?r1.c:f1.offsetTop+f1.offsetHeight/2)-wh.top-wh.av/2,180); [].forEach.call(pop.querySelectorAll('.gb'),function(x){ x.classList.toggle('on',x===gb); }); return; }
      if(f1){ pop.scrollTop=Math.max(0,f1.offsetTop-(gx?gx.offsetHeight:0)-g.offsetHeight); [].forEach.call(pop.querySelectorAll('.gb'),function(x){ x.classList.toggle('on',x===gb); }); } return; }
    var o=e.target.closest('.wb')?pop.querySelector('.o.sl'):e.target.closest('.o'); if(!o||o.classList.contains('dis')||!cur) return;
    var sel=cur, i=+o.getAttribute('data-i');
    /* 標準と同じ順番：値を変える → input・change → （そのあと）焦点が外れる */
    if(sel.selectedIndex!==i){ sel.selectedIndex=i;
      sel.dispatchEvent(new Event('input',{bubbles:true})); sel.dispatchEvent(new Event('change',{bubbles:true})); }
    close();
  });
  /* ★2026-12-06 §1837 本人「タップだけでなく指をなぞりながらでも移動できるようにして。選択タブ系はすべて」
     一覧の上で指をすべらせると、指の下の行へ印が移る → 指を離した行に決まる（押して離すだけの選び方も今までどおり）。
     ★一覧が長くて中で送れる（スクロールする）ときは、なぞる動きは「一覧を送る」ために使うので、この選び方はしない（両方は同時にできない） */
  var sl=null;
  function slMark(o){ var p0=pop.querySelector('.o.sl'); if(p0===o) return; if(p0) p0.classList.remove('sl'); if(o) o.classList.add('sl'); }
  /* ★2026-12-06 §1838 長い一覧（中で送れる一覧）でも、なぞって選べるようにした。
     前は「長い一覧ではなぞる動き＝一覧を送る」にしていたので、本人「指でなぞっても表全体が動いて、選択中のものを移せない」。
     → 指の動きは全部「印を移す」に使う（CSS touch-action:none で、ブラウザが一覧を送り始めないようにする）。
       長い一覧は、指を上下の端（36px以内）へ持っていくと、その向きへ自動で送る（端に近いほど速い）。 */
  var slT=0;
  function slAt(x,y){ var el=document.elementFromPoint(x,y), o=el&&el.closest?el.closest('#nnSelPop .o'):null; slMark(o&&!o.classList.contains('dis')?o:null); }
  function slStop(){ if(slT){ clearInterval(slT); slT=0; } }
  function slEdge(){ if(!sl||!sl.moved){ slStop(); return; }
    var r=pop.getBoundingClientRect(), E=36, v=0;
    if(sl.cy<r.top+E) v=-Math.min(1,(r.top+E-sl.cy)/E); else if(sl.cy>r.bottom-E) v=Math.min(1,(sl.cy-(r.bottom-E))/E);
    if(!v||pop.scrollHeight<=pop.clientHeight+1){ slStop(); return; }
    if(!slT) slT=setInterval(function(){ if(!sl){ slStop(); return; } var b=pop.scrollTop; pop.scrollTop=b+Math.round(sl.v*16); if(pop.scrollTop===b){ slStop(); return; } slAt(sl.cx,Math.max(r.top+2,Math.min(r.bottom-2,sl.cy))); },16);
    sl.v=v; }
  function slEnd(){ slStop(); sl=null; if(pop){ pop.classList.remove('sliding'); slMark(null); } }
  pop.addEventListener('touchstart',function(e){
    if(wh){ var spun=!!wh.raf; whStop(); sl=null; var t0=e.touches[0];
      wh.d=(e.touches.length===1)?{y:t0.clientY,s:pop.scrollTop,moved:false,spun:spun,z:(pop.getBoundingClientRect().height/pop.offsetHeight)||1,h:[{t:e.timeStamp,y:t0.clientY}]}:null; return; }
    slStop(); sl=(e.touches.length===1)?{x:e.touches[0].clientX,y:e.touches[0].clientY,cx:e.touches[0].clientX,cy:e.touches[0].clientY,moved:false,v:0}:null;
  },{passive:true});
  pop.addEventListener('touchmove',function(e){
    if(wh){ var d=wh.d, tt=e.touches[0]; if(!d||!tt) return;
      if(!d.moved&&Math.abs(tt.clientY-d.y)>6) d.moved=true; if(!d.moved) return; if(e.cancelable) e.preventDefault();
      pop.scrollTop=d.s-(tt.clientY-d.y)/d.z; whMark(); d.h.push({t:e.timeStamp,y:tt.clientY}); if(d.h.length>6) d.h.shift(); return; }
    if(!sl||!e.touches[0]) return; var t=e.touches[0]; sl.cx=t.clientX; sl.cy=t.clientY;
    if(!sl.moved&&Math.hypot(t.clientX-sl.x,t.clientY-sl.y)>6){ sl.moved=true; pop.classList.add('sliding'); }
    if(!sl.moved) return; if(e.cancelable) e.preventDefault();
    var r=pop.getBoundingClientRect(); slAt(t.clientX,Math.max(r.top+2,Math.min(r.bottom-2,t.clientY))); slEdge();
  },{passive:false});
  pop.addEventListener('touchend',function(e){
    if(wh){ var d=wh.d; wh.d=null; if(!d) return;
      if(!d.moved){ if(d.spun){ if(e.cancelable) e.preventDefault(); whSnap(160); } return; }   /* 回っている最中に押した＝止めるだけ（選ばない） */
      if(e.cancelable) e.preventDefault();
      /* 離す直前の動きから速さを出す。指が止まってから離したら回さない */
      /* ★「離す前100msの知らせが2つ以上」だけで見ると、知らせがまばらな端末（1つしか入らない）で速さ0＝回らなかった。
         → 最後の知らせ L が離す80ms以内にあれば「指は動いていた」。L から100ms以内でいちばん古い知らせ（無ければ1つ前・200ms以内）との差で速さを出す */
      var H=d.h, L=H[H.length-1], F0=null, v=0, hi;
      if(H.length>=2&&e.timeStamp-L.t<=80){ for(hi=0;hi<H.length-1;hi++){ if(L.t-H[hi].t<=100){ F0=H[hi]; break; } } if(!F0&&L.t-H[H.length-2].t<=200) F0=H[H.length-2];
        if(F0&&L.t>F0.t) v=-(L.y-F0.y)/d.z/(L.t-F0.t); }
      v=Math.max(-4,Math.min(4,v)); if(Math.abs(v)<0.15) whSnap(160); else whSpin(v); return; }
    slStop(); if(!sl||!sl.moved){ sl=null; return; }
    var o=pop.querySelector('.o.sl'); if(e.cancelable) e.preventDefault();   /* あとから来る「押した」扱いを止める（二重に選ばない） */
    slEnd(); if(o) o.click();
  },{passive:false});
  pop.addEventListener('touchcancel',function(){ if(wh){ wh.d=null; whSnap(160); return; } slEnd(); },{passive:true});
  return pop;
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function target(sel){
  return sel && sel.tagName==='SELECT' && !sel.multiple && !(sel.size>1) && !sel.hasAttribute('data-nn-native');
}
function close(){
  whStop(); wh=null; if(pop){ pop.classList.remove('open'); pop.classList.remove('wh'); pop.innerHTML=''; }
  var c=cur; cur=null;
  if(c){ c.classList.remove('nnsel-open');
    /* 指の端末で focus() の代わりに一覧を出した欄は、閉じたときに「焦点が外れた」ことを知らせる */
    if(c._nnVF){ c._nnVF=false; try{ c.dispatchEvent(new FocusEvent('blur')); c.dispatchEvent(new FocusEvent('focusout',{bubbles:true})); }catch(_){} } }
}
function open(sel, anchor, force){
  if(cur===sel){ if(!force) close(); return; }
  close(); if(sel.disabled) return;
  var p=ensurePop(); p.classList.remove('wh'); cur=sel; openedAt=Date.now(); sel.classList.add('nnsel-open');
  var idx=sel.selectedIndex, h='';
  /* data-tag（色）がある選択肢は、画面のタグと同じ見た目（色の枠）で出す（ステータスなど） */
  function row(o){ var c=o.getAttribute('data-tag'), im=o.getAttribute('data-img'); var t=c?'<span class="tg" style="--tg:'+esc(c)+'">'+esc(o.textContent)+'</span>':esc(o.textContent);
    /* data-img（絵のURL）がある選択肢は、名前の左に小さな絵（工法・既存防水など） */
    if(im) t='<img class="oi" src="'+esc(im)+'" alt="" onerror="this.style.visibility=\'hidden\'">'+t; else if(o.parentNode&&[].some.call(o.parentNode.children,function(x){ return x.getAttribute&&x.getAttribute('data-img'); })) t='<span class="oi"></span>'+t;
    var rt=o.getAttribute('data-right'); if(rt){ var rc=o.getAttribute('data-rtag'); var pr=rt.split('｜'); t+='<span class="or">'+(pr.length>1?'<b'+(rc?' style="--tg:'+esc(rc)+'"':'')+'>'+esc(pr[0])+'</b>'+esc(pr.slice(1).join('｜')):esc(rt))+'</span>'; }
    return '<div class="o'+(o.index===idx?' on':'')+(o.disabled?' dis':'')+'" role="option" data-i="'+o.index+'">'+t+'</div>'; }
  var GL=[], GC=[], GX=0;   /* GX＝全件数に数えない件数（data-extra の種類＝同じ物をもう一度並べた「最近使った工法」など） */
  Array.prototype.forEach.call(sel.children,function(ch){
    if(ch.tagName==='OPTGROUP'){ var gi=ch.getAttribute('data-img'); GL.push(ch.label); GC.push([].filter.call(ch.children,function(o){ return !o.hidden; }).length); if(ch.hasAttribute('data-extra')) GX+=GC[GC.length-1]; h+='<div class="g" data-g="'+(GL.length-1)+'">'+(gi?'<img class="oi" src="'+esc(gi)+'" alt="" onerror="this.style.visibility=\'hidden\'">':'')+esc(ch.label)+'</div>'; Array.prototype.forEach.call(ch.children,function(o){ if(!o.hidden) h+=row(o); }); }
    else if(ch.tagName==='OPTION' && !ch.hidden) h+=row(ch);
  });
  var selG=sel.options[idx]&&sel.options[idx].parentNode&&sel.options[idx].parentNode.tagName==='OPTGROUP'?sel.options[idx].parentNode.label:null;
  if(GL.length>=2&&document.documentElement.getAttribute('data-nnphone')==='1') h='<div class="gx">'+GL.map(function(n,i){ return '<span class="gb'+(n===selG?' on':'')+'" data-g="'+i+'">'+esc(n)+'<i>'+GC[i]+'</i></span>'; }).join('')+'<span class="gn">全'+(GC.reduce(function(a,b){ return a+b; },0)-GX)+'件</span></div>'+h;
  var C2=sel.getAttribute('data-cols')==='2'; p.classList.toggle('c2',C2); if(C2) p.style.setProperty('--c2r',Math.ceil((h.match(/class="o[ "]/g)||[]).length/2)); else p.style.removeProperty('--c2r');
  p.innerHTML=h; p.classList.add('open'); p.style.removeProperty('--gxh');
  var a=anchor||sel, r=a.getBoundingClientRect();
  /* ★2026-11-12y 倍率は「一覧そのもの」で測る。前は押した欄で測っていたので、縮めて表示している編集画面（欄の倍率 1.25×0.82）の中の欄では
     一覧（body の直下＝html の 1.25 だけ）とずれ、一覧が上へ 100px 以上はみ出して選べなかった（新規物件登録の既存防水） */
  p.style.left='0px'; p.style.top='0px'; p.style.bottom=''; p.style.maxHeight=''; p.style.width='100px';
  var z=p.getBoundingClientRect().width/100; if(!(z>0.05&&z<20)) z=1;
  var de=document.documentElement;
  var W=(Math.abs(z-1)>0.01?window.innerWidth:de.clientWidth), H=(Math.abs(z-1)>0.01?window.innerHeight:de.clientHeight);
  /* ここから下は「倍率をかける前」の値で計算する */
  W/=z; H/=z; var L=r.left/z, T=r.top/z, B=r.bottom/z, RW=r.width/z;
  var nnsaf=parseFloat(getComputedStyle(de).getPropertyValue('--nnsaf'))||1;
  /* ★2026-09-25i 幅は「欄の幅」か「いちばん長い選択肢が1行に入る幅」の広い方（道北防水工業（株）の（株）だけ2行目に落ちていた） */
  p.style.width='max-content'; p.style.maxWidth=(W-16)+'px';
  var natural=p.offsetWidth+(p.scrollHeight>p.clientHeight?14:2); p.style.maxWidth='';
  var w=Math.min(W-16, Math.max(RW, 180*nnsaf, natural));
  var left=Math.max(8, Math.min(L, W-8-w));
  var below=H-B-10, above=T-10, ph=p.scrollHeight;
  p.classList.toggle('wrap', natural>w+1);   /* 1行に入らないときだけ折り返す */
  p.style.width=w+'px'; p.style.left=left+'px';
  if(ph<=below || below>=above){ p.style.top=(B+3)+'px'; p.style.bottom=''; p.style.maxHeight=Math.max(120,below)+'px'; }
  else{ p.style.top=''; p.style.bottom=(H-T+3)+'px'; p.style.maxHeight=Math.max(120,above)+'px'; }
  var gx0=p.querySelector('.gx'); if(gx0) p.style.setProperty('--gxh',gx0.offsetHeight+'px');
  var on=p.querySelector('.o.on'); if(on) p.scrollTop=Math.max(0,on.offsetTop-p.clientHeight/2+on.offsetHeight/2);
  whSetup(p);
}
window.nnSelOpen=open; window.nnSelClose=close;

/* ---- プログラムから開く入口 ----
   showPicker()＝標準の一覧を開く命令 → 自前の一覧に置き換える。
   指の端末（iPhone等）では select.focus() だけでも標準の一覧が開くので、焦点を当てる代わりに自前の一覧を出す。 */
var TOUCH=document.documentElement.getAttribute('data-nnphone')==='1'||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
var SP=HTMLSelectElement.prototype.showPicker;
HTMLSelectElement.prototype.showPicker=function(){ if(target(this)){ open(this,null,true); return; } if(SP) return SP.call(this); };
var FOCUS=HTMLElement.prototype.focus;
HTMLSelectElement.prototype.focus=function(o){
  if(TOUCH&&target(this)&&this.isConnected&&!this.disabled){ this._nnVF=true; open(this,null,true); return; }
  return FOCUS.call(this,o);
};

/* ---- 標準の一覧を出させない入口ごとの処理 ---- */
var touch=null;
document.addEventListener('touchstart',function(e){
  var s=e.target.closest&&e.target.closest('select');
  touch=(target(s)&&e.touches.length===1)?{s:s,x:e.touches[0].clientX,y:e.touches[0].clientY,moved:false}:null;
},{capture:true,passive:true});
document.addEventListener('touchmove',function(e){
  if(touch&&e.touches[0]&&Math.hypot(e.touches[0].clientX-touch.x,e.touches[0].clientY-touch.y)>10) touch.moved=true;
},{capture:true,passive:true});
document.addEventListener('touchend',function(e){
  var t=touch; touch=null; if(!t||t.moved) return;
  /* 指を離したときに標準の一覧が開く（＝遅れて出る）ので、それを止めて自前の一覧を出す */
  e.preventDefault(); open(t.s);
},{capture:true,passive:false});
document.addEventListener('mousedown',function(e){
  var s=e.target.closest&&e.target.closest('select'); if(!target(s)||e.button!==0) return;
  e.preventDefault(); open(s);
},true);
/* 項目名（label）を押したとき */
document.addEventListener('click',function(e){
  var l=e.target.closest&&e.target.closest('label'); if(!l) return;
  var s=l.control||(l.htmlFor?document.getElementById(l.htmlFor):null);
  if(!target(s)||e.target===s||s.contains(e.target)) return;
  e.preventDefault(); open(s);
},true);
/* キーボード（PC）：Enter・スペース・Alt+↓ で自前の一覧、一覧が出ていれば ↑↓ で移動・Enterで決定・Escで閉じる */
document.addEventListener('keydown',function(e){
  if(cur&&pop&&pop.classList.contains('open')){
    var items=[].slice.call(pop.querySelectorAll('.o:not(.dis)')); var i=items.indexOf(pop.querySelector('.o.kb')||pop.querySelector('.o.on'));
    if(e.key==='Escape'){ e.preventDefault(); close(); return; }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); items.forEach(function(x){x.classList.remove('kb');});
      var n=items[Math.max(0,Math.min(items.length-1,(i<0?0:i)+(e.key==='ArrowDown'?1:-1)))]; if(n){ n.classList.add('kb'); n.style.outline='2px solid #1c6b3c'; items.forEach(function(x){ if(x!==n) x.style.outline=''; }); n.scrollIntoView({block:'nearest'}); } return; }
    if(e.key==='Enter'){ var k=pop.querySelector('.o.kb'); e.preventDefault(); if(k) k.click(); else close(); return; }
  }
  var s=e.target; if(!target(s)) return;
  if(e.key==='Enter'||e.key===' '||(e.altKey&&e.key==='ArrowDown')){ e.preventDefault(); open(s); }
},true);
/* 外を押したら閉じる／画面が動いたら閉じる（一覧だけ取り残されないように） */
document.addEventListener('pointerdown',function(e){
  if(!cur) return; if(pop&&pop.contains(e.target)) return;
  if(e.target===cur||(e.target.closest&&e.target.closest('select')===cur)) return;
  close();
},true);
window.addEventListener('scroll',function(e){
  if(!cur||Date.now()-openedAt<250) return; if(pop&&(e.target===pop||pop.contains(e.target))) return; close();
},true);
window.addEventListener('resize',function(){ if(cur&&Date.now()-openedAt>250) close(); });
})();
