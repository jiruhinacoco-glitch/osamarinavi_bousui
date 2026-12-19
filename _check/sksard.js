/* §2102 昭石化工「SARD SYSTEM」（鋼製下地防水）のメーカー仕様が入っているか
   使い方：node _check/sksard.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/SARD SYSTEM/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ic=c=>{ const s=mt.find(o=>o.code===c); return s?specIconOf(s):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:(mt[0]||{}).id,last:(mt[mt.length-1]||{}).id,uniq:new Set(allIds).size===allIds.length,
     ua:g('SQ-S500UA'),uan:g('SQ-S500UAN'),uar:g('SQ-S500UA 立上り'),xas:g('SQ-XAS-30U'),xasr:g('SQ-XAS-30U 立上り'),
     icUa:ic('SQ-S500UA'),icX:ic('SQ-XAS-30U'),note:mt.every(o=>/AIが読んだもの/.test(o.note)&&/SARDアンカー/.test(o.note))};
 });
 ok(r.n===5,'SARDの仕様が5件（平場3＋立上り2）（'+r.n+'）');
 ok(r.first==='MKT1067'&&r.last==='MKT1071'&&r.uniq,'番号はMKT1067〜1071で重複なし');
 const I='フジシールⅡ号A:0.6,SQボードU:—,';
 ok(r.ua===I+'SARDアンカー・固定ディスク:—,フジシールⅡ号A:1.2,タフネス NEWガードA:—,フジシールⅡ号A:1.0,タフネス NEWフォルテA HB:—,フジトップクールG:0.6','SQ-S500UA の工程がカタログp.10と同じ');
 ok(r.uan===I+'SARDアンカー・固定ディスク:—,ハイネスシートNC:—,フジシールⅡ号A:1.2,タフネス NEWフォルテA HB:—,フジトップクールG:0.6','SQ-S500UAN の工程がカタログp.11と同じ（1層目は自着のハイネスシートNC）');
 ok(r.uar===I+'ボードテック:—,フジシールⅡ号A:1.2,タフネス NEWガードA:—,フジシールⅡ号A:1.0,タフネス NEWフォルテA HB:—,フジトップクールG:0.6','タフネスの立上り（UA・UAN共通）');
 ok(r.xas==='SKボンド:0.6,SQボードU:—,SARDアンカー・固定ディスク:—,クロスアーマーフェイス:—,クロスアーマーヘッド:—,フジトップクールG:0.6','SQ-XAS-30U の工程がカタログp.12と同じ');
 ok(r.xasr==='SKボンド:0.6,SQボードU:—,ボードテック:—,クロスアーマーフェイス:—,クロスアーマーヘッド V:—,フジトップクールG:0.6','クロスアーマーの立上りはヘッドV');
 ok(/kou_netsu/.test(r.icUa)&&/kou_torch/.test(r.icX),'絵：タフネスは熱工法、クロスアーマーはトーチ');
 ok(r.note,'備考の印と、アンカーの説明');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
