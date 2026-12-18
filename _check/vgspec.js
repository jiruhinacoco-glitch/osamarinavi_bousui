/* §2068 ビュージスタ（田島・防滑性ビニル床シート）のメーカー仕様16件が仕様登録に入っているか。
   答えは田島の防水サイト（防水仕様検索）の工程表を手で写したもの（検査したい当のデータからは作らない）。
   使い方：node _check/vgspec.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html'; let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
const WANT={   /* 番号：[製品名(使用量)…]（サイトの工程表のとおり。「又は」は1つ目） */
 'VP-1':['セメントVG(0.30〜0.36)','ビュージスタ(—)','VGシールMS(—)','ビュージスタ溶接棒(—)'],
 'VP-6':['OTプライマーA(0.2)','オルタックシートGS(—)','OTシール(—)','オルタックエース(2.0)','オルタックエース(1.5)','OTコートシリコーン(0.2)','セメントVG(0.30〜0.36)','ビュージスタ(—)','VGシールMS(—)','ビュージスタ溶接棒(—)'],
 'VP-5 立上り':['リグレーエポ(1.8)','OTプライマーA(0.2)','立上り用オルタックエース(0.3)','メッシュUB(—)','立上り用オルタックエース(1.7)','立上り用オルタックエース(1)','OTコートシリコーン(0.2)'],
 'VP-2X 立上り':['OTプライマーA(0.2)','GO-JIN HS(1.5)','OTコートシリコーン(0.2)'],
 'VPS-2':['セメントVG(0.3〜0.36)','ビュージスタステップ(—)','VGシールMS(—)','ビュージスタ溶接棒(—)'],
};
(async()=>{ const b=await chromium.launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f); await p.waitForTimeout(1500);
 const r=await p.evaluate(()=>{ const v=SPECS.filter(s=>/^ビュージスタ（田島/.test(s.sub));
   const ids=SPECS.filter(s=>s.mk).map(s=>s.id); const cat=new Set(CATALOG.map(c=>c.n));
   return {n:v.length, mk:ids.length, uniq:new Set(ids).size, codes:v.map(s=>s.code),
     st:Object.fromEntries(v.map(s=>[s.code,s.steps.map(t=>t.p+'('+t.pu+')')])),
     miss:[...new Set(v.flatMap(s=>s.steps.map(t=>t.p)).filter(n=>!cat.has(n)))],
     old:SPECS.filter(s=>s.mk).slice(0,561).every((s,i)=>s.id==='MKT'+String(i+1).padStart(3,'0')) }; });
 ok(r.n===16,`ビュージスタの仕様が16件（平面8・立上り/ラップ部8）（${r.n}件）`);
 ok(r.old&&r.uniq===r.mk,`前からの561件の番号（MKT001〜561）が変わっていない・番号の重なりなし（${r.mk}件）`);
 for(const [k,w] of Object.entries(WANT)) ok(JSON.stringify(r.st[k]||null)===JSON.stringify(w),`${k} の工程と使用量がサイトのとおり（${(r.st[k]||['無し']).join('→')}）`);
 ok(r.codes.includes('VP-2X（シート・塗膜防水ラップ部）')&&r.codes.includes('VPS-2X（シート・塗膜防水ラップ部）'),'2X のラップ部が入っている');
 ok(r.miss.length<=4,`材料登録に無い製品名は4つ以内（${r.miss.join('・')||'なし'}）`);
 ok(!errs.length,'JSエラーなし '+errs.join(' / '));
 console.log(ng?`★NG 合計 ${ng}`:'○ すべて合格'); await b.close(); process.exit(ng?1:0); })();
