/* §2081 日新工業 リファージュプラス（環境配慮型ウレタン塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/rpspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/リファージュプラス（/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const sum=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>/^リファージュ/.test(x.p)).reduce((t,x)=>t+(+x.pu),0)*10)/10:0; };
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,uniq:new Set(mt.map(o=>o.code)).size,
     rf30:g('RF-30'),rd40:g('RD-40'),rb15:g('RB-15'),rm40:g('RM-40'),
     sums:['RF-20V','RFN-30','RD-30','RB-15V','RM-30'].map(sum),
     icD:(mt.find(o=>o.code==='RD-30')||{}).icon, icF:(mt.find(o=>o.code==='RFN-20')||{}).icon,
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===14,'リファージュプラスの仕様が14件（'+r.n+'）');
 ok(r.first==='MKT936'&&r.last==='MKT949'&&r.uniqId&&r.uniq===14,'番号はMKT936〜949で重複なし（'+r.first+'〜'+r.last+'）');
 const T='仕上塗料（記号の末尾で選ぶ・p.4）:0.2';
 ok(r.rf30==='USプライマーC10:0.2,リファージュコートプラス:0.3,クロスKまたはクロスG:—,リファージュコートプラス:2.0,リファージュコートプラス:1.6,'+T,'RF-30の工程がカタログp.6と同じ');
 ok(r.rd40==='USボンド:0.3,USシートA:—,リファージュコートプラスV:1.1,リファージュコートプラス:2.2,リファージュコートプラス:2.0,'+T,'RD-40（絶縁）がカタログp.8と同じ');
 ok(r.rb15==='USプライマーC10:0.2,リファージュコートプラス:2.0,'+T,'RB-15（1回塗り）がカタログp.9と同じ');
 ok(r.rm40==='USプライマーC1:0.2,エムイーシート:—,リファージュコートプラス:2.0,リファージュコートプラス:2.0,リファージュコートプラス:1.2,'+T,'RM-40がカタログp.10と同じ');
 ok(r.sums.join('/')==='2.6/3.9/4/2/3.9','塗膜の量の合計がカタログの塗膜使用量と同じ（'+r.sums.join('／')+'）');
 ok(/ure_tsuki/.test(r.icD||'')&&/ure_micchaku/.test(r.icF||''),'絵記号：絶縁は通気、密着は密着');
 ok(r.all,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
