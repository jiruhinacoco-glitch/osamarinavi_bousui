/* §1932 記録帳・発注・仕様材料の入口の「用途」＝紙芝居（カメラの入口 §1930 と同じ形）
   用途ごとに：全部の場面で絵が出る（読み込めている）・黒い帯に文・「n / 全部」・最後で次へが押せない・窓が画面の中・窓の中はスクロールなし
   使い方：node _check/yoto1932.js [hacchu の別ファイル名]   ※ http://localhost:8899 が要る。直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(c||x===undefined?'':'  '+JSON.stringify(x).slice(0,220))); };
const alt=process.argv[2], SHOT=process.env.SHOT||'';
const PG=[['kirokucho_demo.html?view=menu',['kdash','klist'],4],[alt||'hacchu.html',['hnew','hkeizoku'],3],['shiyo_toroku.html',['shiyou','zairyo'],3]];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const v of [{n:'スマホ縦',w:390,h:844,m:true},{n:'スマホ横',w:740,h:360,m:true},{n:'PC',w:1366,h:768,m:false}]) for(const [pg,ks,N] of PG){
  const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m,deviceScaleFactor:v.m?2:1}); const p=await c.newPage();
  await p.goto('http://localhost:8899/'+pg); await p.waitForSelector('.nnYoto[data-yoto="'+ks[0]+'"]',{state:'attached',timeout:20000}); await p.waitForTimeout(500);
  const st=async()=>{ await p.waitForFunction(()=>{ const i=document.querySelector('#nnYotoW img'); return i&&i.complete; },null,{timeout:5000}).catch(()=>{});
    return p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); if(!w||w.hidden) return null; const q=s=>w.querySelector(s), i=q('img'), cap=q('.cap'), nv=q('.nv'), bx=q('.bx'), r=bx.getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight;
      return {ok:!i.hidden&&i.naturalWidth>0, cap:cap&&!cap.hidden?cap.textContent:'', bg:cap?getComputedStyle(cap).backgroundColor:'', n:nv&&!nv.hidden?nv.querySelector('i').textContent:'', nx:nv?q('.nx').disabled:null, inW:r.left>=0&&r.right<=W+.5&&r.top>=0&&r.bottom<=H+.5, sc:bx.scrollHeight-bx.clientHeight, ih:Math.round(i.getBoundingClientRect().height), emo:/[\u25C0\u25B6\u25B8\u25C2]/.test(q('.pv').textContent+q('.nx').textContent)||q('.nx .tr').getBoundingClientRect().width<5, bh:Math.round(q('.nx').getBoundingClientRect().height*(window.visualViewport?visualViewport.scale:1))}; }); };
  for(const k of ks){ await p.evaluate(k=>document.querySelector('.nnYoto[data-yoto="'+k+'"]').click(),k); let g=await st(), caps=new Set(), all=!!g&&!!g.n, bad=g;
    for(let i=1;all&&i<=N;i++){ if(i>1){ await p.click('#nnYotoW .nx'); g=await st(); } caps.add(g.cap);
      all=g.ok&&g.n===i+' / '+N&&g.cap.length>6&&g.bg==='rgb(17, 17, 17)'&&g.inW&&g.sc<=1&&g.ih>=100&&g.bh>=22&&!g.emo&&   /* §1935 emo＝矢印が記号（iPhoneで絵文字に化ける）のまま、または三角が出ていない */ g.nx===(i===N)   /* §1933 bh＝「次へ」の画面上の高さ（縮めて表示するページで小さくなっていないか） */; bad=g;
      if(SHOT&&i===1&&v.w===390) await p.screenshot({path:SHOT+'_'+k+'.png'}); }
    ok(all&&caps.size===N,v.n+' '+k+'：'+N+'場面とも絵・文が出て、窓がはみ出さない・最後で次へが止まる',bad);
    await p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); if(w) w.hidden=true; }); }
  await c.close(); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
