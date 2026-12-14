/* ============================================================
   ★2026-09-25c スマホ：枠の中の表・一覧が指で自由に動いてしまう（本人の画面録画2本）
   ------------------------------------------------------------
   原因：横スクロールの箱（overflow-x:auto）は、ブラウザの決まりで縦も「スクロールできる箱」になる。
   中身が縦に収まっていても、iPhoneは箱ごと縦・斜めに引っぱれて（ゴムのように伸びて）表がずれて見えた。
   ・横に送る箱：縦には動かさない（overflow-y:hidden）・端で伸ばさない（overscroll-behavior:none）
   ・縦に送る箱（一覧・ダッシュボード）：横には動かさない（overflow-x:hidden）
   箱の作りはページごとに違うので、スマホのときだけ実際の箱を調べて付ける。PCは何もしない。
   ============================================================ */
(function(){ 'use strict';
if(document.documentElement.getAttribute('data-nnphone')!=='1') return;
var css=document.createElement('style'); css.id='nn-scrolllock-css';
css.textContent=
 '.nn-lock-x{overflow-y:hidden !important; overscroll-behavior:none !important;}'
+'.nn-lock-y{overflow-x:hidden !important; overscroll-behavior-x:none !important;}'
+'html,body{overscroll-behavior-x:none;}'
/* ★2026-12-14r §2022 画面全体が上下に引っぱれて（ゴムのように伸びて）空きが出るのを止める（全ページ共通・スマホだけ） */
+'html{overscroll-behavior:none !important;}';
/* ★§2023 body には付けない：body が「送れる箱の形（overflow:auto）で、実際に送るのは html」のページ（国交省仕様）では、
   body に付けると body の所で送りが止まり、画面がまったく送れなくなる（12-14r で踏んだ）。body 自身が送る作りのページだけ、下の start() で付ける。 */
(document.head||document.documentElement).appendChild(css);
var SEL='div,section,main,aside,article,ul,ol,nav,form';
var SEL_SCAN=SEL.split(',').map(function(t){ return t+':not(.nnoff *)'; }).join(',');
/* ★2026-10-08a 「測る→書き換える」を1箱ずつくり返すと、書き換えるたびに次の箱を測る前に
   画面ぜんぶの置き場所を計算し直す（一覧を開くたびに約1.2秒画面が固まり、カードが灰色のまま残った）。
   先に全部の箱を測ってから、まとめて書き換える。判定の中身は今までと同じ。 */
function scan(){
  pending=false;
  /* 縦に止めた箱の中身が、あとで縦にも入りきらなくなったら止めるのをやめる（切れて見えなくならないように） */
  var un=[].filter.call(document.querySelectorAll('.nn-lock-x'),function(e){ return e.scrollHeight>e.clientHeight+1; });
  un.forEach(function(e){ e.classList.remove('nn-lock-x'); e.__nnWasY=1; });
  /* ★2026-11-04 画面から離れて組み立てを後回しにしているカード（.nnoff＝content-visibility:auto）の中の箱は、
     decide でも測らず捨てていた（checkVisibility）。それでも1つずつ getComputedStyle していたので、検索のたびに約0.13秒（スマホは4倍）。
     → 最初から数えない（指が触れたときの touchstart で判定されるのは今までどおり） */
  var list=document.body.querySelectorAll(SEL_SCAN), acts=[];
  for(var i=0;i<list.length;i++){ var a=decide(list[i]); if(a) acts.push(a); }
  for(var j=0;j<acts.length;j++) acts[j]();
  nobAll();
}
/* ★2026-12-14s §2023 縦に送れる箱のうち「いちばん外側」のものは、端で弾ませない（指をはじいて端に着いたときの空きを止める）。
   内側の箱（送れる箱の中の送れる箱）は付けない：付けると、内側の端から外側へ続けて送れなくなる。
   ページごとの指定（!important）に負けないよう、箱そのものに直接書く。 */
function outerY(e){ for(var q=e.parentElement; q&&q!==document.documentElement; q=q.parentElement){ var c=getComputedStyle(q).overflowY; if((c==='auto'||c==='scroll')&&q.scrollHeight>q.clientHeight+1) return true; } return false; }
function nobOne(e){ if(e.__nnNob||!e.clientHeight||e.scrollHeight<=e.clientHeight+1) return;
  var oy=getComputedStyle(e).overflowY; if(oy!=='auto'&&oy!=='scroll') return;
  if(outerY(e)) return; e.__nnNob=1; e.style.setProperty('overscroll-behavior-y','none','important'); e.setAttribute('data-nnnob','1'); }
function nobAll(){ var l=document.querySelectorAll('.nn-lock-y'); for(var i=0;i<l.length;i++) nobOne(l[i]); }
function judge(e){ var a=decide(e); if(a) a(); }
/* 測るだけ。書き換えは返した関数で行う（scan がまとめて呼ぶ） */
function decide(e){
  {
    if(e.classList.contains('nn-lock-x')||e.classList.contains('nn-lock-y')||e.__nnLockSkip) return null;
    if(e.id==='nnSelPop') return null;
    var cs=getComputedStyle(e), ox=cs.overflowX, oy=cs.overflowY;
    var sx=(ox==='auto'||ox==='scroll'), sy=(oy==='auto'||oy==='scroll');
    if(!sx&&!sy) return null;
    /* ★2026-10-08a 画面外で組み立てを後回しにしている箱（content-visibility:auto の中）は測らない
       （測るとその場で組み立ててしまう）。指が触れたときに touchstart で判定される */
    try{ if(e.checkVisibility&&!e.checkVisibility({contentVisibilityAuto:true})) return null; }catch(_){}
    if(!e.clientWidth) return null;
    var needX=e.scrollWidth>e.clientWidth+1, needY=e.scrollHeight>e.clientHeight+1;
    /* 横に送る箱で、縦は中身が収まっている → 縦に動かさない */
    if(sx&&needX&&!needY){ if(e.__nnWasY){ e.__nnLockSkip=1; return null; } return function(){ e.classList.add('nn-lock-x'); }; }
    /* 縦に送る箱で、横は（ほぼ）収まっている → 横に動かさない（数pxのはみ出しで斜めに動くのを防ぐ） */
    else if(sy&&needY&&e.scrollWidth<=e.clientWidth+8) return function(){ e.classList.add('nn-lock-y'); };
    return null;
  }
}
var pending=false;
function soon(){ if(!pending){ pending=true; setTimeout(scan,300); } }
function start(){
  try{ var hs=getComputedStyle(document.documentElement).overflowY, bo=getComputedStyle(document.body).overflowY;
    if((hs==='hidden'||hs==='clip')&&(bo==='auto'||bo==='scroll')) document.body.style.setProperty('overscroll-behavior','none','important'); }catch(_){}
  scan();
  /* 指が触れた瞬間に、その場所を包む箱を必ず判定する（読み込み直後・描き直し直後でも取りこぼさない） */
  document.addEventListener('touchstart',function(ev){
    for(var p=ev.target;p&&p.nodeType===1&&p!==document.body;p=p.parentElement){ if(p.matches&&p.matches(SEL)){ judge(p); nobOne(p); } }
  },{capture:true,passive:true});
  window.addEventListener('load',function(){ setTimeout(scan,300); setTimeout(scan,2000); });
  new MutationObserver(soon).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('resize',function(){
    /* 大きさが変わったら付け直す（横に収まるようになった箱などがあるため） */
    [].forEach.call(document.querySelectorAll('.nn-lock-x,.nn-lock-y'),function(e){ e.classList.remove('nn-lock-x','nn-lock-y'); });
    soon();
  });
  setTimeout(soon,1500);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();

/* ============================================================
   ★2026-12-14r §2022 「スワイプすると画面全体がおかしくなる」（本人の画面写し2枚：仕様・材料の入口で帯ごと下へずれる／一覧の上に大きな空きが出る）
   ------------------------------------------------------------
   原因：iPhone は、もう送れない向きへ指を動かすと、画面や箱の中身をゴムのように引っぱって伸ばす（弾み）。
         現場記録帳だけは §988・§2005 でページごとに止めていたが、ほかのページは止めていなかった。
   直し：指を動かしはじめた瞬間に「その向きへ送れる箱が、指の下〜画面全体のどこかにあるか」を調べ、
         どこにも無ければ、その指の動きでは画面を動かさない（弾ませない）。送れるときは今までどおり。
   ・指2本（拡大・縮小）と、拡大して見ているときの指1本の移動は止めない。
   ・入力欄・スライダーの上は止めない。止めたくない所は data-nobounce="0" を付ける。
   ============================================================ */
function canGo(el,vert,d){            /* d>0＝指が下（右）へ＝中身は上（左）へ戻る向き */
  if(vert){ if(el.scrollHeight<=el.clientHeight+1) return false; return d>0 ? el.scrollTop>0 : el.scrollTop+el.clientHeight<el.scrollHeight-1; }
  if(el.scrollWidth<=el.clientWidth+1) return false; return d>0 ? el.scrollLeft>0 : el.scrollLeft+el.clientWidth<el.scrollWidth-1;
}
function anyGo(t,vert,d){
  var root=document.scrollingElement||document.documentElement;
  for(var el=t; el&&el.nodeType===1; el=el.parentElement){
    if(el===document.documentElement) break;
    if(el===root) continue;
    var cs=getComputedStyle(el), o=vert?cs.overflowY:cs.overflowX;
    if((o==='auto'||o==='scroll')&&canGo(el,vert,d)) return true;
  }
  var rs=getComputedStyle(document.documentElement), ro=vert?rs.overflowY:rs.overflowX, bs=getComputedStyle(document.body), bo=vert?bs.overflowY:bs.overflowX;
  if(ro==='hidden'||ro==='clip'||(ro==='visible'&&(bo==='hidden'||bo==='clip'))) return false;      /* 画面全体を送らない作りのページ */
  return canGo(root,vert,d);
}
var G=null;
window.addEventListener('touchstart',function(e){ G=null; if(!e.touches||e.touches.length!==1) return;
  var t=e.target; if(t&&t.nodeType!==1) t=t.parentElement; if(!t) return;
  if(t.closest&&t.closest('input,select,textarea,[contenteditable="true"],[data-nobounce="0"]')) return;
  G={t:t,x:e.touches[0].clientX,y:e.touches[0].clientY,st:0}; },{capture:true,passive:true});
window.addEventListener('touchmove',function(e){ if(!G) return;
  if(e.touches.length!==1){ G=null; return; }
  if(G.st===1) return;                                              /* 送れる＝ブラウザに任せた */
  if(G.st===2){ if(e.cancelable) e.preventDefault(); return; }      /* 送れない＝この指の動きの間は画面を動かさない */
  if(e.cancelable===false){ G=null; return; }
  try{ if(window.visualViewport&&visualViewport.scale>1.02){ G=null; return; } }catch(_){}   /* 拡大して見ているときは、指1本で見る場所を動かせるように */
  var dx=e.touches[0].clientX-G.x, dy=e.touches[0].clientY-G.y; if(!dx&&!dy) return;
  var vert=Math.abs(dy)>=Math.abs(dx), ok=anyGo(G.t,vert,vert?dy:dx);
  if(!ok){ var mj=Math.abs(vert?dy:dx), mn=Math.abs(vert?dx:dy); if(mn>mj*0.5) ok=anyGo(G.t,!vert,vert?dx:dy); }   /* ななめ：もう片方の向きに送れるならそちらを生かす */
  if(ok){ G.st=1; return; }
  G.st=2; e.preventDefault(); window.__nnBounceStop=(window.__nnBounceStop||0)+1;
},{capture:true,passive:false});
window.addEventListener('touchend',function(){ G=null; },{capture:true,passive:true});
window.addEventListener('touchcancel',function(){ G=null; },{capture:true,passive:true});
})();
