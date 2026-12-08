/* §1886 納まり資料作成・寸法写真作成：物件が未登録でも保管でき、あとで物件に登録できる。件数（保管済み／現場登録済み）が出る。出来上がりを測る。
   【納まり資料作成】①カメラの欄に「保管 0件／現場登録 0件」②撮る→貼る→「送る・残す」→「保管する（物件はあとで）」→置き場に 物件コードなしで入る
     ③もう一度「保管する」を押しても2枚に増えない ④件数が 保管1／登録0 ⑤一覧を開くと保管済みに1行 ⑥行を選んで物件に登録→保管0／登録1・現場記録帳がその物件の写真として読める
     ⑦一覧から送る→JPEG1つ ⑧消す→0／0
   【寸法写真作成】⑨写真を入れると「保管・登録」のボタンがあり、押すと窓が開く ⑩保管→memo＝寸法写真で入る（納まり資料の件数には混ざらない）
     ⑪入口のカード2枚に、それぞれの件数が出る ⑫窓もボタンも画面の中 ⑬ページのエラーなし
   使い方: node _check/hokan1886.js   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,230):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_sekou.html', CP=process.argv[3]||'camera.html', SHOT=process.env.SHOT||'/tmp/hokan1886';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const recs=p=>p.evaluate(()=>new Promise(res=>{ const q=indexedDB.open('nn_photos_v1'); q.onsuccess=()=>{ const d=q.result; if(!d.objectStoreNames.contains('photos')){ res([]); return; } const r=d.transaction('photos').objectStore('photos').getAll(); r.onsuccess=()=>res(r.result.filter(x=>x.ns==='nn_zumen_photos_v1').map(x=>({id:x.id,code:x.v.code,memo:x.v.memo,jpg:/^data:image\/jpeg/.test(x.v.d)}))); }; q.onerror=()=>res([]); }));   // 検算は部品を通さず、置き場をじかに読む
const msgWait=(p,re)=>p.waitForFunction(s=>new RegExp(s).test(document.getElementById('ovM').textContent),re,{timeout:8000});
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
await c.addInitScript(()=>{ window.__sh=[]; navigator.canShare=d=>!!(d&&d.files&&d.files.length); navigator.share=d=>{ window.__sh.push({keys:Object.keys(d),n:d.files.length,name:d.files[0].name,type:d.files[0].type}); return Promise.resolve(); }; window.confirm=()=>true; });
await p.goto(B+P+'?cam=1&vchk=0');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
const hk0=await p.evaluate(()=>{ const e=document.getElementById('bHk'); if(!e) return null; const r=e.getBoundingClientRect(); const st=document.getElementById('stage').getBoundingClientRect(), sh=document.getElementById('bShot').getBoundingClientRect(), pn=document.getElementById('pn'); return {t:e.textContent,vis:r.width>0&&r.left>=st.left&&r.right<=st.right+0.5&&r.bottom<=st.bottom+0.5&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===e,shot:sh.right<=document.documentElement.clientWidth+0.5&&sh.bottom<=document.documentElement.clientHeight+0.5,over:pn.scrollHeight-pn.clientHeight}; });
if(!hk0){ ok(false,'①カメラの欄に件数のボタンがある'); await b.close(); console.log('★NG 1件'); process.exit(1); }
ok(/保管 0件/.test(hk0.t)&&/現場登録 0件/.test(hk0.t)&&hk0.vis&&hk0.shot&&hk0.over<=1,'①カメラの映像の上に「保管 0件／現場登録 0件」（押せる・「撮る」は画面の中）',hk0);
await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
for(const q of [[0.3,0.5],[0.7,0.5],[0.9,0.85],[0.1,0.85]]){ await raf(p); const g=await p.evaluate(()=>{ const v=nnGiji.view(), r=document.getElementById('stage').getBoundingClientRect(); return {l:r.left,t:r.top,ox:v.ox,oy:v.oy,w:r.width-2*v.ox,h:r.height-2*v.oy}; });
  await p.mouse.move(g.l+g.ox+q[0]*g.w,g.t+g.oy+q[1]*g.h); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); }
await p.click('#bGo'); await raf(p); await p.click('#mats .fc[data-m="0"]'); await raf(p);
await p.click('#bOut'); await p.waitForFunction(()=>{ const o=document.getElementById('ov'), i=document.getElementById('ovI'); return o&&!o.hidden&&i.complete&&i.naturalWidth>0; },null,{timeout:8000});
await p.click('#bHold'); await msgWait(p,'保管しました|残せません'); let R=await recs(p);
ok(R.length===1&&R[0].code===''&&R[0].memo==='納まり資料'&&R[0].jpg,'②「保管する」→物件コードなしで置き場に入る',R);
await p.click('#bHold'); await p.waitForTimeout(400); R=await recs(p);
ok(R.length===1,'③もう一度「保管する」を押しても増えない',{n:R.length});
const c1=await p.evaluate(()=>({win:document.getElementById('ovC').textContent,pg:document.getElementById('bHk').textContent,tabShown:document.getElementById('ovTab').getBoundingClientRect().height>0}));
ok(!c1.tabShown&&/保管済み 1件／現場登録済み 0件/.test(c1.win)&&/保管 1件／現場登録 0件/.test(c1.pg),'④件数が 保管1／登録0（窓の中とページの両方）',c1);
await p.screenshot({path:SHOT+'_a.png'});
await p.click('#ovC'); await raf(p);
const l1=await p.evaluate(()=>({rows:document.querySelectorAll('#ovL .it').length,tab:[].map.call(document.querySelectorAll('#ovTab button'),e=>e.textContent),share:document.getElementById('bShare').disabled,title:document.getElementById('ovT').textContent}));
const tabHid=await p.evaluate(()=>{ return true; });
ok(l1.rows===1&&/保管済み 1件/.test(l1.tab[0])&&/現場登録済み 0件/.test(l1.tab[1])&&l1.share,'⑤一覧：保管済みに1行（選ぶまで送る・登録は押せない）',l1);
await p.click('#ovL .it'); await p.waitForFunction(()=>window.nnHokan._st.pfile,null,{timeout:8000});
await p.click('#bShare'); await raf(p); const sh=await p.evaluate(()=>window.__sh);
ok(sh.length===1&&sh[0].keys.join()==='files'&&sh[0].type==='image/jpeg'&&/^納まり資料_\d{12}\.jpg$/.test(sh[0].name),'⑦一覧から送る→JPEG1つだけ',sh[0]);
await p.waitForFunction(()=>document.getElementById('sBk').options.length>1,null,{timeout:8000});
const code=await p.evaluate(()=>{ const s=document.getElementById('sBk'); s.selectedIndex=1; return s.value; });
await p.screenshot({path:SHOT+'_b.png'});
await p.click('#bKeep'); await msgWait(p,'残しました|残せません'); R=await recs(p);
const c2=await p.evaluate(()=>({tab:[].map.call(document.querySelectorAll('#ovTab button'),e=>e.textContent),pg:document.getElementById('bHk').textContent,rows:document.querySelectorAll('#ovL .it').length}));
const p2=await c.newPage(); await p2.goto(B+'kirokucho_demo.html'); await p2.waitForFunction(()=>window.nnZuPhMap&&typeof nnZuPhotoList==='function',null,{timeout:20000});
const kl=await p2.evaluate(code=>nnZuPhotoList(code).map(x=>x.memo),code); await p2.close();
ok(R.length===1&&R[0].code===code&&/保管済み 0件/.test(c2.tab[0])&&/現場登録済み 1件/.test(c2.tab[1])&&/保管 0件／現場登録 1件/.test(c2.pg)&&c2.rows===0&&kl.length===1&&kl[0]==='納まり資料','⑥選んで物件に登録→保管0／登録1・記録帳がその物件の写真として読める',{code,c2,kl});
const box=await p.evaluate(()=>{ const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,bad=[]; ['ovb','bShare','bKeep','bOvX','sBk','ovL','bHkDel'].forEach(id=>{ const r=document.getElementById(id).getBoundingClientRect(); if(r.left<-0.5||r.top<-0.5||r.right>W+0.5||r.bottom>H+0.5||r.width<20) bad.push(id); }); return bad; });
await p.click('#ovTab button[data-t="1"]'); await raf(p); await p.click('#ovL .it'); await raf(p); await p.click('#bHkDel'); await msgWait(p,'消しました|消せません'); R=await recs(p);
const c3=await p.evaluate(()=>document.getElementById('bHk').textContent);
ok(R.length===0&&/保管 0件／現場登録 0件/.test(c3),'⑧消す→0／0',{n:R.length,c3});
// ---- 寸法写真作成 ----
const q=await c.newPage(); q.on('pageerror',e=>errs.push('寸法:'+e.message.slice(0,90)));
await q.goto(B+CP); await q.waitForFunction(()=>typeof nnEntryPick==='function'&&typeof nnOsOpen==='function',null,{timeout:20000}); await q.waitForTimeout(800);
const src=await q.evaluate(()=>{ const c=document.createElement('canvas'); c.width=800; c.height=600; const g=c.getContext('2d'); g.fillStyle='#8a9aa0'; g.fillRect(0,0,800,600); g.fillStyle='#d8c8a0'; g.fillRect(200,250,400,250); return c.toDataURL('image/jpeg',0.9); });
await q.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
await q.evaluate(s=>nnOsOpen(s),src); await q.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await raf(q);
const kb=await q.evaluate(()=>{ const e=document.getElementById('osKeep'); if(!e) return null; const r=e.getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight; return {t:e.textContent,in:r.width>30&&r.height>18&&r.left>=-0.5&&r.right<=W+0.5&&r.bottom<=H+0.5}; });
await q.screenshot({path:SHOT+'_c.png'});
if(kb) await q.click('#osKeep'); const opened=kb?await q.waitForFunction(()=>{ const o=document.getElementById('ov'), i=document.getElementById('ovI'); return o&&!o.hidden&&i.complete&&i.naturalWidth>0; },null,{timeout:8000}).then(()=>true).catch(()=>false):false;
ok(kb&&kb.in&&opened,'⑨寸法写真作成：「保管・登録」が画面の中にあり、押すと窓が開く',kb);
if(opened){ await q.click('#bHold'); await msgWait(q,'保管しました|残せません'); R=await recs(q);
  const cc=await q.evaluate(async()=>({dim:await nnHokan.counts('dim'),giji:await nnHokan.counts('giji'),win:document.getElementById('ovC').textContent,title:document.getElementById('ovT').textContent}));
  ok(R.length===1&&R[0].memo==='寸法写真'&&R[0].code===''&&cc.dim.hokan===1&&cc.giji.hokan===0&&/保管済み 1件／現場登録済み 0件/.test(cc.win),'⑩保管→memo＝寸法写真で入る（納まり資料の件数には混ざらない）',{R,cc});
  const bx=await q.evaluate(()=>{ const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight,bad=[]; ['ovb','bShare','bHold','bKeep','bOvX','sBk','ovC'].forEach(id=>{ const r=document.getElementById(id).getBoundingClientRect(); if(r.left<-0.5||r.top<-0.5||r.right>W+0.5||r.bottom>H+0.5||r.width<20) bad.push(id); }); return bad; });
  ok(box.length===0&&bx.length===0,'⑫窓もボタンも画面の中（納まり資料・寸法写真）',{giji:box,dim:bx}); await q.screenshot({path:SHOT+'_d.png'}); }
const e=await c.newPage(); await e.goto(B+CP); await e.waitForFunction(()=>{ const a=document.querySelectorAll('.nnHkC'); return a.length===2&&[].every.call(a,x=>x.textContent); },null,{timeout:20000}).catch(()=>{});
const cards=await e.evaluate(()=>[].map.call(document.querySelectorAll('.nnHkC'),x=>{ const r=x.getBoundingClientRect(), k=x.closest('.nnEnCard').getBoundingClientRect(); const top=document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2)[0]; return {k:x.dataset.hk,t:x.textContent,in:r.width>0&&r.left>=k.left-0.5&&r.right<=k.right+0.5&&r.top>=0&&(top===x||x.closest('.nnEnCard').contains(top))&&getComputedStyle(x).display!=='none'}; }));   // 札がほかの物の下に隠れていない（pointer-events:none なので、いちばん上がカード自身ならよい）
await e.screenshot({path:SHOT+'_e.png'});
ok(cards.length===2&&cards[0].k==='giji'&&/保管済み 0件・現場登録済み 0件/.test(cards[0].t)&&cards[1].k==='dim'&&/保管済み 1件・現場登録済み 0件/.test(cards[1].t)&&cards.every(x=>x.in),'⑪入口のカード2枚に、それぞれの件数が出る（カードからはみ出さない）',cards);
ok(errs.length===0,'⑬ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
