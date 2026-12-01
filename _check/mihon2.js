/* 見本2（§1615）：複雑な屋根の改修物件と、そのとき見つけて直した不具合の検査。node _check/mihon2.js [zumen_sekisan.html の代わりのファイル名]
   ①見本1と見本2を両方入れても番号がぶつからない・屋根4つ・ファイル18・勾配つきの図面
   ②平面図PDFに ドレン（RD）・水勾配の矢印（水下▽）・屋根ごとの仕様の一覧 が出る（直す前は出なかった）
   ③右下の材料は、その仕様の屋根だけで数える（直す前は4屋根ぜんぶを塩ビとして 949.3㎡）
   ④記録帳の数量に足し算の小数の誤差（969.3000000000001）を残さない */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1280,height:800},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} window.print=function(){}; });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/index.html'); await p.waitForTimeout(1000);
 for(const id of ['nnBkTest3','nnBkTest4']){ await p.evaluate(id=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById(id).click(); },id); await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:40000}); }
 await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>{ const a=props.find(x=>/【見本】西区/.test(x.name)), q=props.find(x=>/【見本2】/.test(x.name)); if(!a||!q) return null;
   return {c1:a.code,c2:q.code, roofs:(q.areas||[]).length, kos:[...new Set((q.areas||[]).map(x=>x.ko))].length, exs:[...new Set((q.areas||[]).map(x=>x.ex))].length, gz:(q.areas||[]).filter(x=>x.gz).length,
     files:q.files.length, jinku:q.jinku.length, extras:q.extras.length, m:q.m, mstr:String(q.m), gantt:(q.gantt||[]).length }; });
 ok('①見本1・見本2が両方入り、番号がぶつからない', r&&r.c1!==r.c2, r);
 ok('①見本2：屋根4つ・防水4種類・既存3種類・外注1', r&&r.roofs===4&&r.kos===4&&r.exs===3&&r.gz===1, r);
 ok('①見本2：ファイル19（下地処理図を含む §1616）・人工27・追加工事2（工程表は入れない §543）', r&&r.files===19&&r.jinku===27&&r.extras===2&&r.gantt===0, r);
 ok('④数量は 969.3（小数の誤差なし）', r&&r.mstr==='969.3', r&&r.mstr);
 /* 図面・積算で開く */
 const sid=await p.evaluate(code=>JSON.parse(localStorage.getItem('nn_zumen_saves_v1')).find(z=>z.code===code).id, r.c2);
 await p.goto('http://localhost:8899/'+ZF+'?open='+encodeURIComponent(sid)); await p.waitForTimeout(3000);
 const z=await p.evaluate(()=>{ const L=nnPartsLib(); const dr=(state.parts||[]).filter(it=>{ const P=L.find(x=>x.id===it.p); return P&&P.kind==='drain'; }).length;
   return {polys:state.polys.length, dr, slope:state.polys.filter(q=>(q.slope&&q.slope.arrows&&q.slope.arrows.length)||q.kbS).length,
     ar:state.polys.filter(q=>q.slope&&q.slope.arrows).reduce((a,q)=>a+q.slope.arrows.length,0)+state.polys.filter(q=>q.kbS&&q.kbE!=null&&!(q.slope&&q.slope.arrows)).length}; });
 ok('①図面：屋根4・ドレン10・4つとも勾配あり', z.polys===4&&z.dr===10&&z.slope===4, z);
 /* ②平面図PDF */
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:8000}).catch(()=>null), p.evaluate(()=>nnPlanPDF())]);
 const t=np?await np.evaluate(()=>[...document.querySelectorAll('svg text')].map(e=>e.textContent)):[];
 if(np) await np.close();
 const rd=t.filter(x=>x==='RD').length, mz=t.filter(x=>/^水下▽ 1\/\d+$/.test(x)).length;
 ok('②平面図PDF：ドレンの記号（RD）が10か所', rd===10, rd);
 ok('②平面図PDF：水勾配の矢印（水下▽ 1/◯）が'+z.ar+'本', mz===z.ar&&mz>0, mz);
 ok('②平面図PDF：凡例に4つの仕様の記号と「ルーフドレン（RD）10か所」', ['S-M2','X-2','X-1','AS-J1'].every(c=>t.includes(c))&&t.some(x=>/ルーフドレン（RD）\s*10 か所/.test(x)), t.filter(x=>/RD|S-M2|AS-J1/.test(x)).slice(0,6));
 /* ③材料：S-M2 の屋根だけ（自分で計算：平場 32×10＋20×12−8×6＝512・立上り（外周108＋塔屋まわり28）×0.6＝81.6・天端は外周108×0.25＋出隅の分） */
 const mq=await p.evaluate(()=>{ const R=nnMatQtyCalc(); return {code:R.code, area:R.area, hira:R.hira, tachi:R.tachi}; });
 ok('③材料 S-M2 は塩ビの屋根だけ（平場512・立上り81.6・合計 600〜630㎡）', mq.code==='S-M2'&&Math.abs(mq.hira-512)<0.01&&Math.abs(mq.tachi-81.6)<0.01&&mq.area>600&&mq.area<630, mq);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
