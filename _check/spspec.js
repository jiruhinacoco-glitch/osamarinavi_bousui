/* §2077 日新工業 セピロンスプレー（超速硬化ウレタン吹付け）のメーカー仕様が入っているか
   使い方：node _check/spspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='日新工業'&&/セピロンスプレー/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const sp=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>x.p==='セピロンSP-H').reduce((t,x)=>t+(+x.pu),0)*10)/10:0; };
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,uniq:new Set(mt.map(o=>o.code)).size,
     d33:g('SPD-33'),s30:g('SPS-30'),p50:g('SPP-50'),c15:g('SPC-15'),
     sp:[sp('SPF-30'),sp('SPK-15'),sp('SPS-20S'),sp('SPP-50'),sp('SPG-30')],
     ic:mt.every(o=>/ure_fukitsuke/.test(o.icon||'')),
     all:mt.every(o=>o.cat==='塗膜防水'&&/p\.\d+$/.test(o.src)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===20,'セピロンスプレーの仕様が20件（'+r.n+'）');
 ok(r.first==='MKT867'&&r.last==='MKT886'&&r.uniqId&&r.uniq===20,'番号はMKT867〜886で重複なし（'+r.first+'〜'+r.last+'）');
 ok(r.d33==='USボンド:0.3,USシートA:—,リファージュコートプラスV:1.0,セピロンSP-H:2.3,USトップコートQ:0.2','SPD-33の工程がカタログp.3と同じ');
 ok(r.s30==='USプライマーC10:0.2〜0.4,セピロンSP-H:3.0,USプライマーM6:0.15,HCトップ20:0.5,HCトップ20:0.5,HCトップ20:0.4','SPS-30の工程がカタログp.4と同じ');
 ok(r.p50==='USプライマーC2:0.2〜0.4,USプライマーC10:0.2〜0.4,セピロンSP-H:3.0,セラミック骨材3号:0.5,セピロンSP-H:1.0,セラミック骨材3号:0.5,セピロンSP-H:1.0,USトップコートQ:0.2','SPP-50（スロープ）の工程がカタログp.5と同じ');
 ok(r.c15==='USプライマーEPO:0.3〜0.5,セピロンSP-H:1.5,USトップクール:0.2','SPC-15（金属下地）の工程がカタログp.4と同じ');
 // 吹く量の合計（防滑の上吹きも足す）。読み違いを見張る
 ok(r.sp.join('/')==='3/1.5/3/5/3','セピロンSP-Hの量の合計（'+r.sp.join('／')+'）');
 ok(r.ic,'絵記号はすべて吹付け');
 ok(r.all,'種別（塗膜防水）・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
