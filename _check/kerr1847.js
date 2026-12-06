/* §1847 現場記録帳：開いたときにJSのエラーが出ない（一覧の最初の描画が nnKizonFix の用意より先に走って毎回1件出ていた）
   使い方：node _check/kerr1847.js [ファイル名] （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const ph of [true,false]){ const c=await b.newContext(ph?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1600,height:900}}); const p=await c.newPage(); const E=[]; p.on('pageerror',e=>E.push(String(e.message).slice(0,120)));
  for(const v of ['list','menu','dash']){ await p.goto('http://localhost:8899/'+F+'?view='+v); await p.waitForFunction(()=>typeof openModal==='function'&&typeof window.nnKizonFix==='function',null,{timeout:20000}); await p.waitForTimeout(600); }
  await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
  const kz=await p.evaluate(()=>{ const e=[...document.querySelectorAll('#list .pcard [data-f="kizon"]')]; return {n:e.length, emp:e.filter(x=>x.textContent.replace(/既存|▾|\s/g,'')==='').length}; });
  ok((ph?'スマホ':'PC')+'：現場記録帳を開いてもJSのエラーが出ない（一覧・メニュー・ダッシュボード）', E.length===0, E);
  ok((ph?'スマホ':'PC')+'：一覧の「既存」の欄に名前が出ている（空の欄なし）', kz.emp===0, kz);
  await c.close(); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
