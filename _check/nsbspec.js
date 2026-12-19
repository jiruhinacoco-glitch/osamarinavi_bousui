/* §2078 日新工業 NS防水工法（クロロプレン系の塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/nsbspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/NS防水工法/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     c102:g('NS-102'),c104:g('NS-104'),c105:g('NS-105'),c101:g('NS-101'),
     ap106:(mt.find(o=>o.code==='NS-106')||{}).ap,
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note)&&/室内防水には使わない/.test(o.note))};
 });
 ok(r.n===5,'NS防水工法の仕様が5件（'+r.n+'）');
 ok(r.first==='MKT887'&&r.last==='MKT891'&&r.uniqId,'番号はMKT887〜891で重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.c102==='NSパールP:0.15,NSパールBB:0.4,NSVシート#8060（全面張り）:—,NSパールBR:0.4,NSパールBB:0.4,NSパールBR:0.4,NSパールF:0.8','NS-102の工程がカタログp.4と同じ');
 ok(r.c104==='NSパールP:0.15,NSVテープII100（目地処理）:—,NSパールBR（目地処理用・0.2kg/m）:—,NSパールBB:0.4,NSパールBR:0.4,NSパールBB:0.4,NSパールBR:0.4,NSパールF:0.8','NS-104の工程（目地の0.2kg/mは面積の量に入れない）');
 ok(r.c105==='NSパールP:0.15,NSパールBB:0.4,NSパールBR:0.4,NSパールF（硅砂入り・F：硅砂7号＝1：1）:1.6','NS-105（ベランダ・硅砂入り1.6）がカタログp.5と同じ');
 ok(r.c101==='NSパールBR:0.4,NSパールBB:0.4,NSパールBR:0.4,NSパールF:0.8','NS-101（鉄板下地・プライマーなし）');
 ok(r.ap106==='改修のみ','瓦棒屋根改修NS-106は「改修のみ」');
 ok(r.all,'種別・出典のページ・「AIが読んだもの」・室内に使わない注意がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
