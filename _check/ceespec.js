/* §2072 日新工業 カスタムEE（常温粘着・トーチ併用）のメーカー仕様が入っているか
   使い方：node _check/ceespec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/カスタムEE工法/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const ap=c=>(mt.find(o=>o.code===c)||{}).ap;
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     uniq:new Set(mt.map(o=>o.code)).size,
     msc320:g('ESC-320'),mtfa220:g('EFA-220'),mss221:g('ESS-221'),m421:g('ESC・ESA・ESS-421'),
     apA:ap('ESA-110'),apS:ap('EKA-110'),apC:ap('EFC-120'),apM:ap('ESC・ESA・ESS-410'),
     cat:mt.every(o=>o.cat==='改質アスファルトシート防水'),
     src:mt.every(o=>/p\.\d+$/.test(o.src)), tail:mt.every(o=>/AIが読んだもの/.test(o.note)),
     paint:/ロッコート/.test((mt.find(o=>o.code==='ESC-110')||{}).note||'')};
 });
 ok(r.n===39,'カスタムEEの仕様が39件（'+r.n+'）');
 ok(r.first==='MKT729'&&r.last==='MKT767','番号はMKT729〜767（'+r.first+'〜'+r.last+'）');
 ok(r.uniqId&&r.uniq===39,'番号・仕様記号の重複なし');
 ok(r.msc320==='1:カスタムプライマーE:0.2,2:カスタムM:—,3:USボンドA:0.8,4:シェーンボード:—,5:EEルーフBF:—,6:カスタムサンドAF:—,7:プレノカラー遮熱:0.5','ESC-320の工程がカタログp.9と同じ');
 ok(r.mtfa220==='1:マルエスシーラー:1.0,2:EEルーフBF:—,3:EEルーフBF:—,4:USボンドA:0.5,5:BKボードE:—,6:PTクロス:—,6:USボンドA:0.2,7:保護コンクリート:—','EFA-220の工程がカタログp.17と同じ');
 ok(r.mss221==='1:USプライマーM2:0.1,2:USボンドA:0.8,3:シェーンボード:—,4:EEルーフBS:—,5:カスタムサンドAF:—,6:プレノカラー遮熱:0.5','ESS-221の工程がカタログp.19と同じ');
 ok(r.m421==='1:シェーンボード:—,2:メカディスクB（2個/枚）:—,3:EEルーフBS:—,4:カスタムサンドAF:—,5:プレノカラー遮熱:0.5','機械的固定421の工程がカタログp.20と同じ');
 ok(r.apA==='改修のみ'&&r.apS==='改修のみ'&&r.apC==='新築・改修'&&r.apM==='新築・改修','既存防水層の上の仕様は「改修のみ」（'+r.apA+'／'+r.apS+'／'+r.apC+'／'+r.apM+'）');
 ok(r.cat&&r.src&&r.tail&&r.paint,'種別・出典のページ・「AIが読んだもの」の札・仕上塗料の選択肢がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
