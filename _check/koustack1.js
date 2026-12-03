/* 国交省仕様（スマホ表示・SE）：一覧の「工法」の名前（トーチ工法・常温粘着工法 など）が2〜3字ずつ縦に並ばないか（§1704）
   1行あたり3.5字以下で2行以上に折れている名前が無いこと／1段目（記号・工法・表）の高さ 72px 以下（直す前は99px）
   使い方: node _check/koustack1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kokkosho.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({...devices['iPhone SE'],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
 const r=await p.evaluate(()=>{const S=[...document.querySelectorAll('.sp-tbl .c-met .kou-wrap > span')].filter(e=>e.offsetWidth);
  const ln=e=>{const rg=document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top))).size;};
  return {n:S.length, bad:[...new Set(S.filter(e=>ln(e)>1&&e.textContent.length/ln(e)<=3.5).map(e=>e.textContent+'('+ln(e)+'行)'))],
   h:Math.max(...S.map(e=>e.closest('td').offsetHeight))};});
 ok(r.n>=20, '工法の名前 '+r.n+'件');
 ok(r.bad.length===0, '縦に並んだ名前 '+(r.bad.join('/')||'なし'));
 ok(r.h<=72, '1段目の高さ 最大'+r.h+'px');
 await c.close(); await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
