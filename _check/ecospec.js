/* §2073 日新工業 エコリフレッシュ（環境対応型防水改修工法）のメーカー仕様が入っているか
   使い方：node _check/ecospec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/環境対応型防水改修工法/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const ap=c=>(mt.find(o=>o.code===c)||{}).ap;
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     uniq:new Set(mt.map(o=>o.code)).size,
     msc320:g('RC2D'),mtfa220:g('RAC'),mss221:g('RM2'),m421:g('MTV'),
     apA:ap('RC1'),apS:ap('RN2V'),apC:ap('RT2'),apM:ap('MTS'),
     cat:mt.every(o=>o.cat==='改質アスファルトシート防水'),
     src:mt.every(o=>/p\.\d+$/.test(o.src)), tail:mt.every(o=>/AIが読んだもの/.test(o.note)),
     paint:/ハイクール/.test((mt.find(o=>o.code==='RN2')||{}).note||''),paintTxt:(mt.find(o=>o.code==='RN2')||{}).note||''};
 });
 ok(r.n===24,'エコリフレッシュの仕様が24件（'+r.n+'）');
 ok(r.first==='MKT768'&&r.last==='MKT791','番号はMKT768〜791（'+r.first+'〜'+r.last+'）');
 ok(r.uniqId&&r.uniq===24,'番号・仕様記号の重複なし');
 ok(r.msc320==='1:USボンドA:0.8,2:シェーンボード:—,3:CルーフS:—,4:RFコート:1.2,5:CキャップK:—,6:プレノカラー遮熱:0.5','RC2Dの工程がカタログp.24と同じ');
 ok(r.mtfa220==='1:アスコート（入隅部の増塗り）:0.2,2:クロスK:—,3:アスコート:1.0,4:クロスK:—,5:アスコート:1.0,6:アスコート:1.0,7:USプライマーC20:0.4,8:プレノカラー遮熱:0.5','RACの工程がカタログp.28と同じ');
 ok(r.mss221==='1:RFメカアンダー:—,2:TキャップA:—,3:プレノカラー遮熱:0.5','RM2の工程がカタログp.32と同じ');
 ok(r.m421==='1:USプライマーC1:0.2,2:MTコートV:0.4,3:クロスK:—,4:MTコートV:1.1,5:MTコートV:1.1,6:MTトップコート:0.2','MTVの工程がカタログp.34と同じ');
 ok(r.apA==='改修のみ'&&r.apS==='改修のみ'&&r.apC==='改修のみ'&&r.apM==='改修のみ','改修工法なので全部「改修のみ」（'+r.apA+'／'+r.apS+'／'+r.apC+'／'+r.apM+'）');
 ok(r.cat&&r.src&&r.tail&&r.paint&&!/ロッコート/.test(r.paintTxt),'種別・出典のページ・「AIが読んだもの」の札・仕上塗料の選択肢がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
