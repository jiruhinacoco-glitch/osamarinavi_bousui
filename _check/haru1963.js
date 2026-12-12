/* ★§1963 カメラのメニュー「納まり資料作成」から、作り直した画面（shisaku_haru.html）が開く
   ①カードを押すと shisaku_haru.html へ移る ②題名は「納まり資料作成」・版名が出る ③前の画面の「幅・奥行」の欄は無い ④題名とボタンがスマホの幅に収まる
   使い方: node _check/haru1963.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage();
  await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForFunction(()=>document.querySelector('#nnEntry .nnEnCard.c-red'),null,{timeout:20000});
  /* スマホは1回目＝選ぶ、もう一度＝進む（§1925） */
  await p.evaluate(()=>document.querySelector('#nnEntry .nnEnCard.c-red').click()); await p.waitForTimeout(300);
  await p.evaluate(()=>{ const e=document.querySelector('#nnEntry .nnEnCard.c-red'); if(e) e.click(); }).catch(()=>{});
  const moved=await p.waitForURL(/shisaku_haru\.html\?v=/,{timeout:8000}).then(()=>true).catch(()=>false);
  ok('①カードを押すと作り直した画面へ移る', moved, p.url().split('/').pop());
  if(moved){ await p.waitForFunction(()=>window.nnHaru,null,{timeout:10000});
   const h=await p.evaluate(()=>{ const hd=document.getElementById('hd'), W=document.documentElement.clientWidth; let over=0; [].forEach.call(hd.children,e=>{ const q=e.getBoundingClientRect(); if(q.right>W+.5||q.left<-.5) over++; });
     return {t:hd.querySelector('b').firstChild.textContent, v:document.getElementById('vv').textContent, tt:document.title, old:!!document.getElementById('iW'), over, wrap:hd.scrollHeight>hd.clientHeight+1, ax:document.querySelectorAll('.ax').length}; });
   ok('②題名は「納まり資料作成」・版名が出る', h.t==='納まり資料作成'&&h.tt==='納まり資料作成'&&/^v12-\d\d/.test(h.v), h);
   ok('③前の画面の「幅・奥行」の欄は無く、横・縦・奥行きのボタンがある', !h.old&&h.ax===3, h);
   ok('④題名とボタンがスマホの幅に収まる', h.over===0&&!h.wrap, h); }
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
