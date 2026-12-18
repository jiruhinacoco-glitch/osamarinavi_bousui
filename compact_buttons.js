/* Text-button spacing is shared by all 11 pages. Pictorial controls keep their geometry. */
(function(){
 'use strict';
 const original=new WeakMap();const rules={'padding-top':'2px','padding-bottom':'2px','min-height':'0','height':'auto','max-height':'none','line-height':'1.35'};
 const style=document.createElement('style');style.textContent='html:root body :is(.badge,.gsp,.dsp,.mch.ms,.code,.dcode,.spec-code,.spec-tag,.c-code){font-weight:900!important;font-synthesis:weight;}'
  /* 2026-09-23ak: toasts are left:50% + translateX(-50%), so their shrink-to-fit width was only half the screen and
     short messages wrapped into a narrow column ("タイトルを入力してく/ださい"). Size them to the text instead. */
  +'#toast{width:max-content;box-sizing:border-box;}';document.head.append(style);
 function mark(e){
  if(!e.matches('button,input[type="button"],input[type="submit"]'))return;
  const label=(e.value||e.textContent||'').trim();
  /* ★2026-11-15d 「きく」の窓のマイク・きく・声ありは指で押す大きいボタン（縮めると マイク 72→45px・きく 23px に潰れた＝ask5 ⑱） */
  /* ★2026-11-28g .nn-tall＝詰めないボタン（図面・積算の屋根の小窓。スマホで指で押す高さが要る・§1466）。高さは各ページの CSS が決める */
  if(e.matches('.nn-tall,.nn-back,.ni,.nn-col-grip,.nn-row-grip,.nn-layout-grip,.nnEnCard,#nnAskMic,#nnAskGo,#nnAskSpk')||e.querySelector('img,svg,canvas')||label.length<2){
   if(original.has(e)){for(const [k,v,priority]of original.get(e))v?e.style.setProperty(k,v,priority):e.style.removeProperty(k);original.delete(e);e.classList.remove('nn-compact');}return;
  }
  if(original.has(e))return;
  original.set(e,Object.keys(rules).map(k=>[k,e.style.getPropertyValue(k),e.style.getPropertyPriority(k)]));e.classList.add('nn-compact');
  for(const [k,v]of Object.entries(rules))e.style.setProperty(k,v,'important');
 }
 function scan(node){if(node.nodeType!==1)return;mark(node);node.querySelectorAll('button,input[type="button"],input[type="submit"]').forEach(mark);}
 scan(document.body);
 /* 2026-09-24c: pages laid out at width=980 (記録帳の一覧表示・仕様・材料・国交省) are shrunk to about 40% on a phone,
    so the bottom-right ▲ (show the menu again) became a ~16pt dot that could hardly be tapped.
    Scale it by (layout width / real screen width) so it is the same physical size as on the other pages. */
 function fitShowTab(){const t=document.getElementById('navShowTab');if(!t)return;const de=document.documentElement;
  const portrait=matchMedia('(orientation: portrait)').matches,dev=portrait?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);
  const k=de.dataset.nnphone==='1'&&dev>0?de.clientWidth/dev:1;
  if(k>1.15){t.style.setProperty('width',Math.round(40*k)+'px','important');t.style.setProperty('height',Math.round(40*k)+'px','important');
   t.style.setProperty('font-size',Math.round(16*k)+'px','important');t.style.setProperty('border-width',Math.round(2*k)+'px','important');
   t.style.setProperty('right',Math.round(10*k)+'px','important');t.style.setProperty('bottom','calc('+Math.round(10*k)+'px + env(safe-area-inset-bottom,0px))','important');}
  else['width','height','font-size','border-width','right','bottom'].forEach(x=>t.style.removeProperty(x));}
 addEventListener('resize',fitShowTab);addEventListener('orientationchange',()=>setTimeout(fitShowTab,300));
 new MutationObserver(fitShowTab).observe(document.documentElement,{attributes:true,attributeFilter:['data-nnvm','data-nnphone']});
 setTimeout(fitShowTab,0);setTimeout(fitShowTab,1500);
 new MutationObserver(records=>{const roots=new Set();for(const r of records){if(r.type==='characterData'){const b=r.target.parentElement?.closest('button');if(b)roots.add(b);}else{if(r.target.nodeType===1&&r.target.matches('button'))roots.add(r.target);for(const n of r.addedNodes)if(n.nodeType===1){roots.add(n);const b=n.closest('button');if(b)roots.add(b);}}}for(const n of roots)if(n.isConnected)scan(n);}).observe(document.body,{childList:true,characterData:true,subtree:true});
})();
/* ★2026-10-25p 下のメニューの絵（icons/nav_*.png）は横に広い入れ物（300×168）。真ん中の 223×168 が今までの絵の幅で、
   左右は大きい文字がはみ出すための余白。並びの幅（となりとの間隔）は今までどおりにするため、
   表示された実際の大きさから、はみ出す分だけ左右の余白をマイナスにする（文字は左右にはみ出して見える）。
   ★offsetWidth／offsetHeight＝表示倍率をかける前の大きさ（style の margin と同じ物差し・罠1 §61） */
