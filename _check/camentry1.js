/* カメラの入口メニュー（スマホ横向き）：▶ が題名に重ならないか・3枚目まで めくらずに見えるか（§1697）
   使い方: node _check/camentry1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'camera.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>{ const nav=document.querySelector('body > nav, #nav'); const nt=nav?nav.getBoundingClientRect().top:document.documentElement.clientHeight;
  return [...document.querySelectorAll('#nnEntry .nnEnCard')].map(k=>{ const t=k.querySelector('.nnEnT').getBoundingClientRect(), q=k.getBoundingClientRect(), a=getComputedStyle(k,'::after');
   const ar=q.right-parseFloat(a.right)-parseFloat(a.width); const sm=k.querySelector('small').getBoundingClientRect();
   return {t:k.querySelector('.nnEnT').textContent, over:Math.round(t.right-ar), bottom:Math.round(Math.max(q.bottom,sm.bottom)-nt)}; }); });
 r.forEach(x=>ok(x.over<=0, dev+' 「'+x.t+'」と ▶ の重なり '+Math.max(0,x.over)+'px'));
 if(/landscape/.test(dev)) ok(r.every(x=>x.bottom<=0), dev+' 3枚とも めくらずに見える（メニューの上端からのはみ出し '+Math.max(...r.map(x=>x.bottom))+'px）');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
