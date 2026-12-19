/* §2095 昭石化工「アルミラーシート」（防湿シート）のメーカー仕様が入っているか
   使い方：node _check/skalm.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/アルミラーシート/.test(o.src));
   const s=mt[0]||{steps:[],note:''};
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   return {n:mt.length,id:s.id,uniqId:new Set(allIds).size===allIds.length,
     st:s.steps.map(x=>x.no+':'+x.w+':'+x.p+':'+x.pu).join(','),
     icon:mt.length?/kou_nenchaku/.test(specIconOf(s)):false,
     note:/100mm以上/.test(s.note)&&/0\.7mm/.test(s.note)&&/エバーゾールSE/.test(s.note)&&/AIが読んだもの/.test(s.note),
     flc:SPECS.some(o=>o.mk==='昭石化工'&&/FLコート/.test(o.src))};
 });
 ok(r.n===1,'アルミラーシートの仕様が1件（'+r.n+'）');
 ok(r.id==='MKT1013'&&r.uniqId,'番号はMKT1013で重複なし（'+r.id+'）');
 ok(r.st==='1:プライマー塗り:ファインボンド:—,2:ルーフィング・シート張り（防湿層）:アルミラーシート:—','工程がカタログp.4（プライマー→シート）と同じ');
 ok(r.icon&&r.note,'常温粘着の絵／重ね幅・厚さ・選べるプライマーの備考がそろう');
 ok(!r.flc,'ダムの保護層（FLコート）は仕様に入れていない');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
