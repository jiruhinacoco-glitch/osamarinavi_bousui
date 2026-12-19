/* §2075 日新工業 NPシート2号（加硫ゴムシート防水）のメーカー仕様が入っているか
   使い方：node _check/npspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/NPシート2号/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,ids:mt.map(o=>o.id).join(','),uniqId:new Set(allIds).size===allIds.length,
     a:g('NP-101S'),b:g('NP-102S'),c:g('NP-401S'),
     ok2:mt.every(o=>o.cat==='合成高分子系ルーフィングシート防水'&&/p\.4$/.test(o.src)&&/AIが読んだもの/.test(o.note)&&/ハイクール/.test(o.note))};
 });
 ok(r.n===3,'NPシート2号の仕様が3件（'+r.n+'）');
 ok(r.ids==='MKT832,MKT833,MKT834'&&r.uniqId,'番号はMKT832〜834で重複なし（'+r.ids+'）');
 ok(r.a==='1:Uプライマー-S:0.2,2:NPボンドS:0.2,3:NPボンドS:0.2,4:NPシート2号S:—,5:NPカラー（2回塗り）:0.25〜0.35','NP-101Sの工程がカタログp.4と同じ');
 ok(r.b==='1:Uプライマー-S:0.3,2:NPテープ（NPボンドS張り）:—,3:絶縁テープ（50mm幅）:—,4:NPボンドS:0.2,5:NPボンドS:0.2,6:NPシート2号S:—,7:NPカラー（2回塗り）:0.25〜0.35','NP-102Sの工程がカタログp.4と同じ');
 ok(r.c==='1:Uプライマー-S:0.2,2:NPボンドS:0.2,3:NPボンドS:0.2,4:断熱材（ポリエチレンフォーム）:—,5:NPボンドS:0.2,6:NPボンドS:0.2,7:NPシート2号S:—,8:NPカラー（2回塗り）:0.25〜0.35','NP-401Sの工程がカタログp.4と同じ');
 ok(r.ok2,'種別・出典のページ・「AIが読んだもの」の札・仕上塗料の選択肢がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
