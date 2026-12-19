/* §2100 昭石化工「サルコート」（ウレタン塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/sksal.js [shiyo_toroku.html]（http://localhost:8899 が要る）
   検算：使用量の合計は、平均塗膜厚(mm)×硬化物密度1.3 と同じになるはず（カタログp.5）を自分で計算して突き合わせる */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/サルコート（/.test(o.src));
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const sum={}; mt.forEach(o=>{ sum[o.code]=o.steps.filter(x=>/^サルコート[SN]$/.test(x.p)).reduce((a,x)=>a+Number(x.pu),0); });
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.p+':'+x.pu).join(','):''; };
   return {n:mt.length,first:(mt[0]||{}).id,last:(mt[mt.length-1]||{}).id,uniq:new Set(allIds).size===allIds.length,sum,
     rb30:g('ST-30-A（RB）'),sg20:g('SG-20-A'),n20:g('N-20-A'),
     icon:mt.every(o=>/kou_ure_(tsuki|micchaku)/.test(specIconOf(o))),tsu:mt.filter(o=>/kou_ure_tsuki/.test(specIconOf(o))).length,
     note:mt.every(o=>/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===10,'サルコートの仕様が10件（平場7＋立上り3）（'+r.n+'）');
 ok(r.first==='MKT1047'&&r.last==='MKT1056'&&r.uniq,'番号はMKT1047〜1056で重複なし');
 const T={'ST-30-A（PB）':3,'ST-30-A（RB）':3,'ST-20-A（PB）':2,'ST-20-A（RB）':2,'SG-30-A':3,'SG-20-A':2,'S-20-A':2,'NV-30-A':3,'NV-20-A':2,'N-20-A':2};
 const bad=Object.keys(T).filter(c=>Math.abs((r.sum[c]||0)-T[c]*1.3)>0.001);
 ok(bad.length===0,'防水材の合計＝膜厚×1.3（3mm→3.9・2mm→2.6）'+(bad.length?' ずれ：'+bad.join('、'):''));
 ok(r.rb30==='UP602:0.2,フジRBシート:—,サルコートS:2.0,サルコートS:1.9,フジトップカラー:0.2','ST-30-A（RB）の工程がカタログp.2と同じ');
 ok(r.sg20==='UP102:0.2,サルコートS:0.3,フジクロス:—,サルコートS:2.3,フジトップカラー:0.2','SG-20-A の工程がカタログp.2と同じ');
 ok(r.n20==='UP102:0.2,サルコートN:1.1,サルコートN:1.5,フジトップカラー:0.2','N-20-A（立上り）の工程がカタログp.2と同じ');
 ok(r.icon&&r.tsu===4,'絵はウレタン（通気緩衝4件・密着6件）（通気緩衝 '+r.tsu+'）');
 ok(r.note,'備考の印');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
