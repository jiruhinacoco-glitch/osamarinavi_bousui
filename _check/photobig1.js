// ★§1688 現場記録帳（スマホの一覧表示）：写真を大きく見る画面の ✕・◀ ▶・「✕ 閉じる」が 画面の上で 40px 以上ある
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'kirokucho_demo.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']) for(const mob of [false,true]){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500); if(mob){ await p.evaluate(()=>nnToggleView()); await p.waitForTimeout(1200); }
  const r=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=800; c.height=600; const u=c.toDataURL();
   nnPhotoView({id:'x',name:'テスト'},[{url:u,name:'写真A'},{url:u,name:'写真B'}],0);
   const H=document.documentElement, real=(H.clientWidth>H.clientHeight)?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height), s=real/H.clientWidth;
   const ov=document.getElementById('nnPhotoBig'); const bad=[], all=[];
   ov.querySelectorAll(':scope > button').forEach(e=>{ const r=e.getBoundingClientRect(); const w=Math.round(r.width*s), h=Math.round(r.height*s); all.push(e.textContent.trim().slice(0,4)+w+'x'+h); if(Math.min(w,h)<40) bad.push(e.textContent.trim().slice(0,4)+' '+w+'x'+h);
     const hh=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); if(!(hh&&(hh===e||e.contains(hh)))) bad.push(e.textContent.trim().slice(0,4)+' 上に何か'); });
   const img=ov.querySelector('img').getBoundingClientRect(); return {bad, all:all.join(' '), imgW:Math.round(img.width)}; });
  const tag=dev+(mob?'（スマホ表示）':'（一覧表示）');
  if(r.bad.length){ ng++; console.log('★NG',tag,'小さい／押せない',r.bad.join(' , ')); } else console.log('○',tag,r.all);
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
