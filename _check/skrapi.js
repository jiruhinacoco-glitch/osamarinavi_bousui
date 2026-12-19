/* §2099 昭石化工「ラピネス防水標準仕様書」（トーチ工法）のメーカー仕様が入っているか
   使い方：node _check/skrapi.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/ラピネス防水標準仕様書/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:(mt[0]||{}).id,last:(mt[mt.length-1]||{}).id,uniq:new Set(allIds).size===allIds.length,
     ts30:g('TS30R'),tiss:g('TISS20R'),tkf:g('TKF20R'),tsk20:g('TSK20R'),r1:g('TF30R 立上り'),r2:g('TF20R 立上り'),
     torch:mt.every(o=>/kou_torch/.test(specIconOf(o))),
     mc30:SPECS.filter(o=>o.mk==='昭石化工'&&o.code==='MC-30').length,
     pg:/p\.22/.test((mt.find(o=>o.code==='TSK30R')||{}).note||''),
     note:mt.every(o=>/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===18,'ラピネスの仕様が18件（平場16＋立上り2）（'+r.n+'）');
 ok(r.first==='MKT1029'&&r.last==='MKT1046'&&r.uniq,'番号はMKT1029〜1046で重複なし');
 ok(r.ts30==='エバーゾール100P:0.2,ラピネスシートPW250:—,ラピネスシートGR400:—,フジカラートップ遮熱:0.6〜0.8','TS30R の工程がカタログp.4と同じ');
 ok(r.tiss==='エバーゾール100P:0.2,アンダーガード:—,RAボードU:—,ハイネスシートSW-T:—,ラピネスシートGR400:—,フジカラートップ遮熱:0.6〜0.8','TISS20R の工程がカタログp.10と同じ');
 ok(r.tkf==='エバーゾール100P:0.2,ラピネスシートSP350:—,SKボンド:1.5,彩色カバータイト:—','TKF20R（成型板仕上げ）のSKボンドが1.5');
 ok(r.tsk20==='ラピネスシートGR400M（機械的固定）:—,フジカラートップ遮熱:0.6〜0.8','TSK20R（機械的固定・単層）');
 ok(r.r1==='エバーゾール100P:0.2,ラピネスシートPW250:—,ラピネスシートSP350:—'&&r.r2==='エバーゾール100P:0.2,ラピネスシートSP350:—','保護の立上り2件');
 ok(r.torch&&r.note&&r.pg,'トーチの絵／備考の印／風圧力のページ');
 ok(r.mc30===1,'同じMC-30を二重に入れていない（'+r.mc30+'）');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