(function(){
 'use strict';
 const BASE=223/168;
 const WIDE=300/168;
 function fix(im){ const nat=im.naturalWidth&&im.naturalHeight?im.naturalWidth/im.naturalHeight:0;
   if(nat&&nat<BASE+0.05){ im.style.marginLeft=im.style.marginRight=''; im.style.removeProperty('width'); return; }   /* 古い幅の絵（キャッシュ）ならそのまま */
   const nav=im.closest('nav'), col=nav&&getComputedStyle(nav).flexDirection.indexOf('column')===0, ic=im.parentElement;
   if(col&&ic){ /* パソコンの縦並び：幅が決まっている（入れ物の幅）→ 高さを今までどおりにするため、絵を横に広げて左右へはみ出させる */
     /* ★基準は外の枠（.ni）の中身の幅。ic.clientWidth は絵を広げると一緒に広がり、際限なく大きくなる */
     const ni=im.closest('.ni')||ic, cs=getComputedStyle(ni), w0=Math.min(ni.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0), 200); if(!(w0>0)) return; /* 縦並びの枠（nav）の外は切れて見えないので、広げるのは枠の幅まで */
     /* ★2026-10-26u 本人「PCだとメインアイコンが小さい」→ 帯より大きく。
        ★2026-10-26v 本人「でかくしすぎ・帯の中央に無い（右に寄りすぎ）」→ 1.24倍→1.10倍、左端ではなく**帯の真ん中**にそろえる。
        1.10倍なら左右の透明なあき（各4.3%）が帯の外に出るだけで、文字の板はちょうど帯の幅に収まる。
        帯は「中身が入りきる」ときだけはみ出しを見せる（nnOvf）。入りきらないときは今までどおり帯の幅に収める。
        ★style の px は倍率をかける前の値。getBoundingClientRect は後なので、帯の幅の比で割り戻す（§61） */
     /* ★2026-10-26w 本人の動画「不自然に動く」：入りきるかどうかで大きさを変えていたので、境目の高さで
        大きくなる→入りきらない→小さくなる→入りきる…をくり返していた。→ 大きさは**いつも同じ**にする。
        入りきるかどうかで変えるのは「帯の外へ見せるか（nnOvf）」だけ（これは中身の高さを変えないので、くり返さない） */
     const fits=nav.scrollHeight<=nav.clientHeight+1; nav.classList.toggle('nnOvf',fits);
     if(nav.offsetWidth){
       /* 帯の中での絵の箱の左の位置。選択中は .ni に拡大がかかり getBoundingClientRect がずれるので、拡大の影響を受けない offsetLeft を足し上げる */
       let icL=0, e=ic; while(e && e!==nav){ icL+=e.offsetLeft; const op=e.offsetParent; if(op===nav){ break; } e=op; }
       if(!(e && e.offsetParent===nav)){ const zr=(nav.getBoundingClientRect().width/nav.offsetWidth)||1; icL=(ic.getBoundingClientRect().left-nav.getBoundingClientRect().left)/zr; }   /* 予備（倍率で割り戻す §61） */
       const w=nav.clientWidth*1.10;
       const ml=nav.clientWidth/2-w/2-icL, mr=w0-w-ml;
       im.style.setProperty('width',w.toFixed(1)+'px','important'); im.style.setProperty('max-width','none','important');
       im.style.setProperty('margin-left',ml.toFixed(1)+'px','important'); im.style.setProperty('margin-right',mr.toFixed(1)+'px','important'); return; }
     const w=Math.min(w0*WIDE/BASE, Math.max(w0, nav.clientWidth-4)), m=((w0-w)/2).toFixed(1)+'px';
     im.style.setProperty('width',w.toFixed(1)+'px','important'); im.style.setProperty('max-width','none','important'); im.style.setProperty('margin-left',m,'important'); im.style.setProperty('margin-right',m,'important'); return; }
   /* スマホ・横並び：高さが決まっている → 広がった横幅の分だけ左右の余白をマイナスに */
   /* ★スマホでは横幅も CSS で決まっている（押しつぶされて小さく見えた）→ 横幅を「高さ×広い入れ物の比」にはっきり指定 */
   const h=im.offsetHeight; if(!h) return; const w=h*WIDE;
   const m=((h*BASE-w)/2).toFixed(1)+'px', ws=w.toFixed(1)+'px';
   if(im.style.getPropertyValue('width')!==ws) im.style.setProperty('width',ws,'important');
   if(im.style.marginLeft!==m){ im.style.marginLeft=m; im.style.marginRight=m; } im.style.setProperty('max-width','none','important'); }
 function scan(){ document.querySelectorAll('nav img[src*="icons/nav_"]').forEach(im=>{   /* メニューの中だけ（ほかで使う所は絵だけの icons/zumen_art.png など） */
   if(!/nav_(home|kiroku|map|hacchu|kokkou|camera|library|zumen|shiyou)(_on)?\.png/.test(im.getAttribute('src')||'')) return;
   if(!im.dataset.nnWide){ im.dataset.nnWide='1'; im.addEventListener('load',()=>fix(im)); try{ new ResizeObserver(()=>fix(im)).observe(im); }catch(_){} }
   if(im.complete) fix(im); }); }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',scan); else scan();
 setTimeout(scan,300); setTimeout(scan,1500);
 try{ new MutationObserver(()=>{ clearTimeout(scan._t); scan._t=setTimeout(scan,60); }).observe(document.documentElement,{childList:true,subtree:true}); }catch(_){}
 window.addEventListener('resize',()=>{ clearTimeout(scan._r); scan._r=setTimeout(scan,80); });
})();

