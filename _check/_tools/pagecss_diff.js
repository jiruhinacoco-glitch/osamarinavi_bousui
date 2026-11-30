/* 整理（ダイエット）の物差し・全ページ版（2026-11-30・§1608）：前の版と後の版を同じ端末で開き、見えている部品の見た目の値を突き合わせる。
   使い方: node _check/_tools/pagecss_diff.js <前.html> <後.html>   （どちらもリポジトリ直下に置いて http で開く） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const [A,B]=process.argv.slice(2);
const UAP='Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const DEV=[['ph',{viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:UAP},1],['phy',{viewport:{width:844,height:390},isMobile:true,hasTouch:true,userAgent:UAP},1],['pc1366',{viewport:{width:1366,height:768}},0],['pc2000',{viewport:{width:2000,height:1000}},0]];
const P=['display','position','top','left','width','height','margin-top','margin-left','padding-top','padding-left','font-size','font-weight','line-height','color','background-color','background-image','border-top-width','border-top-color','border-radius','box-shadow','text-shadow','opacity','visibility','transform','grid-template-columns','flex-direction','white-space','text-align','z-index','overflow-y','animation-name'];
const snap=p=>p.evaluate(P=>{ const o={}; let i=0; document.querySelectorAll('body *').forEach(e=>{ i++; if(/SCRIPT|STYLE/.test(e.tagName)) return; const cs=getComputedStyle(e); if(cs.display==='none') return;
  const r=e.getBoundingClientRect(); let s=[r.left,r.top,r.width,r.height].map(Math.round).join(',')+'|'; for(const k of P) s+=cs.getPropertyValue(k)+'|';
  for(const ps of ['::before','::after']){ const b=getComputedStyle(e,ps); if(b.content!=='none'&&b.content!=='normal') s+=ps+b.content+b.width+b.height+b.backgroundColor+b.backgroundImage+'|'; }
  o[i+':'+e.tagName+'#'+e.id+'.'+(typeof e.className==='string'?e.className.split(' ').slice(0,2).join('.'):'')]=s; }); return o; },P).catch(()=>({}));
const STEPS={zumen_sekisan:[()=>{ (window.loadSampleSchool||loadSample)(); },()=>setTab('d3'),()=>setTab('wf'),()=>setTab('sec')]};
async function run(b,f,dev,mob){ const ctx=await b.newContext({...dev,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.route('**/*',r=>/localhost:8899/.test(r.request().url())?r.continue():r.abort());
  await ctx.addInitScript(m=>{ if(m) localStorage.setItem('nn_view_mode','mobile'); Math.random=(()=>{let s=7; return ()=>{ s=(s*16807)%2147483647; return s/2147483647; };})(); Date.now=(()=>{const t=Date.UTC(2026,10,30,1);return ()=>t;})(); },mob);
  let p=null; ctx.on('page',x=>{ if(p&&x!==p) x.close().catch(()=>{}); }); p=await ctx.newPage(); p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto('http://localhost:8899/'+f).catch(()=>{}); await p.waitForTimeout(3000); const S={open:await snap(p)};
  const pg=Object.keys(STEPS).find(k=>B.includes(k)||A.includes(k)); let i=0;
  for(const fn of (STEPS[pg]||[])){ await p.evaluate(fn).catch(()=>{}); await p.waitForTimeout(1500); S['s'+(i++)]=await snap(p); }
  await ctx.close(); return S; }
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}); let NG=0,tot=0;
 for(const [nm,dev,mob] of DEV){ const a=await run(b,A,dev,mob), c=await run(b,B,dev,mob);
  for(const st of Object.keys(a)){ const x=a[st],y=c[st]||{}; const ks=new Set([...Object.keys(x),...Object.keys(y)]); const d=[...ks].filter(k=>x[k]!==y[k]); tot+=Object.keys(x).length;
   if(d.length){ NG++; console.log('★NG '+nm+' '+st+' 違い'+d.length+' 例 '+d.slice(0,3).join(' / ')); if(process.env.DETAIL){ console.log('  前 '+(x[d[0]]||'').slice(0,300)); console.log('  後 '+(y[d[0]]||'').slice(0,300)); } } } }
 console.log(NG?'★NG '+NG+'画面で違い':'○ 違い0（見た部品のべ '+tot+'）'); await b.close(); })();
