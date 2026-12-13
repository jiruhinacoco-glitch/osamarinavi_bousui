/* §1993 納まり資料作成（shisaku_haru.html）スマホ縦：道具（戻る・進む・拡大・縮小）は写真の外／全体を下へ詰める
   ①道具4つが写真の枠と重ならない・写真のすぐ上・右寄り ②写真の枠は下の欄のすぐ上の案内に接し、案内は写真と重ならない ③写真の枠＝写真と同じ形（上下に余白なし）
   ④写真が下の欄のほうへ詰まる（上に余白をためる） ⑤案内の文が変わっても写真の場所が動かない ⑥縦長の写真でも全部が画面の中
   ⑦ホーム画面起動で高さの申告が短いときも、下の欄が見える範囲からはみ出さない（§1994で逆にした） ⑧スマホ横・PCは今までどおり道具が写真の上の左 ⑨エラーなし
   使い方: node _check/haru1993.js [ページ]   ※直す前の版では★NG */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c)ng++; console.log((c?'○ ':'★NG ')+t+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):'')); };
const B='http://localhost:8899/', P=process.argv[2]||'shisaku_haru.html', SHOT=process.env.SHOT||'';
const load=async(p,w,h)=>{ await p.evaluate(([w,h])=>{ window.nnHaruReady=false; const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'); g.fillStyle='#9bb'; g.fillRect(0,0,w,h); g.fillStyle='#467'; g.fillRect(0,0,w,40); g.fillRect(0,h-40,w,40); nnHaru.loadUrl(cv.toDataURL('image/png')); },[w,h]); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(250); };
const geo=p=>p.evaluate(()=>{ const R=e=>{ const r=e.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}; }, q=s=>R(document.querySelector(s)), V=nnHaru.view();
  return {H:document.documentElement.clientHeight,W:document.documentElement.clientWidth,st:q('#stage'),gd:q('#gd'),pn:q('#pn'),tl:[].map.call(document.querySelectorAll('#tl button'),R),img:{t:V.oy,h:V.s*(V.h&&1)*0}, V:{s:V.s,ox:V.ox,oy:V.oy,w:V.w,h:V.h}}; });
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const errs=[];
 { const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru); await load(p,1200,900); const g=await geo(p);
  ok(g.tl.length===4&&g.tl.every(t=>t.b<=g.st.t+0.5&&g.st.t-t.b<=10&&t.l>=g.W/2),'スマホ縦 ①道具4つは写真の外（すぐ上・右寄り）',{st:g.st.t,tl:g.tl.map(t=>[Math.round(t.l),Math.round(t.t),Math.round(t.b)])});
  ok(Math.abs(g.st.b-g.gd.t)<1&&Math.abs(g.gd.b-g.pn.t)<1,'スマホ縦 ②写真→案内→下の欄がすき間なく続く（案内は写真に重ならない）',{stb:g.st.b,gdt:g.gd.t,gdb:g.gd.b,pnt:g.pn.t});
  ok(Math.abs(g.st.h-390*900/1200)<1.5&&Math.abs(g.V.oy)<1,'スマホ縦 ③写真の枠＝写真と同じ形',{h:g.st.h,oy:g.V.oy});
  ok(g.st.t+g.V.oy>=250&&g.tl[0].t>=200,'スマホ縦 ④写真が下へ詰まった（横長写真の上はし：前は163→250以上）・道具も画面の上から200以上',{photoTop:g.st.t+g.V.oy,tool:g.tl[0].t});
  if(SHOT) await p.screenshot({path:SHOT+'_tate.png'});
  const y0=g.st.t; await p.evaluate(()=>{ document.getElementById('gd').textContent='短い'; }); const y1=(await geo(p)).st.t; await p.evaluate(()=>{ document.getElementById('gd').textContent='貼れました。丸＝角を動かす／「＋」＝角を足す／「折れ目」＝折る所に線'; }); const y2=(await geo(p)).st.t;
  ok(Math.abs(y0-y1)<0.5&&Math.abs(y0-y2)<0.5,'スマホ縦 ⑤案内の文が変わっても写真が動かない',[y0,y1,y2]);
  await load(p,900,1600); const h=await geo(p);
  ok(h.tl.every(t=>t.t>=0&&t.b<=h.st.t+0.5)&&h.st.h>200&&Math.abs(h.pn.b-h.H)<1&&h.V.s*1600<=h.st.h+1,'スマホ縦 ⑥縦長の写真でも道具・写真・欄が全部画面の中',{tl:h.tl[0].t,st:[h.st.t,h.st.h],pnb:h.pn.b});
  if(SHOT) await p.screenshot({path:SHOT+'_tate2.png'}); await c.close(); }
 { const c=await b.newContext({viewport:{width:390,height:785},isMobile:true,hasTouch:true,deviceScaleFactor:2}); await c.addInitScript(()=>{ Object.defineProperty(navigator,'standalone',{get:()=>true}); Object.defineProperty(screen,'height',{get:()=>844}); Object.defineProperty(screen,'width',{get:()=>390}); });
  const p=await c.newPage(); await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru); await load(p,1200,900); const g=await geo(p);
  ok(g.pn.b<=g.H+0.5,'スマホ縦 ⑦ホーム画面起動で高さの申告が短いときも、欄は見える範囲の中（§1994：画面の高さに無理に伸ばすと、いちばん下の段が切れた）',{pnb:g.pn.b,H:g.H}); await c.close(); }
 for(const v of [{n:'スマホ横 ',w:740,h:360,m:true},{n:'PC ',w:1366,h:768,m:false}]){ const c=await b.newContext({viewport:{width:v.w,height:v.h},isMobile:v.m,hasTouch:v.m}); const p=await c.newPage(); p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  await p.goto(B+P+'?v=x'); await p.waitForFunction(()=>window.nnHaru); await load(p,1200,900); const g=await geo(p);
  ok((v.m?g.tl.every(t=>t.r<=g.st.l+0.5&&t.t>=0&&t.b<=v.h):g.tl.every(t=>t.l>=g.st.l&&t.r<=g.st.l+80&&t.t>=g.st.t&&t.b<=g.st.b)&&Math.abs((g.tl[0].t+g.tl[3].b)/2-(g.st.t+g.st.b)/2)<2)&&Math.abs(g.gd.b-g.st.b)<1&&Math.abs(g.st.h-v.h)<1,v.n+(v.m?'⑧道具は写真の左の列（写真の外・§1995）':'⑧今までどおり道具は写真の上の左・真ん中の高さ')+'／案内は写真の下はしに重ねる／写真は高さいっぱい',{st:g.st,tl0:g.tl[0],gd:g.gd.b});
  if(SHOT) await p.screenshot({path:SHOT+'_'+v.w+'.png'}); await c.close(); }
 ok(errs.length===0,'⑨ページのエラーなし',errs.slice(0,2));
 await b.close(); console.log(ng?'★NG '+ng+'件':'全部○'); process.exit(ng?1:0);})();
