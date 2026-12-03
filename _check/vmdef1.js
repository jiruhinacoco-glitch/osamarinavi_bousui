/* スマホで国交省仕様・現場記録帳を はじめから「スマホ表示」で開く（§1689）
   ①何も覚えていない端末 ②前に一覧を覚えていた端末 → どちらもスマホ表示
   ③切りかえ後に本人が一覧へ戻したら、次に開いても一覧のまま
   使い方: node _check/vmdef1.js [国交省ファイル] [記録帳ファイル]（直す前の版では ①② が★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FS=[process.argv[2]||'kokkosho.html',process.argv[3]||'kirokucho_demo.html']; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const F of FS){
 for(const [n,pre] of [['①何も覚えていない',null],['②前に一覧を覚えていた','ichiran']]){
  const c=await b.newContext({viewport:{width:375,height:667},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  const p=await c.newPage(); await p.goto('http://localhost:8899/index.html?x=1');
  await p.evaluate(pre=>{localStorage.clear(); if(pre)localStorage.setItem('nn_view_mode',pre);},pre);
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(800);
  const m=await p.evaluate(()=>[document.documentElement.getAttribute('data-nnvm'),document.documentElement.clientWidth]);
  ok(m[0]==='mobile'&&m[1]<500, F+' '+n+' → '+m[0]+' 幅'+m[1]);
  if(pre){ /* ③ 本人が一覧へ戻す */
   await p.evaluate(()=>localStorage.setItem('nn_view_mode','ichiran')); await p.reload(); await p.waitForTimeout(800);
   const m2=await p.evaluate(()=>document.documentElement.getAttribute('data-nnvm'));
   ok(m2==='ichiran', F+' ③一覧に戻したら一覧のまま → '+m2); }
  await c.close(); }}
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
