// §1718 材料登録（スマホ表示）：上の2つのタブ（メーカーカタログ／登録済み材料）が画面の中に収まり、帯が横に動かないか
// 使い方: node _check/zrtabs1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'zairyo_toroku.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','iPhone 8','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>{const v=document.getElementById('viewtabs');const W=document.documentElement.clientWidth;
  const last=[...v.querySelectorAll('button')].pop().getBoundingClientRect().right;
  return {over:v.scrollWidth-v.clientWidth,margin:Math.round(W-last),txt:v.textContent.replace(/\s+/g,'')};});
 const ok=r.over<=0&&r.margin>=4;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'帯の横のはみ出し'+r.over+'px','右端のあき'+r.margin+'px',r.txt);
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