/* ★2026-10-26zg 上の帯：絵（.hicon）と題名の枠（h1 .nnTtl）の重なりを全ページ同じにする（本人「絵と文字の距離をすべて同じに」）。
   ページごとに上の帯の部品の間（gap）が違うので、CSS だけでは重なりが 2〜4px ずれる。表示したあと実際に測って margin-right を合わせる。
   ★style の px は倍率をかける前、getBoundingClientRect は後なので、帯の幅の比で割り戻す（§61） */
(function(){
 'use strict';
 function align(){
   const h=document.querySelector('body > header')||document.querySelector('header'); if(!h) return;
   const ic=h.querySelector('.hicon'), t=h.querySelector('h1 .nnTtl'); if(!ic||!t||!ic.offsetWidth||!t.offsetWidth) return;
   const ph=document.documentElement.getAttribute('data-nnphone')==='1';
   const k=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(ph?'--nnsaf':'--nnhm'))||1;
   /* 重ねる量（倍率をかける前の px）。★2026-10-26zn ページごとに変えたいとき（現場マップの星形の絵）は CSS 変数 --nnHicOv（PC）／--nnHicOvSp（スマホ）で */
   const cs=getComputedStyle(ic), ovv=parseFloat(cs.getPropertyValue(ph?'--nnHicOvSp':'--nnHicOv'));
   const T=(ovv>0?ovv:(ph?22:28))*k;
   const zr=(h.getBoundingClientRect().width/h.offsetWidth)||1;
   const ov=(ic.getBoundingClientRect().right-t.getBoundingClientRect().left)/zr;
   if(Math.abs(ov-T)<0.5) return;
   const mr=parseFloat(getComputedStyle(ic).marginRight)||0;
   ic.style.setProperty('margin-right',(mr-(T-ov)).toFixed(1)+'px','important');
 }
 function run(){ align(); setTimeout(align,300); setTimeout(align,1200); }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',run); else run();
 try{ document.fonts && document.fonts.ready.then(align); }catch(_){}
 window.addEventListener('resize',()=>{ clearTimeout(align._r); align._r=setTimeout(align,120); });
})();

