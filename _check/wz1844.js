/* §1844 回す一覧（スマホ・長い一覧）：指ではじくとスロットのように上下に回り、まん中の行で止まる。「決定」か行を押して決める
   使い方：node _check/wz1844.js [ファイル名] （直す前の nn_select.js では★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,500))); } };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}); const p=await c.newPage();
 try{
 await p.goto('http://localhost:8899/'+F+'?view=list'); await p.waitForFunction(()=>typeof openModal==='function'&&document.querySelectorAll('#list .pcard').length>0,null,{timeout:20000});
 await p.evaluate(()=>openModal()); await p.waitForSelector('#nnWz [data-b="name"]');
 await p.evaluate(()=>{ const k=document.querySelector('#f_kouji select.rfk'); const o=[...k.options].find(x=>/改質アスファルトシート トーチ工法/.test(x.textContent)); k.value=o.value; k.dispatchEvent(new Event('change',{bubbles:true})); nnWz.go(5); }); await p.waitForTimeout(400);
 const openL=async()=>{ await p.locator('#nnWz select[data-b="rfk"]').tap(); await p.waitForSelector('#nnSelPop.open .o'); await p.waitForTimeout(200); };
 /* まん中の線は、検査の側で別に測る：上に張り付いた段（種類のボタン＋種類の見出し）の下 〜「決定」の段の上 の真ん中 */
 const st=()=>p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), pr=P.getBoundingClientRect(), gx=P.querySelector('.gx'), wk=P.querySelector('.wk'), sl=P.querySelector('.o.sl'); if(!wk||!sl) return {wh:P.classList.contains('wh'), st:P.scrollTop, sl:sl?sl.textContent:''};
   const g=[...P.querySelectorAll('.g')][0]; const top=gx.getBoundingClientRect().bottom+g.getBoundingClientRect().height, bot=wk.getBoundingClientRect().top, mid=(top+bot)/2, r=sl.getBoundingClientRect();
   const near=[...P.querySelectorAll('.o')].map(o=>{ const q=o.getBoundingClientRect(); return [Math.abs((q.top+q.bottom)/2-mid),o.textContent]; }).sort((a,b)=>a[0]-b[0])[0];
   return {wh:P.classList.contains('wh'), st:P.scrollTop, sl:sl.textContent, off:Math.round(((r.top+r.bottom)/2-mid)*10)/10, near:near[1], nsl:P.querySelectorAll('.o.sl').length, wkIn:wk.getBoundingClientRect().bottom<=pr.bottom+1&&wk.getBoundingClientRect().height>=24, mid:Math.round(mid), x:Math.round(pr.left+pr.width/2)}; });
 await openL(); const s0=await st();
 ok('①長い一覧は回す一覧になる：下に「決定」の段・開いたとき、いま選んでいる行がまん中（ずれ1.5px以内）で印つき', s0.wh&&s0.wkIn&&/トーチ工法\(AS-T1\)/.test(s0.sl)&&Math.abs(s0.off)<=1.5&&s0.nsl===1&&s0.near===s0.sl, s0);
 /* 本物の指の動き（ブラウザの入力として送る） */
 const cdp=await c.newCDPSession(p); const tp=(type,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:s0.x,y}]});
 /* ゆっくり動かして止めてから離す＝はじかない：動かしたぶんだけ動いて、近い行に吸い付く */
 await tp('touchStart',s0.mid+100); await tp('touchMove',s0.mid+60); await tp('touchMove',s0.mid+10); const sd=await st(); await p.waitForTimeout(350); await tp('touchEnd'); await p.waitForTimeout(500); const s1=await st();
 ok('②指を動かしたぶんだけ一覧が動く（90px）・動かしている間も印はまん中にいちばん近い行', Math.abs((sd.st-s0.st)-90)<=2&&sd.near===sd.sl&&sd.sl!==s0.sl, {d:sd.st-s0.st, sl:sd.sl, near:sd.near});
 ok('③止めてから離すと回らない：いちばん近い行がまん中にぴたり（ずれ1.5px以内）・一覧は開いたまま・まだ決まっていない', s1.wh&&Math.abs(s1.off)<=1.5&&s1.near===s1.sl&&Math.abs(s1.st-sd.st)<=20&&await p.evaluate(()=>/トーチ工法\(AS-T1\)/.test(document.querySelector('#f_kouji select.rfk').selectedOptions[0].textContent)), s1);
 /* はじく動きは、16msおきに30pxずつ（この機械は遅く、ブラウザ経由だと間が空いて「止めてから離した」になることがある）→ ページの中で一定の間隔で送る */
 const flick=()=>p.evaluate(async([x,m])=>{ const P=document.getElementById('nnSelPop'), A=document.elementFromPoint(x,m+150); const ev=(ty,y,end)=>{ const t=new Touch({identifier:7,target:A,clientX:x,clientY:y}); A.dispatchEvent(new TouchEvent(ty,{touches:end?[]:[t],targetTouches:end?[]:[t],changedTouches:[t],bubbles:true,cancelable:true})); };
   ev('touchstart',m+150); for(let y=m+120;y>=m-90;y-=30){ await new Promise(r=>setTimeout(r,16)); ev('touchmove',y); } ev('touchend',m-90,true); },[s0.x,s0.mid]);
 /* はじく：離したあとも回り続けて、だんだん遅くなって止まる */
 await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'); P.addEventListener('touchend',()=>{ window.__te=P.scrollTop; },true); });
 await flick(); const sf={st:await p.evaluate(()=>window.__te)};
 await p.waitForTimeout(90); const a1=(await st()).st; await p.waitForTimeout(90); const a2=(await st()).st;
 /* 止まるのを待つ：0.1秒おきに位置を見て、5回つづけて同じなら止まった（最長8秒） */
 await p.evaluate(async()=>{ const P=document.getElementById('nnSelPop'); let a=P.scrollTop, same=0; for(let i=0;i<80&&same<5;i++){ await new Promise(r=>setTimeout(r,100)); if(P.scrollTop===a) same++; else { same=0; a=P.scrollTop; } } }); const s2=await st();
 ok('④はじくと、指を離したあとも回り続ける（離したあと100px以上進む）', a1>sf.st+5&&a2>a1&&s2.st-sf.st>=100, {atEnd:sf.st,a1,a2,stop:s2.st});
 ok('⑤回り終わると、行がまん中にぴたりと止まる（ずれ1.5px以内・印は1つ）', Math.abs(s2.off)<=1.5&&s2.near===s2.sl&&s2.nsl===1, s2);
 /* 回っている最中に押す＝止めるだけ */
 await flick(); await p.waitForTimeout(60); const spinning=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), a=P.scrollTop; return new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(P.scrollTop!==a)))); });
 await p.touchscreen.tap(s0.x,s0.mid+60); await p.waitForTimeout(600); const s3=await st();
 ok('⑥回っている最中に押すと止まるだけ（その行に決まらない・一覧は開いたまま）', spinning&&s3.wh&&Math.abs(s3.off)<=1.5&&await p.evaluate(()=>/トーチ工法\(AS-T1\)/.test(document.querySelector('#f_kouji select.rfk').selectedOptions[0].textContent)), s3);
 /* 決定 */
 await p.locator('#nnSelPop .wb').tap(); await p.waitForTimeout(400);
 const v1=await p.evaluate(()=>({t:document.querySelector('#f_kouji select.rfk').selectedOptions[0].textContent, open:document.getElementById('nnSelPop').classList.contains('open')}));
 ok('⑦「決定」で、まん中の印の行に決まって閉じる', v1.t===s3.sl&&!v1.open, {v1,want:s3.sl});
 /* 行を直接押す */
 await openL(); const s4=await st();
 const tgt=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'), sl=P.querySelector('.o.sl'); let o=sl.nextElementSibling; while(o&&!o.classList.contains('o')) o=o.nextElementSibling; o=o.nextElementSibling&&o.nextElementSibling.classList.contains('o')?o.nextElementSibling:o; const r=o.getBoundingClientRect(); return {t:o.textContent,x:r.left+60,y:(r.top+r.bottom)/2}; });
 await p.touchscreen.tap(tgt.x,tgt.y); await p.waitForTimeout(400);
 const v2=await p.evaluate(()=>({t:document.querySelector('#f_kouji select.rfk').selectedOptions[0].textContent, open:document.getElementById('nnSelPop').classList.contains('open')}));
 ok('⑧止まっているときは、まん中でない行を押してもその行に決まる（1回押すだけ）', s4.sl===v1.t&&v2.t===tgt.t&&!v2.open, {v2,tgt});
 /* 短い一覧は今までどおり */
 await p.locator('#nnWz select[data-rm], #nnWz select[data-b="rfm"]').first().tap(); await p.waitForSelector('#nnSelPop.open .o'); await p.waitForTimeout(200);
 const sh=await p.evaluate(()=>{ const P=document.getElementById('nnSelPop'); return {wh:P.classList.contains('wh'), wk:!!P.querySelector('.wk'), fit:P.scrollHeight<=P.clientHeight+1}; });
 ok('⑨画面に入りきる短い一覧は今までどおり（回す一覧にしない・「決定」の段なし）', sh.fit&&!sh.wh&&!sh.wk, sh);
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
