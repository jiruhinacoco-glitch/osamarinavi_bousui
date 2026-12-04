/* ★§1771 寸法写真作成：LINE のボタンが公式マーク（icons/btn_line.png）
   ①マークの絵が読めている ②欄からはみ出さない・送信と同じくらいの高さ ③押すと LINE へ送る処理が動く（絵の上を押しても）
   使い方: node _check/sunpo_line.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,280):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const [nm,o] of [['PC',{viewport:{width:1440,height:830}}],['スマホ縦',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['スマホ横',{viewport:{width:852,height:393},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
   const p=await b.newPage(o); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const s=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),s); await p.waitForTimeout(1200);
   const r=await p.evaluate(()=>{ const bt=document.querySelector('#osPn [data-a="line"]'), im=bt&&bt.querySelector('img'), q=bt.getBoundingClientRect(), pn=document.getElementById('osPn').getBoundingClientRect(), sd=document.querySelector('#osPn [data-a="send"]').getBoundingClientRect();
     return {img:!!im&&/btn_line\.png/.test(im.src), nw:im?im.naturalWidth:0, ih:im?Math.round(im.getBoundingClientRect().height):0, h:Math.round(q.height), sh:Math.round(sd.height), out:q.left<pn.left-1||q.right>pn.right+1||q.bottom>innerHeight+1}; });
   ok(nm+' ①LINEの公式マークの絵が出ている', r.img&&r.nw>0&&r.ih>=20, r);
   ok(nm+' ②はみ出さない・送信と同じくらいの高さ', !r.out&&Math.abs(r.h-r.sh)<=6, r);
   if(nm==='PC'){
     await p.evaluate(()=>{ window.__op=[]; window.open=(u)=>{ window.__op.push(String(u)); return null; }; });
     const q=await p.evaluate(()=>{ const i=document.querySelector('#osPn [data-a="line"] img').getBoundingClientRect(); return [i.left+i.width/2,i.top+i.height/2]; });
     await p.mouse.click(q[0],q[1]); await p.waitForTimeout(800);
     const st=await p.evaluate(()=>({op:window.__op, t:document.body.innerText.match(/LINE[^\n]{0,30}/g)}));
     ok(nm+' ③絵の上を押してもLINEへ送る処理が動く', st.op.length>0||(st.t||[]).some(x=>/送|共有|保存/.test(x)), st);
   }
   await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
