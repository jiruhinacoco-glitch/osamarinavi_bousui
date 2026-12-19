/* §2080 日新工業 カイザーコート（メッシュなしの高強度ウレタン塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/kcspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/カイザーコート（/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   // 防水材（カイザーコート・セピロン・リファージュ）の量の合計。カタログの「防水材使用量」と突き合わせる
   const sum=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>/^(カイザーコート|セピロンコート|リファージュ)/.test(x.p)&&x.pu!=='—').reduce((t,x)=>t+(+x.pu),0)*10)/10:0; };
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,uniq:new Set(mt.map(o=>o.code)).size,
     kf30:g('KF-30'),kda30:g('KDA-30'),ksm25:g('KSM-25'),kmf:g('KMF-20'),
     sums:['KF-15','KRF-20V','KCS-30','KDA-25','KDN-30','KRM-20','KMF-20'].map(sum),
     ap:['KRF-20','KRM-30','KSM-20','KF-20'].map(c=>(mt.find(o=>o.code===c)||{}).ap),
     icD:(mt.find(o=>o.code==='KDN-20')||{}).icon, icF:(mt.find(o=>o.code==='KF-25')||{}).icon,
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===32,'カイザーコートの仕様が32件（'+r.n+'）');
 ok(r.first==='MKT904'&&r.last==='MKT935'&&r.uniqId&&r.uniq===32,'番号はMKT904〜935で重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.kf30==='USプライマーC30:0.2,カイザーコート:1.8,カイザーコート:1.8,仕上塗料（記号の末尾で選ぶ・p.3）:0.2','KF-30の工程がカタログp.4と同じ');
 ok(r.kda30==='USボンド:0.3,USシートA:—,カイザーコートV:1.3,カイザーコート:1.2,カイザーコート:1.2,仕上塗料（記号の末尾で選ぶ・p.3）:0.2','KDA-30（絶縁・6工程）がカタログp.8と同じ');
 ok(r.ksm25==='USプライマーM2:0.1,USプライマーM6:0.1,エムイーシート（端部：テープJ・接合部：MXテープ）:—,カイザーコート:1.5,カイザーコート:1.5,仕上塗料（記号の末尾で選ぶ・p.3）:0.2','KSM-25（既存塩ビ下地・プライマー2回）がカタログp.12と同じ');
 ok(r.kmf==='USプライマーEPO:0.3〜0.5,MXテープ（ジョイント部）＋カイザーコートV:—,カイザーコートV:0.8,カイザーコートV:0.8,カイザーコートV:0.8,仕上塗料（遮熱塗料から選ぶ・p.3）:0.2','KMF-20（金属屋根）がカタログp.14と同じ');
 ok(r.sums.join('/')==='1.8/2.4/3.8/3.1/3.6/2.4/2.4','防水材の合計がカタログの使用量と同じ（'+r.sums.join('／')+'）');
 ok(r.ap.join('/')==='改修のみ/改修のみ/改修のみ/新築・改修','既存防水の上（KRF・KRM・KSM）は改修のみ');
 ok(/ure_tsuki/.test(r.icD||'')&&/ure_micchaku/.test(r.icF||''),'絵記号：絶縁は通気、密着は密着');
 ok(r.all,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
