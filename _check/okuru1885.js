/* §1885 納まり資料作成：できた絵を LINE・メールで送れる／現場記録帳の物件に残せる（出来上がりを測る）。
   ①「送る・残す」を押すと窓が開き、できた絵が出る ②絵は写真まるごと（縦横比＝写真）で、貼った材料が入っている（材料なしの絵と画素が違う）
   ③「LINE・メールで送る」→共有画面へ JPEG のファイル1つだけを渡す（文字は渡さない）④物件を選ばずに「記録帳に残す」→断る
   ⑤物件を選んで残す→置き場に 物件コードつき・memo＝納まり資料 で入る ⑥現場記録帳を開くと、その物件の写真として読める ⑦窓もボタンも画面からはみ出さない ⑧ページのエラーなし
   使い方: node _check/okuru1885.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); };
const P=process.argv[2]||'shisaku_sekou.html', B='http://localhost:8899/';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
await p.addInitScript(()=>{ window.__sh=[]; navigator.canShare=d=>!!(d&&d.files&&d.files.length); navigator.share=d=>{ window.__sh.push({keys:Object.keys(d),n:d.files.length,name:d.files[0].name,type:d.files[0].type,size:d.files[0].size}); return Promise.resolve(); }; });
// 見本の写真はリポジトリに無いので（§1867）、にせのカメラで撮って、角を4つ押して面を決める
await p.goto(B+P+'?cam=1&vchk=0');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
const has=await p.evaluate(()=>!!document.getElementById('bOut'));
if(!has){ ok(false,'①「送る・残す」のボタンがある'); await b.close(); console.log('★NG 1件'); process.exit(1); }
await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
for(const q of [[0.3,0.5],[0.7,0.5],[0.9,0.85],[0.1,0.85]]){ await raf(p); const g=await p.evaluate(()=>{ const v=nnGiji.view(), r=document.getElementById('stage').getBoundingClientRect(); return {l:r.left,t:r.top,ox:v.ox,oy:v.oy,w:r.width-2*v.ox,h:r.height-2*v.oy}; });
  const x=g.l+g.ox+q[0]*g.w, y=g.t+g.oy+q[1]*g.h; await p.mouse.move(x,y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); }
await raf(p); const plain=await p.evaluate(()=>nnGiji.outCv(400).toDataURL('image/png').length);
await p.click('#bGo'); await raf(p); await p.click('#mats .fc[data-m="0"]'); await raf(p);
if(!(await p.evaluate(()=>nnGiji.boards.length))){ await p.click('#bMore'); await raf(p); await p.click('#bFill'); await raf(p); }
await p.click('#bOut'); await p.waitForFunction(()=>{ const i=document.getElementById('ovI'); return !document.getElementById('ov').hidden&&i.complete&&i.naturalWidth>0; },null,{timeout:8000});
const o=await p.evaluate(()=>{ const i=document.getElementById('ovI'), v=nnGiji.view(), st=document.getElementById('stage').getBoundingClientRect(); return {w:i.naturalWidth,h:i.naturalHeight,boards:nnGiji.boards.length,with:nnGiji.outCv(400).toDataURL('image/png').length}; });
ok(o.w>=600&&o.h>=300,'①「送る・残す」で窓が開き、できた絵が出る',o);
const ar=await p.evaluate(()=>{ const c=nnGiji.outCv(400); return c.width/c.height; });
ok(o.boards>0&&Math.abs(o.w/o.h/ar-1)<0.01&&o.with!==plain,'②絵は写真まるごとで、貼った材料が入っている',{boards:o.boards,plain,with:o.with});
await p.waitForTimeout(300); await p.click('#bShare'); await raf(p);
const sh=await p.evaluate(()=>window.__sh);
ok(sh.length===1&&sh[0].keys.join()==='files'&&sh[0].n===1&&sh[0].type==='image/jpeg'&&/^納まり資料_\d{12}\.jpg$/.test(sh[0].name)&&sh[0].size>5000,'③共有画面へ JPEG のファイル1つだけを渡す',sh[0]);
await p.click('#bKeep'); await raf(p);
const m0=await p.evaluate(()=>({t:document.getElementById('ovM').textContent,ng:document.getElementById('ovM').className}));
ok(m0.ng==='ng'&&/物件/.test(m0.t),'④物件を選ばずに残す→断る',m0);
await p.waitForFunction(()=>document.getElementById('sBk').options.length>1,null,{timeout:8000});
const code=await p.evaluate(()=>{ const s=document.getElementById('sBk'); s.selectedIndex=1; return s.value; });
await p.click('#bKeep'); await p.waitForFunction(()=>/残しました|残せません|いっぱい/.test(document.getElementById('ovM').textContent),null,{timeout:8000});
const rec=await p.evaluate(async(code)=>{ const m=await nnPhotos.load('nn_zumen_photos_v1'); const k=Object.keys(m||{}).filter(k=>m[k].code===code); const v=k.length?m[k[0]]:null; return {n:k.length,id:k[0],memo:v&&v.memo,jpg:v&&/^data:image\/jpeg/.test(v.d),w:v&&v.w,msg:document.getElementById('ovM').textContent.slice(0,40)}; },code);
ok(rec.n===1&&rec.memo==='納まり資料'&&rec.jpg&&/^[A-Za-z0-9]+$/.test(rec.id),'⑤選んだ物件のコードつきで置き場に入る',Object.assign({code},rec));
const box=await p.evaluate(()=>{ const W=document.documentElement.clientWidth,H=document.documentElement.clientHeight; const bad=[]; ['ovb','bShare','bKeep','bOvX','sBk'].forEach(id=>{ const r=document.getElementById(id).getBoundingClientRect(); if(r.left<-0.5||r.top<-0.5||r.right>W+0.5||r.bottom>H+0.5||r.width<20) bad.push(id); });
  const a=document.getElementById('bShare').getBoundingClientRect(), k=document.getElementById('bKeep').getBoundingClientRect(); return {bad,scroll:document.getElementById('ovb').scrollHeight-document.getElementById('ovb').clientHeight}; });
ok(box.bad.length===0&&box.scroll<=1,'⑦窓もボタンも画面の中（スクロールなし）',box);
await p.screenshot({path:process.env.SHOT||'/tmp/okuru1885.png'});
const p2=await c.newPage(); p2.on('pageerror',e=>errs.push('記録帳:'+e.message.slice(0,90)));
await p2.goto(B+'kirokucho_demo.html'); await p2.waitForFunction(()=>window.nnZuPhMap&&typeof nnZuPhotoList==='function',null,{timeout:20000});
const kl=await p2.evaluate(code=>nnZuPhotoList(code).map(x=>({memo:x.memo,ok:/^data:image\/jpeg/.test(x.d)})),code);
ok(kl.length===1&&kl[0].memo==='納まり資料'&&kl[0].ok,'⑥現場記録帳で、その物件の写真として読める',kl);
ok(errs.length===0,'⑧ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