/* ★2026-10-26zk 先読み（prefetch）：前は各ページの <head> に書いてあり、開いた瞬間にほかのページ（約2.5MB）も一緒に読み込んで
   今のページと回線を取り合っていた（iPhone の Safari は prefetch に対応していないので、iPhone では効果もなかった）。
   → 表示し終わってから 4秒後・パソコンのときだけ先読みする（スマホの回線は使わない） */
(function(){
 'use strict';
 if(document.documentElement.getAttribute('data-nnphone')==='1') return;
 const L=['index.html','kirokucho_demo.html','genba_map_v36.html','hacchu.html','camera.html','kokkosho.html','library.html','shiyo_toroku.html','zairyo_toroku.html','yougo.html','zumen_sekisan.html'];
 function go(){ if(document.documentElement.getAttribute('data-nnphone')==='1') return;
   const here=location.pathname.split('/').pop()||'index.html';
   L.forEach(u=>{ if(u===here) return; const l=document.createElement('link'); l.rel='prefetch'; l.href='./'+u; document.head.appendChild(l); }); }
 const start=()=>setTimeout(()=>{ (window.requestIdleCallback||setTimeout)(go); },4000);
 if(document.readyState==='complete') start(); else addEventListener('load',start);
})();


/* ★2026-10-29m 本人（スマホ横向き）「メインアイコンの配置が均等でない。均等に」
   下のメニューは同じ幅の枠を9つ並べる作り。絵ごとに「見えている部分の幅」が違う（ホーム・発注・カメラの板は短く、図面・仕様の絵は横長）ので、
   となりとのすき間が 7〜16px とばらばらだった。→ 1列に並んでいるとき（横向き）だけ、各絵の見えている左右の端（透明でない列）を測り、
   すき間が全部同じになるよう .ni を left でずらす（拡大がかかる選択中の .ni も中心は動かないので、中心で計算する）。
   ★style の px は倍率をかける前、getBoundingClientRect は後なので、帯の幅の比で割り戻す（罠1 §61）
   ★見えている端は絵ごとに実際の画素から測る（絵を作り直しても数字を直さなくてよい）。2行（縦向き）のときは何もしない */
(function(){
 'use strict';
 const BB={};   /* src → [見えている左, 右] を絵の幅に対する割合で */
 function bbox(im){ const k=im.currentSrc||im.src; if(BB[k]) return BB[k];
   try{ const W=im.naturalWidth,H=im.naturalHeight; if(!W||!H) return null; const c=document.createElement('canvas'); c.width=W; c.height=H;
     const g=c.getContext('2d'); g.drawImage(im,0,0); const d=g.getImageData(0,0,W,H).data; let L=W,R=-1;
     for(let x=0;x<W;x++){ for(let y=0;y<H;y++){ if(d[(y*W+x)*4+3]>16){ if(x<L) L=x; R=x; break; } } }
     if(R<0) return null; return (BB[k]=[L/W,(R+1)/W]); }catch(_){ return null; } }
 function even(){
   const nav=document.querySelector('nav#nav')||document.querySelector('nav'); if(!nav) return;
   const items=[...nav.querySelectorAll('.ni')].filter(n=>n.offsetWidth); if(items.length<3) return;
   const clear=()=>items.forEach(n=>{ if(n.style.left){ n.style.removeProperty('left'); } });
   const ph=document.documentElement.getAttribute('data-nnphone')==='1';
   const one=items.every(n=>Math.abs(n.offsetTop-items[0].offsetTop)<4);
   if(!ph||!one||getComputedStyle(nav).flexDirection.indexOf('column')===0){ clear(); return; }
   const zr=(nav.getBoundingClientRect().width/nav.offsetWidth)||1, nl=nav.getBoundingClientRect().left;
   const D=[]; for(const n of items){ const im=n.querySelector('img'); if(!im||!im.complete) return; const b=bbox(im); if(!b) return;
     const r=im.getBoundingClientRect(), cx=(r.left+r.width/2-nl)/zr, w=im.offsetWidth;   /* 中心（倍率で割り戻す）・幅は倍率をかける前 */
     const cur=parseFloat(n.style.left)||0, vc=cx-w/2+w*(b[0]+b[1])/2-cur, vw=w*(b[1]-b[0]);   /* いまのずらしを除いた、見えている部分の中心と幅 */
     D.push({n,vc,vw}); }
   const cs=getComputedStyle(nav), e=Math.max(4,parseFloat(cs.paddingLeft)||0), W=nav.clientWidth, sum=D.reduce((a,x)=>a+x.vw,0);
   const g=(W-2*e-sum)/(D.length-1); if(!(g>0)){ clear(); return; }   /* 入りきらないときは今までどおり */
   let x=e; for(const d of D){ const t=x+d.vw/2, s=(t-d.vc).toFixed(1)+'px'; if(d.n.style.left!==s){ d.n.style.position='relative'; d.n.style.left=s; } x+=d.vw+g; }
 }
 const later=()=>{ clearTimeout(even._t); even._t=setTimeout(even,120); };
 if(document.readyState==='complete') later(); else addEventListener('load',later);
 setTimeout(even,600); setTimeout(even,1800);
 addEventListener('resize',later); addEventListener('orientationchange',()=>setTimeout(even,350));
 document.addEventListener('load',e=>{ if(e.target&&e.target.tagName==='IMG'&&e.target.closest&&e.target.closest('nav')) later(); },true);
})();

