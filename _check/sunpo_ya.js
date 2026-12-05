/* ★§1795 寸法写真作成：短い線の矢印は小さくする（外から付けない）（本人「反対方向にするんじゃなくて、すっごい小さく」）
   書き出した絵で測る：①短い横線（16px）の両はしの外（左・右 3〜24px）に矢印・しっぽの黒が無い ②線の中の矢印は小さい（線の上下 ±3px より外に黒が無い）
   ③長い線の矢印は今までどおりの大きさ（はしの近くで線から上下 3px より外に黒がある）
   使い方: node _check/sunpo_ya.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
   const p=await b.newPage({viewport:{width:1440,height:830}}); await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#d9d2c6'; g.fillRect(0,0,1600,1200); nnOsOpen(c.toDataURL('image/jpeg',0.92)); });
   await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}); await p.waitForTimeout(400);
   /* 数字は線の真上・真下の遠くへ置く（lp。引き出し線は線の真ん中へまっすぐ下りる）＝はしの矢印だけを測る */
   await p.evaluate(()=>{ const S=nnOsState(); S.dims.length=0; S.dims.push({a:{x:700,y:500},b:{x:716,y:500},v:100,c:'#111111',st:'',en:'arrow',lp:{x:708,y:200}},{a:{x:400,y:900},b:{x:1200,y:900},v:2500,c:'#111111',st:'',en:'arrow',lp:{x:800,y:1100}}); });
   const e=await p.evaluate(async()=>{ const u=nnOsExport(), im=new Image(); await new Promise(r=>{ im.onload=r; im.src=u; }); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); const k=im.width/1600;
     const cnt=(x0,y0,x1,y1)=>{ const d=g.getImageData(Math.round(x0*k),Math.round(y0*k),Math.max(1,Math.round((x1-x0)*k)),Math.max(1,Math.round((y1-y0)*k))).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]+d[i+1]+d[i+2]<200) n++; return n; };
     const ext=(x0,x1,yc)=>{ const H=12, d=g.getImageData(Math.round(x0*k),Math.round((yc-H)*k),Math.round((x1-x0)*k),Math.round(2*H*k)+1), w=d.width; let m=0; for(let y=0;y<d.height;y++) for(let x=0;x<w;x++){ const i=(y*w+x)*4; if(d.data[i]+d.data[i+1]+d.data[i+2]<200) m=Math.max(m,Math.abs(y-Math.round(H*k))); } return m; };   /* 線から上下に何pxまで黒があるか＝矢印の半分の幅 */
     return {dotA:cnt(697,497,703,503), dotB:cnt(713,497,719,503), outL:cnt(676,490,697,510), outR:cnt(719,490,740,510), tallS:Math.max(ext(700,705,500),ext(711,716,500)), tallL:ext(400,420,900)}; });
   ok('①短い線の外（左右）に矢印・しっぽが無い', e.outL<=3&&e.outR<=3, e);
   ok('②短い線の矢印は小さい（上下のはみ出しが3px以下で、長い線の矢印より小さい）', e.tallS<=3&&e.tallS<e.tallL, e);
   ok('③長い線の矢印は今までどおり大きい（上下のはみ出し4px以上）', e.tallL>=4, e.tallL);
   ok('④★§1796 短い線のはしは黒丸（両はしの6px四方に黒が12画素以上＝小さい矢印は3〜6画素しか無かった）', e.dotA>=12&&e.dotB>=12, {dotA:e.dotA,dotB:e.dotB});
   await p.close();
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
