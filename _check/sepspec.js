/* §2076 日新工業 セピロン防水（ウレタン塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/sepspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/セピロン防水/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const sum=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>/^セピロンコート/.test(x.p)).reduce((t,x)=>t+(+x.pu),0)*10)/10:0; };
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,uniq:new Set(mt.map(o=>o.code)).size,
     f30:g('UF30Q-Q'),d30:g('UD30EA-E'),m30:g('UM30E-E'),
     s1:sum('UF40Q-Q'),s2:sum('UD40QA-Q'),s3:sum('UD20EN-E'),s4:sum('UB15E-E'),
     icD:(mt.find(o=>o.code==='UD20QN-Q')||{}).icon, icF:(mt.find(o=>o.code==='UF20E-E')||{}).icon,
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===32,'セピロンの仕様が32件（'+r.n+'）');
 ok(r.first==='MKT835'&&r.last==='MKT866'&&r.uniqId&&r.uniq===32,'番号はMKT835〜866で重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.f30==='USプライマーC10:0.2,セピロンコートQ:0.3,クロスKまたはクロスG:—,セピロンコートQ:2.0,セピロンコートQ:1.6,USトップコートQ:0.2','UF30Q-Qの工程がカタログp.6と同じ');
 ok(r.d30==='USボンド:0.3,USシートA:—,セピロンコートEV:1.1,セピロンコートE:1.5,セピロンコートE:1.4,USトップコートEX:0.2','UD30EA-Eの工程がカタログp.12と同じ');
 ok(r.m30==='USプライマーC3:0.2,エムイーシート（ジョイントの処理）:—,セピロンコートE:2.0,セピロンコートE:1.9,USトップコートEX:0.2','UM30E-Eの工程がカタログp.14と同じ');
 // 防水材の合計がカタログの「防水材使用量」と合うか（読み違いを見張る）
 ok(r.s1===5.2&&r.s2===5.3&&r.s3===2.6&&r.s4===2.0,'防水材の量の合計がカタログの使用量と同じ（'+[r.s1,r.s2,r.s3,r.s4].join('／')+'）');
 ok(/ure_tsuki/.test(r.icD||'')&&/ure_micchaku/.test(r.icF||''),'絵記号：絶縁は通気、密着は密着');
 ok(r.all,'種別（塗膜防水）・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
