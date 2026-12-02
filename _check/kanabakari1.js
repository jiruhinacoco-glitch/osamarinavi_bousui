/* 矩計図（断面図モード）の「PDFで出す」＝断面詳細図（部位専用図）の描き方（§1628・本人「矩計図の設計図面おかしい」「線が太すぎ」「入角が食い込む」「斜線はコンクリートの斜線に」「選択線長すぎ」「田島の図を参考に」）
   node _check/kanabakari1.js [zumen_sekisan.html の代わり]
   見本の断面（平場900・立上り300・天端250）で：
   ①防水層は細い1本の線（0.5mm 以下）で、入隅にはキャント材（三角）があり、防水層は入隅で躯体に食い込まない（防水層の線の点がすべて躯体の外）
   ②コンクリートは まばらな45°の斜線（模様の間隔 15mm 以上・点や三角なし）
   ③引出線は短い（どれも 25mm 以下）
   ④寸法は躯体の外（寸法線が躯体の輪郭の中を通らない）
   ⑤見出しに 工法名・図面番号・縮尺 */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ window.print=function(){}; try{localStorage.setItem('nn_view_mode','pc')}catch(_){} });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2200);
 await p.evaluate(()=>{ const L=[...document.querySelectorAll('button,[onclick],a')]; const e=L.find(x=>(x.innerText||'').replace(/\s+/g,' ').trim().startsWith('矩計図作成')); e&&e.click(); }); await p.waitForTimeout(800);
 await p.locator('.zmGoB:visible').filter({hasText:'はじめる'}).first().click(); await p.waitForTimeout(2000);
 await p.locator('button:visible').filter({hasText:'見本'}).first().click(); await p.waitForTimeout(300); if(await p.locator('#nnSdSampleDlg').count()) await p.click('#nnSdSampleDlg [data-ago="0"]'); await p.waitForTimeout(1200);
 const [np]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), p.locator('button:visible').filter({hasText:'PDFで出す'}).first().click()]);
 if(!np){ ok('PDFの画面が開く',false); await b.close(); return; }
 await np.waitForLoadState('load'); await np.waitForTimeout(1500);
 const r=await np.evaluate(()=>{
   const svg=document.querySelector('svg'); const paths=[...svg.querySelectorAll('path')];
   const P=d=>(d.match(/-?\d+(\.\d+)?/g)||[]).map(Number); const pts=d=>{ const a=P(d), o=[]; for(let i=0;i+1<a.length;i+=2) o.push([a[i],a[i+1]]); return o; };
   const body=paths.find(e=>/url\(#kzc\)/.test(e.getAttribute('fill')||'')); const poly=body?pts(body.getAttribute('d')):[];
   const inside=(x,y)=>{ let c=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const [xi,yi]=poly[i],[xj,yj]=poly[j]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c; } return c; };
   const mem=paths.filter(e=>(e.getAttribute('fill')||'')==='none'&&e.getAttribute('stroke')==='#111'&&+e.getAttribute('stroke-width')>=0.3&&pts(e.getAttribute('d')).length>=4);
   const memPts=mem.length?pts(mem[0].getAttribute('d')):[];
   const cant=paths.filter(e=>/url\(#cant\)/.test(e.getAttribute('fill')||'')).length;
   const pat=document.querySelector('pattern#kzc'); const pw=pat?+pat.getAttribute('width'):0; const dots=pat?pat.querySelectorAll('circle').length:-1;
   /* 引出線：● (circle r=0.5) から出る線の長さ */
   const lines=[...svg.querySelectorAll('line')].map(l=>['x1','y1','x2','y2'].map(k=>+l.getAttribute(k)));
   const dots2=[...svg.querySelectorAll('circle')].filter(c=>+c.getAttribute('r')===0.5).map(c=>[+c.getAttribute('cx'),+c.getAttribute('cy')]);
   const leadLen=dots2.map(([x,y])=>{ const l=lines.find(L=>Math.hypot(L[0]-x,L[1]-y)<0.05); if(!l) return 0; const h=lines.find(L=>Math.hypot(L[0]-l[2],L[1]-l[3])<0.05&&Math.abs(L[1]-L[3])<0.05); return Math.hypot(l[2]-l[0],l[3]-l[1])+(h?Math.abs(h[2]-h[0]):0); });
   const txt=[...svg.querySelectorAll('text')].map(t=>t.textContent);
   const onEdge=L=>poly.some((q,i)=>{ const r=poly[(i+1)%poly.length]; return (Math.hypot(q[0]-L[0],q[1]-L[1])<0.3&&Math.hypot(r[0]-L[2],r[1]-L[3])<0.3)||(Math.hypot(q[0]-L[2],q[1]-L[3])<0.3&&Math.hypot(r[0]-L[0],r[1]-L[1])<0.3); });
   const dimIn=lines.filter(L=>Math.hypot(L[2]-L[0],L[3]-L[1])>15&&!onEdge(L)).filter(L=>inside((L[0]+L[2])/2,(L[1]+L[3])/2)).length;   /* 躯体の輪郭の線そのものは除く */
   const cham=(()=>{ let c=0; for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length], dx=Math.abs(q[0]-p[0]), dy=Math.abs(q[1]-p[1]); if(dx>4&&dx<8&&Math.abs(dx-dy)<0.3) c++; } return c; })();
   return {np:poly.length, cham, mem:mem.length, memW:mem.map(e=>+e.getAttribute('stroke-width')), memIn:memPts.filter(([x,y])=>inside(x,y)).length, cant, pw, dots, leadLen:leadLen.map(v=>Math.round(v*10)/10), dimIn,
     head:txt.some(t=>/断面詳細図（部位専用図）.*改質アスファルトシート防水/.test(t))&&txt.includes('A-01-S')&&txt.some(t=>/^1\/\d+（A[34]）$/.test(t))}; });
 ok('①防水層は細い1本の線（0.5mm 以下）', r.mem>=1&&r.memW.every(w=>w<=0.5), r);
 ok('①入隅にキャント材（三角）があり、防水層の線が躯体の中に入らない', r.cant>=1&&r.memIn===0, r);
 ok('②コンクリートはまばらな斜線（3本ひと組の組と組の間隔 60mm以上・§1630・§1631・点なし）', r.pw>=60&&r.dots===0, r);
 ok('③引出線はどれも25mm以下', r.leadLen.length>=3&&r.leadLen.every(v=>v>0&&v<=25), r.leadLen);
 ok('④長い線（寸法線など）が躯体の中を通らない', r.dimIn===0, r.dimIn);
 ok('⑤見出しに工法名・図面番号・縮尺', r.head, r);
 /* ⑦§1639・§1640 天端の出隅は面取り：屋根側の角だけが 30mm（紙で 6mm）の 45°に切られて 7点。外壁側の角は直角 */
 ok('⑦天端の出隅は屋根側の1つだけ面取り（45°・紙で約6mm）・外壁側の角は直角（§1640）', r.cham===1&&r.np===7, {np:r.np,cham:r.cham});
 /* ⑥アゴあり（§1634）：見本で「アゴあり」を選ぶと、アゴと水切り溝（幅15×深さ10）の付いた断面が入り、断面詳細図にも溝が出る */
 await p.bringToFront();
 await p.locator('button:visible').filter({hasText:'見本'}).first().click(); await p.waitForTimeout(300);
 const dlg=await p.locator('#nnSdSampleDlg [data-ago="1"]').count();
 ok('⑥見本で「アゴなし／アゴあり」を選べる', dlg===1, dlg);
 if(dlg){ await p.click('#nnSdSampleDlg [data-ago="1"]'); await p.waitForTimeout(500);
   const g=await p.evaluate(()=>{ const s=state.sect, P=s.pts.map(q=>({x:Math.round(q.x*1000),y:Math.round(q.y*1000)}));
     /* 自分で探す：アゴの裏（立上りの上端の高さ H）から 10 上がって 15 横に動いて 10 下がる、の4点 */
     const H=Math.max(...P.filter((q,i)=>Math.abs(q.x-900)<1).map(q=>q.y).filter(y=>y>0&&y<1000).concat([0]));
     let groove=null; for(let i=0;i+3<P.length;i++){ const a=P[i],b=P[i+1],c=P[i+2],d=P[i+3]; if(a.y===H&&b.x===a.x&&b.y===H+10&&c.y===H+10&&Math.abs(c.x-b.x)===15&&d.x===c.x&&d.y===H) groove={x:Math.min(b.x,c.x),w:15,dd:10}; }
     const tip=Math.min(...P.filter(q=>q.y>=H&&q.y<=H+200).map(q=>q.x));
     return {n:P.length, wp:s.wp, H, groove, tip}; });
   ok('⑥アゴありの断面：アゴの出100・溝15×10が先端から25・防水層は平場と立上りだけ', g.groove&&g.tip===800&&g.groove.x-g.tip===25&&JSON.stringify(g.wp)==='[0,1]', g);
   const [np2]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), p.locator('button:visible').filter({hasText:'PDFで出す'}).first().click()]);
   if(np2){ await np2.waitForLoadState('load'); await np2.waitForTimeout(1200);
     const k=await np2.evaluate(()=>{ const b=[...document.querySelectorAll('svg path')].find(e=>/url\(#kzc\)/.test(e.getAttribute('fill')||'')); const t=[...document.querySelectorAll('svg text')].map(x=>x.textContent);
       return {n:b?(b.getAttribute('d').match(/-?\d+(\.\d+)?/g)||[]).length/2:0, lab:t.includes('水切り溝 15×10'), d100:t.includes('100'), d60:t.includes('60'), d170:t.includes('170')}; });
     ok('⑥断面詳細図の躯体の輪郭に溝の点も入る（12点）', k.n===12, k);
     /* 自分で計算：天端250＋アゴの出100＋平場800＝1150。たれ壁170。溝の点で寸法を細切れにしない（60 は出ない） */
     ok('⑥溝に「水切り溝 15×10」の名前・寸法は 250/100/800 と 170（溝で細切れにしない）', k.lab&&k.d100&&!k.d60&&k.d170, k); } else ok('⑥アゴありの断面詳細図が開く', false); }
 /* ⑧納まりの設定（§1641）：外壁側も面取り・キャント材なしにすると、輪郭は面取り2つ・キャント材の三角なし／端末＝笠木の下で笠木が出る */
 await p.bringToFront();
 const hasOpt=await p.evaluate(()=>typeof window.nnSectOpt==='function'&&!!document.getElementById('sd_opt'));
 ok('⑧「⚙ 納まり」のボタンと設定がある', hasOpt, hasOpt);
 if(hasOpt){
   await p.evaluate(()=>{ const s=state.sect; s.closed=true; s.pts=[{x:0,y:0},{x:0.9,y:0},{x:0.9,y:0.3},{x:1.15,y:0.3},{x:1.15,y:-0.15},{x:0,y:-0.15}]; s.wp=[0,1,2]; s.opt={chOut:{on:true},cant:{on:false}}; });
   const [q1]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), p.click('#sec_pdf')]);
   await q1.waitForLoadState('load'); await q1.waitForTimeout(800);
   const a1=await q1.evaluate(()=>{ const b=[...document.querySelectorAll('svg path')].find(e=>/url\(#kzc\)/.test(e.getAttribute('fill')||'')); const n=b?(b.getAttribute('d').match(/-?\d+(\.\d+)?/g)||[]).length/2:0; return {n, cant:[...document.querySelectorAll('svg path')].filter(e=>/url\(#cant\)/.test(e.getAttribute('fill')||'')).length}; });
   ok('⑧外壁側も面取り（8点）・キャント材なし', a1.n===8&&a1.cant===0, a1); await q1.close();
   await p.evaluate(()=>{ state.sect.opt={term:{type:'kasagi'}}; });
   const [q2]=await Promise.all([ctx.waitForEvent('page',{timeout:10000}).catch(()=>null), p.click('#sec_pdf')]);
   await q2.waitForLoadState('load'); await q2.waitForTimeout(800);
   const a2=await q2.evaluate(()=>[...document.querySelectorAll('svg text')].map(t=>t.textContent));
   ok('⑧端末＝笠木の下：「アルミ笠木」「笠木の下でシーリング」が出る', a2.includes('アルミ笠木')&&a2.some(t=>/笠木の下でシーリング/.test(t)), a2.filter(t=>/笠木|端末/.test(t))); await q2.close();
   await p.evaluate(()=>{ state.sect.opt={}; });
 }
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
