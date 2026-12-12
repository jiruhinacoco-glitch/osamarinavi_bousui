/* ★§1964 納まり資料作成（shisaku_haru.html）：iPhoneの時計の帯の下に題名とボタンがもぐらない
   自動のブラウザには時計の帯が無いので、①「よける指定」が入っているか（画面いっぱいに固定＋上・下のよけ）を確かめ、
   ②よけの大きさを 47px／34px にしたつもりで並べ直し、「写真を選ぶ」が47pxより下・下の欄が画面の下から34px上で終わることを測る ③画面は動かない（はみ出しなし）
   使い方: node _check/haru1964.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); const fs=require('fs');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const src=fs.readFileSync(FILE,'utf8');
 ok('①上・下のよけ（safe-area）の指定がある', /env\(safe-area-inset-top\)/.test(src)&&/env\(safe-area-inset-bottom\)/.test(src));
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage();
  /* 時計の帯のあるスマホのつもり：env() を数字に置きかえた写しを開く */
  await p.route('**/'+FILE+'*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:src.replace(/env\(safe-area-inset-top\)/g,'47px').replace(/env\(safe-area-inset-bottom\)/g,'34px').replace(/env\(safe-area-inset-(left|right)\)/g,'0px')}));
  await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
  const g=await p.evaluate(()=>{ const q=e=>e.getBoundingClientRect(), gd=q(document.getElementById('gd')), n=q(document.getElementById('pn')), s=q(document.getElementById('stage')), last=q(document.getElementById('bSave')); return {gd:gd.top, pnB:n.bottom, last:last.bottom, st:[s.top,s.bottom], H:document.documentElement.clientHeight, sc:document.scrollingElement.scrollHeight, pos:getComputedStyle(document.body).position}; });
  ok('②いちばん上の物（案内の帯）は時計の帯（47px）より下にある', g.gd>=47, g);
  ok('　いちばん下のボタンは、下の棒（34px）の上で終わる（欄の地色は画面の下まで）', g.last<=g.H-34&&Math.abs(g.pnB-g.H)<=1, g);
  ok('③画面いっぱいに固定で、動かない（はみ出しなし）', g.pos==='fixed'&&g.sc<=g.H+1&&g.st[1]>g.st[0]+200, g);
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
