/* §1870 納まり資料作成：手順の作り直し。出来上がりを端から端まで測る（その場で作った絵・見本の写真は使わない）。
   ①写真の直後：寸法の欄と「次へ」は出ない・見本の絵が出る・帯は「① …角を4つ」 ②角4つ：寸法の欄と「次へ」が出る・見本は消える・帯は「②」・写真は欄に隠れない
   ③次へ：帯は「③ 材料をえらぶ」・材料積算のボタンと枚数表示は見えない・「全面に貼る」は くわしく の中
   ④材料を押すたび、その材料が面いっぱいに貼られる（2つ目も。同じ物をもう一度押しても増えない）・帯は「貼れました」
   ⑤＋立上り→奥のへりを押す→立上りにも貼られる ⑥どの場面でも欄のボタンは画面からはみ出さない
   使い方: node _check/tejun1870.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,210):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const C=[[0.30,0.45],[0.70,0.45],[0.88,0.88],[0.12,0.88]], IW=1200, IH=900;
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
for(const vp of [{n:'縦 ',w:390,h:760},{n:'横 ',w:844,h:390},{n:'横小 ',w:667,h:375}]){
  const c=await b.newContext({viewport:{width:vp.w,height:vp.h},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,100)));const n=vp.n;
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:15000});await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.evaluate(([w,h])=>new Promise(r=>{ const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#8a7a66'; g.fillRect(0,0,w,h); g.fillStyle='#b9a98f'; g.fillRect(0,h*0.45,w,h);
    cv.toBlob(bl=>{ const dt=new DataTransfer(); dt.items.add(new File([bl],'t.png',{type:'image/png'})); const f=document.getElementById('fPick'); f.files=dt.files; f.dispatchEvent(new Event('change')); r(); }); }),[IW,IH]);
  await p.waitForFunction(()=>window.nnGijiReady&&!nnGiji.camUI(),null,{timeout:15000}); await raf(p);
  const vis=id=>{ const e=document.getElementById(id); if(!e) return false; const r=e.getBoundingClientRect(); return e.offsetParent!==null&&r.width>2&&r.height>2&&getComputedStyle(e).visibility!=='hidden'; };
  const S=()=>p.evaluate((visS)=>{ const vis=eval('('+visS+')'), H=document.documentElement.clientHeight, W=document.documentElement.clientWidth, pn=document.getElementById('pn'), q=pn.getBoundingClientRect(), st=document.getElementById('stage').getBoundingClientRect(), cvr=document.getElementById('cv').getBoundingClientRect();
    let out=0; [].forEach.call(pn.querySelectorAll('button,input'),e=>{ if(e.offsetParent===null) return; const r=e.getBoundingClientRect(); if(r.right>W+0.5||r.left<q.left-0.5||r.bottom>H+0.5) out++; });
    return {iW:vis('iW'),go:vis('bGo'),ex:vis('ex'),gd:document.getElementById('gd').textContent,mat:vis('bMat'),info:vis('info'),fill:vis('bFill'),out,over:pn.scrollHeight-pn.clientHeight,cvfit:Math.abs(cvr.height-st.height)<2&&Math.abs(cvr.width-st.width)<2&&st.bottom<=H+0.5,
      m0:nnGiji.boards.filter(b=>!b.m&&!b.f).length,m1:nnGiji.boards.filter(b=>b.m===1&&!b.f).length,wall:nnGiji.boards.filter(b=>b.f>0).length,walls:nnGiji.walls.length,on:[].map.call(document.querySelectorAll('#mats .fc.on'),e=>e.textContent)}; },vis.toString());
  const geo=()=>p.evaluate(([w,h])=>{ const st=document.getElementById('stage'),q=st.getBoundingClientRect(),s=Math.min(st.clientWidth/w,st.clientHeight/h); return {l:q.left,t:q.top,s,ox:(st.clientWidth-w*s)/2,oy:(st.clientHeight-h*s)/2}; },[IW,IH]);
  const tapI=async(ix,iy)=>{ await raf(p); const g=await geo(); const x=g.l+g.ox+ix*g.s,y=g.t+g.oy+iy*g.s; await p.mouse.move(x,y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); };
  let outs=0;
  const s1=await S(); outs+=s1.out+(s1.over>0?1:0);
  ok(!s1.iW&&!s1.go&&s1.ex&&/①/.test(s1.gd)&&/角/.test(s1.gd)&&/4/.test(s1.gd),n+'①写真の直後：寸法の欄と「次へ」は出ない・見本の絵が出る・帯は「① 角を4つ」',s1);
  for(const i of [0,1,2,3]) await tapI(C[i][0]*IW,C[i][1]*IH);
  await raf(p); const s2=await S(); outs+=s2.out+(s2.over>0?1:0);
  ok(s2.iW&&s2.go&&!s2.ex&&/②/.test(s2.gd)&&s2.cvfit,n+'②角を4つ押すと：寸法の欄と「次へ ▶」が出る・見本は消える・帯は「②」・写真は欄に隠れない',s2);
  await p.click('#bGo'); await raf(p); const s3=await S(); outs+=s3.out+(s3.over>0?1:0);
  ok(/③/.test(s3.gd)&&/材料/.test(s3.gd)&&!s3.mat&&!s3.info&&!s3.fill&&s3.on.length===0&&s3.m0+s3.m1===0,n+'③次へ：帯は「③ 材料をえらぶ」・積算のボタンと枚数表示は無い・「全面に貼る」はしまってある・まだ何も貼らない',s3);
  await p.click('#mats .fc[data-m="0"]'); await raf(p); const s4=await S();
  await p.click('#mats .fc[data-m="1"]'); await raf(p); const s5=await S();
  await p.click('#mats .fc[data-m="1"]'); await raf(p); const s6=await S(); outs+=s6.out+(s6.over>0?1:0);
  ok(s4.m0>=1&&s4.m1===0&&s5.m0===s4.m0&&s5.m1>=1&&s6.m1===s5.m1&&s6.m0===s4.m0&&/貼れました/.test(s6.gd),n+'④材料を押すたび面いっぱいに貼られる（断熱材→防水層。同じ物をもう一度押しても増えない）',[s4.m0,s4.m1,s5.m0,s5.m1,s6.m0,s6.m1,s6.gd]);
  await p.click('#faces .fc.add'); await raf(p);
  const mid=await p.evaluate(()=>{ const P=nnGiji.pts; return [(P[2][0]+P[3][0])/2,(P[2][1]+P[3][1])/2]; });
  await tapI(mid[0],mid[1]); await raf(p); const s7=await S(); outs+=s7.out+(s7.over>0?1:0);
  ok(s7.walls===1&&s7.wall>=1,n+'⑤「＋立上り」→へりを1回押すと、立上りができ そこにも貼られる',[s7.walls,s7.wall]);
  ok(outs===0,n+'⑥どの場面でも欄のボタンは画面からはみ出さない・欄があふれない',outs);
  ok(errs.length===0,n+'⑦ページのエラーなし',errs.slice(0,2)); await c.close(); }
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
