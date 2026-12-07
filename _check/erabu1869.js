/* §1869 納まり資料作成：材料は自分で選ぶ（選んでいないのに断熱材が貼られない）。出来上がりを端から端まで測る。
   写真を入れる（その場で作った絵）→ 角を4つ押す →「貼る ▶」→ ①まだ何も貼られていない・どの材料も選ばれていない・帯に「材料をえらぶ」
   → ②床を押しても置かれない →「防水層」を押す → ③防水層だけが床に貼られる（断熱材は0枚）→ ④もう一度同じ流れで「断熱材」を押せば断熱材が貼られる。
   ⑤見本（板つきで入る）は今までどおり断熱材が選ばれている。
   使い方: node _check/erabu1869.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const C=[[0.30,0.45],[0.70,0.45],[0.88,0.88],[0.12,0.88]];   // 絵の中の床の角（割合）
const IW=1200, IH=900;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦',w:390,h:760},{n:'横',w:844,h:390}]){
 for(const mat of [1,0]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  const n=vp.n+(mat?'・防水層 ':'・断熱材 ');
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});
  await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.evaluate(([w,h])=>new Promise(r=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#8a7a66'; g.fillRect(0,0,w,h); g.fillStyle='#b9a98f'; g.fillRect(0,h*0.45,w,h);
    cv.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const f=document.getElementById('fPick'); f.files=dt.files; f.dispatchEvent(new Event('change')); r(); }); }),[IW,IH]);
  await p.waitForFunction(()=>window.nnGijiReady&&!nnGiji.camUI(),null,{timeout:15000});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const geo=()=>p.evaluate(([w,h])=>{ const st=document.getElementById('stage'),q=st.getBoundingClientRect(),s=Math.min(st.clientWidth/w,st.clientHeight/h); return {l:q.left,t:q.top,s,ox:(st.clientWidth-w*s)/2,oy:(st.clientHeight-h*s)/2}; },[IW,IH]);
  const tap=async c=>{ const g=await geo(); const x=g.l+g.ox+c[0]*IW*g.s,y=g.t+g.oy+c[1]*IH*g.s; await p.mouse.move(x,y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); };
  for(const i of [0,1,2,3]) await tap(C[i]);
  const s0=await p.evaluate(()=>({pts:nnGiji.pts.length,cam:!!nnGiji.cam}));
  if(!(s0.pts===4&&s0.cam)){ ok(false,n+'（準備）角を4つ押して形が決まる',s0); await c.close(); continue; }
  await p.click('#bGo'); await p.waitForTimeout(200);
  const st=()=>p.evaluate(()=>({bo:nnGiji.boards.length,m0:nnGiji.boards.filter(b=>!b.m).length,m1:nnGiji.boards.filter(b=>b.m===1).length,on:[].map.call(document.querySelectorAll('#mats .fc.on'),e=>e.textContent),gd:document.getElementById('gd').textContent,p2:!document.getElementById('p2').hidden}));
  const s1=await st();
  ok(s1.p2&&s1.bo===0&&s1.on.length===0&&/材料/.test(s1.gd)&&/えら/.test(s1.gd),n+'①「貼る ▶」のあと：まだ何も貼られていない・材料は選ばれていない・帯に「材料をえらぶ」',s1);
  await tap([0.5,0.7]); const s2=await st();
  ok(s2.bo===0,n+'②材料を選ぶ前に床を押しても、勝手に置かれない',s2.bo);
  await p.click('#mats .fc[data-m="'+mat+'"]'); await p.waitForTimeout(200); const s3=await st();
  ok(s3.on.length===1&&s3.on[0]===(mat?'防水層':'断熱材')&&(mat?(s3.m1>=1&&s3.m0===0):(s3.m0>=1&&s3.m1===0))&&!/えらぶ/.test(s3.gd),n+'③選んだ材料だけが床に貼られる（もう片方は0枚）',s3);
  ok(errs.length===0,n+'④ページのエラーなし',errs.slice(0,2)); await c.close(); } }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
