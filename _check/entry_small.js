/* ★§1754 カメラの入口（PC）：看板が大きすぎ → 約7割に。
   ①看板の高さ100px以下・4枚とも ②題名が看板の中に収まる（はみ出さない・▶とも重ならない） ③絵どうし・看板どうしが重ならない
   ④4枚が1画面（1440×900・1280×720）に収まりスクロール不要 ⑤右の説明の枠が看板の列と重ならない
   使い方: node _check/entry_small.js [camera.html の代わり]  SHOT=/path/x.png */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html', SHOT=process.env.SHOT||'';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,vp] of [['PC1440',{width:1440,height:900}],['PC1280',{width:1280,height:720}],['PC1920',{width:1920,height:1000}]]){
  const p=await b.newPage({viewport:vp}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
  const e=await p.evaluate(()=>{ const R=x=>{ const r=x.getBoundingClientRect(); return {l:r.left,r:r.right,t:r.top,b:r.bottom,h:r.height}; };
    const cs=[...document.querySelectorAll('#nnEntry .nnEnCard')], E=document.getElementById('nnEntry');
    const rows=cs.map(c=>{ const cr=R(c), t=c.querySelector('.nnEnT'), tr=R(t), w=t.scrollWidth, im=R(c.querySelector('.ic img')), ar=getComputedStyle(c,'::after'); const arL=cr.r-parseFloat(ar.right)-parseFloat(ar.width);
      return {h:c.offsetHeight, tIn:tr.l+w<=cr.r-2, tAr:tr.l+w<=arL-2, im, cr}; });
    let over=0; for(let i=0;i<rows.length;i++) for(let j=i+1;j<rows.length;j++){ const a=rows[i].cr,c=rows[j].cr; if(a.t<c.b-1&&c.t<a.b-1) over++; const x=rows[i].im,y=rows[j].im; if(x.l<y.r-1&&y.l<x.r-1&&x.t<y.b-1&&y.t<x.b-1) over++; }
    const d=document.getElementById('nnEnDesc'), dr=R(d), lastR=Math.max(...rows.map(r=>r.cr.r));
    return {n:rows.length, hs:rows.map(r=>r.h), tIn:rows.every(r=>r.tIn), tAr:rows.every(r=>r.tAr), over, scroll:E.scrollHeight>E.clientHeight+1, sh:E.scrollHeight, ch:E.clientHeight, descOver:getComputedStyle(d).display!=='none'&&dr.l<lastR-1&&dr.t<Math.max(...rows.map(r=>r.cr.b))}; });
  ok(nm+' ①看板4枚・高さ100px以下（拡大前の px）', e.n===4&&e.hs.every(h=>h<=100), e.hs);
  ok(nm+' ②題名が看板の中・▶と重ならない', e.tIn&&e.tAr, e);
  ok(nm+' ③看板どうし・絵どうしが重ならない', e.over===0, e.over);
  ok(nm+' ④1画面に収まる（スクロール不要）', !e.scroll, {sh:e.sh,ch:e.ch});
  ok(nm+' ⑤右の説明の枠が看板と重ならない', !e.descOver, e.descOver);
  if(SHOT) await p.screenshot({path:SHOT.replace('.png','_'+nm+'.png')});
  await p.close(); }
 }catch(err){ ok('例外なし',false,err.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