/* ★2026-12-14q §2021 指でなぞったボタンが反応する（全ページ共通・スマホゲームと同じ）
   本人「指をなぞったとき、なめらかに対象のボタンが反応してほしい。すべてのボタンに同じように」。
   ・ボタンの上に指を置いて、そのまま別のボタンへなぞる → 指の下のボタンが光る（.nn-slide-on）。指を離した所のボタンが押される。
   ・ふつうのタップ（12px 動かさずに離す）は今までどおり（ここでは何もしない）。
   ・なぞりか画面の送り（スクロール）かは、最初に指が動いた向きで決める：送れる箱の中で、送れる向き（一覧なら縦）に動かしたら送り。それ以外はなぞり。一覧を指で送っても誤って押さない。
   ・対象外：入力欄・3D（canvas）・自分で指の動きを受ける所（touch-action:none、つまみ＝cursor が move/grab）・data-noslide を付けた所。
   ・押すのは click で動くボタン（onclick など）。指を置いた瞬間に動く作りのボタン（数字のボタンなど）は、なぞっても押されない。
   ・窓をつかんで動かす仕組み（nn_dragwin.js）は、指のときはボタンの上からは動かさない（なぞりを優先）。 */
(function(){
 'use strict';
 if(window.__nnSlide) return; window.__nnSlide=1;
 var SEL='button,a[href],[onclick],[role="button"],summary,label[for],.ni,[data-nnslide]';
 var NO='input,select,textarea,canvas,video,iframe,[data-noslide],[contenteditable="true"],.nn-col-grip,.nn-row-grip,.nn-layout-grip,[data-nngrip],[draggable="true"]';
 try{ var st=document.createElement('style'); st.id='nn-slide-css';
   st.textContent='.nn-slide-on{filter:brightness(1.14) saturate(1.2) !important; outline:3px solid #ffd94d !important; outline-offset:-3px !important;}';
   (document.head||document.documentElement).appendChild(st); }catch(_){}
 function pressable(el){ for(; el&&el.nodeType===1&&el!==document.body&&el!==document.documentElement; el=el.parentElement){
     if(el.matches(NO)) return null;
     if(el.matches(SEL)) return (el.disabled||el.getAttribute('aria-disabled')==='true')?null:el; } return null; }
 function ownGesture(el){ for(; el&&el.nodeType===1&&el!==document.documentElement; el=el.parentElement){ var cs=getComputedStyle(el), c=cs.cursor||'';
     if(cs.touchAction==='none'||c==='move'||c==='grab'||c==='grabbing'||/-resize$/.test(c)) return true; } return false; }
 var S=null;
 function off(){ if(S&&S.cur){ try{ S.cur.classList.remove('nn-slide-on'); }catch(_){} } }
 /* 指を置いた所が「送れる箱」の中なら、その箱が送れる向き（縦・横）を調べておく */
 function scrollDirs(el){ var v=false,h=false; for(; el&&el.nodeType===1; el=el.parentElement){ var cs=getComputedStyle(el), oy=cs.overflowY, ox=cs.overflowX, root=(el===document.documentElement||el===document.body);
     if((root||oy==='auto'||oy==='scroll')&&el.scrollHeight>el.clientHeight+2&&oy!=='hidden') v=true;
     if((root||ox==='auto'||ox==='scroll')&&el.scrollWidth>el.clientWidth+2&&ox!=='hidden') h=true; } return {v:v,h:h}; }
 addEventListener('touchstart',function(e){ off(); S=null; if(!e.touches||e.touches.length!==1) return;
   var p=pressable(e.target); if(!p||ownGesture(e.target)) return; var t=e.touches[0]; S={cur:null,x:t.clientX,y:t.clientY,slid:false,dirs:scrollDirs(e.target)}; },{passive:true,capture:true});
 /* ★なぞりか、画面の送りかは、最初に指が動いた向きで決める：送れる箱の中で、その箱が送れる向きに動いたら「送り」（何もしない）。それ以外は「なぞり」（送りを止める）。
    止めるには最初の touchmove で preventDefault が要るので、この受け口は passive にしない（指を置いたのがボタンのときだけ働く） */
 addEventListener('touchmove',function(e){ if(!S) return;
   if(e.touches.length!==1){ off(); S=null; return; }
   var t=e.touches[0], dx=t.clientX-S.x, dy=t.clientY-S.y;
   if(!S.slid){ if(e.cancelable===false){ S=null; return; }                                        /* もう送りが始まっている */
     if(Math.hypot(dx,dy)<4) return;
     var vert=Math.abs(dy)>=Math.abs(dx); if((vert&&S.dirs.v)||(!vert&&S.dirs.h)){ S=null; return; }   /* 送れる向き＝画面の送りに任せる */
     S.slid=true; }
   if(e.cancelable) e.preventDefault();
   var u=document.elementFromPoint(t.clientX,t.clientY), p=u?pressable(u):null;
   if(p!==S.cur){ off(); S.cur=p; if(p) p.classList.add('nn-slide-on'); } },{passive:false,capture:true});
 addEventListener('touchend',function(e){ var s=S; off(); S=null; if(!s||!s.slid) return;       /* ふつうのタップはブラウザに任せる */
   var t=e.changedTouches&&e.changedTouches[0]; if(!t) return;
   if(Math.hypot(t.clientX-s.x,t.clientY-s.y)<12) return;                                          /* ほとんど動いていない＝ふつうのタップ */
   var u=document.elementFromPoint(t.clientX,t.clientY), p=u?pressable(u):null;
   if(e.cancelable) e.preventDefault();                                                            /* 動かしたあとの本来の click は止めて、指を離した所のボタンを押す */
   if(p){ try{ p.click(); }catch(_){} } },{passive:false,capture:true});
 addEventListener('touchcancel',function(){ off(); S=null; },{passive:true,capture:true});
})();

