/* §2074 日新工業 メカファイン（塩ビシート防水）のメーカー仕様が入っているか
   使い方：node _check/mfspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/メカファイン/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const one=c=>mt.find(o=>o.code===c)||{};
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     uniq:new Set(mt.map(o=>o.code)).size,
     f15:g('MF-15F'),fn150:g('MF-150FN'),m15:g('MF-15M'),msu:g('MF-150MSU'),
     icF:one('MF-15F').icon,icM:one('MF-20MA').icon,ap:mt.every(o=>o.ap==='新築・改修'),
     cat:mt.every(o=>o.cat==='合成高分子系ルーフィングシート防水'),
     src:mt.every(o=>/p\.\d+$/.test(o.src)), tail:mt.every(o=>/AIが読んだもの/.test(o.note)),
     cr:/MFCR-200MP/.test(one('MF-200MP').note||''),v:mt.filter(o=>/V$/.test(o.code)).length};
 });
 ok(r.n===40,'メカファインの仕様が40件（'+r.n+'）');
 ok(r.first==='MKT792'&&r.last==='MKT831','番号はMKT792〜831（'+r.first+'〜'+r.last+'）');
 ok(r.uniqId&&r.uniq===40,'番号・仕様記号の重複なし');
 ok(r.f15==='1:MFボンドN:0.4〜0.6,2:ニューMFシート15:—,3:MF溶着剤:—,4:MFシーリング:—','MF-15Fの工程がカタログp.8と同じ');
 ok(r.fn150==='1:USボンドA:0.8,2:シェーンボード:—,3:MFボンドN:0.4〜0.6,4:ニューMFシート15:—,5:MF溶着剤:—,6:MFシーリング:—','MF-150FNの工程がカタログp.10と同じ');
 ok(r.m15==='1:MFクロス:—,2:MFディスク・MFP鋼板・MFプラグ:—,3:ニューMFシート15:—,4:MF溶着剤:—,5:メカポット（電磁誘導加熱融着）:—,6:MFシーリング:—','MF-15Mの工程がカタログp.18と同じ');
 ok(r.msu==='1:USボンドA:0.6,2:シェーンボードW・シェーンボード:—,3:MFUD断熱セット・MFP鋼板・セルフドリルビス:—,4:ニューMFシート15:—,5:MF溶着剤:—,6:メカポット（電磁誘導加熱融着）:—,7:MFシーリング:—','MF-150MSUの工程がカタログp.26と同じ');
 ok(r.v===20,'立上り（記号の末尾V）が20件（'+r.v+'）');
 ok(/enbi_setchaku/.test(r.icF||'')&&/enbi_kikai/.test(r.icM||''),'絵記号：接着は塩ビ接着、機械固定は塩ビ機械固定');
 ok(r.ap&&r.cat&&r.src&&r.tail&&r.cr,'新築・改修／種別／出典のページ／「AIが読んだもの」の札／紋押仕様の記録がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
