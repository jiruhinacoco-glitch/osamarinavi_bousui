// ★§1680 用語集（スマホ）：★ と 🔊 の押せる所が約40px角ある／となりの行・となりのボタンを取らない／実際にタップで★が付く
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'yougo.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 const ok=(c,m,d)=>{ if(c) console.log('○',m); else { ng++; console.log('★NG',m,d||''); } };
 for(const dev of ['iPhone 13','iPhone 13 landscape','iPhone SE']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block',hasTouch:true}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
  const r=await p.evaluate(()=>{ const vh=document.documentElement.clientHeight; const rows=[...document.querySelectorAll('.trow')].filter(t=>{ const r=t.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2, r.bottom+10); return r.top>0 && h && h.closest('.trow,.list,#list,main'); }).slice(0,4); /* 下のナビの絵の裏の行は数えない */ const res={hit:0,tot:0,steal:0,miss:[]};
   const hitIs=(x,y,el)=>{ const h=document.elementFromPoint(x,y); return h===el||el.contains(h); };
   rows.forEach((t,i)=>{ for(const s of ['.star','.spk']){ const e=t.querySelector(s), r=e.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2;
     // 中心から 上下 ±9px・外側へ 8px（★は右、🔊は左）も そのボタン
     const pts=[[cx,cy-9],[cx,cy+9],[s==='.star'?r.right+8:r.left-3,cy]];
     pts.forEach(([x,y])=>{ res.tot++; if(hitIs(x,y,e)) res.hit++; else res.miss.push(i+s+'@'+Math.round(x)+','+Math.round(y)); }); }
     // となりを取らない：分類の札の中心・次の行の用語の中心
     const tg=t.querySelector('.tag').getBoundingClientRect(); if(!hitIs(tg.left+tg.width/2,tg.top+tg.height/2,t.querySelector('.head'))||hitIs(tg.left+tg.width/2,tg.top+tg.height/2,t.querySelector('.spk'))) res.steal++;
     const nx=rows[i+1]; if(nx){ const tr=nx.getBoundingClientRect(), st=t.querySelector('.star'); if(hitIs(st.getBoundingClientRect().left+11,tr.top+2,st)) res.steal++; }
   }); return res; });
  ok(r.hit===r.tot, dev+' ★・🔊 のまわり（±9px）を押してもそのボタン '+r.hit+'/'+r.tot, r.miss.slice(0,4).join(' '));
  ok(r.steal===0, dev+' 分類の札・次の行は取らない', 'steal '+r.steal);
  // 実際に ★ の少し上をタップ → 覚え中が付く・行は開かない
  const st=await p.$('.trow .star'); const bb=await st.boundingBox();
  await p.touchscreen.tap(bb.x+bb.width/2, bb.y+bb.height/2-14); await p.waitForTimeout(400);
  const after=await p.evaluate(()=>{ const t=document.querySelector('.trow'); return {on:t.querySelector('.star').classList.contains('on'), open:t.classList.contains('open')}; });
  ok(after.on&&!after.open, dev+' ★の14px上をタップで覚え中になる（行は開かない）', JSON.stringify(after));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
