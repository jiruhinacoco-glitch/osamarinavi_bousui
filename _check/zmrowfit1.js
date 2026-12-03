// §1716 材料登録（スマホ）：一覧の行で単価（—／セット など）が右へはみ出していないか・単価の右端がそろっているか
// 使い方: node _check/zmrowfit1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'zairyo_toroku.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','iPhone 13','iPhone 13 landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>{const L=document.getElementById('list');const lr=L.getBoundingClientRect();
  const pr=[...L.querySelectorAll('.mrow .rc.pr')].filter(e=>e.getBoundingClientRect().width>0);
  const out=pr.filter(e=>e.getBoundingClientRect().right>lr.right+0.5).length;
  const rights=new Set(pr.map(e=>Math.round(e.getBoundingClientRect().right)));
  const nmMin=Math.min(...[...L.querySelectorAll('.mrow .nm')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.getBoundingClientRect().width));
  return {n:pr.length,out,rights:rights.size,nmMin:Math.round(nmMin)};});
 const ok=r.out===0&&r.rights<=2&&r.nmMin>=60;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,r.n+'行','はみ出し'+r.out+'行','単価の右端'+r.rights+'通り','名前の最小幅'+r.nmMin+'px');
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
