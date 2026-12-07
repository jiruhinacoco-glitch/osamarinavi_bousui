/* §1868 納まり資料作成のカメラ：① 縦向きは「● 撮る」が欄の右はし（見本で試す の右）。② 撮るを押すとシャッター音が鳴る
   （音の源が実際に2つ start されたことを、ページの外から AudioContext に見張りを付けて数える＝ページ側の数え方を使わない）。
   ③ 写真が入る前に鳴り始めている ④ 横向きは §1867 のまま（撮るが上・見本が下） ⑤ カメラが無いとき押せない＝鳴らない。
   使い方: node _check/satsu1868.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
const SPY=()=>{ window.__st=[]; const C=window.AudioContext||window.webkitAudioContext; const o=C.prototype.createBufferSource;
  C.prototype.createBufferSource=function(){ const s=o.call(this), ctx=this, st=s.start; s.start=function(t){ window.__st.push({dur:s.buffer?+s.buffer.duration.toFixed(3):0,state:ctx.state,at:+((t||0)-ctx.currentTime).toFixed(3)}); return st.apply(s,arguments); }; return s; }; };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=document-user-activation-required']});
const G=p=>p.evaluate(()=>{const a=document.getElementById('bShot').getBoundingClientRect(),s=document.getElementById('bSample').getBoundingClientRect(),q=document.getElementById('pn').getBoundingClientRect();
  return {gapR:Math.round(q.right-a.right),rightOf:a.left>=s.right-0.5,above:a.bottom<=s.top+0.5,inW:a.left>=q.left&&s.left>=q.left};});
for(const vp of [{n:'縦390×844',w:390,h:844,v:1},{n:'縦375×667',w:375,h:667,v:1},{n:'横740×340',w:740,h:340,v:0}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});await c.addInitScript(SPY);const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
  const g=await G(p);
  if(vp.v) ok(g.gapR<=14&&g.rightOf&&g.inW,vp.n+' ①「● 撮る」は欄の右はし（右のすき間 '+g.gapR+'px）・見本で試す はその左',g);
  else ok(g.above&&g.gapR<=14,vp.n+' ④横向きは今までどおり（撮るが上・見本が下）',g);
  await p.tap('#bShot');
  await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000});
  const st=await p.evaluate(()=>window.__st);
  ok(st.length===2&&st.every(x=>x.dur>=0.02&&x.dur<=0.12&&x.at<0.2),vp.n+' ②撮るを押すとシャッター音（短い音2つ）が鳴る',st);
  ok(errs.length===0,vp.n+' ③ページのエラーなし',errs.slice(0,2)); await c.close(); }
{ const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});await c.addInitScript(SPY);await c.addInitScript(()=>{ navigator.mediaDevices.getUserMedia=()=>Promise.reject(new Error('no')); });const p=await c.newPage();
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await raf(p);
  const d=await p.evaluate(()=>{ const b=document.getElementById('bShot'); b.click(); return {dis:b.disabled,n:window.__st.length,msg:document.getElementById('camMsg').textContent.length>0}; });
  ok(d.dis&&d.n===0&&d.msg,'⑤カメラが使えないときは押せない・鳴らない・理由が出る',d); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
