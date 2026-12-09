// §1720 現場記録帳（スマホ表示）：新規物件登録の画面で、題名の帯・下のボタン帯が枠からはみ出さず、枠の左右いっぱいに届いているか
// 使い方: node _check/kdmodal1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'kirokucho_demo.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone 8','iPhone 13','iPhone 13 landscape']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});await c.addInitScript(()=>localStorage.setItem('nn_view_mode','mobile'));const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f+'?view=list');await p.waitForTimeout(1800);await p.evaluate('openModal(); if(window.nnWz) nnWz.exit();');   /* §1822 スマホの新規は「1項目ずつ」の画面が先に出る。ここは一覧式の帯を測る */await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const m=document.querySelector('#modalbg .modal');const mr=m.getBoundingClientRect();const L=mr.left+m.clientLeft,R=L+m.clientWidth;
  const band=s=>{const e=m.querySelector(s).getBoundingClientRect();return [Math.round((e.left-L)*10)/10,Math.round((R-e.right)*10)/10];};
  return {over:m.scrollWidth-m.clientWidth,h3:band('h3#modalTitle'),btns:band('.btns')};});
 const ok=r.over<=0&&[...r.h3,...r.btns].every(x=>Math.abs(x)<=0.6);if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'横のはみ出し'+r.over+'px','題名の帯 左右のずれ'+r.h3.join('/'),'ボタン帯'+r.btns.join('/'));
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
