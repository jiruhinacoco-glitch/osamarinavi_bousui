/* スマホ横向きの図面・積算（§1663・巡回）。node _check/landfix1.js [図面のファイル名]
   iPhone 13／iPhone SE の横向きで：
   ①3Dの左下の 黄色い移動ボタン・工程の帯・材料の箱 が互いに重ならず、3D画面の中に収まる
   ②平面図の材料の箱は見出しだけ（高さ 40px 以下） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const dev of ['iPhone 13 landscape','iPhone SE landscape']){
  const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage(); p.on('dialog',d=>d.accept());
  await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
    const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
    state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); draw(); setTab('zu'); nnFitView(); });
  await p.waitForTimeout(1200);
  const h2=await p.evaluate(()=>{ const e=document.getElementById('nnMatQty'); return e&&e.offsetParent?Math.round(e.getBoundingClientRect().height):-1; });
  ok(dev+'：②平面図の材料の箱は見出しだけ（高さ40px以下）', h2>0&&h2<=40, h2);
  await p.evaluate(()=>setTab('d3')); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const g=id=>{ const e=document.getElementById(id); if(!e||!e.offsetParent) return null; const q=e.getBoundingClientRect(); return [q.left,q.top,q.right,q.bottom]; };
    return {pad:g('nnQuickPad'), mk:g('nnMkQty'), mat:g('nnMatQty'), w:g('three-wrap')}; });
  const ov=(a,c)=>a&&c&&a[0]<c[2]-1&&c[0]<a[2]-1&&a[1]<c[3]-1&&c[1]<a[3]-1, inW=a=>!a||(a[0]>=r.w[0]-1&&a[2]<=r.w[2]+1&&a[1]>=r.w[1]-1&&a[3]<=r.w[3]+1);
  await p.click('#nnTbFold'); await p.waitForTimeout(900);
  const mh=await p.evaluate(()=>{ const e=document.getElementById('nnMkQty'); return e&&e.offsetParent?Math.round(e.getBoundingClientRect().height):-1; });
  await p.click('#nnTbFold'); await p.waitForTimeout(600);
  ok(dev+'：④☰を開いても「工程ごとに見る」の帯が縦に伸びない（高さ40px以下）', mh>0&&mh<=40, mh);
  ok(dev+'：①3Dの左下の3つが重ならず画面の中', r.pad&&r.mat&&!ov(r.pad,r.mk)&&!ov(r.pad,r.mat)&&!ov(r.mk,r.mat)&&inW(r.pad)&&inW(r.mk)&&inW(r.mat), r);
  /* ③§1664 屋根の小窓：欄の高さ 26px 以下・横向きは右に寄せる（左半分に図が見える） */
  await p.evaluate(()=>nnRoofPinTap(0)); await p.waitForTimeout(800);
  const rb=await p.evaluate(()=>{ const e=document.getElementById('nnRoofBox'); if(!e||!e.offsetParent) return null; const q=e.getBoundingClientRect();
    const hs=[...e.querySelectorAll('td.yl select, .u input')].filter(x=>x.offsetParent).map(x=>Math.round(x.getBoundingClientRect().height));
    return {left:Math.round(q.left), vw:document.documentElement.clientWidth, maxH:Math.max(...hs)}; });
  ok(dev+'：③屋根の小窓の欄は26px以下・右寄せ（左端が画面の3分の1より右）', rb&&rb.maxH<=26&&rb.left>rb.vw/3, rb);
  await p.evaluate(()=>{ const g=[...document.querySelectorAll('#nnRoofBox button, #nnRoofBox .gh')].find(x=>/辺ごとに決める/.test(x.textContent)); if(g) g.click(); }); await p.waitForTimeout(500);
  const eh=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnRoofBox .er')].filter(x=>x.offsetParent); return r.length?Math.max(...r.map(x=>Math.round(x.getBoundingClientRect().height))):-1; });
  ok(dev+'：⑤「辺ごとに決める」の1行は36px以下（▲▼が縦に大きく積まれない）', eh>0&&eh<=36, eh);
  /* ⑥§1667 道具の帯が2段（設置）でも、右の丸ボタン8個が3D画面の中・積算・設定／移動の窓と重ならない。工程の帯の × が移動の窓の裏に隠れない */
  await p.evaluate(()=>{ const x=document.querySelector('#nnRoofBox .rcl'); if(x) x.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); try{ nnRoofPinTap(0); }catch(_){} });
  await p.evaluate(()=>{ if(window.nnRoofSel&&nnRoofSel()>=0) nnRoofPinTap(nnRoofSel()); setTab('d3'); }); await p.waitForTimeout(1500);
  if(!(await p.evaluate(()=>{ const t=document.getElementById('nnTbTabs'); return !!(t&&t.offsetParent); }))){ await p.click('#nnTbFold'); await p.waitForTimeout(500); }
  await p.evaluate(()=>nnTbCat('secchi')); await p.waitForTimeout(800);
  const r6=await p.evaluate(()=>{ const g=e=>{ if(!e||!e.offsetParent) return null; const q=e.getBoundingClientRect(); return [q.left,q.top,q.right,q.bottom]; };
    return {btns:[...document.querySelectorAll('#d3pad button')].filter(x=>x.offsetParent).map(g), side:g(document.getElementById('nnSideBtn')), giz:g(document.getElementById('nnAxisGiz')), w:g(document.getElementById('three-wrap')), mk:g(document.getElementById('nnMkQty'))}; });
  const bad6=r6.btns.filter(x=>x[3]>r6.w[3]+1||ov(x,r6.side)||ov(x,r6.giz));
  ok(dev+'：⑥道具の帯が2段でも右の丸ボタンが画面の中・ほかと重ならず、工程の帯が移動の窓に隠れない', r6.btns.length>=6&&bad6.length===0&&!ov(r6.mk,r6.giz), {bad6,mk:r6.mk,giz:r6.giz});
  await ctx.close(); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'すべて○'); process.exit(ng?1:0); })();
