// §1719 カメラの入口（スマホ）：①説明文が言葉の途中で折れていない ②初代SE縦で上下にめくれない ③絵が上の説明文にかからない
// 使い方: node _check/camentry1.js [ファイル]  （http://localhost:8899 が要る）
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const f=process.argv[2]||'camera.html';let ng=0;
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dn of ['iPhone SE','iPhone 8','iPhone 13']){
 const c=await b.newContext({...devices[dn],deviceScaleFactor:1});const p=await c.newPage();
 await p.goto('http://localhost:8899/'+f);await p.waitForTimeout(1800);
 const r=await p.evaluate(()=>{const E=document.getElementById('nnEntry');
  // 各説明の行の頭の文字を調べる（Range で1文字ずつ位置を取る）
  const bad=[];document.querySelectorAll('#nnEntry .nnEnCard small').forEach(sm=>{const tw=document.createTreeWalker(sm,NodeFilter.SHOW_TEXT);let prevTop=null,prevCh='',n;
   while((n=tw.nextNode()))for(let i=0;i<n.data.length;i++){const rg=document.createRange();rg.setStart(n,i);rg.setEnd(n,i+1);const rr=rg.getClientRects()[0];if(!rr)continue;
    const ch=n.data[i];if(prevTop!==null&&rr.top>prevTop+4){ if(/^[→ー）、。・]/.test(ch)||(/[ぁ-んァ-ヶ一-龯]/.test(prevCh)&&/[ァ-ヶ一-龯]/.test(ch)&&!/[をにでのてがはと、]/.test(prevCh))) bad.push(prevCh+'／'+ch);}
    prevTop=rr.top;prevCh=ch;}});
  const cards=[...document.querySelectorAll('#nnEntry .nnEnCard')];let ov=0;
  for(let i=1;i<cards.length;i++){const sm=cards[i-1].querySelector('small').getBoundingClientRect();const im=cards[i].querySelector('.ic img').getBoundingClientRect();if(im.top<sm.bottom-0.5)ov++;}
  return {bad,scroll:E.scrollHeight-E.clientHeight,ov};});
 const ok=r.bad.length===0&&r.scroll<=0&&r.ov===0;if(!ok)ng++;
 console.log(ok?'○':'★NG',dn,'途中の折れ:'+(r.bad.join(' ')||'なし'),'めくれる量'+r.scroll+'px','絵が説明にかかる'+r.ov);
 await c.close();}
await b.close();console.log(ng?'★NG '+ng+'件':'○ 全部OK');})();
