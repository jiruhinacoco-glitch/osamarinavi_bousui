/* §2090 昭石化工「アスファルト防水 標準仕様書」のメーカー仕様が入っているか
   使い方：node _check/skasp.js [shiyo_toroku.html]（http://localhost:8899 が要る） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'shiyo_toroku.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1280,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+f,{waitUntil:'load'}); await p.waitForTimeout(600);
 const r=await p.evaluate(()=>{
   const mt=SPECS.filter(o=>o.mk==='昭石化工'&&/アスファルト防水 標準仕様書/.test(o.src));
   const g=c=>{ const s=mt.find(o=>o.code===c); return s?s.steps.map(x=>x.no+':'+x.p+':'+x.pu).join(','):''; };
   const ids=mt.map(o=>o.id), allIds=SPECS.filter(o=>o.mk).map(o=>o.id);
   const mk=(typeof MAKERS!=='undefined')?MAKERS.find(m=>m.name==='昭石化工'):null;
   return {n:mt.length,first:ids[0],last:ids[ids.length-1],uniqId:new Set(allIds).size===allIds.length,
     uniq:new Set(mt.map(o=>o.code)).size, ready:!!(mk&&mk.ready),
     sft40s:g('SFT40S'),fs50r:g('FS50 立上り'),fft20:g('FFT20'),mc30:g('MC-30'),
     cat:mt.filter(o=>o.code!=='MC-30').every(o=>o.cat==='アスファルト防水')&&(mt.find(o=>o.code==='MC-30')||{}).cat==='塗膜防水',
     tail:mt.every(o=>/AIが読んだもの/.test(o.note)), src:mt.every(o=>/p\.[\d, ]+$/.test(o.src))};
 });
 ok(r.n===34,'アスファルト防水の仕様が34件（'+r.n+'）');
 ok(r.first==='MKT977'&&r.last==='MKT1010','番号はMKT977〜1010（'+r.first+'〜'+r.last+'）');
 ok(r.uniqId&&r.uniq===34,'番号・仕様記号の重複なし');
 ok(r.ready,'メーカーの「昭石化工」が準備中でなくなった');
 ok(r.sft40s==='1:エバーゾール100:0.2,2:フジクリーン:1.2,3:バリヤーシートシャット:—,4:フジクリーン:1.5,5:RAボードU:—,6:ハイネスシートSW-S:—,7:フジクリーン:1.2,8:砂付SGルーフ:—,9:フジカラートップ遮熱:0.6〜0.8','SFT40S平場の工程がカタログp.6と同じ');
 ok(r.fs50r==='1:エバーゾール100:0.2,2:フジクリーン:1.2,3:ミリアSUルーフ:—,4:フジクリーン:1.0,5:ミリアSUルーフ:—,6:フジクリーン:1.5','FS50立上りの工程がカタログp.7と同じ');
 ok(r.fft20==='1:エバーゾール100:0.2,2:フジクリーン:1.2,3:アスファルトルーフ:—,4:フジクリーン:1.0,5:フジエクセルルーフ:—,6:フジクリーン:1.0,7:フジエクセルルーフ:—,8:フジクリーン:1.5,9:RAボードS:—,10:絶縁クロス:—','FFT20平場の工程がカタログp.16と同じ');
 ok(r.mc30==='1:フジマウントコート:1.0,2:フジクロスK:—,3:フジマウントコート:1.0,4:フジマウントコート:1.0,5:UP102シーラー:0.4,6:フジカラートップS遮熱:1.0','MC-30の工程がカタログp.19と同じ');
 ok(r.cat&&r.tail&&r.src,'種別・出典のページ・「AIが読んだもの」の札がそろう');
 ok(errs.length===0,'画面のエラーなし '+errs.join(' / '));
 await b.close(); console.log('NG',ng);
})();
