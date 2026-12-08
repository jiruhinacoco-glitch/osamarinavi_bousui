/* §1884 納まり資料作成のカメラ：スマホを横に倒して撮ったら（画面は縦のままでも）写真が寝ないで入る。
   ①縦持ち（傾きの知らせ＝まっすぐ）で撮る→回さない・写真は縦長 ②左に倒して撮る→90度起こす・写真は横長 ③右に倒して撮る→270度・横長
   ④寝かせて真下を撮る→回さない ⑤起こす向きが正しい（右はしが赤い絵を90度起こすと、上はしが赤い）⑥ページのエラーなし
   使い方: node _check/yokosatsu1884.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'shisaku_sekou.html';
const raf=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const errs=[];
for(const t of [{n:'①縦持ち',be:80,ga:0,q:0,land:false},{n:'②左に倒す',be:0,ga:-80,q:90,land:true},{n:'③右に倒す',be:0,ga:80,q:270,land:true},{n:'④寝かせて真下',be:5,ga:5,q:0,land:false}]){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,permissions:['camera']});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.addInitScript(()=>{ window.__ask=0; DeviceOrientationEvent.requestPermission=()=>{ window.__ask++; return Promise.resolve('granted'); }; });   // iPhoneと同じ「許可を聞く→許可」の流れにする
  await p.goto('http://localhost:8899/'+P+'?cam=1');await p.waitForFunction(()=>window.nnGijiReady&&!document.getElementById('bShot').disabled,null,{timeout:15000});await raf(p);
  await p.evaluate(a=>{ setInterval(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:0,beta:a.be,gamma:a.ga})),40); },t);   // 本物のスマホと同じく、傾きの知らせを流し続ける（許可のあとに届く）
  await p.click('#bShot'); await p.waitForFunction(()=>!nnGiji.camUI()&&!nnGiji.camOn(),null,{timeout:15000}); await raf(p);
  const r=await p.evaluate(()=>{ const v=nnGiji.view(), st=document.getElementById('stage').getBoundingClientRect(); return {q:nnGiji.shotRot?nnGiji.shotRot():null, iw:Math.round((st.width-2*v.ox)/v.s), ih:Math.round((st.height-2*v.oy)/v.s)}; });
  ok(r.q===t.q&&(r.iw>r.ih)===t.land,t.n+'で撮る→'+(t.q?t.q+'度起こして横長の写真':'回さず縦長の写真'),r);
  if(t.q===90){ const px=await p.evaluate(()=>{ if(!nnGiji.turnCv) return null; const c=document.createElement('canvas'); c.width=40; c.height=20; const g=c.getContext('2d'); g.fillStyle='#00f'; g.fillRect(0,0,40,20); g.fillStyle='#f00'; g.fillRect(30,0,10,20);
      const o=nnGiji.turnCv(c,90), d=o.getContext('2d'), a=d.getImageData(10,3,1,1).data, z=d.getImageData(10,35,1,1).data; return {w:o.width,h:o.height,top:[a[0],a[2]],bot:[z[0],z[2]]}; });
    ok(px&&px.w===20&&px.h===40&&px.top[0]>200&&px.bot[1]>200,'⑤起こす向きが正しい（右はしが赤→上はしが赤）',px); }
  await c.close(); }
ok(errs.length===0,'⑥ページのエラーなし',errs.slice(0,2));
await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
