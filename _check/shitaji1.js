/* 下地処理（§1616）：種類を選んで拾う → 同じ範囲に埋め戻し（厚さ）→ 屋根全体の下地調整材 → 下地処理図（別の紙）。node _check/shitaji1.js [図面のファイル名]
   ①種類の一覧（撤去・補修・埋め戻し・下地調整・屋根全体）が出る ②押えコン撤去を平面図で4点タップ → 種類・名前・標準単価・屋根が付く
   ③「同じ範囲に重ねる：埋め戻し」→ 同じ形・厚さ10mm（標準）→ 30mm に直して保存 ④下地調整材を屋根全体（全部の屋根）→ 屋根ごとの平場の面積・厚さ2mm
   ⑤見積の行に種類・屋根・厚さが入る ⑥下地処理図：色分けの番号・凡例・一覧・厚さ ⑦保存して開き直しても種類・厚さが残る ⑧古い記録（種類なし）はそのまま読める */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} window.print=function(){}; });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   /* 屋根2つ：A 10m×8m（中抜き 2×2）・B 6m×4m（1マス0.5m）＋古い形の記録（種類なし）1つ */
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}];
   const E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()],holes:[{pts:R(8,6,10,8),edges:[E(),E(),E(),E()]}]},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}];
   state.repairs=nnRepairNormalize([{id:'old1',kind:'line',pts:[{x:6,y:6},{x:10,y:6}],name:'昔のひび割れ',price:1000,photos:[]}]);
   saveState(); renderPolyList(); renderEdgeEdit(); draw(); recalc(); nnFitView(); });
 await p.waitForTimeout(500);
 await p.evaluate(()=>nnRepairOpen()); await p.waitForTimeout(300);
 const cats=await p.evaluate(()=>[...document.querySelectorAll('#nnRepairDialog .rp-cat > b')].map(e=>e.textContent));
 ok('①種類の一覧（撤去・補修・埋め戻し・下地調整・屋根全体）', ['撤去','補修','埋め戻し','下地調整','屋根全体'].every(c=>cats.includes(c)), cats);
 if(!cats.length){ await b.close(); console.log('★NG '+ng+'件'); return; }
 await p.click('#nnRepairDialog [data-type="osae"]'); await p.waitForTimeout(300);
 /* 屋根Aの中：(3,3)〜(5,4) の 2m×1m を4点タップ */
 const tap=async(xm,ym)=>{ const pt=await p.evaluate(([x,y])=>{ const c=document.getElementById('cv'), r=c.getBoundingClientRect(); const W=c.width/devicePixelRatio, H=c.height/devicePixelRatio;
   return {x:r.left+gx2px(x*2)*r.width/W, y:r.top+gy2px(y*2)*r.height/H}; },[xm,ym]); await p.mouse.click(pt.x,pt.y); await p.waitForTimeout(120); };
 for(const q of [[3,3],[5,3],[5,4],[3,4]]) await tap(q[0],q[1]);
 await p.click('#nnRepairBar [data-finish]'); await p.waitForTimeout(400);
 const r1=await p.evaluate(()=>{ const r=state.repairs[state.repairs.length-1]; const L=nnRepairList(); return {type:r.type,name:r.name,price:r.price,q:L[L.length-1].q,roof:L[L.length-1].roofName,sel:document.querySelector('#rpType')&&document.querySelector('#rpType').value}; });
 ok('②押えコン撤去：種類・名前・標準単価・屋根A・2.0㎡', r1.type==='osae'&&r1.name==='押えコンクリート 撤去'&&r1.price===6500&&Math.abs(r1.q-2)<0.05&&r1.roof==='屋根A'&&r1.sel==='osae', r1);
 await p.click('#nnRepairDialog [data-chain="ume"]'); await p.waitForTimeout(300);
 const r2=await p.evaluate(()=>{ const a=state.repairs[state.repairs.length-2], r=state.repairs[state.repairs.length-1]; return {type:r.type,t:r.t,same:JSON.stringify(a.pts)===JSON.stringify(r.pts),tv:document.querySelector('#rpT').value,hid:document.querySelector('.rp-t').hidden}; });
 ok('③同じ範囲に埋め戻し：同じ形・厚さ10mm（標準）・厚さの欄が見える', r2.type==='ume'&&r2.t===10&&r2.same&&r2.tv==='10'&&!r2.hid, r2);
 await p.fill('#rpT','30'); await p.click('#nnRepairDialog [data-save]'); await p.waitForTimeout(300);
 ok('③厚さを30mmに直して保存', await p.evaluate(()=>state.repairs[state.repairs.length-1].t===30));
 await p.click('#nnRepairDialog [data-list]'); await p.waitForTimeout(300);
 await p.click('#nnRepairDialog [data-all="chosei"]'); await p.waitForTimeout(300);
 await p.click('#nnRepairDialog [data-r="all"]'); await p.waitForTimeout(400);
 /* 自分で計算：屋根A 10×8−2×2＝76㎡・屋根B 6×4＝24㎡ */
 const r4=await p.evaluate(()=>nnRepairList().filter(r=>r.type==='chosei').map(r=>r.roofName+':'+r.q+':'+r.t+':'+(r.roofAll!=null)));
 ok('④下地調整材を全部の屋根：屋根A 76㎡・屋根B 24㎡・厚さ2mm', r4.length===2&&r4.includes('屋根A:76:2:true')&&r4.includes('屋根B:24:2:true'), r4);
 const rows=await p.evaluate(()=>nnEstimateData().rows.filter(r=>r.repairId).map(r=>r.n+'|'+r.q+'|'+r.p));
 ok('⑤見積の行：種類・屋根・厚さ', rows.some(t=>/^埋め戻し 撤去部 埋め戻し.*屋根A.*厚さ30mm.*\|2\|4500$/.test(t))&&rows.some(t=>/^下地調整 下地調整材（屋根B・厚さ2mm）\|24\|1200$/.test(t))&&rows.some(t=>/^補修1 昔のひび割れ/.test(t)), rows);
 await p.evaluate(()=>{ const e=document.getElementById('nnRepairDialog'); if(e) e.remove(); });
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), p.evaluate(()=>nnShitajiPDF())]);
 const t=np?await np.evaluate(()=>[...document.querySelectorAll('svg text')].map(e=>e.textContent)):[];
 const fills=np?await np.evaluate(()=>[...document.querySelectorAll('svg path')].map(e=>e.getAttribute('stroke')).filter(Boolean)):[];
 if(np) await np.close();
 ok('⑥下地処理図：題名・凡例（撤去・埋め戻し・下地調整）・番号1〜5', t.some(x=>/^下地処理図/.test(x))&&['撤去（破線）','埋め戻し','下地調整'].every(c=>t.includes(c))&&['1','2','3','4','5'].every(n=>t.includes(n)), t.slice(0,12));
 ok('⑥一覧に厚さ（30mm・2mm）と屋根全体', t.includes('30mm')&&t.filter(x=>x==='2mm').length===2&&t.some(x=>/屋根A（全体）/.test(x)), t.filter(x=>/mm|全体/.test(x)));
 ok('⑥撤去の範囲は赤', fills.includes('#c62828'), fills.slice(0,6));
 /* ⑦保存→開き直し */
 await p.reload(); await p.waitForTimeout(2500);
 const r7=await p.evaluate(()=>(state.repairs||[]).map(r=>(r.type||'')+':'+(r.t==null?'':r.t)+':'+(r.roofAll==null?'':r.roofAll)));
 ok('⑦開き直しても 種類・厚さ（押えコン撤去は標準80mm §1617）・屋根全体が残る（古い記録は other）', JSON.stringify(r7)===JSON.stringify(['other::','osae:80:','ume:30:','chosei:2:0','chosei:2:1']), r7);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
