/* §2093 昭石化工「アスファルトシングル防水標準仕様書」のメーカー仕様が入っているか
   使い方：node _check/sksingle.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/アスファルトシングル/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,ids:mt.map(o=>o.id).join(','),uniqId:new Set(allIds).size===allIds.length,c:g('SMS-10C'),p:g('SMS-10P'),
     ap:mt.every(o=>o.ap==='新築・改修'),icon:mt.every(o=>/kou_nenchaku/.test(specIconOf(o))),
     note:mt.every(o=>/タフベース/.test(o.note)&&/RSMS-10/.test(o.note)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===2,'シングルの仕様が2件（'+r.n+'）');
 ok(r.ids==='MKT1011,MKT1012'&&r.uniqId,'番号はMKT1011・1012で重複なし（'+r.ids+'）');
 ok(r.c==='1:エバーゾールS:0.2,2:ダンガード:—,3:シングルセメント:1.0,4:クラシックスーパー:7枚/㎡','SMS-10Cの工程がカタログp.5と同じ');
 ok(r.p==='1:エバーゾールS:0.2,2:ダンガード:—,3:シングルセメント:1.0,4:オークリッジスーパー:7枚/㎡','SMS-10Pの工程がカタログp.6と同じ');
 ok(r.ap&&r.icon&&r.note,'新築・改修／常温粘着の絵／改修の記号とタフベースの備考がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
