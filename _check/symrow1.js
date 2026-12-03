/* 仕様登録（スマホ表示・たて）：一覧の1行で工法名・札・番号が途中で切れないか（§1698）
   ①工法名の幅 140px 以上 ②札（新築・改修／◯工程）の切れなし ③番号（X-1H・X-2H 等）の切れ・語の途中の折り返しなし ④見出しの「◯件」が1行
   使い方: node _check/symrow1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'shiyo_toroku.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/index.html?x=1'); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('nn_view_mode','mobile');});
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
 const pk=await p.$('button.nnPk.c-blue'); if(pk){await pk.click(); await p.waitForTimeout(1000);}
 const r=await p.evaluate(()=>{ const R=[...document.querySelectorAll('.mrow')], cut=e=>e&&e.scrollWidth>e.clientWidth+1;
  const lines=e=>{const rg=document.createRange(); rg.selectNodeContents(e); return new Set([...rg.getClientRects()].map(x=>Math.round(x.top))).size;};
  return {n:R.length, nmw:Math.min(...R.map(e=>e.querySelector('.nm').clientWidth)),
   tag:R.filter(e=>[...e.querySelectorAll('.right .rc, .right .tag')].some(cut)).map(e=>e.querySelector('.code').textContent),
   code:R.filter(e=>{const cd=e.querySelector('.code'); return cut(cd)||[...cd.querySelectorAll('small')].some(cut)||[...cd.querySelectorAll('.cw')].some(x=>lines(x)>1)||(!cd.querySelector('.cw')&&cd.querySelector('small')===null&&lines(cd)>1);}).map(e=>e.querySelector('.code').textContent),
   gh:[...document.querySelectorAll('.ghead small')].filter(e=>lines(e)>1).length};});
 ok(r.n>=40, dev+' 行の数 '+r.n);
 ok(r.nmw>=140, dev+' ①工法名の幅 最小'+r.nmw+'px');
 ok(r.tag.length===0, dev+' ②札の切れ '+(r.tag.slice(0,5).join('/')||'なし'));
 ok(r.code.length===0, dev+' ③番号の切れ・途中の折り返し '+(r.code.slice(0,5).join('/')||'なし'));
 ok(r.gh===0, dev+' ④見出しの件数が割れている '+r.gh+'か所');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
