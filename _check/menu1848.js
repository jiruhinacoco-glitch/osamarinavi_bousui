/* §1848 入口メニューの枠：パソコン・スマホ横向きでも、角の丸い白ふちの枠（平行四辺形ではない）
   使い方：node _check/menu1848.js [before]  （before＝直す前の写し _b_◯◯.html を見る。直す前は★NG） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const B=process.argv[2]==='before';
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
const U=[['仕様・材料','shiyo_toroku','#nnPick .nnPk',true],['カメラ','camera','#nnEntry .nnEnCard',false],['図面・積算','zumen_sekisan','#nnZMenu .zmPk',true],['現場記録帳','kirokucho_demo','#nnKMenu .nnKm',true]];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 for(const [mode,opt] of [['パソコン',{viewport:{width:1600,height:900}}],['スマホ横向き',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
  const c=await b.newContext(opt); if(mode!=='パソコン') await c.addInitScript(()=>{try{localStorage.setItem('nn_view_mode','mobile')}catch(e){}});
  for(const [nm,f,sel,inDesc] of U){ const p=await c.newPage(); const file=(B&&f!=='kirokucho_demo'?'_b_'+f:f)+'.html'+(f==='kirokucho_demo'?'?view=menu':'');
   await p.goto('http://localhost:8899/'+file); await p.waitForFunction(s=>{ const e=document.querySelector(s); return e&&e.getBoundingClientRect().width>40; },sel,{timeout:20000}).catch(()=>{}); await p.waitForTimeout(600);
   const m=await p.evaluate(sel=>{ const E=[...document.querySelectorAll(sel)].filter(e=>e.getBoundingClientRect().width>40); return E.map(e=>{ const cs=getComputedStyle(e,'::before'), r=e.getBoundingClientRect(), sm=e.querySelector('small'), sr=sm&&getComputedStyle(sm).display!=='none'?sm.getBoundingClientRect():null;
     const bot=r.bottom-parseFloat(cs.bottom||0);   /* 枠（::before）の下端 */
     return {tf:cs.transform, rad:parseFloat(cs.borderTopLeftRadius)||0, ring:/rgb\(255, 255, 255\)/.test(cs.boxShadow), in:sr?(sr.height>0&&sr.bottom<=bot+1&&sr.left>=r.left-1&&sr.right<=r.right+1):null, w:Math.round(r.width)}; }); },sel);
   const shape=m.length>0&&m.every(x=>(x.tf==='none'||x.tf==='matrix(1, 0, 0, 1, 0, 0)')&&x.rad>=3&&x.ring);
   ok(mode+'・'+nm+'：枠は角の丸い白ふち（'+m.length+'枚とも。ななめの平行四辺形ではない）', shape, m.slice(0,2));
   if(inDesc&&!(mode==='スマホ横向き'&&f==='zumen_sekisan')) ok(mode+'・'+nm+'：説明の帯が枠の中に入っている', m.length>0&&m.every(x=>x.in===true), m.slice(0,2));
   await p.close(); }
  await c.close(); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); })();
