/* §2098 昭石化工「ハイネス防水仕様書」（常温粘着工法）のメーカー仕様が入っているか
   使い方：node _check/skhigh.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/ハイネス防水仕様書/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,codes:mt.map(o=>o.code).join(','),ids:mt.map(o=>o.id).join(','),uniq:new Set(allIds).size===allIds.length,
     ms21:g('H-MS21'),ms31t:g('H-MS31T'),pf21t:g('H-PF21T'),msk:g('H-MSK21T'),r1:g('H-MS21 立上り'),r2:g('H-PF21 立上り'),
     icon:mt.every(o=>/kou_nenchaku/.test(specIconOf(o))),
     mc30:SPECS.filter(o=>o.mk==='昭石化工'&&o.code==='MC-30').length,
     note:mt.every(o=>/AIが読んだもの/.test(o.note))&&/AS-J1/.test((mt.find(o=>o.code==='H-MS21')||{}).note||'')};
 });
 ok(r.n===11,'ハイネスの仕様が11件（平場9＋立上り2）（'+r.n+'）');
 ok(r.ids==='MKT1018,MKT1019,MKT1020,MKT1021,MKT1022,MKT1023,MKT1024,MKT1025,MKT1026,MKT1027,MKT1028'&&r.uniq,'番号はMKT1018〜1028で重複なし');
 ok(r.ms21==='エバーゾールS:0.2,ハイネスシートSFⅡ:—,ハイネスシートS:—,フジカラートップ遮熱:0.6〜0.8','H-MS21 の工程がカタログp.4と同じ');
 ok(r.ms31t==='エバーゾールS:0.2,アンダーガード:—,RAボードU:—,ハイネスシートSFⅡ:—,ハイネスシートS:—,フジカラートップ遮熱:0.6〜0.8','H-MS31T の工程がカタログp.11と同じ（防湿層→断熱材）');
 ok(r.pf21t==='エバーゾールS:0.2,ハイネスシートSF:—,ハイネスシートSS:—,SKボンド目地引き:0.2,RAボードS:—,絶縁クロス:—','H-PF21T の工程がカタログp.12と同じ');
 ok(/^RAボードU/.test(r.msk)&&!/エバーゾール/.test(r.msk),'H-MSK21T は平場にプライマーなし（断熱材を機械で固定）');
 ok(r.r1==='エバーゾールS:0.2,ハイネスシートSF:—,ハイネスシートS:—,フジカラートップ遮熱:0.6〜0.8'&&r.r2==='エバーゾールS:0.2,ハイネスシートSF:—,ハイネスシートSS:—,SKボンド目地引き:0.2','立上り2件の工程');
 ok(r.icon&&r.note,'常温粘着の絵／備考の印と国交省の記号');
 ok(r.mc30===1,'同じMC-30を二重に入れていない（'+r.mc30+'）');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
