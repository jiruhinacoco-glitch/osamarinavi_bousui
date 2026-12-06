/* §1843 スマホの新規物件登録：日の一覧は2列で全部見える・入力欄と確定の間・最終確認の札と区切り・飛ぶ札は紫の札のまま・
   新規防水は2行（空白の所で折る）で絵が大きい・入れた文字は黒でない・種類のボタンは小さく件数つき
   使い方：node _check/wz1843.js [ファイル名]   （直す前の写しでは★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 const T=async s=>{ await p.locator(s).first().tap(); await p.waitForTimeout(250); };
 const setIn=(s,v)=>p.evaluate(([s,v])=>{ const e=document.querySelector(s); e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); },[s,v]);
 await setIn('#nnWz [data-b="name"]','検査1843');
 const g=await p.evaluate(()=>{ const i=document.querySelector('#nnWz [data-b="name"]'), cs=getComputedStyle(i).color.match(/\d+/g).map(Number); const cd=document.querySelector('#nnWz .wzCard').getBoundingClientRect(), q=document.querySelector('#nnWz .wzQ, #nnWz .wzHd, #nnWz .wzMsg'); let up=0; [].forEach.call(document.querySelectorAll('#nnWz .wzWin *'),e=>{ const r=e.getBoundingClientRect(); if(r.height>0&&r.bottom<=cd.top+0.5&&r.bottom>up&&!e.contains(document.querySelector('#nnWz .wzCard'))) up=r.bottom; }); return {cs, gap:Math.round(cd.top-up)}; });
 ok('①入れた文字は黒ではなく青（自分で入れた所だと分かる）', g.cs[2]>=150&&g.cs[2]-g.cs[0]>=100, g.cs);
 ok('②入力欄は、上の説明の帯から14px以上はなれている', g.gap>=14, g.gap);
 await T('#nnWz [data-a="nx"]'); await T('#nnWz [data-c="st"]');
 /* 日の一覧 */
 await T('#nnWz select[data-d="d"]'); await p.waitForSelector('#nnSelPop.open .o');
 const dp=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), pr=P.getBoundingClientRect(), O=[...P.querySelectorAll('.o')].filter(o=>/日$/.test(o.textContent)); const vh=document.documentElement.clientHeight; const vis=O.filter(o=>{ const r=o.getBoundingClientRect(); return r.height>0&&r.top>=pr.top-0.5&&r.bottom<=pr.bottom+0.5&&r.top>=0&&r.bottom<=vh; }).length; const xs=[...new Set(O.map(o=>Math.round(o.getBoundingClientRect().left)))]; const o17=O.find(o=>o.textContent.trim()==='17日'), o1=O.find(o=>o.textContent.trim()==='1日'); return {n:O.length, vis, cols:xs.length, scroll:P.scrollHeight-P.clientHeight, right17:o17&&o1?o17.getBoundingClientRect().left>o1.getBoundingClientRect().right-1&&Math.abs(o17.getBoundingClientRect().top-o1.getBoundingClientRect().top)<2:false}; });
 ok('③日の一覧：2列（左1〜16日・右17日〜）で、31日ぶんが送らずに全部見える', dp.n===31&&dp.vis===31&&dp.cols===2&&dp.scroll<=1&&dp.right17, dp);
 await p.locator('#nnSelPop .o',{hasText:/^15日$/}).tap(); await p.waitForTimeout(300);
 /* 飛ぶ札 */
 await p.evaluate(()=>{ window.__fl=[]; const mo=new MutationObserver(()=>{ const f=document.querySelector('.nnWzFly'); if(f&&!window.__fl.length){ const t=f.querySelector('.wzTab'), cs=t?getComputedStyle(t):null; const hid=[...document.querySelectorAll('#nnWz .wzRow > span')].filter(s=>getComputedStyle(s).visibility==='hidden').length; window.__fl.push({tab:!!t, bg:cs?cs.backgroundImage+cs.backgroundColor:'', rad:cs?parseFloat(cs.borderTopLeftRadius):0, fbg:getComputedStyle(f).backgroundImage, hid}); } }); mo.observe(document.body,{childList:true,subtree:true}); });
 /* §1846 札が飛ぶのは「選んだとき」（前は「次へ」のとき） */ await p.locator('#nnWz [data-c="st"][data-v="見積済"]').tap(); await p.waitForFunction(()=>window.__fl.length>0,null,{timeout:4000}).catch(()=>{}); await p.waitForFunction(()=>!document.querySelector('.nnWzFly'),null,{timeout:4000}).catch(()=>{}); await p.waitForTimeout(200);
 const fl=await p.evaluate(()=>({f:window.__fl[0]||null, left:document.querySelectorAll('.nnWzFly').length, vis:[...document.querySelectorAll('#nnWz .wzRow > span')].every(s=>getComputedStyle(s).visibility!=='hidden')}));
 ok('④飛ぶ札：行と同じ角丸の札のまま飛ぶ（黄色い四角ではない）・飛んでいる間、行の中身はまだ出ていない・着いたら出る', !!fl.f&&fl.f.tab&&fl.f.rad>=3&&fl.f.fbg==='none'&&fl.f.hid===1&&fl.left===0&&fl.vis, fl);
 /* 屋根の画面へ */
 await p.evaluate(()=>{ const k=document.querySelector('#f_kouji select.rfk'); const o=[...k.options].find(x=>/改質アスファルトシート トーチ工法/.test(x.textContent)); k.value=o.value; k.dispatchEvent(new Event('change',{bubbles:true})); nnWz.go(5); }); await p.waitForTimeout(400);
 const rf=await p.evaluate(()=>{ const s=document.querySelector('#nnWz select[data-b="rfk"]'), w=s.closest('.wzSw'), f=s.closest('.wzF'); if(!w) return null; const sp=[...w.querySelectorAll('.wzSv span')], im=w.querySelector('img.wzSi'); const fr=f.getBoundingClientRect(); return {t:sp.map(x=>x.textContent), tops:sp.map(x=>Math.round(x.getBoundingClientRect().top)), in:sp.every(x=>{ const r=x.getBoundingClientRect(); return r.left>=fr.left-0.5&&r.right<=fr.right+0.5&&r.top>=fr.top-0.5&&r.bottom<=fr.bottom+0.5; })&&(!im||sp.every(x=>x.getBoundingClientRect().right<=im.getBoundingClientRect().left+0.5)), ih:im?Math.round(im.getBoundingClientRect().height):0, lab:(f.querySelector('label,b,i')||{}).scrollWidth<=(f.querySelector('label,b,i')||{}).clientWidth+1}; });
 ok('⑤新規防水：2行で全部見える（「改質アスファルトシート」／「トーチ工法(AS-T1)」と空白の所で折る）・絵は24px以上', !!rf&&rf.t.length===2&&rf.t[0]==='改質アスファルトシート'&&/^トーチ工法/.test(rf.t[1])&&rf.tops[1]>rf.tops[0]+8&&rf.in&&rf.ih>=24, rf);
 /* 種類のボタン */
 await T('#nnWz select[data-b="rfk"]'); await p.waitForSelector('#nnSelPop.open .o');
 const ch=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), B=[...P.querySelectorAll('.gx .gb')], gn=P.querySelector('.gx .gn'); const nO=P.querySelectorAll('.o[data-v]:not([data-v=""])').length||P.querySelectorAll('.o').length; const cn=B.map(b=>+((b.querySelector('i')||{}).textContent||NaN)); return {fs:Math.max.apply(0,B.map(b=>parseFloat(getComputedStyle(b).fontSize))), cn, sum:cn.reduce((a,b)=>a+b,0), gn:gn?gn.textContent:'', nO, gxh:Math.round(P.querySelector('.gx').getBoundingClientRect().height)}; });
 const tot=+(ch.gn.match(/\d+/)||[0])[0];
 ok('⑥種類のボタン：文字は10px以下・それぞれに件数・右に「全◯件」（件数の合計と合う）', ch.fs<=10&&ch.cn.length>=2&&ch.cn.every(n=>n>0)&&/^全\d+件$/.test(ch.gn)&&(tot===ch.sum||tot===ch.sum-ch.cn[0])&&(Math.abs(tot-ch.nO)<=1||tot===ch.nO-ch.cn[0]),   /* §1849 先頭の「最近使った工法」は同じ物をもう一度並べた分なので、全件数には数えない */ ch);
 await p.evaluate(()=>nnSelClose());
 /* 確認の画面 */
 for(let i=0;i<4&&!(await p.$('#nnWz [data-a="save"]'));i++){ await p.locator('#nnWz [data-a="nx"]').tap(); await p.waitForTimeout(800); }
 const fn=await p.evaluate(()=>{ const W=document.querySelector('#nnWz .wzWin'), a=W.querySelector('.wzAsk'), bd=W.querySelector('.wzBd')||W; if(!a) return null; const ar=a.getBoundingClientRect(); const kids=[...a.querySelectorAll('b,u')]; const R=[...W.querySelectorAll('.wzRow')], sp=R.find(r=>/防水仕様/.test(r.querySelector('i').textContent)); const ss=sp?[...sp.querySelectorAll(':scope > span > span')]:[]; return {ask:a.textContent, in:kids.every(k=>{ const r=k.getBoundingClientRect(); return r.left>=ar.left&&r.right<=ar.right+0.5; }), gh:[...W.querySelectorAll('.wzGh')].map(x=>x.textContent), fd:W.querySelectorAll('.wzRow.fd').length, mi:W.querySelectorAll('.wzRow.mi').length, n:R.length, cf:sp?getComputedStyle(R.find(r=>r.classList.contains('fd')).querySelector(':scope > span')).color:'', cm:(W.querySelector('.wzRow.mi > span')?getComputedStyle(W.querySelector('.wzRow.mi > span')).color:''), ss:ss.map(x=>x.textContent), lines:[...new Set(ss.map(x=>Math.round(x.getBoundingClientRect().top)))].length, fit:bd.scrollHeight<=bd.clientHeight+1, save:(function(){ const r=document.querySelector('#nnWz [data-a="save"]').getBoundingClientRect(); return r.height>0&&r.top>=0&&r.bottom<=document.documentElement.clientHeight; })()}; });
 const m=fn?(fn.ask.match(/入力済\s*(\d+)／(\d+)/)||[]):[];
 ok('⑦確認の画面：「この内容で登録しますか？」の札（入力済の数が行の数と合う・札からはみ出さない）', !!fn&&/この内容で登録しますか/.test(fn.ask)&&+m[1]===fn.fd&&fn.in, fn&&{ask:fn.ask,fd:fn.fd,in:fn.in});
 ok('⑧確認の画面：現場／契約／建物・防水／添付 の見出しで区切る・入れた行（青）とまだの行（橙）で色が違う', !!fn&&fn.gh.join('/')==='現場/契約/建物・防水/添付'&&fn.fd>=1&&fn.mi>=1&&fn.cf!==fn.cm, fn&&{gh:fn.gh,cf:fn.cf,cm:fn.cm});
 ok('⑨確認の画面：防水仕様は空白の所でだけ折る（2行）・1画面に収まり「登録」ボタンが見える', !!fn&&fn.ss[0]==='改質アスファルトシート'&&fn.lines===2&&fn.fit&&fn.save, fn&&{ss:fn.ss,lines:fn.lines,fit:fn.fit,save:fn.save});
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
