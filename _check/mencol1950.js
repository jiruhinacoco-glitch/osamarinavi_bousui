/* ★§1950 寸法写真作成：面積の色は名前で決めない。右の色ボタンで本人が決める
   ①青を選んで「平場」を作る＝名札は青（赤にならない）・絵にも青で出る ②名前を「立上り」に変えても青のまま
   ③名札を開いたまま緑を押す＝その名札が緑に・絵も緑／「戻る」で青に戻る ④紫を選んで「その他」の名前で作る＝紫（緑にならない）
   ⑤線の色は変わらない（黒のまま） ⑥スマホ（指）：名札を開いて色を指で押すと変わる
   色は絵（canvas）の点を自分で数えて確かめる。使い方: node _check/mencol1950.js [camera.html の代わり]　SHOT=前置き で画面写し */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
const BLUE='#1a4fd0', GREEN='#1c9e3c', RED='#ff2d2d', PUR='#8a2be2', SKY='#20a8e0';
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const open=async(o,ctx)=>{ const p=ctx?await ctx.newPage():await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
   await p.evaluate(()=>{ const S=nnOsState(); S.dims.push({a:{x:300,y:150},b:{x:300,y:1050},v:'7200',c:'#111111'},{a:{x:300,y:700},b:{x:1000,y:700},v:'700',c:'#111111'},{a:{x:1200,y:200},b:{x:1200,y:900},v:'3000',c:'#111111'},{a:{x:1200,y:900},b:{x:1500,y:900},v:'500',c:'#111111'}); });
   return p; };
 /* 絵の中で、その色（±12）の点がいくつあるか */
 const cnt=(p)=>p.evaluate(()=>{ const cv=document.getElementById('osCv'), d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data, C={b:[26,79,208],g:[28,158,60],r:[255,45,45],p:[138,43,226],s:[32,168,224]}, o={b:0,g:0,r:0,p:0,s:0};
   for(let i=0;i<d.length;i+=4){ for(const k in C){ const c=C[k]; if(Math.abs(d[i]-c[0])<13&&Math.abs(d[i+1]-c[1])<13&&Math.abs(d[i+2]-c[2])<13) o[k]++; } } return o; });
 const T=(p)=>p.evaluate(()=>nnOsState().dims.filter(l=>l.k==='m').map(l=>({s:l.s,c:l.c})));
 const L=(p)=>p.evaluate(()=>nnOsState().dims.filter(l=>!l.t).map(l=>l.c).join());
 try{
  let p=await open({viewport:{width:1440,height:830}});
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  const tap=async(x,y)=>{ const q=await scr(x,y); await p.mouse.click(q.x,q.y); await p.waitForTimeout(200); };
  await p.click('#osPn [data-col="'+BLUE+'"]'); await p.click('#osMen'); await tap(300,400); await tap(650,700);
  await p.click('#osMenSh [data-mk="平場"]'); await p.waitForTimeout(250);
  let t=await T(p), c=await cnt(p); ok('①青を選んで「平場」＝名札は青（赤ではない）・絵にも青で出る', t.length===1&&t[0].c===BLUE&&c.b>60&&c.r===0, {t,c});
  await p.click('#osMenSh [data-mk="立上り"]'); await p.waitForTimeout(200); t=await T(p); c=await cnt(p);
  ok('②名前を「立上り」に変えても青のまま（水色にならない）', t[0].s==='立上り'&&t[0].c===BLUE&&c.b>60&&c.s===0, {t,c});
  await p.click('#osPn [data-col="'+GREEN+'"]'); await p.waitForTimeout(200); t=await T(p); c=await cnt(p); const g1=t[0].c===GREEN&&c.g>60&&c.b===0;
  if(SHOT) await p.screenshot({path:SHOT+'_pc.png'});
  await p.click('#osUndo').catch(()=>{}); await p.waitForTimeout(250); const t2=await T(p);
  ok('③名札を開いたまま緑を押す＝名札が緑に・絵も緑／「戻る」で青に戻る', g1&&t2[0].c===BLUE, {t,c,戻る:t2});
  /* 「戻る」のあと名札が閉じていることも開いたままのこともあるので、面積の道具が「選ぶ前」になるようにそろえる */
  if(await p.evaluate(()=>/面積：/.test(document.getElementById('osMenF').textContent)===false&&document.getElementById('osMen').classList.contains('on'))) await p.click('#osMenNo');
  if(!await p.evaluate(()=>document.getElementById('osMen').classList.contains('on'))) await p.click('#osMen');
  await p.click('#osPn [data-col="'+PUR+'"]'); await tap(1200,500); await tap(1350,900);
  await p.click('#osMenOt'); await p.fill('#osMenNI','庇'); await p.click('#osMenNOk'); await p.waitForTimeout(250); t=await T(p); c=await cnt(p);
  ok('④紫を選んで「その他」の名前（庇）で作る＝紫（緑にならない）', t.length===2&&t[1].s==='庇'&&t[1].c===PUR&&c.p>60&&c.g===0, {t,c});
  const ls=await L(p); ok('⑤線の色は変わらない（4本とも黒のまま）', ls==='#111111,#111111,#111111,#111111', ls);
  await p.close();
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:SHOT?2:1}); p=await open(null,ctx);
  const scr2=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  await p.locator('#osPn [data-col="'+BLUE+'"]').tap(); await p.locator('#osMen').tap(); await p.waitForTimeout(200);
  for(const q of [[300,400],[650,700]]){ const s=await scr2(q[0],q[1]); await p.touchscreen.tap(s.x,s.y); await p.waitForTimeout(250); }
  await p.locator('#osMenSh [data-mk="平場"]').tap(); await p.waitForTimeout(250); const s1=await T(p);
  await p.locator('#osPn [data-col="'+GREEN+'"]').tap(); await p.waitForTimeout(250); const s2=await T(p), c2=await cnt(p);
  ok('⑥スマホ：青で作る → 名札を開いたまま緑を指で押す＝緑に変わる', s1.length===1&&s1[0].c===BLUE&&s2[0].c===GREEN&&c2.g>20, {s1,s2,c2});
  if(SHOT) await p.screenshot({path:SHOT+'_sp.png'});
  await ctx.close();
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