/* ★2026-12-14q §2021 用途の窓（#nnYotoW）は、絵がそろってからパッと出す。
   本人（カメラの画面写し）「開こうとするとパッと開かずにこうなる」＝開いた瞬間に絵を読みに行くので、絵が届くまで絵の所が空っぽの小さい窓が出ていた。
   各ページの nnYotoOpen を包み、開いた直後は見えなくしておいて、窓の中の絵が読み終わったら見せる（最長1.2秒。読めない絵があっても出す）。5ページ共通。 */
(function(){
 'use strict';
 function wrap(){ var o=window.nnYotoOpen; if(typeof o!=='function'||o.__nnWait) return;
   var f=function(){ var r=o.apply(this,arguments); try{ var w=document.getElementById('nnYotoW'); if(!w||w.hidden) return r;
       var ims=[].filter.call(w.querySelectorAll('img'),function(im){ return !im.hidden&&im.getAttribute('src')&&!im.complete; }); if(!ims.length) return r;
       w.style.visibility='hidden'; var n=ims.length, done=false, fin=function(){ if(done) return; done=true; w.style.visibility=''; };
       ims.forEach(function(im){ var one=function(){ im.removeEventListener('load',one); im.removeEventListener('error',one); if(--n<=0) fin(); }; im.addEventListener('load',one); im.addEventListener('error',one); });
       setTimeout(fin,1200); }catch(_){} return r; };
   f.__nnWait=1; window.nnYotoOpen=f; }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',wrap); else wrap();
 addEventListener('load',function(){ wrap(); setTimeout(wrap,800); });
})();

