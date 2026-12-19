/* §2101 昭石化工「サルコート・エコ」（環境対応型ウレタン塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/sksale.js [shiyo_toroku.html]（http://localhost:8899 が要る）
   検算：使用量の合計は、平均塗膜厚(mm)×硬化物密度1.3 と同じになるはず（カタログp.5）を自分で計算して突き合わせる */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/サルコート・エコ/.test(o.src));
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const sum={}; mt.forEach(o=>{ sum[o.code]=o.steps.filter(x=>/^サルコートEC-[SN]$/.test(x.p)).reduce((a,x)=>a+Number(x.pu),0); });
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   return {n:mt.length,first:(mt[0]||{}).id,last:(mt[mt.length-1]||{}).id,uniq:new Set(allIds).size===allIds.length,sum,
     rb30:g('SET-30-E（RB）'),sg20:g('SEG-20-E'),n20:g('NE-20-E'),
     icon:mt.every(o=>/kou_ure_(tsuki|micchaku)/.test(specIconOf(o))),tsu:mt.filter(o=>/kou_ure_tsuki/.test(specIconOf(o))).length,
     note:mt.every(o=>/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===10,'サルコート・エコの仕様が10件（平場7＋立上り3）（'+r.n+'）');
 ok(r.first==='MKT1057'&&r.last==='MKT1066'&&r.uniq,'番号はMKT1057〜1066で重複なし');
 const T={'SET-30-E（PB）':3,'SET-30-E（RB）':3,'SET-20-E（PB）':2,'SET-20-E（RB）':2,'SEG-30-E':3,'SEG-20-E':2,'SE-20-E':2,'NEV-30-E':3,'NEV-20-E':2,'NE-20-E':2};
 const bad=Object.keys(T).filter(c=>Math.abs((r.sum[c]||0)-T[c]*1.3)>0.001);
 ok(bad.length===0,'防水材の合計＝膜厚×1.3（3mm→3.9・2mm→2.6）'+(bad.length?' ずれ：'+bad.join('、'):''));
 ok(r.rb30==='No.30-III:0.2,フジRBシート:—,サルコートEC-S:2.0,サルコートEC-S:1.9,フジトップカラーECO:0.2','SET-30-E（RB）の工程がカタログp.4と同じ');
 ok(r.sg20==='No.30-III:0.2,サルコートEC-S:0.3,フジクロス:—,サルコートEC-S:2.3,フジトップカラーECO:0.2','SEG-20-E の工程がカタログp.4と同じ');
 ok(r.n20==='No.30-III:0.2,サルコートEC-N:1.1,サルコートEC-N:1.5,フジトップカラーECO:0.2','NE-20-E（立上り）の工程がカタログp.4と同じ');
 ok(r.icon&&r.tsu===4,'絵はウレタン（通気緩衝4件・密着6件）（通気緩衝 '+r.tsu+'）');
 ok(r.note,'備考の印');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
