// ★§1686 発注（スマホ）：窓（送信済み発注書・送信）の下のボタンが 下のナビに隠れず押せる
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'hacchu.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone SE','iPhone 13','iPhone SE landscape']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500); await p.locator('text=新規発注').first().click(); await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{ history.unshift({id:'T1',no:'T-001',date:'2026-12-04',vendor:'サンエイ商会（株）',genba:'テスト現場',lines:[{name:'塩ビシート',qty:2,unit:'本',price:42000}],via:'mail',total:84000});
    viewHist('T1'); const bg=document.getElementById('sendModal'); if(!bg.classList.contains('open')) return '窓が開かない';
    const out=[]; document.querySelectorAll('#sendModalBody .mrow2 button').forEach(go=>{ go.scrollIntoView({block:'nearest'}); const g=go.getBoundingClientRect(); const h=document.elementFromPoint(g.left+g.width/2,g.top+g.height/2); if(!(h&&(h===go||go.contains(h)))) out.push(go.textContent.trim().slice(0,8)+'←'+(h?(h.id||h.tagName):'-')); });
    return out.join(' , '); });
  if(r){ ng++; console.log('★NG',dev,'窓のボタンが押せない',r); } else console.log('○',dev,'窓の下のボタン（閉じる・PDF・再発注）が全部押せる');
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
