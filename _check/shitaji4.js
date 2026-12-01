/* 下地処理：バリボード張り（§1619・田島のバリボードによる改修・案A）。node _check/shitaji4.js [図面のファイル名]
   手計算：屋根A 10×8−2×2＝76㎡ を屋根全体でバリボード張り
     板＝76×1.05＝79.8㎡ → ÷0.9＝88.67 → 89枚／接着剤＝76×0.5×1.1＝41.8kg → 18kg缶で3缶／目地テープ＝76×2.11×1.05＝168.4m → 20m巻で9巻
     接着剤を 0.6kg/㎡・15kg缶に直すと 76×0.6×1.1＝50.16kg → 4缶 */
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
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()],holes:[{pts:R(8,6,10,8),edges:[E(),E(),E(),E()]}]},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}];
   state.repairs=nnRepairNormalize([{id:'m1',type:'meji',kind:'line',pts:[{x:6,y:12},{x:16,y:12}],name:'伸縮目地 撤去・充てん',price:1200,photos:[]}]);
   saveState(); draw(); recalc(); });
 await p.evaluate(()=>nnRepairOpen()); await p.waitForTimeout(300);
 const cat=await p.evaluate(()=>[...document.querySelectorAll('#nnRepairDialog .rp-cat > b')].map(e=>e.textContent));
 const btn=await p.evaluate(()=>!!document.querySelector('#nnRepairDialog [data-all="bari"]'));
 ok('①種類に「ボード張り」とバリボード張り（屋根全体）のボタン', cat.includes('ボード張り')&&btn, cat);
 if(!btn){ await b.close(); console.log('★NG '+ng+'件'); return; }
 await p.click('#nnRepairDialog [data-all="bari"]'); await p.waitForTimeout(300);
 await p.click('#nnRepairDialog [data-r="0"]'); await p.waitForTimeout(400);
 const T1=await p.evaluate(()=>nnRepairTotals().mats.map(g=>g.m+'|'+g.n+'|'+g.pu+'|'+(Math.round(g.kg*10)/10)+'|'+g.u));
 ok('②屋根A全体：板89枚（79.8㎡）・接着剤3缶（41.8kg）・目地テープ9巻（168.4m）', T1.includes('バリボードPS|89|枚|79.8|㎡')&&T1.includes('レイコーセメント（接着剤・点張り）|3|缶|41.8|kg')&&T1.includes('バリテープC（ジョイントテープ）|9|巻|168.4|m'), T1);
 const note=await p.evaluate(()=>{ const e=document.querySelector('#nnRepairDialog .rp-bari'); return e?e.textContent:''; });
 ok('③案内：伸縮目地などを省けることがある・この屋根に1件・4mm高くなる', /省けることがあります/.test(note)&&/1 件/.test(note)&&/4mm高く/.test(note), note);
 await p.fill('#rpMu','0.6'); await p.fill('#rpPk','15'); await p.waitForTimeout(150);
 const ct=await p.evaluate(()=>document.getElementById('rpCalc').innerText);
 ok('④接着剤を0.6kg/㎡・15kg缶に直すと 50.2kg→4缶（入力中に出る）', /約50\.2kg → 4缶/.test(ct)&&/89枚/.test(ct)&&/9巻/.test(ct), ct);
 await p.click('#nnRepairDialog [data-save]'); await p.waitForTimeout(200);
 const rows=await p.evaluate(()=>nnEstimateData().rows.filter(r=>r.repairId&&!/^waste/.test(r.repairId)).map(r=>r.n+'|'+r.q+'|'+r.p));
 ok('⑤見積の行：ボード張り（屋根A）76㎡・2,800円', rows.some(t=>/^ボード張り バリボード張り（アスファルトパネル 4mm）（屋根A）\|76\|2800$/.test(t)), rows);
 /* ⑥発注へ渡す明細（移動はしない） */
 const memo=await p.evaluate(()=>{ localStorage.setItem('nn_zumen_cur',JSON.stringify({id:'x1',name:'検査',code:'J999',bukken:'検査'})); window.nnGoPage=function(){}; nnRepairToHacchu();
   const m=JSON.parse(sessionStorage.getItem('nn_from_kiroku')||'null'); return m?m.lines.map(l=>l.n+'|'+l.q+'|'+l.u+'|'+l.sp):null; });
 ok('⑥発注の明細：板89枚・接着剤4缶（15kg）・テープ9巻', memo&&memo.includes('バリボードPS|89|枚|1m×0.9m・厚さ4mm／枚')&&memo.includes('レイコーセメント（接着剤・点張り）|4|缶|15kg／缶')&&memo.includes('バリテープC（ジョイントテープ）|9|巻|100mm×20m／巻'), memo);
 /* ⑦下地処理図 */
 await p.evaluate(()=>{ const e=document.getElementById('nnRepairDialog'); if(e) e.remove(); });
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), p.evaluate(()=>nnShitajiPDF())]);
 const t=np?await np.evaluate(()=>[...document.querySelectorAll('svg text')].map(e=>e.textContent)):[]; if(np) await np.close();
 ok('⑦下地処理図：凡例「ボード張り」・材料「79.8㎡ → 89枚（1m×0.9m・厚さ4mm）」', t.includes('ボード張り')&&t.some(x=>/79\.8㎡ → 89枚（1m×0\.9m・厚さ4mm）/.test(x)), t.filter(x=>/枚|ボード/.test(x)));
 /* ⑧3D（既存防水の表示）に出る */
 await p.evaluate(()=>{ nnStageSet('exist'); setTab('d3'); dirty3d=true; build3D(); }); await p.waitForTimeout(1500);
 const n3=await p.evaluate(()=>{ let G=null; T.group.traverse(o=>{ if(o.name==='nnRepair3D') G=o; }); return G?G.children.filter(o=>o.isMesh).length:0; });
 ok('⑧3Dに出る（目地1本＋ボード1面）', n3===2, n3);
 /* ⑨開き直し */
 await p.evaluate(()=>{ nnStageSet(''); }); await p.reload(); await p.waitForTimeout(2500);
 const r9=await p.evaluate(()=>{ const r=state.repairs.find(x=>x.type==='bari'); return r?{all:r.roofAll,mu:r.mu,pk:r.pk}:null; });
 ok('⑨開き直しても 屋根全体・接着剤の使用量・缶の重さが残る', r9&&r9.all===0&&r9.mu===0.6&&r9.pk===15, r9);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
