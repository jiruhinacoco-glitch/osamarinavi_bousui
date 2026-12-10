/* §1930 カメラの入口「写真台帳作成」の用途＝紙芝居（絵4枚・下に黒い帯の文・◀前へ／次へ▶）
   ①絵が出る（読み込めている）・文が出る・「1 / 4」 ②次へで絵と文が変わる・最後で次へが押せない・前へで戻る ③絵を押しても次へ
   ④窓が画面からはみ出さない・窓の中がスクロールしない ⑤ほかの用途（納まり資料）は今までどおり（準備中・矢印なし）
   使い方：node _check/yoto1930.js [ページ]   ※ http://localhost:8899 が要る。直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,200):'')); };
const P=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const v of [{n:'スマホ縦 ',w:390,h:844,m:true},{n:'スマホ横 ',w:740,h:360,m:true},{n:'PC ',w:1366,h:768,m:false}]){
  const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m,deviceScaleFactor:v.m?2:1}); const p=await c.newPage();
  await p.goto('http://localhost:8899/'+P); await p.waitForFunction(()=>document.body.classList.contains('nn-entry')&&document.querySelectorAll('.nnEnCard').length>=4,null,{timeout:20000}); await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelector('.nnYoto[data-yoto="daicho"]').click());
  const st=async()=>{ await p.waitForFunction(()=>{ const i=document.querySelector('#nnYotoW img'); return i&&i.complete; },null,{timeout:5000}).catch(()=>{});
    return p.evaluate(()=>{ const w=document.getElementById('nnYotoW'); if(!w||w.hidden) return null; const q=s=>w.querySelector(s), i=q('img'), cap=q('.cap'), nv=q('.nv'), bx=q('.bx'), r=bx.getBoundingClientRect(), W=document.documentElement.clientWidth, H=document.documentElement.clientHeight;
      return {src:(i.getAttribute('src')||'').replace(/\?.*/,''), ok:!i.hidden&&i.naturalWidth>0, cap:cap&&!cap.hidden?cap.textContent:'', bg:cap?getComputedStyle(cap).backgroundColor:'', n:nv&&!nv.hidden?nv.querySelector('i').textContent:'', pv:nv?q('.pv').disabled:null, nx:nv?q('.nx').disabled:null,
        inW:r.left>=0&&r.right<=W+.5&&r.top>=0&&r.bottom<=H+.5, sc:bx.scrollHeight-bx.clientHeight, no:!q('.no').hidden, ih:Math.round(i.getBoundingClientRect().height)}; }); };
  let a=await st();
  if(!a||!a.n){ ok(false,v.n+'①紙芝居の窓が出る',a); await c.close(); continue; }
  ok(a.ok&&/yoto_daicho_1\.png$/.test(a.src)&&a.cap.length>8&&a.bg==='rgb(17, 17, 17)'&&a.n==='1 / 4'&&a.pv===true&&a.nx===false,v.n+'①1枚目の絵・黒い帯の文・「1 / 4」・前へは押せない',a);
  ok(a.inW&&a.sc<=1&&a.ih>=120,v.n+'④窓が画面の中・窓の中はスクロールなし・絵が見える大きさ',{inW:a.inW,sc:a.sc,ih:a.ih});
  if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'_1.png'});
  await p.click('#nnYotoW .nx'); let b2=await st();
  ok(b2.ok&&/yoto_daicho_2\.png$/.test(b2.src)&&b2.cap!==a.cap&&b2.n==='2 / 4',v.n+'②次へで2枚目（絵も文も変わる）',b2);
  await p.click('#nnYotoW img'); let b3=await st(); ok(b3.ok&&b3.n==='3 / 4',v.n+'③絵を押しても次へ',b3);
  await p.click('#nnYotoW .nx'); let b4=await st(); ok(b4.ok&&b4.n==='4 / 4'&&b4.nx===true&&b4.inW&&b4.sc<=1,v.n+'②4枚目で次へが押せない（窓もはみ出さない）',b4);
  if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'_4.png'});
  await p.click('#nnYotoW .pv'); let b5=await st(); ok(b5.n==='3 / 4',v.n+'②前へで戻る',b5);
  await p.click('#nnYotoW .hd button'); for(const k of ['giji','dim','zumen']){ await p.evaluate(k=>document.querySelector('.nnYoto[data-yoto="'+k+'"]').click(),k); let g=await st(), all=g&&g.ok&&g.n==='1 / 4'&&g.cap.length>8;
    for(let i=2;all&&i<=4;i++){ await p.click('#nnYotoW .nx'); g=await st(); all=g.ok&&g.n===i+' / 4'&&g.cap.length>8&&g.inW&&g.sc<=1; }
    ok(all,v.n+'⑤'+k+' も紙芝居（4枚とも絵が出る・文がある・はみ出さない）',g); await p.click('#nnYotoW .hd button'); }   /* §1931 */
  await c.close(); }
 await b.close(); console.log(ng?('★NG '+ng+' 件'):'全部 ○'); process.exit(ng?1:0); })();
