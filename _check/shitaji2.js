/* 下地処理の2段目（§1617）：材料の量（厚さ×面積×使用量×1.1→袋・缶）と産廃の量（t）・処分費の見積の行。node _check/shitaji2.js [図面のファイル名]
   検算はすべてここで手計算（nnRepairTotals の中身は使わない）：
   屋根A 10×8−2×2＝76㎡・屋根B 6×4＝24㎡
   押えコン撤去 2㎡×80mm×2.3t/㎥＝368kg（がら）／埋め戻し 2㎡×30mm×1.7×1.1＝112.2kg→25kg袋で5袋
   下地調整材 全部の屋根 (76+24)×2mm×1.6×1.1＝352kg→15袋／平滑剤（使用量1.2・18kg缶に直す）4㎡×1mm×1.2×1.1＝5.28kg→1缶
   防水層くず：既存防水 部分撤去 6㎡×10kg＝60・伸縮目地 5m×0.6＝3・膨れ 2か所×0.5＝1 → 64kg＝0.1t（t は小数1位・最低0.1t） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
const near=(a,b,e)=>Math.abs(a-b)<=(e||0.05);
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} window.print=function(){}; });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 const has=await p.evaluate(()=>typeof window.nnRepairTotals==='function');
 ok('①材料・産廃の計算がある', has);
 if(!has){ await b.close(); console.log('★NG '+ng+'件'); return; }
 await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], P=a=>a.map(q=>({x:q[0]*2,y:q[1]*2})), E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()],holes:[{pts:R(8,6,10,8),edges:[E(),E(),E(),E()]}]},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}];
   const mk=(id,type,kind,pts,o)=>Object.assign({id,type,kind,pts,name:'x',price:1000,photos:[]},o||{});
   state.repairs=nnRepairNormalize([
     mk('a1','osae','area',R(3,3,5,4),{t:80}), mk('a2','ume','area',R(3,3,5,4),{t:30}),
     mk('a3','chosei','area',state.polys[0].pts,{t:2,roofAll:0}), mk('a4','chosei','area',state.polys[1].pts,{t:2,roofAll:1}),
     mk('a5','heikatsu','area',R(3,5,5,7),{t:1,mu:1.2,pk:18}),
     mk('a6','bubun','area',R(14,2,17,4)), mk('a7','meji','line',P([[3,9],[8,9]])), mk('a8','fukure','point',P([[16,5]])), mk('a9','fukure','point',P([[18,5]]))]);
   delete state.repairOpt; saveState(); draw(); recalc(); });
 const T=await p.evaluate(()=>nnRepairTotals());
 const M=n=>T.mats.find(g=>g.m.indexOf(n)===0)||{};
 ok('①埋め戻し材 112.2kg → 5袋（25kg）', near(M('埋め戻し材').kg,112.2)&&M('埋め戻し材').n===5&&M('埋め戻し材').pk===25, M('埋め戻し材'));
 ok('①下地調整材 全部の屋根 352kg → 15袋', near(M('下地調整材').kg,352)&&M('下地調整材').n===15, M('下地調整材'));
 ok('①平滑剤（使用量1.2・18kg缶に直した）5.28kg → 1缶（18kg）', near(M('下地平滑剤').kg,5.3)&&M('下地平滑剤').n===1&&M('下地平滑剤').pk===18&&M('下地平滑剤').pu==='缶', M('下地平滑剤'));
 const W=g=>T.waste.find(w=>w.g===g)||{};
 ok('②産廃：コンクリートがら 368kg（0.4t・小数1位）', near(W('gara').kg,368)&&W('gara').t===0.4, W('gara'));
 ok('②産廃：防水層くず 64kg（0.1t・0より多ければ最低0.1t）', near(W('mix').kg,64)&&W('mix').t===0.1, W('mix'));
 let rows=await p.evaluate(()=>nnEstimateData().rows.filter(r=>/^waste-/.test(r.repairId||'')).map(r=>r.n+'|'+r.q+'|'+r.u+'|'+r.p));
 ok('③見積に 産廃 運搬・処分 の行（区分ごと・t・目安の単価）', rows.length===2&&rows.some(t=>/コンクリートがら\）\|0\.4\|t\|12000$/.test(t))&&rows.some(t=>/防水層くず.*\|0\.1\|t\|45000$/.test(t)), rows);
 /* ④一覧の画面で単価を直す */
 await p.evaluate(()=>nnRepairOpen()); await p.waitForTimeout(300);
 const sumTxt=await p.evaluate(()=>{ const e=document.querySelector('#nnRepairDialog .rp-sum'); return e?e.innerText.replace(/\s+/g,' '):''; });
 ok('④一覧の画面に 材料の目安・産廃の目安', /下地調整材.*15袋/.test(sumTxt)&&/コンクリートがら.*0\.4t/.test(sumTxt), sumTxt.slice(0,160));
 await p.fill('#nnRepairDialog [data-wp="gara"]','15000'); await p.dispatchEvent('#nnRepairDialog [data-wp="gara"]','change'); await p.waitForTimeout(300);
 rows=await p.evaluate(()=>nnEstimateData().rows.filter(r=>r.repairId==='waste-gara').map(r=>r.p));
 ok('④がらの単価を15000円に直すと見積に反映', rows[0]===15000, rows);
 /* ⑤記録の画面：厚さを変えると目安がその場で変わる */
 await p.evaluate(()=>{ document.querySelector('#nnRepairDialog [data-id="a2"]').click(); }); await p.waitForTimeout(300);
 await p.fill('#rpT','40'); await p.waitForTimeout(150);
 const ct=await p.evaluate(()=>document.getElementById('rpCalc').innerText);
 ok('⑤埋め戻しの厚さ40mm → 149.6kg・6袋（入力中に出る）', /149\.6kg/.test(ct)&&/6袋/.test(ct), ct);
 await p.click('#nnRepairDialog [data-save]'); await p.waitForTimeout(200);
 await p.evaluate(()=>{ const e=document.getElementById('nnRepairDialog'); if(e) e.remove(); });
 /* ⑥下地処理図 */
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), p.evaluate(()=>nnShitajiPDF())]);
 const tx=np?await np.evaluate(()=>[...document.querySelectorAll('svg text')].map(e=>({t:e.textContent,y:+e.getAttribute('y')}))):[];
 if(np) await np.close();
 const t=tx.map(x=>x.t);
 ok('⑥下地処理図に 材料の目安（6袋・15袋）と 産廃の目安（0.4t）', t.includes('材料の目安（発注用・ロス1割込み）')&&t.some(x=>/149\.6kg → 6袋/.test(x))&&t.some(x=>/352kg → 15袋/.test(x))&&t.some(x=>/368kg（0\.4t）/.test(x)), t.filter(x=>/kg/.test(x)));
 const last=tx.find(x=>/^3\. 厚さ/.test(x.t)), nb=tx.find(x=>/^下地処理図　S:/.test(x.t));
 ok('⑥注記が図面名の箱より上（はみ出さない）', last&&nb&&last.y<nb.y-9.5, {last:last&&last.y, nb:nb&&nb.y});
 /* ⑥b 記録が多い（30件・種類12）× A4 でも、注記が図面名の箱より上 */
 { const st=await p.evaluate(()=>JSON.stringify(state)); const pl=await p.evaluate(()=>localStorage.getItem('nn_zumen_plan_v1'));
   await p.evaluate(()=>{ const P=JSON.parse(localStorage.getItem('nn_zumen_plan_v1')||'{}'); P.paper='a4'; localStorage.setItem('nn_zumen_plan_v1',JSON.stringify(P)); });
   await p.reload(); await p.waitForTimeout(2500);
   await p.evaluate(()=>{ const ks=['bubun','osae','meji','tanmatsu','fukure','hakuri','hibi','tougai','ume','kesson','chosei','heikatsu']; const A=[];
     for(let i=0;i<30;i++){ const k=ks[i%ks.length], x=3+(i%8), y=3+Math.floor(i/8); const kind={meji:'line',tanmatsu:'line',hibi:'line',tougai:'line',fukure:'point'}[k]||'area';
       const pts=kind==='point'?[{x:x*2,y:y*2}]:kind==='line'?[{x:x*2,y:y*2},{x:x*2+1,y:y*2}]:[{x:x*2,y:y*2},{x:x*2+1,y:y*2},{x:x*2+1,y:y*2+1}];
       A.push({id:'m'+i,type:k,kind,pts,name:'種類'+k,t:10,price:100,photos:[]}); }
     state.repairs=nnRepairNormalize(A); });
   const [np2]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), p.evaluate(()=>nnShitajiPDF())]);
   const tx2=np2?await np2.evaluate(()=>[...document.querySelectorAll('svg text')].map(e=>({t:e.textContent,y:+e.getAttribute('y')}))):[]; if(np2) await np2.close();
   const l2=tx2.find(x=>/^3\. 厚さ/.test(x.t)), n2=tx2.find(x=>/^下地処理図　S:/.test(x.t));
   ok('⑥b 記録30件・A4でも 注記が図面名の箱より上・「ほか◯件」が出る', l2&&n2&&l2.y<n2.y-9.5&&tx2.some(x=>/^ほか \d+ 件/.test(x.t)), {last:l2&&l2.y, nb:n2&&n2.y});
   await p.evaluate(([s2,pl2])=>{ localStorage.setItem('nn_zumen_plan_v1',pl2||'{}'); const o=JSON.parse(s2); Object.keys(o).forEach(k=>state[k]=o[k]); state.repairs=nnRepairNormalize(state.repairs); saveState(); },[st,pl]); }
 /* ⑦開き直し */
 await p.reload(); await p.waitForTimeout(2500);
 const r7=await p.evaluate(()=>{ const a5=state.repairs.find(r=>r.id==='a5'), a2=state.repairs.find(r=>r.id==='a2'); return {mu:a5.mu,pk:a5.pk,t:a2.t,wp:state.repairOpt&&state.repairOpt.wp.gara}; });
 ok('⑦開き直しても 使用量・荷姿・厚さ・産廃の単価が残る', r7.mu===1.2&&r7.pk===18&&r7.t===40&&r7.wp===15000, r7);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
