/* §2094 昭石化工「建築防水工事 適用仕様表」：国交省の記号との対応が、昭石の8仕様の備考に入っているか
   使い方：node _check/sktekiyo.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const sk=SPECS.filter(o=>o.mk==='昭石化工');
   const n=c=>((sk.find(o=>o.code===c)||{}).note||'');
   const want={FS60:'A-1',FS40:'A-2',FST60:'AI-1',FST40:'AI-2',SS50:'D-1',SS40:'D-2',SFT50:'DI-1',SFT40:'DI-2'};
   const bad=Object.keys(want).filter(c=>!(n(c).indexOf('公共建築 '+want[c])>=0&&/メーカー同等仕様/.test(n(c))&&/AIが読んだもの。使う前にカタログで確かめてください】$/.test(n(c))));
   const extra=sk.filter(o=>!want[o.code]&&/国交省の仕様との対応/.test(o.note)).map(o=>o.code);
   const nat=SPECS.filter(o=>o.mk==='昭石化工'&&/^(A|AI|B|BI|C|D|DI|E|X)-\d$|^AS/.test(o.code)).length;
   return {bad,extra,nat,total:sk.length};
 });
 ok(r.bad.length===0,'8仕様の備考に国交省の記号とページ・「メーカー同等仕様」が入り、札が最後に残る '+r.bad.join(','));
 ok(r.extra.length===0,'ほかの仕様には書いていない '+r.extra.join(','));
 ok(r.nat===0&&r.total===36,'国交省と同じ記号の仕様は足していない（昭石は36件のまま：'+r.total+'）');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
