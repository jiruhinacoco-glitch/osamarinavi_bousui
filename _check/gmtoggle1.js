// §1712 現場マップ：上のバー「2D 地図／2D 写真／3D 立体」が切れていないか（スマホ縦横）
// 使い方: node _check/gmtoggle1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'genba_map_v36.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE','iPhone 13']){
 const c=await b.newContext({...devices[dn]});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const t=document.getElementById('viewToggle').getBoundingClientRect();
  const cut=[...document.querySelectorAll('#viewToggle button')].filter(x=>{const r=x.getBoundingClientRect();return r.right>t.right+0.5||r.left<t.left-0.5}).map(x=>x.textContent);
  const bar=document.querySelector('.mapbar').getBoundingClientRect().height;return {cut,bar};});
 const lim=dn.includes('landscape')?44:90;
 const ok=r.cut.length===0&&r.bar<=lim;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'切れ:'+(r.cut.join(',')||'なし'),'バー高さ'+Math.round(r.bar)+'px(上限'+lim+')');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
