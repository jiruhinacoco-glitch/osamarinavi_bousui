/* ★§1753 寸法写真作成：線の色（代表的な10色）・文字
   ※§1762 線を細く（画面0.6px）したので、②の青の判定は +30・⑥の緑の画素数は 100 以上に
   ①下の欄に色が10色 ②青を選んで線を引く＝青い線（画面の画素も青） ③窓が出ている線で緑を押す＝その線が緑に
   ④「文字」を押して写真をタップ→文字の窓→「立上り」確定＝その色の文字が出る ⑤文字をつまんで動かせる ⑥書き出した絵に文字と線の色が入る
   ⑦戻るで文字の移動→文字の追加が順に取り消される ⑧「納まり資料作成」には色の列・文字の道具は出ない
   使い方: node _check/sunpo_col.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,240):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true});
  await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
  const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=480; c.height=640; const g=c.getContext('2d'); g.fillStyle='#8a8a8a'; g.fillRect(0,0,480,640); return c.toDataURL('image/jpeg',0.95); });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400);
  const cols=await p.evaluate(()=>[...document.querySelectorAll('#osPn [data-col]')].filter(x=>x.offsetParent).map(x=>x.getAttribute('data-col')));
  ok('①下の欄に色が10色', cols.length===10, cols);
  if(cols.length!==10){ await b.close(); console.log('★NG '+(NG)+' 件'); process.exit(1); }
  const r=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(); return {l:r.left,t:r.top,w:r.width,h:r.height}; });
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(), s=Math.min(r.width/S.W,r.height/S.H); return {x:r.left+(r.width-S.W*s)/2+x*s, y:r.top+(r.height-S.H*s)/2+y*s}; },[x,y]);
  const px=(x,y)=>p.evaluate(([x,y])=>{ const cv=document.getElementById('osCv'), r=cv.getBoundingClientRect(), k=cv.width/r.width; const d=cv.getContext('2d').getImageData(Math.round((x-r.left)*k),Math.round((y-r.top)*k),1,1).data; return [d[0],d[1],d[2]]; },[x,y]);
  await p.click('#osPn [data-col="#1a4fd0"]');
  const A=await scr(100,300), B=await scr(380,300); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const c2=await p.evaluate(()=>nnOsState().dims.map(d=>d.c)); const m=await scr(240,300), pc=await px(m.x,m.y);
  ok('②青を選んで線を引く＝青い線（データも画面の画素も青）', c2.length===1&&c2[0]==='#1a4fd0'&&pc[2]>pc[0]+30, {c2,pc});
  await p.click('#osPn [data-col="#1c9e3c"]'); await p.waitForTimeout(150);
  const c3=await p.evaluate(()=>({c:nnOsState().dims[0].c, sh:document.getElementById('osDimSh').classList.contains('on')}));
  ok('③窓が出ている線で緑を押す＝その線が緑に', c3.c==='#1c9e3c', c3);
  await p.evaluate(()=>{ document.getElementById('osDimV').value='1200'; document.getElementById('osDimOk').click(); }); await p.waitForTimeout(100);
  await p.click('#osPn [data-col="#f07a00"]');
  await p.click('#osTxt'); const T=await scr(240,450); await p.mouse.click(T.x,T.y); await p.waitForTimeout(250);
  const sh=await p.evaluate(()=>document.getElementById('osTxtSh').classList.contains('on'));
  await p.fill('#osTxtV','立上り'); await p.press('#osTxtV','Enter'); await p.waitForTimeout(150);
  const t4=await p.evaluate(()=>nnOsState().dims.filter(d=>d.t).map(d=>({s:d.s,c:d.c,x:Math.round(d.a.x),y:Math.round(d.a.y)})));
  const pt=await px(T.x,T.y);
  ok('④「文字」→タップ→「立上り」確定＝オレンジの文字が出る', sh&&t4.length===1&&t4[0].s==='立上り'&&t4[0].c==='#f07a00'&&Math.abs(t4[0].x-240)<3&&Math.abs(t4[0].y-450)<3, {sh,t4,pt});
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_1.png')});
  await p.mouse.move(T.x,T.y); await p.mouse.down(); await p.mouse.move(T.x+20,T.y-60,{steps:6}); await p.mouse.up(); await p.waitForTimeout(150);
  const t5=await p.evaluate(()=>{ const d=nnOsState().dims.find(d=>d.t); return {x:d.a.x,y:d.a.y,sh:document.getElementById('osTxtSh').classList.contains('on')}; }), w5=await scr(240,450);
  const k5=await p.evaluate(()=>{ const r=document.getElementById('osCv').getBoundingClientRect(), S=nnOsState(); return Math.min(r.width/S.W,r.height/S.H); });
  ok('⑤文字をつまんで動かせる（窓は出ない）', Math.abs(t5.x-(240+20/k5))<3&&Math.abs(t5.y-(450-60/k5))<3&&!t5.sh, {t5,k5});
  const ex=await p.evaluate(()=>new Promise(res=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const S=nnOsState(), d=g.getImageData(0,0,c.width,c.height).data;
    let gr=0,or=0; for(let i=0;i<d.length;i+=4){ const r=d[i],G=d[i+1],B=d[i+2]; if(G>r+50&&G>B+30) gr++; if(r>200&&G>90&&G<170&&B<80) or++; } res({gr,or,w:c.width}); }; im.src=nnOsExport(); }));
  ok('⑥書き出した絵に緑の線とオレンジの文字が入る', ex.gr>100&&ex.or>100, ex);
  await p.click('#osUndo'); await p.waitForTimeout(100); const u1=await p.evaluate(()=>{ const d=nnOsState().dims.find(d=>d.t); return d?{x:Math.round(d.a.x),y:Math.round(d.a.y)}:null; });
  await p.click('#osUndo'); await p.waitForTimeout(100); const u2=await p.evaluate(()=>nnOsState().dims.filter(d=>d.t).length);
  ok('⑦戻る1回＝文字が元の場所へ・2回＝文字が消える', u1&&Math.abs(u1.x-240)<3&&Math.abs(u1.y-450)<3&&u2===0, {u1,u2});
  await p.evaluate(()=>{ nnOsClose(); nnEntryPick(); document.getElementById('osChoose').style.display='none'; });
  await p.evaluate(s=>nnOsOpen(s),src); await p.waitForTimeout(500);
  const e8=await p.evaluate(()=>({cols:[...document.querySelectorAll('#osPn [data-col]')].filter(x=>x.offsetParent).length, txt:!!document.getElementById('osTxt').offsetParent}));
  ok('⑧「納まり資料作成」には色の列・文字の道具は出ない', e8.cols===0&&!e8.txt, e8);
  await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
