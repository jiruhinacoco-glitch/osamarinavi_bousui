/* §2079 日新工業 カーダム（駐車場床のウレタン防水）のメーカー仕様が入っているか
   使い方：node _check/cdspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/カーダム（/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ap=c=>(mt.find(o=>o.code===c)||{}).ap;
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     f3sa:g('CD-F3+SA'),f1sp:g('CD-F1+SP'),v:g('CD-V'),s2:g('CD-S2'),nS:(mt.find(o=>o.code==='CD-S')||{steps:[]}).steps.length,
     ap1:ap('CD-F1+SR'),ap2:ap('CD-F2+SR'),
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===12,'カーダムの仕様が12件（'+r.n+'）');
 ok(r.first==='MKT892'&&r.last==='MKT903'&&r.uniqId,'番号はMKT892〜903で重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.f3sa==='USプライマーC2:0.2〜0.4,USプライマーC10:0.2〜0.4,セピロンコートQ:2.0,USプライマーM6:0.15,カーダムコートS:2.0,カーダムコートS:0.2〜0.3,セラミック骨材5号:0.5〜0.6,カーダムコートS:0.4〜0.5,USトップコートQ:0.2〜0.3','CD-F3＋SA（ベースF3と砂撒き）がカタログp.4と同じ');
 ok(r.f1sp==='USプライマーC2:0.2〜0.4,USプライマーC10:0.2〜0.4,セピロンコートQ:1.0,USプライマーM6:0.15,カーダムコートS:1.5,カーダムコートT(G):0.6,USトップコートQ:0.2','CD-F1＋SP（吹付け）がカタログp.4と同じ');
 ok(r.v==='USプライマーC10:0.2〜0.4,セピロンコートQV:0.5,クロス:—,セピロンコートQV:1.1,セピロンコートQV:1.0,USトップコートQ:0.2','CD-V（立上り）がカタログp.4と同じ');
 ok(r.nS===10&&/セラミック骨材3号:1.0〜1.2,カーダムコートS:0.5〜0.6,セラミック骨材3号:1.0〜1.2,カーダムコートS:0.5〜0.6,USトップコートQ:0.3$/.test(r.s2),'スロープ：CD-Sは10工程、CD-S2は骨材2回で12工程');
 ok(r.ap1==='新築のみ'&&r.ap2==='新築・改修','CD-F1は改修に使えない（新築のみ）、CD-F2は新築・改修');
 ok(r.all,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
