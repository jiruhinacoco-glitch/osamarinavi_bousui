/* ★§1909 寸法写真作成：面積（引いた線を選んで 平場／立上り の面積を出す）
   ①「面積」→線を2本タップ→帯に式と面積（7200×700＝5.04㎡）→「平場」→名札ができる
   ②合計の欄に 平場 5.04 が出る ③線の数字を直すと面積も変わる（800→5.76）
   ④名札をタップ→帯が開く→「立上り」に変えられる→「消す」で消える→「戻る」で戻る
   ⑤3本（1640・500・110）＝立上りだけ（平場は出ない）・(1640＋500)×110＝0.24㎡
   ⑥スマホ（指）：線をタップして選べる・帯とボタンが写真の枠からはみ出さない・道具の列が重ならない
   ⑦（§1910）名札の帯が開いている間、塗りの四すみの丸をつまんで形を変えられる（面積の数字は変わらない・戻るで戻る）
   ⑧（§1913）単位：m・cm・mm・単位なしが混ざっても同じ面積／単位なしの読み方を帯で選べる／式は打ったとおりに出る
   検算はこの検査の中で自分で掛け算した値と突き合わせる。使い方: node _check/menseki1909.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const setup=async(o)=>{ const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400); return p; };
 try{
  let p=await setup({viewport:{width:1440,height:830}});
  if(!(await p.$('#osMen'))){ ok('「面積」のボタンがある',false); throw new Error('no button'); }
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  const drag=async(A,B)=>{ await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:8}); await p.mouse.up(); await p.waitForTimeout(250); };
  const enter=async(v)=>{ await p.fill('#osDimV',String(v)); await p.press('#osDimV','Enter'); await p.waitForTimeout(500); };
  const line=async(a,bb,v)=>{ await drag(await scr(a[0],a[1]),await scr(bb[0],bb[1])); await enter(v); };
  const tap=async(x,y)=>{ const q=await scr(x,y); await p.mouse.click(q.x,q.y); await p.waitForTimeout(200); };
  const D=()=>p.evaluate(()=>JSON.parse(JSON.stringify(nnOsState().dims)));
  const bar=()=>p.evaluate(()=>({on:document.getElementById('osMenSh').classList.contains('on'), t:document.getElementById('osMenF').textContent, vis:[].filter.call(document.querySelectorAll('#osMenSh button'),x=>x.offsetParent).map(x=>x.textContent)}));
  const tot=()=>p.evaluate(()=>(document.getElementById('osYkT')||{}).textContent||'');
  await line([300,150],[300,1050],7200); await line([300,700],[1000,700],700);
  await p.click('#osMen'); await tap(300,400); await tap(650,700);
  let B=await bar(); const want=(7200*700/1e6).toFixed(2);
  ok('①線を2本タップ＝帯に式と面積（'+want+'㎡）・「平場」「立上り」が出る', B.on&&B.t.includes(want)&&B.vis.includes('平場')&&B.vis.includes('立上り'), B);
  let n0=(await D()).length; await p.click('#osMenSh [data-mk="平場"]'); await p.waitForTimeout(200);
  let d=await D(), tg=d.find(x=>x.k==='m');
  ok('①「平場」を押す＝名札が1つできる（線は増えない）', d.length===n0+1&&tg&&tg.s==='平場'&&tg.ln.length===2&&d.filter(x=>!x.t).length===2, tg);
  ok('②合計の欄に 平場 '+want+' が出る', (await tot()).includes('平場'+want), await tot());
  await p.click('#osMen');   // 面積をやめる → 数字を直す
  await tap(650,700); await p.waitForTimeout(300); const op=await p.evaluate(()=>document.getElementById('osDimSh').classList.contains('on'));
  let T3=''; if(op){ await enter(800); T3=await tot(); }
  ok('③線の数字を 700→800 に直す＝面積も '+(7200*800/1e6).toFixed(2)+' に変わる', T3.includes('平場'+(7200*800/1e6).toFixed(2)), {op,T3});
  d=await D(); const ti=d.findIndex(x=>x.k==='m'); await tap(d[ti].a.x,d[ti].a.y);
  B=await bar(); ok('④名札をタップ＝帯が開く（消す が出る）', B.on&&B.vis.includes('消す'), B);
  await p.click('#osMenSh [data-mk="立上り"]'); await p.waitForTimeout(150); d=await D();
  ok('④「立上り」に変えられる', d.find(x=>x.k==='m').s==='立上り'&&(await tot()).includes('立上り'+(7200*800/1e6).toFixed(2)), await tot());
  await p.click('#osMenDel'); await p.waitForTimeout(150); d=await D(); const gone=!d.some(x=>x.k==='m');
  await p.click('#osUndo'); await p.waitForTimeout(150); d=await D();
  ok('④「消す」で消える・「戻る」で戻る', gone&&d.some(x=>x.k==='m'), {gone});
  await line([500,250],[1300,250],1640); await line([1300,250],[1500,400],500); await line([1400,500],[1400,600],110);
  await p.click('#osMen'); await tap(900,250); await tap(1400,325); await tap(1400,550);
  B=await bar(); const w5=((1640+500)*110/1e6).toFixed(2);
  ok('⑤3本＝立上りだけ（平場は出ない）・(1640＋500)×110＝'+w5+'㎡', B.t.includes(w5)&&B.vis.includes('立上り')&&!B.vis.includes('平場'), B);
  await p.click('#osMenSh [data-mk="立上り"]'); await p.waitForTimeout(150); d=await D();
  ok('⑤名札が2つになる', d.filter(x=>x.k==='m').length===2, d.filter(x=>x.k==='m').map(x=>x.s));
  const png=await p.evaluate(()=>{ try{ return typeof exportCanvas==='function'?exportCanvas().width:-1; }catch(e){ return String(e); } });
  ok('⑤送る画像が作れる（落ちない）', png===-1||png>0, png);
  // §1910 塗りの四すみをつまんで面に合わせる
  const h3=await p.evaluate(()=>{ const h=document.getElementById('osMenH'); return {ed:document.getElementById('osMenSh').classList.contains('ed'), hv:!!h&&!!h.offsetParent}; });
  ok('⑦名札を作った直後＝帯が開いたまま（3本の名札は塗りが無い＝「○をつまむと…」は出さない）', h3.ed&&!h3.hv, h3);
  d=await D(); const t7=d.findIndex(x=>x.k==='m'&&x.ln.length===2); await tap(d[t7].a.x,d[t7].a.y);
  const hv=await p.evaluate(()=>{ const h=document.getElementById('osMenH'); return !!h&&!!h.offsetParent; });
  const totB=await tot(); await drag(await scr(1000,150),await scr(900,300)); d=await D(); const q7=d[t7].q;
  ok('⑦四すみの丸をつまむ＝その角だけ動く（残り3つは元のまま）・案内が出ている', hv&&q7&&q7.length===4&&Math.abs(q7[3].x-900)<6&&Math.abs(q7[3].y-300)<6&&Math.abs(q7[0].x-300)<1&&Math.abs(q7[1].y-1050)<1&&Math.abs(q7[2].x-1000)<1, {hv,q7});
  ok('⑦塗りの形を変えても面積の数字は変わらない', (await tot())===totB&&totB.length>0, [totB,await tot()]);
  await p.click('#osUndo'); await p.waitForTimeout(150); d=await D();
  ok('⑦「戻る」1回で形が元に戻る', !d[t7].q, d[t7].q);
  await p.close();
  // §1913 単位（mm・cm・m）の整合
  { p=await setup({viewport:{width:1440,height:830}});
    const scrU=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
    const tapU=async(x,y)=>{ const q=await scrU(x,y); await p.mouse.click(q.x,q.y); await p.waitForTimeout(180); };
    const barU=()=>p.evaluate(()=>({t:document.getElementById('osMenF').textContent, un:!!document.getElementById('osMenU')&&!!document.getElementById('osMenU').offsetParent, on:[].filter.call(document.querySelectorAll('#osMenU .on'),x=>x.offsetParent).map(x=>x.textContent)}));
    // 縦の線（x=200,500,800,1100,1400）と横の線（y=1000 の5本）。組ごとに単位を変える
    await p.evaluate(()=>{ const S=nnOsState(), V=(x,v,u)=>S.dims.push({a:{x:x,y:150},b:{x:x,y:800},v:v,u:u,c:'#1a4fd0'}), H=(x,v,u)=>S.dims.push({a:{x:x-100,y:1000},b:{x:x+100,y:1000},v:v,u:u,c:'#ff2d2d'});
      V(200,'7.2','m'); H(200,'0.7','m'); V(500,'7.2','m'); H(500,'700',''); V(800,'7.2',''); H(800,'0.7',''); V(1100,'720','cm'); H(1100,'70','cm'); V(1400,'7200','mm'); H(1400,'0.7','m'); document.getElementById('osMen').click(); });
    const W='5.04', pair=async x=>{ await tapU(x,450); await tapU(x,1000); const B=await barU(); await tapU(x,450); await tapU(x,1000); return B; };
    let B1=await pair(200); ok('⑧m と m（7.2m × 0.7m）＝'+W+'㎡・式は打ったとおり・単位の選択は出ない', B1.t.includes('7.2m × 0.7m')&&B1.t.includes(W)&&!B1.un, B1);
    let B2=await pair(500); ok('⑧m と 単位なし（7.2m × 700）＝'+W+'㎡・単位なしは mm として読む（mm が選ばれている）', B2.t.includes('7.2m × 700 ')&&B2.t.includes(W)&&B2.un&&B2.on.join()==='mm', B2);
    let B4=await pair(1100); ok('⑧cm と cm（720cm × 70cm）＝'+W+'㎡', B4.t.includes('720cm × 70cm')&&B4.t.includes(W), B4);
    let B5=await pair(1400); ok('⑧mm と m（7200mm × 0.7m）＝'+W+'㎡', B5.t.includes('7200mm × 0.7m')&&B5.t.includes(W), B5);
    await tapU(800,450); await tapU(800,1000); let B3=await barU();
    const mmA=(7.2*0.7/1e6).toFixed(2);
    ok('⑧単位なしどうし（7.2 × 0.7）は、はじめ mm（'+mmA+'㎡）', B3.t.includes('7.2 × 0.7')&&B3.t.includes(mmA+'㎡')&&B3.un, B3);
    await p.click('#osMenU [data-mu="m"]'); await p.waitForTimeout(150); B3=await barU();
    ok('⑧「m」を押す＝7.2m × 0.7m ＝'+W+'㎡', B3.t.includes('7.2m × 0.7m')&&B3.t.includes(W)&&B3.on.join()==='m', B3);
    await p.click('#osMenSh [data-mk="平場"]'); await p.waitForTimeout(200);
    const T8=await p.evaluate(()=>({du:nnOsState().dims.find(x=>x.k==='m').du, tot:(document.getElementById('osYkT')||{}).textContent||''}));
    ok('⑧名札と合計も同じ（平場'+W+'）・名札が単位 m を覚えている', T8.du==='m'&&T8.tot.includes('平場'+W), T8);
    await p.click('#osMenU [data-mu="mm"]'); await p.waitForTimeout(150); const T9=await p.evaluate(()=>(document.getElementById('osYkT')||{}).textContent||'');
    await p.click('#osUndo'); await p.waitForTimeout(150); const T10=await p.evaluate(()=>(document.getElementById('osYkT')||{}).textContent||'');
    ok('⑧名札の単位をあとから mm に変える＝'+mmA+'・「戻る」で '+W+' に戻る', T9.includes('平場'+mmA)&&T10.includes('平場'+W), [T9,T10]);
    await p.close(); }
  // スマホ（指）
  for(const vp of [{width:393,height:852},{width:852,height:393}]){
   p=await setup({viewport:vp,deviceScaleFactor:2,isMobile:true,hasTouch:true});
   const scr2=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
   const touch=(x,y)=>p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'); const f=t=>cv.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,buttons:t==='pointerup'?0:1})); f('pointerdown'); f('pointerup'); },[x,y]);
   await p.evaluate(()=>{ const S=nnOsState(); S.dims.push({a:{x:300,y:150},b:{x:300,y:1050},v:'7200',c:'#1a4fd0'},{a:{x:300,y:700},b:{x:1000,y:700},v:'700',c:'#ff2d2d'}); document.getElementById('osMen').click(); });
   await p.waitForTimeout(300);
   let q=await scr2(300,400); await touch(q.x,q.y); q=await scr2(650,700); await touch(q.x,q.y); await p.waitForTimeout(250);
   const M=await p.evaluate(()=>{ const R=e=>{ const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom}; }; const ph=R(document.getElementById('osPh')), sh=R(document.getElementById('osMenSh'));
     const bs=[].filter.call(document.querySelectorAll('#osMenSh button'),x=>x.offsetParent).map(R), tl=[].filter.call(document.querySelectorAll('#osTl button'),x=>x.offsetParent).map(R);
     return {t:document.getElementById('osMenF').textContent, ph, sh, bs, tl, vw:document.documentElement.clientWidth, vh:document.documentElement.clientHeight}; });
   const tag=vp.width<vp.height?'縦':'横';
   ok('⑥スマホ'+tag+'：指で線を2本選べる（5.04㎡）', M.t.includes('5.04'), M.t);
   ok('⑥スマホ'+tag+'：帯が写真の枠・画面からはみ出さない', M.sh.l>=M.ph.l-0.5&&M.sh.r<=M.ph.r+0.5&&M.sh.b<=Math.min(M.ph.b,M.vh)+0.5&&M.sh.t>=M.ph.t-0.5&&M.bs.every(x=>x.l>=M.sh.l&&x.r<=M.sh.r+0.5), {sh:M.sh,ph:M.ph});
   const tlOk=M.tl.every((x,i)=>x.t>=M.ph.t-0.5&&x.b<=Math.min(M.ph.b,M.vh)+0.5&&(i===0||x.t>=M.tl[i-1].b-0.5));
   ok('⑥スマホ'+tag+'：道具の列（'+M.tl.length+'個）が写真の枠に収まり重ならない', tlOk, M.tl.map(x=>[Math.round(x.t),Math.round(x.b)]).concat([[Math.round(M.ph.t),Math.round(M.ph.b)]]));
   const hitTl=M.tl.some(x=>!(x.r<M.sh.l||x.l>M.sh.r||x.b<M.sh.t||x.t>M.sh.b));
   ok('⑥スマホ'+tag+'：帯が道具の列に重ならない', !hitTl, {sh:M.sh});
   await p.screenshot({path:'/tmp/claude-0/s/589050915223/scratchpad/men_'+tag+'.png'}).catch(()=>{});
   await p.close();
  }
 }catch(e){ console.log('★NG 途中で止まった '+e.message.slice(0,200)); NG++; }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部○'); process.exit(NG?1:0);
})();
