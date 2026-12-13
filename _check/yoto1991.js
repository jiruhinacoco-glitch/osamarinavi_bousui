/* §1991 寸法写真作成の用途の窓「主な利用シーン」のアイコン
   ①アイコンの枠は下の名札と同じ線（色・太さ・角）で、幅もそろう ②絵に描き込まれた青いふちが見えない（枠のすぐ内側の四隅・四辺の色が紫系でない）
   ③スマホはアイコンが 48×32 以下（前は 60×40） ④スマホはアイコンのかたまりが窓の右寄り ⑤スマホの名札の字は、ふちの太らせなし・枠からはみ出さない
   使い方: node _check/yoto1991.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,230):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'camera.html';
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const v of [{n:'スマホ縦 ',w:390,h:844,m:true},{n:'PC ',w:1366,h:768,m:false}]){
  const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m,deviceScaleFactor:2}); const p=await c.newPage();
  await p.goto(B+P); await p.waitForFunction(()=>typeof window.nnYotoOpen==='function',null,{timeout:20000}); await p.evaluate(()=>window.nnYotoOpen('dim'));
  await p.waitForFunction(()=>{ const a=document.querySelectorAll('#nnYotoW .ys img'); return a.length===3&&[].every.call(a,i=>i.complete&&i.naturalWidth>0); },null,{timeout:20000}); await p.waitForTimeout(300);
  const g=await p.evaluate(()=>{ const R=e=>{ const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,w:r.width,h:r.height,r:r.right}; }, bx=R(document.querySelector('#nnYotoW .bx'));
    return {bx,cs:[].map.call(document.querySelectorAll('#nnYotoW .ys .yc'),c=>{ const f=c.querySelector('.yp')||c.querySelector('img'), i=c.querySelector('i'), a=getComputedStyle(f), z=getComputedStyle(i);
      return {f:R(f),i:R(i),fb:[a.borderTopWidth,a.borderTopColor,a.borderTopLeftRadius].join('|'),ib:[z.borderTopWidth,z.borderTopColor,z.borderTopLeftRadius].join('|'),st:z.webkitTextStrokeWidth,sw:i.scrollWidth,cw:i.clientWidth}; })}; });
  ok(g.cs.length===3&&g.cs.every(c=>c.fb===c.ib&&Math.abs(c.f.w-c.i.w)<0.6&&Math.abs(c.f.l-c.i.l)<0.6),v.n+'①アイコンの枠＝名札の枠（線・角・幅）',g.cs.map(c=>[c.fb,c.ib,c.f.w,c.i.w]));
  /* ②枠の内側 3px の所の色を、画面の写しから読む（紫＝赤が青緑より強く、青が強い） */
  const png=await p.screenshot(); const bad=await p.evaluate(async(a)=>{ const im=new Image(); im.src='data:image/png;base64,'+a.b64; await im.decode(); const cv=document.createElement('canvas'); cv.width=im.width; cv.height=im.height; const x=cv.getContext('2d'); x.drawImage(im,0,0);
    let bad=[]; a.cs.forEach((c,k)=>{ const f=c.f, d=3; [[f.l+d,f.t+d],[f.r-d,f.t+d],[f.l+d,f.t+f.h-d],[f.r-d,f.t+f.h-d],[f.l+d,f.t+f.h/2],[f.r-d,f.t+f.h/2]].forEach(q=>{ const px=x.getImageData(Math.round(q[0]*2),Math.round(q[1]*2),1,1).data; if(px[0]>px[1]+25&&px[2]>150) bad.push([k,[].slice.call(px,0,3)]); }); }); return bad; },{b64:png.toString('base64'),cs:g.cs});
  ok(bad.length===0,v.n+'②絵の青いふち（紫）が枠の内側に見えない',bad);
  if(v.m){ ok(g.cs.every(c=>c.f.w<=48.5&&c.f.h<=32.5),v.n+'③アイコンは 48×32 以下',g.cs.map(c=>[c.f.w,c.f.h]));
    ok(g.bx.r-g.cs[2].f.r<=24&&g.cs[0].f.l>(g.bx.l+g.bx.r)/2,v.n+'④アイコンは窓の右寄り',{bxr:g.bx.r,r:g.cs[2].f.r,l:g.cs[0].f.l});
    ok(g.cs.every(c=>parseFloat(c.st)===0&&c.sw<=c.cw),v.n+'⑤名札の字：太らせなし・はみ出しなし',g.cs.map(c=>[c.st,c.sw,c.cw])); }
  await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
