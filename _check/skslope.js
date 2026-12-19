/* §2103 昭石化工「勾配屋根改修工法」（ラピネス・ハイネス 機械的固定併用）のメーカー仕様が入っているか
   使い方：node _check/skslope.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/勾配屋根改修工法/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ic=c=>{ const s=mt.find(o=>o.code===c); return s?specIconOf(s):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:(mt[0]||{}).id,last:(mt[mt.length-1]||{}).id,uniq:new Set(allIds).size===allIds.length,
     ts:g('RM1-TS25R'),tsr:g('RM1-TS25R 立上り'),hm:g('RM1-HMF15'),hmr:g('RM1-HMF15 立上り'),
     icT:ic('RM1-TS25R'),icH:ic('RM1-HMF15 立上り'),kai:mt.every(o=>o.ap==='改修'),note:mt.every(o=>/AIが読んだもの/.test(o.note)&&/300mm/.test(o.note))};
 });
 ok(r.n===4,'勾配屋根改修の仕様が4件（'+r.n+'）');
 ok(r.first==='MKT1072'&&r.last==='MKT1075'&&r.uniq,'番号はMKT1072〜1075で重複なし');
 ok(r.ts==='タフベース:1.0〜1.5,ラピネスシートGR400:—,固定ディスク・アンカー（継目 1000mm間隔）:—,フジカラートップ:0.5','RM1-TS25R の工程がカタログp.2と同じ');
 ok(r.tsr==='エバーゾール100P:0.2,ラピネステープW200:—,ラピネスシートGR400:—,フジカラートップ:0.5','RM1-TS25R の立上り');
 ok(r.hm==='タフベース:1.0〜1.5,ハイネスシートS:—,固定ディスク・アンカー（継目 1000mm間隔）:—,フジカラートップ:0.5','RM1-HMF15 の工程がカタログp.4と同じ');
 ok(r.hmr==='エバーゾールS:0.2,ハイネステープW200:—,ハイネスシートS:—,フジカラートップ:0.5','RM1-HMF15 の立上り');
 ok(/kou_torch/.test(r.icT)&&/kou_nenchaku/.test(r.icH),'絵：ラピネスはトーチ、ハイネスは常温粘着');
 ok(r.kai&&r.note,'全部「改修」／備考の印');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
