/* §1602 記録帳の検索欄（#q）：①住所の無い物件が混じっていても絞り込める（前は止まって全件のまま）
   ②現場番号（J051・0051・全角ｊ０５１）で見つかる ③記号（( [ \ * など）で止まらない。直す前の版は ①② で★NG。
   使い方: node _check/ksearch.js [ファイル名] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html'; const R=[]; const ok=(n,c,ex)=>R.push((c?'○':'★NG')+' '+n+(ex!==undefined?'  '+JSON.stringify(ex):''));
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const ctx=await b.newContext({viewport:{width:1400,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{ if(!sessionStorage.getItem('__f')){ localStorage.setItem('nn_kirokucho_props_v1',JSON.stringify({add:[JSON.stringify({id:999,name:'住所なしの物件',code:'J999'})],seq:1000})); sessionStorage.setItem('__f','1'); } }catch(_){} });
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,120)));
 await p.goto('http://127.0.0.1:8899/'+F); await p.waitForTimeout(2200); await p.evaluate(()=>showView('list')); await p.waitForTimeout(500);
 const cnt=async w=>{ await p.fill('#q',w); await p.waitForTimeout(450); return p.evaluate(()=>document.querySelectorAll('#list .pcard').length); };
 /* 期待値は物件のデータから自分で数える（名前か住所に「八軒」） */
 const exp=await p.evaluate(()=>props.filter(x=>String(x.name||'').includes('八軒')||String(x.addr||'').includes('八軒')).length);
 const n1=await cnt('八軒'); ok('①住所の無い物件が混じっていても「八軒」で絞り込める（'+exp+'件）', n1===exp&&exp>0, n1);
 for(const w of ['J051','0051','ｊ０５１']){ const n=await cnt(w); const hit=await p.evaluate(()=>[...document.querySelectorAll('#list .pcard')].map(c=>props.find(x=>x.id===+c.dataset.pid)).filter(Boolean).map(x=>x.code)); ok('②番号「'+w+'」で J051 が見つかる', n===1&&hit[0]==='J051', hit.slice(0,3)); }
 let stop=0; for(const w of ['(','[','\\','*','a|b','$^']){ const n0=errs.length; await cnt(w); if(errs.length>n0) stop++; } ok('③記号を打っても止まらない', stop===0, stop);
 const n9=await cnt(''); ok('空にすると全件', n9>=100, n9);
 ok('JSエラーなし', errs.length===0, errs.slice(0,2));
 await b.close(); console.log(R.join('\n')); process.exit(R.some(x=>x.startsWith('★NG'))?1:0); })();
