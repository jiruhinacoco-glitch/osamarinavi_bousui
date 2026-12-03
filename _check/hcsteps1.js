/* 発注（スマホ）：上の「① 現場選択 ▶ ② 数量入力 ▶ ③ 送信」の字が、黄色の ▶ に重なって欠けないか（§1703）
   各段の字の右端 ≦ 次の ▶ の左端、字の左端 ≧ 前の ▶ の右端
   使い方: node _check/hcsteps1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'hacchu.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 await p.locator('text=新規発注').first().click(); await p.waitForTimeout(1000);
 const r=await p.evaluate(()=>{const D=[...document.querySelectorAll('#content .steps>div')].filter(e=>e.offsetWidth);
  const arr=e=>{const r=e.getBoundingClientRect(), cs=getComputedStyle(e,'::before'); const L=r.left+parseFloat(cs.left); return [L, L+parseFloat(cs.width)];};
  return D.map((e,i)=>{const rg=document.createRange(); rg.selectNodeContents(e); const t=rg.getBoundingClientRect();
   const pl=i>0?arr(e)[1]:-1e9, nr=D[i+1]?arr(D[i+1])[0]:1e9;
   return {t:e.textContent.trim(), ok:t.left>=pl-0.5&&t.right<=nr+0.5, s:Math.round(t.left)+'-'+Math.round(t.right)+'（▶ '+(i>0?Math.round(pl):'')+' / '+(D[i+1]?Math.round(nr):'')+'）'};});});
 r.forEach(x=>ok(x.ok, dev+' 「'+x.t+'」 字 '+x.s));
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
