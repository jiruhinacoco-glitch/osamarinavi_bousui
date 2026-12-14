// 道具（巡回用）：スマホ幅で各ページのボタンを1つずつ押し、開いた画面ごとに
//   A) 画面全体が横にはみ出していないか（横に引っぱれる原因）
//   B) 縦に送れる箱（中身がはみ出している箱）を指でなぞったら、実際に送れるか（弾み止めで送れなくなっていないか）
//   を調べる。 使い方: node _check/_tools/hazumi_crawl.js [ページ名…]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const PAGES=process.argv.slice(2).length?process.argv.slice(2):['index','kirokucho_demo','zumen_sekisan','genba_map_v36','hacchu','kokkosho','camera','library','shiyo_toroku','yougo','zairyo_toroku'];
const MAX=+process.env.MAX||22;
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); let bad=0, seen=0;
 const probe=async(p,cdp,label)=>{
   const st=await p.evaluate(()=>{ const root=document.scrollingElement, rs=getComputedStyle(document.documentElement), bs=getComputedStyle(document.body);
     const W=document.documentElement.clientWidth, H=document.documentElement.clientHeight;
     const wide=root.scrollWidth>root.clientWidth+2&&rs.overflowX!=='hidden'&&!(rs.overflowX==='visible'&&bs.overflowX==='hidden');
     const boxes=[]; document.querySelectorAll('body *').forEach((e,i)=>{ const cs=getComputedStyle(e); if(!/auto|scroll/.test(cs.overflowY)) return; if(e.scrollHeight<=e.clientHeight+30||e.clientHeight<80) return;
       const r=e.getBoundingClientRect(); const x=Math.min(W-10,Math.max(10,r.left+r.width/2)), y=Math.min(H-10,Math.max(10,r.top+Math.min(r.height,H-r.top)/2)); if(r.width<60||r.top>H-40||r.bottom<40) return;
       const top=document.elementFromPoint(x,y); if(!top||!e.contains(top)) return; if(top.closest('input,select,textarea,canvas')) return;
       e.scrollTop=0; e.setAttribute('data-crawl',String(i)); boxes.push({i:String(i),x,y,name:e.tagName+(e.id?'#'+e.id:'')+'.'+String(e.className).slice(0,30)}); });
     return {wide,sw:root.scrollWidth,cw:root.clientWidth,boxes:boxes.slice(0,4)}; });
   if(st.wide){ bad++; console.log('  ★横にはみ出し '+label+' 幅'+st.sw+'/'+st.cw); }
   for(const bx of st.boxes){ seen++;
     const before=await p.evaluate(()=>[...document.querySelectorAll('[data-crawl]')].map(e=>e.scrollTop).join(','));
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bx.x,y:bx.y+40}]});
     for(let k=1;k<=6;k++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:bx.x,y:bx.y+40-k*20}]});
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await p.waitForTimeout(250);
     const after=await p.evaluate(()=>[...document.querySelectorAll('[data-crawl]')].map(e=>e.scrollTop).join(','));
     if(before===after){ bad++; console.log('  ★送れない '+label+' → '+bx.name); } }
   await p.evaluate(()=>document.querySelectorAll('[data-crawl]').forEach(e=>e.removeAttribute('data-crawl'))); };
 for(const pg of PAGES){ const url='http://localhost:8899/'+pg+'.html'; console.log('== '+pg);
   let p=await ctx.newPage(); await p.goto(url); await p.waitForTimeout(2200); let cdp=await ctx.newCDPSession(p);
   await probe(p,cdp,'最初の画面');
   const n=await p.evaluate(()=>{ let k=0; document.querySelectorAll('button,[onclick],.ni').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width<8||r.height<8||r.bottom<0||r.top>document.documentElement.clientHeight) return; if(e.closest('a[href]')||/location|href|history\.back|window\.open|print/.test(e.getAttribute('onclick')||'')) return; if(e.disabled) return; e.setAttribute('data-crawlbtn',String(k++)); }); return k; });
   await p.close();
   for(let i=0;i<Math.min(n,MAX);i++){ p=await ctx.newPage(); p.on('dialog',d=>d.dismiss().catch(()=>{})); await p.goto(url); await p.waitForTimeout(1500); cdp=await ctx.newCDPSession(p);
     const lab=await p.evaluate(i=>{ let k=0, hit=null; document.querySelectorAll('button,[onclick],.ni').forEach(e=>{ const r=e.getBoundingClientRect(); if(r.width<8||r.height<8||r.bottom<0||r.top>document.documentElement.clientHeight) return; if(e.closest('a[href]')||/location|href|history\.back|window\.open|print/.test(e.getAttribute('onclick')||'')) return; if(e.disabled) return; if(k++===i) hit=e; }); if(!hit) return null; const t=(hit.textContent||hit.getAttribute('aria-label')||hit.id||'').trim().replace(/\s+/g,' ').slice(0,18); try{ hit.click(); }catch(_){ } return t||'(名前なし)'; },i);
     if(lab===null){ await p.close(); continue; } await p.waitForTimeout(700);
     if(!p.url().includes(pg+'.html')){ await p.close(); continue; }
     try{ await probe(p,cdp,'「'+lab+'」を押したあと'); }catch(e){ console.log('  (調べられず '+lab+' '+String(e.message).slice(0,60)+')'); }
     await p.close(); } }
 console.log('調べた箱 '+seen+' ／ 気になる所 '+bad); await b.close(); })();
