// §1676 スマホの2画面（上＝平面図・下＝3D）：視点ボタン8個が全部3Dの欄の中で押せるか／「⌖ 図形へ」が平面図の側にあり視点ボタンとかぶらないか
// 使い方: node _check/split2p1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ try{ localStorage.removeItem('nn_zumen_split'); }catch(_){} const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); setTab('zu'); draw(); nnSplitToggle(); });
  await p.waitForFunction(()=>document.body.classList.contains('nnsplit2')&&document.getElementById('d3pad').getBoundingClientRect().width>0,null,{timeout:8000}).catch(()=>{});
  await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{ const T=document.getElementById('three-wrap').getBoundingClientRect(), vh=document.documentElement.clientHeight, bad=[];
    [...document.getElementById('d3pad').children].forEach((e,i)=>{ const r=e.getBoundingClientRect(); if(!r.width) return; const x=r.left+r.width/2,y=r.top+r.height/2;
      const h=y<vh&&document.elementFromPoint(x,y); if(!(r.top>=T.top-1&&r.bottom<=Math.min(T.bottom,vh)+1&&h&&(h===e||e.contains(h)))) bad.push(i+1); });
    const g=document.getElementById('nnGoShape').getBoundingClientRect(), C=document.getElementById('cv').getBoundingClientRect(), P=document.getElementById('d3pad').getBoundingClientRect();
    const gIn=g.bottom<=C.bottom+1&&g.top>=C.top, gOv=g.right>P.left&&g.left<P.right&&g.bottom>P.top&&g.top<P.bottom;
    return {bad, gIn, gOv}; });
  const ok1=!r.bad.length, ok2=r.gIn&&!r.gOv; if(!ok1) ng++; if(!ok2) ng++;
  console.log((ok1?'○':'★NG')+' '+dev+' 視点ボタン'+(ok1?'8個とも3Dの欄の中で押せる':'が押せない: '+r.bad.join(',')+'個目'));
  console.log((ok2?'○':'★NG')+' '+dev+' 図形へ: 平面図の側='+r.gIn+'／視点ボタンとかぶる='+r.gOv);
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
