/* §1877 納まり資料作成：開くたびに最新の版を取りに行く・版が画面に出る。
   ①カメラのページの入口カードは、いまの版名を v= に付けて開く ②題名の横に版が出る
   ③古い v= で開くと、ver.txt の版に付け替えて開き直す（1回だけ・くり返さない） ④同じ版なら開き直さない
   使い方: node _check/ban1877.js   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html', CAMP=process.argv[3]||'camera.html', B='http://localhost:8899/', VER=fs.readFileSync('ver.txt','utf8').trim();
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c=await b.newContext({viewport:{width:390,height:760},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();
await p.goto(B+CAMP,{waitUntil:'load'});await p.waitForFunction(()=>document.querySelector('#nnEntry .nnEnCard.c-red'),null,{timeout:20000});
const camVer=await p.evaluate(()=>NN_VER); await p.evaluate(()=>document.querySelector('#nnEntry .nnEnCard.c-red').click());
let u=''; try{ await p.waitForURL(/shisaku_sekou\.html\?cam=1/,{timeout:8000}); u=p.url(); }catch(_){ }
ok(u.indexOf('v='+encodeURIComponent(camVer))>0&&camVer===VER,'①入口のカードは、いまの版名を v= に付けて開く',[u.split('/').pop(),VER]);
await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}).catch(()=>{});
const lab=await p.evaluate(()=>{ const e=document.getElementById('gv'); if(!e) return null; const r=e.getBoundingClientRect(), W=document.documentElement.clientWidth, h=document.getElementById('hd'); return {t:e.textContent,vis:r.width>4&&r.right<=W,wrap:h.scrollHeight>h.clientHeight+1}; });
ok(!!lab&&lab.vis&&!lab.wrap&&lab.t.indexOf(VER.replace(/^\d{4}-/,''))>=0,'②題名の横に版が出る（題名とボタンは1段のまま）',lab);
let loads=0; p.on('framenavigated',f=>{ if(f===p.mainFrame()) loads++; });
await p.goto(B+P+'?cam=1&vchk=1&v=2000-01-01a',{waitUntil:'load'}); let moved=true; try{ await p.waitForURL(u=>u.search.indexOf('v='+encodeURIComponent(VER))>0,{timeout:8000}); }catch(_){ moved=false; }
await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}).catch(()=>{}); await p.waitForTimeout(1200);
const q=new URL(p.url()).search; ok(moved&&loads===2&&/cam=1/.test(q)&&/vchk=1/.test(q)&&!/2000-01-01a/.test(q),'③古い v= で開くと、いまの版に付け替えて開き直す（1回だけ・ほかの指定は残る）',[q,loads]);
loads=0; await p.goto(B+P+'?cam=1&vchk=1&v='+encodeURIComponent(VER),{waitUntil:'load'}); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000}).catch(()=>{}); await p.waitForTimeout(1200);
ok(loads===1,'④同じ版なら開き直さない',loads);
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
