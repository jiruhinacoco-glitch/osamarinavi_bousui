/* ★§1955 カメラ：用途の窓の見出し ― メニューと同じ色の題字・「◯◯の用途」をやめて名前だけ・「用途」は題字の下・その右にアイコンの置き場
   ①見出しは名前だけ（「の用途」が無い）・書体はメニューの題字と同じ（NNHead）・色はメニューの看板と同じ（--g が一致）
   ②「用途」の札が題字の下・左端がそろう ③用途の右にアイコンの置き場（.yi）があり、絵を入れると用途の右に並んで窓からはみ出さない
   ④題字・とじるが窓からはみ出さない／重ならない（4つの用途・PC・スマホ縦・スマホ横）
   使い方: node _check/yototitle1955.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
const NM={giji:['納まり資料作成','c-red'],dim:['寸法写真作成','c-orange'],daicho:['写真台帳作成','c-blue'],zumen:['図面作成＋材料積算','c-green']};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,vp] of [['PC',{width:1440,height:830}],['スマホ縦',{width:390,height:844}],['スマホ横',{width:844,height:390}]]){
   const c=await b.newContext(nm==='PC'?{viewport:vp}:{viewport:vp,isMobile:true,hasTouch:true}), p=await c.newPage(); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   const R=[];
   for(const k of Object.keys(NM)){
     await p.evaluate(k=>document.querySelector('.nnYoto[data-yoto="'+k+'"]').click(),k); await p.waitForTimeout(350);
     R.push(await p.evaluate(k=>{ const w=document.getElementById('nnYotoW'), q=s=>w.querySelector(s), r=e=>e?e.getBoundingClientRect():null, t=q('.hd b'), yb=q('.yb'), yi=q('.yi'), cl=q('.hd button'), bx=r(q('.bx'));
       const card=document.querySelector('.nnYoto[data-yoto="'+k+'"]').closest('.nnEnCard'), g1=getComputedStyle(card).getPropertyValue('--g').replace(/\s/g,''), g2=t?getComputedStyle(t).getPropertyValue('--g').replace(/\s/g,''):'';
       const o={k,txt:t?t.textContent:'',all:q('.hd').textContent,font:t?getComputedStyle(t).fontFamily:'',gs:!!g1&&g1===g2,yb:!!yb,yi:!!yi};
       if(t&&yb&&yi){ const a=r(t), y=r(yb), c2=r(cl); o.below=y.top>=a.bottom-3; o.left=Math.abs(y.left-a.left)<=6; o.inbx=a.left>=bx.left&&a.right<=bx.right+0.5&&a.top>=bx.top; o.nohit=a.right<=c2.left+1||a.bottom<=c2.top+1; o.clin=c2.right<=bx.right+0.5;
         const im=document.createElement('img'); im.src='./icons/doc_sunpo_s.png'; im.width=30; yi.appendChild(im); const ir=r(im), y2=r(yb); o.icon=ir.left>=y2.right-1&&Math.abs((ir.top+ir.bottom)/2-(y2.top+y2.bottom)/2)<=8&&ir.right<=bx.right; yi.innerHTML=''; }
       q('.hd button').click(); return o; },k)); await p.waitForTimeout(150);
   }
   ok(nm+' ①見出しは名前だけ・メニューと同じ書体と色', R.every(o=>o.txt===NM[o.k][0]&&!/の用途/.test(o.all)&&/NNHead/.test(o.font)&&o.gs), R.map(o=>[o.txt,o.gs,o.font.slice(0,10)]));
   ok(nm+' ②「用途」の札が題字の下・左がそろう', R.every(o=>o.yb&&o.below&&o.left), R.map(o=>[o.k,o.yb,o.below,o.left]));
   ok(nm+' ③用途の右にアイコンの置き場があり、絵を入れると用途の右に並ぶ', R.every(o=>o.yi&&o.icon), R.map(o=>[o.k,o.yi,o.icon]));
   ok(nm+' ④題字・とじるが窓からはみ出さない／重ならない', R.every(o=>o.inbx&&o.nohit&&o.clin), R.map(o=>[o.k,o.inbx,o.nohit,o.clin]));
   await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,240)); }
 await b.close(); console.log(NG?('★NG '+NG+'件'):'全部 ○'); process.exit(NG?1:0);
})();
