// §1675 カメラ→写真台帳（スマホ）：現場名の欄が十分長いか（横向き）／「記録帳引用」が「💾 保存する」とかぶらないか（登録の前・後）
// 使い方: node _check/daichobk1.js [ファイル名]   （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'camera.html';
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); let ng=0;
 for(const dev of ['iPhone 13 landscape','iPhone SE landscape','iPhone SE','iPhone 13']){ const ctx=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await ctx.newPage();
  await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2000);
  await (await p.$('text=写真台帳作成')).click({force:true}); await p.waitForTimeout(1500);
  const w=await p.evaluate(()=>Math.round(document.getElementById('dbSite').getBoundingClientRect().width));
  const land=dev.includes('land'), need=land?150:200;
  if(w<need){ ng++; console.log('★NG '+dev+' 現場名の欄 '+w+'px（'+need+'px 以上ほしい）'); } else console.log('○ '+dev+' 現場名の欄 '+w+'px');
  await p.fill('#dbSite','東京流通センター 物流ビルB棟'); await p.click('text=現場を登録').catch(()=>{});
  await p.waitForTimeout(2200);
  const r=await p.evaluate(()=>{ const a=document.getElementById('dbFromBk').getBoundingClientRect(), s=document.getElementById('dbSaveSt'), b=s.getBoundingClientRect();
    return {vis:!!s.offsetWidth, ov:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}; });
  const ok=!(r.vis&&r.ov); if(!ok) ng++;
  console.log((ok?'○':'★NG')+' '+dev+' 登録後：記録帳引用と「保存する」'+(r.ov?'がかぶる':'はかぶらない'));
  await ctx.close(); }
 await b.close(); console.log(ng?'★NG '+ng+'件':'○ ぜんぶ通過'); })();
