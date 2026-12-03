// §1677 図面・積算（スマホ）：画面下の案内文（1マス＝…）が「📑 提案書・見積」「積算・設定」ボタンの下に描かれていないか
// 案内文は図面（canvas）に描くので、fillText を横取りして、描いた文字の範囲とボタンの位置を比べる
// 使い方: node _check/gridtxt1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.addInitScript(()=>{ const f=CanvasRenderingContext2D.prototype.fillText; window.__ft=[];
    CanvasRenderingContext2D.prototype.fillText=function(t,x,y){ if(/1マス/.test(String(t))&&this.canvas&&this.canvas.id==='cv') window.__ft.push({t:String(t),x,y,w:this.measureText(String(t)).width}); return f.apply(this,arguments); }; });
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); document.body.classList.remove('nn-zmenu');
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:0,pts:R(2,2,12,10),edges:[E(),E(),E(),E()]}]; saveState(); renderPolyList(); setTab('zu'); draw(); });
  await p.waitForFunction(()=>{ const d=document.getElementById('nnDocBtn'); return d&&d.getBoundingClientRect().width>0; },null,{timeout:6000}).catch(()=>{});
  await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{ window.__ft=[]; draw(); const last=window.__ft[window.__ft.length-1]; const C=document.getElementById('cv').getBoundingClientRect();
    if(!last) return {none:true};
    const k=C.height/(document.getElementById('cv').clientHeight||1); const tx0=C.left+last.x*k, tx1=C.left+(last.x+last.w)*k, ty0=C.top+(last.y-12)*k, ty1=C.top+(last.y+3)*k; const hit=[];
    ['nnDocBtn','nnSideBtn'].forEach(id=>{ const e=document.getElementById(id); if(!e) return; const q=e.getBoundingClientRect(); if(!q.width) return; if(q.left<tx1&&q.right>tx0&&q.top<ty1&&q.bottom>ty0) hit.push(id); });
    return {t:last.t, hit}; });
  const ok=r.none||!r.hit.length; if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' 案内文'+(r.none?'は書かない（入らない）':'「'+r.t.slice(0,14)+'」')+(r.hit&&r.hit.length?' が '+r.hit.join(',')+' の下':''));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
