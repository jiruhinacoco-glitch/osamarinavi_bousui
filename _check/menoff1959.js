/* ★§1959 納まり資料作成：ふだんは面を自動で読まない（読み間違いで画面がぐちゃぐちゃになる）
   ①ふつうのスマホ（自動検査の印なし）で写真を入れる＝自動読み取りが動かない・角0・案内は「角を4つ押す」
   ②?men=1 を付けたときだけ動き出す
   使い方: node _check/menoff1959.js [shisaku_sekou.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_sekou.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const q of ['','&men=1']){
   const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true}), p=await c.newPage();
   await p.addInitScript(()=>{ Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}); });
   await p.goto('http://localhost:8899/'+FILE+'?cam=1&v=x'+q); await p.waitForTimeout(1200);
   const src=await p.evaluate(()=>{ const cv=document.createElement('canvas'); cv.width=1036; cv.height=784; const g=cv.getContext('2d'); g.fillStyle='#999'; g.fillRect(0,0,1036,784); return cv.toDataURL('image/jpeg'); });
   await p.evaluate(s=>{ window.nnGijiReady=false; nnGiji.loadUrl(s); },src); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:10000}); await p.waitForTimeout(400);
   const s=await p.evaluate(()=>({st:nnGiji.men().st,n:nnGiji.pts.length,h:document.getElementById('gd').textContent}));
   if(!q) ok('①ふだんは自動読み取りが動かない・角0・案内は「角を 4つ 押す」', s.st==='idle'&&s.n===0&&/角を 4つ 押す/.test(s.h), s);
   else ok('②?men=1 を付けたときだけ動き出す', s.st!=='idle', s);
   await c.close(); }
 }finally{ await b.close(); }
 console.log(NG?'★NG '+NG+' 件':'全部○'); process.exit(NG?1:0);
})();