/* ★2026-12-18 §2066 用途の窓（#nnYotoW）：左にスワイプ＝次へ／右にスワイプ＝前へ。めくるときは、次の絵が右から素早く滑りこむ（前の絵は左へ抜ける）。
   本人（記録帳の用途の画面写し）「左にスワイプしたら、右から次の画像が素早くスライドして出てくるような演出にして。用途の動き全てそうして」。
   ・▶／◀・絵を押す・スワイプ、どれでめくっても同じ動き（戻るときは逆向き＝左から出てくる）。5ページ共通（各ページの窓の作りは同じ：img・.cap・.nv i「n / N」・.pv/.nx）。
   ・絵は src を差し替えるだけの作り → 差し替わる前の絵の写し（clone）を同じ場所に重ね、新しい絵と並べて動かす。
     見える範囲は元の絵の枠の中だけ（clip-path で、動いた分だけ切る）＝見出しや帯の上にはみ出さない。
   ・位置は offsetLeft/offsetWidth（拡大前の px）でそろえる（罠1：getBoundingClientRect と混ぜない）。
   ・新しい絵がまだ読めていなければ、読めるまで（最長0.5秒）古い絵の写しを出したまま待つ。前後の絵は先に読んでおく。
   ・窓の中は「なぞったボタンが光る」仕組み（§2021）を止める（data-noslide）。横になぞる＝めくる、にするため。 */
