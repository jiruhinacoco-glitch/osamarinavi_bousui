// §1723 現場マップ（スマホ）：現場一覧のカードで、数量・金額の数字が「…」で切れていないか・カードの段が3段のままか・進行度のバーが30px以上か
// 使い方: node _check/gmcard1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'genba_map_v36.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','iPhone 8','iPhone 13','iPhone 13 landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);await p.evaluate(()=>document.getElementById('panelBtn').click());await p.waitForTimeout(1000);
 const r=await p.evaluate(()=>{let q=0,a=0,bad=0,bar=0;document.querySelectorAll('#panel .site').forEach(s=>{const i1=s.querySelector('.kq i'),i2=s.querySelector('.ka i');
   if(i1&&i1.scrollWidth>i1.clientWidth+1)q++; if(i2&&i2.scrollWidth>i2.clientWidth+1)a++;
   const g=s.querySelector('.kvg');const rows=new Set([...g.children].map(k=>Math.round(k.getBoundingClientRect().top)));if(rows.size!==3)bad++; const sb=s.querySelector('.kp .sp-bar'); if(sb&&sb.getBoundingClientRect().width<30)bar++;});
  return {n:document.querySelectorAll('#panel .site').length,q,a,bad,bar};});
 const ok=r.q===0&&r.a===0&&r.bad===0&&r.bar===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,r.n+'件','数量の切れ'+r.q,'金額の切れ'+r.a,'3段でないカード'+r.bad,'細すぎる進行度バー'+r.bar);
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
