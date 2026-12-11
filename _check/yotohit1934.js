/* §1934 用途ボタン（カメラ・記録帳・発注・仕様材料の入口）：スマホで押しやすい大きさか
   ①見える大きさが 横60px・縦18px 以上（画面上の実寸） ②題名・説明の帯に重ならない
   ③ボタンの外（上8px・下8px・右16px・左6px）を押しても用途になる（見えない押せる範囲） ④実際に上8pxをタップすると窓が開く（看板は進まない）
   使い方：node _check/yotohit1934.js [camera の別ファイル名]   ※ http://localhost:8899 が要る。直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(c||x===undefined?'':'  '+JSON.stringify(x).slice(0,240))); };
const alt=process.argv[2];
const PG=[[alt||'camera.html','.nnEnT'],['kirokucho_demo.html?view=menu','.kmT'],['hacchu.html','.pkT'],['shiyo_toroku.html','.pkT']];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [pg,T] of PG){ const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}); const p=await c.newPage();
  await p.goto('http://localhost:8899/'+pg); await p.waitForSelector('.nnYoto',{state:'attached',timeout:20000}); await p.waitForTimeout(900);
  const g=await p.evaluate(T=>{ const s=window.visualViewport?visualViewport.scale:1; return [].map.call(document.querySelectorAll('.nnYoto'),e=>{ e.scrollIntoView({block:'center'}); const k=e.parentElement, r=e.getBoundingClientRect(), t=k.querySelector(T).getBoundingClientRect(), sm=k.querySelector('small').getBoundingClientRect();
      const at=(x,y)=>{ const el=document.elementFromPoint(x,y); return !!el&&el.closest('.nnYoto')===e; }, cx=(r.left+r.right)/2, cy=(r.top+r.bottom)/2;
      return {w:Math.round(r.width*s),h:Math.round(r.height*s),up:Math.round((r.top-t.bottom)*s*10)/10,dn:Math.round((sm.top-r.bottom)*s*10)/10,hit:[at(cx,r.top-8/s),at(cx,r.bottom+8/s),at(r.right+16/s,cy),at(r.left-6/s,cy)]}; }); },T);
  const nm=pg.split('.')[0];
  ok(g.every(x=>x.w>=60&&x.h>=18),nm+' ①見える大きさ 横60・縦18px以上',g.map(x=>[x.w,x.h]));
  ok(g.every(x=>x.up>=2&&x.dn>=2),nm+' ②題名・説明の帯に重ならない（2px以上あく）',g.map(x=>[x.up,x.dn]));
  ok(g.every(x=>x.hit.every(Boolean)),nm+' ③ボタンの外（上8・下8・右16・左6px）でも用途になる',g.map(x=>x.hit));
  const pt=await p.evaluate(()=>{ const e=document.querySelector('.nnYoto'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(), s=window.visualViewport?visualViewport.scale:1; return {x:(r.left+r.right)/2,y:r.top-8/s,sc:s}; });   /* タップの座標はページの中のpx（縮めて表示するページでも画面のpxに直さない） */
  const url=p.url(); await p.touchscreen.tap(pt.x,pt.y); await p.waitForTimeout(500);
  const w=await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); return !!w&&!w.hidden&&w.querySelector('.bx').getBoundingClientRect().height>40; });
  ok(w&&p.url()===url,nm+' ④ボタンの8px上をタップすると用途の窓が開く（ページは移らない）',{w,pt});
  await c.close(); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
