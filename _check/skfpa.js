/* §2097 昭石化工「フジペースト」（ポリマーセメント系塗膜防水）のメーカー仕様が入っているか
   使い方：node _check/skfpa.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/フジペースト/.test(o.src));
   const allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   /* 検算：カタログの「1㎡あたり使用量」とフジペーストの層の合計を、自分で足して比べる */
   const sum=c=>{ const s=mt.find(o=>o.code===c); return s?Math.round(s.steps.filter(x=>/^フジペースト/.test(x.p)).reduce((a,x)=>a+Number(x.pu),0)*10)/10:-1; };
   const cl=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.filter(x=>x.p==='ペーストクロス').length:-1; };
   return {n:mt.length,ids:mt.map(o=>o.id+':'+o.code).join(','),uniq:new Set(allIds).size===allIds.length,
     s1:sum('FPA-1'),s2:sum('FPA-2'),s3:sum('FPA-3'),st:sum('FPA-T'),c1:cl('FPA-1'),c2:cl('FPA-2'),c3:cl('FPA-3'),
     note:mt.filter(o=>o.code!=='FPA-T').every(o=>/フジカラートップS/.test(o.note)&&new RegExp(o.code+'C').test(o.note)&&/AIが読んだもの/.test(o.note))};
 });
 ok(r.n===4,'フジペーストの仕様が4件（'+r.n+'）');
 ok(r.ids==='MKT1014:FPA-1,MKT1015:FPA-2,MKT1016:FPA-3,MKT1017:FPA-T'&&r.uniq,'番号はMKT1014〜1017で重複なし（'+r.ids+'）');
 ok(r.s1===1.7&&r.s2===2.3&&r.s3===3.2&&r.st===1.0,'層の合計がカタログの1㎡あたり使用量と同じ（1.7・2.3・3.2・1.0）：'+[r.s1,r.s2,r.s3,r.st]);
 ok(r.c1===0&&r.c2===1&&r.c3===1,'補強布（ペーストクロス）はFPA-2・FPA-3だけ');
 ok(r.note,'露出の記号（◯C）と保護塗料の選択肢が備考にある');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
