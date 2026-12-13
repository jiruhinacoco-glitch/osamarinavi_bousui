/* §2003 タッチの光を分かりやすく／なぞりの線をなめらかに（スマホ縦）
   ①押すと光が出て、芯は 24px 以上（前は16px） ②輪に濃いふちがある（明るい背景でも見える） ③広がりきっても 100px 未満（大きすぎると押した場所が分からない＝2026-08-19b）
   ④なぞりのキャンバスは画素2倍以上（前は等倍＝ふちが階段）
   ⑤直角に曲がるなぞり（右へ→下へ・点は40pxおきの粗さ）：角の内側（折れ線なら線の外）に光がある＝角が丸くつながっている
   ⑥まっすぐなぞった線：芯の上の濃さが、つなぎ目ごとに波打たない（最大−最小が小さい）＝粒々にならない
   ⑦エラーなし    使い方: node _check/tapfx2003.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'camera.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:3,isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
 await p.goto(B+P+'?v=x'); await p.waitForTimeout(1200);
 const t=await p.evaluate(()=>{ document.body.dispatchEvent(new PointerEvent('pointerdown',{pointerId:3,clientX:200,clientY:300,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
   const e=document.querySelector('.tapfx'); if(!e) return null; const cs=getComputedStyle(e), a=getComputedStyle(e,'::after');
   const an=e.getAnimations({subtree:true}); an.forEach(x=>{ x.pause(); x.currentTime=x.effect.getComputedTiming().duration-1; });
   let mx=0; const r=e.getBoundingClientRect(); mx=r.width;   /* 輪（::after）の外径＝芯の幅＋はみ出し×2 に、輪自身の拡大をかける */
   const ins=-parseFloat(a.top)||0, ringScale=new DOMMatrix(a.transform).a; const ring=(parseFloat(cs.width)+ins*2)*ringScale*(r.width/parseFloat(cs.width));
   return {w:parseFloat(cs.width),sh:a.boxShadow,end:Math.round(Math.max(mx,ring))}; });
 ok(!!t&&t.w>=24,'①押すと光が出て、芯は24px以上',t&&t.w);
 ok(!!t&&t.sh&&t.sh!=='none','②輪に濃いふちがある',t&&String(t.sh).slice(0,60));
 ok(!!t&&t.end<100&&t.end>=60,'③広がりきった大きさは 60〜100px',t&&t.end);
 await p.waitForTimeout(800);
 const tr=await p.evaluate(async()=>{ const ev=(t,x,y)=>window.dispatchEvent(new PointerEvent(t,{pointerId:4,clientX:x,clientY:y,bubbles:true,pointerType:'touch',isPrimary:true,buttons:1}));
   const fr=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
   const cvs=()=>[...document.querySelectorAll('canvas')].find(c=>c.id==='nnTrail');
   const al=(x,y)=>{ const c=cvs(), k=c.width/c.getBoundingClientRect().width; return c.getContext('2d').getImageData(Math.round(x*k),Math.round(y*k),1,1).data[3]; };
   const o={};
   /* 直角：右へ (60,300)→(220,300)、下へ →(220,460)。40pxおき */
   const w=()=>new Promise(r=>setTimeout(r,12));   /* 前の版は8ミリ秒に1点と間引くので、点の間に間を入れる（入れないと前の版では線が出ず、比べられない） */
   ev('pointerdown',60,300); for(let x=100;x<=220;x+=40){ await w(); ev('pointermove',x,300); } for(let y=340;y<=460;y+=40){ await w(); ev('pointermove',220,y); } await fr();
   o.k=cvs().width/cvs().getBoundingClientRect().width;
   o.in=al(215,305);    /* 曲線の通り道（角から内側へ 5px ずつ）：芯が通る＝濃い */
   o.corner=al(220,300);/* 角の頂点：折れ線なら芯が通る（濃い）・丸くつなぐと外のにじみだけ（薄い） */
   ev('pointerup',220,460); await new Promise(r=>setTimeout(r,600));
   /* まっすぐ：(60,600)→(340,600) を 20px おき。芯の上（y=600）を 2px おきに読む */
   ev('pointerdown',60,600); for(let x=80;x<=340;x+=20){ await w(); ev('pointermove',x,600); } await fr();
   const v=[]; for(let x=200;x<=320;x+=2) v.push(al(x,600)); o.min=Math.min.apply(null,v); o.max=Math.max.apply(null,v); ev('pointerup',340,600); return o; });
 ok(tr.k>=1.99,'④なぞりのキャンバスは画素2倍以上',tr.k);
 ok(tr.in>200&&tr.corner<150,'⑤直角のなぞり：角が丸くつながる（曲線の通り道が濃い・角の頂点は薄い）',{通り道:tr.in,頂点:tr.corner});
 ok(tr.min>150&&tr.max-tr.min<=12,'⑥まっすぐの線：芯の濃さが波打たない（粒々にならない）',{min:tr.min,max:tr.max});
 ok(errs.length===0,'⑦ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
