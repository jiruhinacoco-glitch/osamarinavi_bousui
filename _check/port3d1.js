/* スマホたて向きの3D（§1668・巡回）。node _check/port3d1.js [図面のファイル名]
   iPhone 13／iPhone SE のたて向きで：①左下の黄色い移動ボタンと材料の箱・工程の帯・右の丸ボタンが重ならない */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const dev of ['iPhone 13','iPhone SE']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage(); p.on('dialog',d=>d.accept());
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
    const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
    state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); draw(); setTab('d3'); });
  await p.waitForTimeout(2800);
  const r=await p.evaluate(()=>{ const g=e=>{ if(!e||!e.offsetParent) return null; const q=e.getBoundingClientRect(); return [q.left,q.top,q.right,q.bottom]; };
    return {pad:g(document.getElementById('nnQuickPad')), mat:g(document.getElementById('nnMatQty')), mk:g(document.getElementById('nnMkQty')), btn:[...document.querySelectorAll('#d3pad button')].filter(x=>x.offsetParent).map(g)}; });
  const ov=(a,c)=>a&&c&&a[0]<c[2]-1&&c[0]<a[2]-1&&a[1]<c[3]-1&&c[1]<a[3]-1;
  const bad=[r.mat,r.mk].concat(r.btn).filter(x=>ov(r.pad,x)).concat(r.btn.filter(x=>ov(x,r.mat)||ov(x,r.mk)));
  ok(dev+'：①移動ボタン・材料の箱・工程の帯・右の丸ボタンが重ならない', r.pad&&r.mat&&bad.length===0, {r,bad});
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'すべて○'); process.exit(ng?1:0); })();
