/* ★§1970 納まり資料作成（shisaku_haru.html）：スマホを横にしたとき、画面の半分がボタンにならない
   ①横向き（844×390）：欄は右の幅140px・写真の場所は幅の8割以上で高さいっぱい（直す前は欄が下・写真の高さは半分未満）
   ②ボタンが全部、欄の中・画面の中にある（はみ出し・切れなし） ③縦向き（390×844）は今までどおり欄が下・幅いっぱい
   使い方: node _check/haru1970.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,400):'')); if(!c)NG++;};
const SRC=()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#ccc'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const yoko of [true,false]){
   const W=yoko?844:390, H=yoko?390:844;
   const c=await b.newContext({viewport:{width:W,height:H}}), p=await c.newPage();
   await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
   const src=await p.evaluate(SRC); await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
   const m=await p.evaluate(()=>{ const q=e=>{ const r=e.getBoundingClientRect(); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)}; };
     return {pn:q(document.getElementById('pn')),st:q(document.getElementById('stage')),bt:[...document.querySelectorAll('#pn button')].map(e=>Object.assign(q(e),{cut:e.scrollWidth>e.clientWidth}))}; });
   if(yoko){
    ok('①横向き：欄は右の幅140px・写真の場所は左の列(124)と欄を除いた残りぜんぶで高さいっぱい（§1995：拡大の窓と道具を写真の外へ出すため、左に幅124の列ができた。前は幅の8割以上）', m.pn.w===140&&m.pn.x+m.pn.w===W&&m.st.x===124&&m.st.x+m.st.w===m.pn.x&&m.st.w>=W*0.65&&m.st.h===H, {pn:m.pn,st:m.st});
    const out=m.bt.filter(r=>r.x<m.pn.x||r.x+r.w>W||r.y<0||r.y+r.h>H||r.cut);
    ok('②横向き：ボタン14個が全部、欄の中・画面の中（切れなし）', m.bt.length===14&&out.length===0, {n:m.bt.length,out});
   }else{
    ok('③縦向き：今までどおり欄は下・幅いっぱい、写真は上', m.pn.w===W&&m.pn.y>m.st.y&&m.st.w===W&&m.pn.y+m.pn.h<=H, {pn:m.pn,st:m.st});
   }
   await c.close();
  }
 }finally{ await b.close(); }
 console.log(NG?('★NG '+NG+' 件'):'全部○'); process.exit(NG?1:0);
})();
