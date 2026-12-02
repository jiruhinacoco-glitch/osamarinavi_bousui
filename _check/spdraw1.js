/* スマホの作図画面を「描く人の目線」で（§1642・本人「スマホで平面図・矩計図を描こうとするといろんな操作画面が出て使いにくい」「もっとユーザー目線で使いやすさを追求して」）
   node _check/spdraw1.js [zumen_sekisan.html の代わり]
   スマホ（390×844）で：
   ①平面図「描く」：絵のボタンに名前が付き（5つ以上）、高さ38px以上
   ②平面図：表示の切替（下地/既存防水/施工後）と「現場写真・劣化」は、描くときは出ず、「表示」「設置」を選ぶと出る
   ③説明の吹き出しは6秒で消える
   ④下のメニューは2秒で隠れる
   ⑤矩計図：ボタンは2段まで・PDF/段めくりに名前・「その他」で寸法や納まりが出る
   ⑥パソコンは今までどおり（名前を足さない・その他のボタンなし） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
const vis=sel=>{ const e=document.querySelector(sel); if(!e) return false; const q=e.getBoundingClientRect(); return q.width>2&&q.height>2&&getComputedStyle(e).display!=='none'; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const open=async label=>{ await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2200);
   await p.evaluate(l=>{ const L=[...document.querySelectorAll('button,[onclick],a,[role=button]')]; const e=L.find(x=>(x.innerText||'').replace(/\s+/g,' ').trim().startsWith(l)); e&&e.click(); },label); await p.waitForTimeout(800);
   const go=p.locator('.zmGoB:visible').filter({hasText:'はじめる'}); if(await go.count()){ await go.first().click(); await p.waitForTimeout(1500); } };
 await open('平面図作成');
 await p.evaluate(()=>nnTbCat('kaku')); await p.waitForTimeout(300);
 const r1=await p.evaluate(()=>{ const L=[...document.querySelectorAll('#toolbar .tbtn')].filter(e=>{ const q=e.getBoundingClientRect(); return q.width>2&&q.top>90; });
   const lab=L.filter(e=>{ const t=e.querySelector('.nnSLt'); return t&&getComputedStyle(t).display!=='none'&&t.textContent; });
   return {n:lab.length, minH:Math.min(...lab.map(e=>Math.round(e.getBoundingClientRect().height))), names:lab.map(e=>e.querySelector('.nnSLt').textContent)}; });
 ok('①平面図：絵のボタンに名前（5つ以上）・高さ38px以上', r1.n>=5&&r1.minH>=38, r1);
 const r2=await p.evaluate(vis=>{ const v=new Function('sel','return ('+vis+')(sel)'); const a={stage:v('#nnStageBar'), cond:v('#nnCondBar')};
   nnTbCat('hyouji'); a.stageH=v('#nnStageBar'); nnTbCat('secchi'); a.condS=v('#nnCondBar'); nnTbCat('kaku'); return a; }, vis.toString());
 ok('②描くときは表示の切替・現場写真/劣化を出さず、「表示」「設置」で出る', !r2.stage&&!r2.cond&&r2.stageH&&r2.condS, r2);
 await p.waitForTimeout(6200);
 const r3=await p.evaluate(()=>{ const h=document.getElementById('hint'); const n=document.getElementById('nav'); return {hint:h?getComputedStyle(h).opacity:null, navTop:Math.round(n.getBoundingClientRect().top), vh:document.documentElement.clientHeight}; });
 ok('③説明の吹き出しは6秒で消える', r3.hint==='0', r3);
 ok('④下のメニューは隠れている', r3.navTop>=r3.vh-2, r3);
 await open('矩計図作成');
 const r5=await p.evaluate(()=>{ const bar=document.getElementById('secBar'); const L=[...bar.querySelectorAll('button,select,input')].filter(e=>{ const q=e.getBoundingClientRect(); return q.width>2&&q.height>2&&getComputedStyle(e).display!=='none'; });
   const tops=[]; L.forEach(e=>{ const t=Math.round(e.getBoundingClientRect().top); if(!tops.some(x=>Math.abs(x-t)<12)) tops.push(t); });
   const nm=id=>{ const e=document.getElementById(id); const t=e&&e.querySelector('.nnSLt'); return t&&getComputedStyle(t).display!=='none'?t.textContent:''; };
   const more=!!document.getElementById('nnSecMore'); const optBefore=getComputedStyle(document.getElementById('sd_opt')).display;
   if(more) document.getElementById('nnSecMore').click();
   return {rows:tops.length, pdf:nm('sec_pdf'), iso:nm('sec_iso'), more, optBefore, optAfter:getComputedStyle(document.getElementById('sd_opt')).display, dimAfter:getComputedStyle(document.getElementById('sd_dim')).display}; });
 ok('⑤矩計図：ボタンは2段まで・PDF/段めくりに名前', r5.rows<=2&&r5.pdf==='PDF'&&r5.iso==='段めくり', r5);
 ok('⑤「その他」を押すと寸法・納まりが出る（押す前は隠れている）', r5.more&&r5.optBefore==='none'&&r5.optAfter!=='none'&&r5.dimAfter!=='none', r5);
 ok('JSエラーなし（スマホ）', !errs.length, errs.slice(0,3));
 await ctx.close();
 const c2=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'}); const q=await c2.newPage(); q.on('dialog',d=>d.accept());
 await q.goto('http://localhost:8899/'+ZF); await q.waitForTimeout(2200); await q.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove(); }); await q.waitForTimeout(400);
 const r6=await q.evaluate(()=>({sl:[...document.querySelectorAll('.nnSLt')].filter(e=>e.getBoundingClientRect().width>0).length, more:!!document.getElementById('nnSecMore')&&document.getElementById('nnSecMore').getBoundingClientRect().width>0}));
 ok('⑥パソコンは今までどおり（名前を足さない・その他なし）', r6.sl===0&&!r6.more, r6);
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
