// 道具（○／★NG は出さない）：スマホ幅で各ページを開き、「送れる箱」を全部ならべる。
//   弾み止め（overscroll-behavior）が無い「いちばん外側の送れる箱」を見つけるために使う。 使い方: node _check/_tools/hazumi_scan.js [ページ名…]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const PAGES=process.argv.slice(2).length?process.argv.slice(2):['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});
 for(const pg of PAGES){ const p=await ctx.newPage(); await p.goto('http://localhost:8899/'+pg+'.html'); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const out=[]; const root=document.scrollingElement;
    const rs=getComputedStyle(document.documentElement), bs=getComputedStyle(document.body);
    out.push('画面全体: 高さ'+root.scrollHeight+'/'+root.clientHeight+' 幅'+root.scrollWidth+'/'+root.clientWidth+' html='+rs.overflowY+'/'+rs.overflowX+' body='+bs.overflowY+'/'+bs.overflowX+' 弾み='+rs.overscrollBehaviorY);
    document.querySelectorAll('body *').forEach(e=>{ const cs=getComputedStyle(e); const sy=/auto|scroll/.test(cs.overflowY), sx=/auto|scroll/.test(cs.overflowX); if(!sy&&!sx) return; if(!e.clientWidth||!e.clientHeight) return;
      const ny=sy&&e.scrollHeight>e.clientHeight+1, nx=sx&&e.scrollWidth>e.clientWidth+1; if(!ny&&!nx) return;
      let outer=false; for(let q=e.parentElement;q&&q!==document.documentElement;q=q.parentElement){ const c=getComputedStyle(q); if(ny&&/auto|scroll/.test(c.overflowY)&&q.scrollHeight>q.clientHeight+1){ outer=true; break; } }
      out.push((ny?'縦':'')+(nx?'横':'')+' '+e.tagName+(e.id?'#'+e.id:'')+'.'+String(e.className).slice(0,40)+' 弾み='+cs.overscrollBehaviorY+'/'+cs.overscrollBehaviorX+(outer?' (内側)':'')+' '+e.clientWidth+'x'+e.clientHeight); });
    return out; });
  console.log('== '+pg); r.forEach(x=>console.log('  '+x)); await p.close(); }
 await b.close(); })();
