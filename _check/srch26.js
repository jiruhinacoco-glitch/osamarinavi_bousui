// §1733 本人「検索欄が上下の高さを取りすぎ」：8ページの検索欄の高さが 27px 以下か（スマホ・PC）。
// 現場マップは件数を検索欄の右へ並べ、検索の帯が 40px 以下か。文字は16px（iPhoneの勝手な拡大を防ぐ）のままか。
// 使い方：node _check/srch26.js            … いまの版
//         node _check/srch26.js _before_   … _before_<ページ名>.html（直す前の版）を測る
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const PRE=process.argv[2]||'';
const T=[['kirokucho_demo','#toolbar .search #q'],['genba_map_v36','#siteSearch'],['kokkosho','.toolbar #q'],['library','#nnLibBar input'],['yougo','.searchbar .box'],['zairyo_toroku','.toolbar #q'],['shiyo_toroku','.toolbar .search input'],['hacchu','.gq']];
let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const [pg,sel] of T)for(const dn of ['Galaxy S8','Desktop Chrome']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+PRE+pg+'.html');await p.waitForTimeout(1600);
 await p.evaluate((pg)=>{
  if(pg=='kirokucho_demo'){const t=[...document.querySelectorAll('button,.tab,div')].find(x=>x.textContent.trim()==='現場一覧'&&x.offsetParent);if(t)t.click();}
  if(pg=='genba_map_v36'){const s=document.querySelector('.site-search');if(s.getBoundingClientRect().left<0||!s.getBoundingClientRect().width){const t=[...document.querySelectorAll('button')].find(x=>/現場一覧/.test(x.textContent)&&x.offsetParent);if(t)t.click();}}
 },pg);
 await p.waitForTimeout(500);
 if(!await p.evaluate((sel)=>!![...document.querySelectorAll(sel)].find(x=>x.offsetParent),sel)){
  await p.evaluate(()=>{const bs=[...document.querySelectorAll('#nnPick button, #nnPick [onclick]')].filter(x=>x.offsetParent);if(bs[0])bs[0].click();});await p.waitForTimeout(800);}
 const r=await p.evaluate((sel)=>{const e=[...document.querySelectorAll(sel)].find(x=>x.offsetParent);if(!e)return null;
  const i=e.tagName=='INPUT'?e:e.querySelector('input');const o={h:Math.round(e.getBoundingClientRect().height),fs:parseFloat(getComputedStyle(i).fontSize)};
  const ss=document.querySelector('.site-search');if(ss&&ss.contains(i)){const c=document.getElementById('siteCount').getBoundingClientRect(),I=i.getBoundingClientRect();o.bar=Math.round(ss.getBoundingClientRect().height);o.oneRow=Math.abs((c.top+c.bottom)/2-(I.top+I.bottom)/2)<4;}
  return o;},sel);
 // スマホの文字は16px以上（PCは問わない）
 const ok=r&&r.h<=27&&r.h>=20&&(dn=='Desktop Chrome'||r.fs>=16)&&(r.bar===undefined||(r.bar<=40&&r.oneRow));
 if(!ok)ng++;console.log(ok?'○':'★NG',pg.padEnd(15),dn.padEnd(15),JSON.stringify(r));await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
