/* ★§1963 カメラのメニュー「納まり資料作成」から、作り直した画面（shisaku_haru.html）が開く
   ①カードを押すと shisaku_haru.html へ移る ②題名・版名 ③前の画面の欄は無い ④ボタンが幅に収まる ⑤入口の窓 ⑥寸法写真作成と同じ並び ⑦窓のボタンの行き先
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
   await p.waitForTimeout(400);
   const h=await p.evaluate(()=>{ const W=document.documentElement.clientWidth, w=document.getElementById('osChoose'); let over=0; [].forEach.call(document.querySelectorAll('#pn button'),e=>{ const q=e.getBoundingClientRect(); if(q.right>W+.5||q.left<-.5) over++; });
     return {tt:document.title, v:document.getElementById('vv').textContent, old:!!document.getElementById('iW'), hd:!!document.getElementById('hd'), over, ax:document.querySelectorAll('.ax').length,
       ch:getComputedStyle(w).display!=='none', cb:[].map.call(w.querySelectorAll('button'),b=>b.textContent.trim()), bar:[].map.call(document.querySelectorAll('#pn .bar button'),b=>b.textContent.trim()), tl:[].map.call(document.querySelectorAll('#tl button'),b=>b.textContent.trim())}; });
   ok('②題名は「納まり資料作成」・版名が出る', h.tt==='納まり資料作成'&&/^v12-\d\d/.test(h.v), h);
   ok('③前の画面の「幅・奥行」の欄は無く、横・縦・奥行きのボタンがある', !h.old&&h.ax===3, h);
   ok('④下の欄のボタンがスマホの幅に収まる', h.over===0, h);
   /* §1965 寸法写真作成と同じ作り */
   ok('⑤入ったらすぐ「カメラで撮る／写真から選択／やめる」の窓が出る', h.ch&&h.cb.join('|')==='カメラで撮る|写真から選択|やめる', h.cb);
   ok('⑥上の帯は無く、下の欄の1段目は「メニューへ／撮り直す／写真を選ぶ」・左に「戻る／進む」', !h.hd&&h.bar.join('|')==='メニューへ|撮り直す|写真を選ぶ'&&h.tl.slice(0,2).join('|')==='戻る|進む', {bar:h.bar,tl:h.tl,hd:h.hd});
   /* 窓のボタンが、それぞれカメラ・写真の一覧を開く */
   await p.evaluate(()=>{ window.__c=[]; HTMLInputElement.prototype.click=function(){ window.__c.push(this.id); }; });
   await p.click('#osChoose [data-c="cam"]'); const c1=await p.evaluate(()=>({c:window.__c.slice(),ch:getComputedStyle(document.getElementById('osChoose')).display}));
   await p.evaluate(()=>nnHaru.choose(true)); await p.click('#osChoose [data-c="pick"]'); const c2=await p.evaluate(()=>window.__c.slice());
   ok('⑦「カメラで撮る」＝カメラ／「写真から選択」＝写真の一覧 が開く', c1.c.join()==='fCam'&&c1.ch==='none'&&c2.join()==='fCam,fPic', {c1,c2}); }
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
