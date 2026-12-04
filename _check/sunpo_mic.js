/* ★§1761 寸法写真作成：文字の大きさ・文字をそのまま動かす・マイクで数字
   ①文字の窓に「大きさ 小/中/大/特大」→「大」を押すと文字のデータ z=1.5・画面の文字の幅が中の1.4倍以上
   ②窓が出ている文字をそのままつまんで動かせる（§1774から窓は開いたまま）
   ③寸法の窓の🎤：話した「五百」がその線に 500 で入る（音声認識は見本で置き換え）
   ④下の欄「線を引いたら声で数字を入れる」ON → 線を引いただけで聞き始め、「1200」が入る（キーボードは出さない）
   ⑤言葉から数字：五百/千二百/1.5メートル→1.5/30センチ→30/にせんごひゃく/２５００ミリ
   使い方: node _check/sunpo_mic.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.addInitScript(()=>{ window.__said=[]; const SR=function(){ const r=this; r.start=function(){ window.__started=(window.__started||0)+1; const t=window.__said.shift();
      setTimeout(()=>{ if(t!==undefined&&r.onresult) r.onresult({results:[[{transcript:t}]]}); if(r.onend) r.onend(); },80); }; r.abort=function(){}; r.stop=function(){}; }; ['SpeechRecognition','webkitSpeechRecognition'].forEach(k=>Object.defineProperty(window,k,{value:SR,configurable:true,writable:true})); });
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#8a8a8a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), F=nnOsFit(), s=F.s; return {x:r.left+F.x+x*s, y:r.top+F.y+y*s}; },[x,y]);
  // 文字幅＝その行の赤みのある画素の左右の幅
  const wid=(y)=>p.evaluate((y)=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), k=cv.width/r.width, yy=Math.round((y-r.top)*k), d=cv.getContext('2d').getImageData(0,yy-3,cv.width,7).data; let L=1e9,R=-1;
     for(let i=0;i<d.length;i+=4){ if(d[i]>d[i+1]+80){ const x=(i/4)%cv.width; L=Math.min(L,x); R=Math.max(R,x); } } return R-L; },y);
  await p.click('#osTxt'); const T=await scr(240,300); await p.mouse.click(T.x,T.y); await p.waitForTimeout(250);
  await p.fill('#osTxtV','立上り'); await p.waitForTimeout(100);
  const nb=await p.evaluate(()=>[...document.querySelectorAll('#osTxtSh [data-tz]')].filter(x=>x.offsetParent).map(x=>x.textContent));
  await p.press('#osTxtV','Enter'); await p.waitForTimeout(600);
  const w1=await wid(T.y);
  await p.mouse.click(T.x,T.y); await p.waitForTimeout(250);
  if(nb.length===4) await p.dispatchEvent('#osTxtSh [data-tz="1.5"]','mousedown'); await p.waitForTimeout(150);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_1.png')});
  const w2=await wid(T.y), z=await p.evaluate(()=>{ const d=nnOsState().dims.find(d=>d.t); return d&&d.z; });
  ok('①文字の窓に大きさ4つ→「大」＝z1.5・画面の文字が太く大きく', nb.join()==='小,中,大,特大'&&z===1.5&&w2>w1*1.4, {nb,z,w1,w2});
  const sh0=await p.evaluate(()=>document.getElementById('osTxtSh').classList.contains('on'));
  /* ★§1786 文字は写真の上に直接入力＝文字の上は入力欄。動かすのは左上の印 */ const GP=await p.evaluate(()=>nnOsTGrip()); await p.mouse.move(GP.x,GP.y); await p.mouse.down(); await p.mouse.move(GP.x,GP.y+120,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const k=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); return nnOsFit().s; });
  const t2=await p.evaluate(()=>{ const d=nnOsState().dims.find(d=>d.t); return {y:d.a.y,s:d.s,sh:document.getElementById('osTxtSh').classList.contains('on')}; });
  ok('②窓が出ている文字をそのままつまんで動かせる', sh0&&Math.abs(t2.y-(300+120/k))<4&&t2.s==='立上り'&&t2.sh, {sh0,t2,k});   /* ★§1774 つまんで動かしても窓は開いたまま（前は確定して閉じた） */
  await p.press('#osTxtV','Enter'); await p.waitForTimeout(600);
  // ③ 🎤
  await p.click('#osTxt'); await p.waitForTimeout(100);
  const A=await scr(130,450), B=await scr(420,450); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const hasMic=await p.evaluate(()=>!!document.getElementById('osMic'));
  await p.evaluate(()=>{ window.__said.push('五百'); }); if(hasMic) await p.click('#osMic',{timeout:3000}); await p.waitForTimeout(400);
  const v3=await p.evaluate(()=>({v:nnOsState().dims.filter(d=>!d.t).map(d=>d.v), sh:document.getElementById('osDimSh').classList.contains('on')}));
  ok('③寸法の窓の🎤で「五百」→その線に 500', hasMic&&v3.v[0]===500&&!v3.sh, v3);
  // ④ 自動
  const hasA=await p.evaluate(()=>!!document.getElementById('osMicAuto')); if(hasA) await p.click('#osMicAuto');
  await p.evaluate(()=>{ window.__said.push('1200'); window.__started=0; });
  const C=await scr(130,560), D=await scr(420,560); await p.mouse.move(C.x,C.y); await p.mouse.down(); await p.mouse.move(D.x,D.y,{steps:6}); await p.mouse.up();
  await p.waitForTimeout(60); const foc=await p.evaluate(()=>document.activeElement&&document.activeElement.id); await p.waitForTimeout(400);
  const v4=await p.evaluate(()=>({v:nnOsState().dims.filter(d=>!d.t).map(d=>d.v), st:window.__started}));
  ok('④「線を引いたら声で入れる」ON＝線を引くだけで 1200 が入る（キーボードは出さない）', hasA&&v4.v[1]===1200&&v4.st===1&&foc!=='osDimV', {v4,foc});
  if(SHOT){ await p.evaluate(()=>{ window.__said.push(undefined); }); const E=await scr(130,200), F=await scr(420,200); await p.mouse.move(E.x,E.y); await p.mouse.down(); await p.mouse.move(F.x,F.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(30); await p.screenshot({path:SHOT.replace('.png','_2.png')}); }
  const cases=[['五百',500],['千二百',1200],['1.5メートル',1.5],['30センチ',30],['にせんごひゃく',2500],['２５００ミリ',2500],['三百五十',350],['こんにちは',null]];
  const got=await p.evaluate(c=>typeof nnJaNum==='function'?c.map(x=>nnJaNum(x[0])):null,cases);
  ok('⑤言葉から数字（五百/千二百/1.5メートル→1.5/30センチ→30/にせんごひゃく/２５００ミリ/三百五十/数字なし）', got&&cases.every((c,i)=>got[i]===c[1]), got);
  const dc=[['1点5',1.5],['いってんご',1.5],['2.75',2.75],['一点二',1.2],['にてんごメートル',2.5],['1。5',1.5]];
  const g6=await p.evaluate(c=>typeof nnJaNum==='function'?c.map(x=>nnJaNum(x[0])):null,dc);
  const u6=await p.evaluate(()=>typeof nnJaUnit==='function'?['1.5メートル','30センチ','500ミリ','500'].map(nnJaUnit):null);
  ok('⑥小数点（1点5/いってんご/2.75/一点二/にてんごメートル/1。5）と単位（m/cm/mm/なし）', g6&&dc.every((c,i)=>g6[i]===c[1])&&JSON.stringify(u6)===JSON.stringify(['m','cm','mm',null]), {g6,u6});
  // ⑦ 単位ボタン＋小数をキーボードで
  await p.evaluate(()=>{ if(document.getElementById('osDimSh').classList.contains('on')) document.getElementById('osDimOk').click(); });
  await p.click('#osMicAuto'); const G=await scr(130,120), H=await scr(420,120); await p.mouse.move(G.x,G.y); await p.mouse.down(); await p.mouse.move(H.x,H.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(200);
  const hasU=await p.evaluate(()=>!!document.querySelector('#osDimSh [data-un="m"]'));
  if(hasU) await p.dispatchEvent('#osDimSh [data-un="m"]','mousedown');
  const box=await p.evaluate(()=>{ const r=document.getElementById('osDimSh').getBoundingClientRect(); return {l:Math.round(r.left),r:Math.round(r.right),W:document.documentElement.clientWidth}; });
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_3.png')});
  await p.fill('#osDimV','1.5'); await p.press('#osDimV','Enter'); await p.waitForTimeout(150);
  const L7=await p.evaluate(()=>{ const d=nnOsState().dims.filter(d=>!d.t); const l=d[d.length-1]; return {v:l.v,u:l.u}; });
  ok('⑦単位「m」を押して 1.5 と打つ＝その線は 1.5m（小数も入る）', L7.v===1.5&&L7.u==='m', L7);
  ok('⑧寸法の窓がスマホの画面からはみ出さない（縦）', box.l>=0&&box.r<=box.W, box);
  await p.setViewportSize({width:852,height:393}); await p.waitForTimeout(900);
  await p.evaluate(()=>{ const d=nnOsState().dims; }); const I=await scr(130,300), J=await scr(420,300); await p.mouse.move(I.x,I.y); await p.mouse.down(); await p.mouse.move(J.x,J.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(250);
  const box2=await p.evaluate(()=>{ const sh=document.getElementById('osDimSh'), r=sh.getBoundingClientRect(), ph=document.getElementById('osCv').getBoundingClientRect(); return {on:sh.classList.contains('on'),l:Math.round(r.left),r:Math.round(r.right),pl:Math.round(ph.left),pr:Math.round(ph.right)}; });
  ok('⑨横向きでも寸法の窓が写真の枠からはみ出さない', box2.on&&box2.l>=box2.pl-1&&box2.r<=box2.pr+1, box2);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_4.png')});
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