(function(){
 'use strict';
 if(window.__nnYotoSwipe) return; window.__nnYotoSwipe=1;
 var DUR=240, EASE='cubic-bezier(.2,.8,.2,1)';
 function idxOf(w){ var i=w.querySelector('.nv i'); var m=i&&/(\d+)\s*\/\s*(\d+)/.exec(i.textContent||''); return m?+m[1]:null; }
 function preload(src){ var m=/^(.*_)(\d+)(\.png.*)$/.exec(src||''); if(!m) return; [+m[2]-1,+m[2]+1].forEach(function(n){ if(n>0){ var p=new Image(); p.src=m[1]+n+m[3]; } }); }
 function slide(w,im,oldSrc,dir){
   var bx=im.offsetParent; if(!bx||!oldSrc||im.hidden) return;
   if(w.__nnSl){ try{ w.__nnSl(); }catch(_){} }
   var W=im.offsetWidth, H=im.offsetHeight; if(!(W>0&&H>0)) return;
   var cl=im.cloneNode(false); cl.removeAttribute('id'); cl.onclick=null; cl.onload=null; cl.onerror=null; cl.src=oldSrc; cl.setAttribute('aria-hidden','true'); cl.className=(im.className||'')+' nn-ysl';
   var s=cl.style; s.position='absolute'; s.left=im.offsetLeft+'px'; s.top=im.offsetTop+'px'; s.width=W+'px'; s.height=H+'px'; s.margin='0'; s.maxWidth='none'; s.maxHeight='none'; s.minHeight='0';
   s.boxSizing='border-box'; s.gridColumn='auto'; s.gridRow='auto'; s.pointerEvents='none'; s.zIndex='3'; s.translate='none';
   bx.appendChild(cl);
   var cap=w.querySelector('.cap'), anims=[], done=false;
   var fin=function(){ if(done) return; done=true; anims.forEach(function(a){ try{ a.cancel(); }catch(_){} }); if(cl.parentNode) cl.parentNode.removeChild(cl); im.style.visibility=''; if(w.__nnSl===fin) w.__nnSl=null; };
   w.__nnSl=fin;
   im.style.visibility='hidden';
   var go=function(){ if(done) return; im.style.visibility='';
     var inR='inset(0 0 0 0)';
     anims.push(im.animate([{transform:'translateX('+(dir*W)+'px)',clipPath:dir>0?'inset(0 '+W+'px 0 0)':'inset(0 0 0 '+W+'px)'},{transform:'translateX(0)',clipPath:inR}],{duration:DUR,easing:EASE}));
     anims.push(cl.animate([{transform:'translateX(0)',clipPath:inR},{transform:'translateX('+(-dir*W)+'px)',clipPath:dir>0?'inset(0 0 0 '+W+'px)':'inset(0 '+W+'px 0 0)'}],{duration:DUR,easing:EASE,fill:'forwards'}));
     if(cap&&!cap.hidden) anims.push(cap.animate([{transform:'translateX('+(dir*28)+'px)',opacity:0},{transform:'translateX(0)',opacity:1}],{duration:DUR,easing:EASE}));
     var a0=anims[0]; a0.onfinish=fin; setTimeout(fin,DUR+400); };
   if(im.complete&&im.naturalWidth) go(); else { var t=setTimeout(go,500), one=function(){ clearTimeout(t); im.removeEventListener('load',one); im.removeEventListener('error',one); go(); }; im.addEventListener('load',one); im.addEventListener('error',one); }
 }
 function hook(w){ if(!w||w.__nnSw) return; w.__nnSw=1; w.setAttribute('data-noslide','');
   var im=w.querySelector('img'); w.__nnIdx=w.hidden?null:idxOf(w);
   new MutationObserver(function(rs){ var oldSrc=null, hid=false;
     rs.forEach(function(r){ if(r.attributeName==='hidden'&&r.target===w) hid=true; if(r.attributeName==='src'&&r.target===im&&oldSrc===null) oldSrc=r.oldValue; });
     var n=idxOf(w);
     if(w.hidden){ w.__nnIdx=null; if(w.__nnSl) w.__nnSl(); return; }
     if(oldSrc!==null) preload(im.getAttribute('src'));
     var p=w.__nnIdx; w.__nnIdx=n;
     if(hid||p==null||n==null||n===p||oldSrc===null||!w.classList.contains('sl')) return;
     if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
     slide(w,im,oldSrc,n>p?1:-1);
   }).observe(w,{attributes:true,attributeOldValue:true,subtree:true,attributeFilter:['src','hidden']});
   /* スワイプ（指を横に40px以上・縦の1.3倍以上動かす） */
   var T=null, swAt=0;
   w.addEventListener('touchstart',function(e){ T=(e.touches&&e.touches.length===1)?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null; },{passive:true});
   w.addEventListener('touchmove',function(e){ if(!T||!e.touches||e.touches.length!==1) return; var dx=e.touches[0].clientX-T.x, dy=e.touches[0].clientY-T.y;
     if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.3&&e.cancelable) e.preventDefault(); },{passive:false});
   w.addEventListener('touchend',function(e){ var s=T; T=null; if(!s) return; var t=e.changedTouches&&e.changedTouches[0]; if(!t) return;
     var dx=t.clientX-s.x, dy=t.clientY-s.y; if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.3) return;
     var nv=w.querySelector('.nv'); if(!nv||nv.hidden) return; var b=w.querySelector(dx<0?'.nx':'.pv'); if(e.cancelable) e.preventDefault();
     if(b&&!b.disabled) b.click(); swAt=Date.now(); },{passive:false});   /* swAt は押したあとに付ける（先に付けると、この click まで下で止めてしまう） */
   /* スワイプのあとに来る click（絵を押す＝次へ・暗い所を押す＝閉じる）は止める */
   w.addEventListener('click',function(e){ if(Date.now()-swAt<450&&!(e.target&&e.target.closest&&e.target.closest('.nx,.pv'))){ e.preventDefault(); e.stopPropagation(); } },true);
 }
 function find(){ var w=document.getElementById('nnYotoW'); if(w) hook(w); }
 function start(){ find(); if(document.body) new MutationObserver(find).observe(document.body,{childList:true}); }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
