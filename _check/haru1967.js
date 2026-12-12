/* ★§1967 納まり資料作成（shisaku_haru.html）：送信・LINE・保管・登録／パソコンの幅でボタンが横長にならない
   ①スマホ：いちばん下の段が「✉ 送信／LINE／保管・登録」（高さ32・LINEは幅56・緑、保管は黄）で、画面の幅に収まる
   ②形を貼る前は3つとも押せない・貼ると押せる ③「保管・登録」で保管の窓が開く ④「送信」で絵のファイル（納まり資料_….jpg）が作られる
   ⑤パソコン（1440×760）：欄は左の幅300px・写真は右、ボタンの幅は140px以下（寸法写真作成のPC版は89〜104px・直す前は350px超） ⑥左の道具は52×52
   使い方: node _check/haru1967.js [shisaku_haru.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_haru.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,400):'')); if(!c)NG++;};
const SRC=()=>{ const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const g=cv.getContext('2d'); g.fillStyle='#ccc'; g.fillRect(0,0,1200,900); return cv.toDataURL('image/png'); };
const drag=async(p,a,z)=>{ await p.mouse.move(a[0],a[1]); await p.mouse.down(); for(let i=1;i<=6;i++) await p.mouse.move(a[0]+(z[0]-a[0])*i/6,a[1]+(z[1]-a[1])*i/6); await p.mouse.up(); await p.waitForTimeout(80); };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{
  for(const pc of [false,true]){
   const c=await b.newContext({viewport:pc?{width:1440,height:760}:{width:390,height:844},acceptDownloads:true}), p=await c.newPage(); const er=[]; p.on('pageerror',e=>er.push(String(e).slice(0,120)));
   await p.goto('http://localhost:8899/'+FILE+'?v=x'); await p.waitForTimeout(500);
   const src=await p.evaluate(SRC); await p.evaluate(s=>nnHaru.loadUrl(s),src); await p.waitForFunction(()=>window.nnHaruReady); await p.waitForTimeout(200);
   const M=()=>p.evaluate(()=>{ const q=e=>{ if(!e) return null; const r=e.getBoundingClientRect(), s=getComputedStyle(e); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),bg:s.backgroundColor,dis:!!e.disabled,t:(e.textContent||'').trim()}; }, id=i=>q(document.getElementById(i));
     return {send:id('bSend'),line:id('bLine'),keep:id('bKeep'),pn:id('pn'),st:id('stage'),tl:id('bUndo'),W:document.documentElement.clientWidth,
       wb:[...document.querySelectorAll('#pn button')].map(e=>Math.round(e.getBoundingClientRect().width))}; });
   const m0=await M();
   if(!m0.send||!m0.line||!m0.keep){ ok((pc?'PC':'スマホ')+'：送信・LINE・保管・登録のボタンがある',false,{send:!!m0.send,line:!!m0.line,keep:!!m0.keep}); if(pc) ok('⑤パソコン：欄は左の幅300px・ボタンの幅は120px以下',m0.pn.w===300&&Math.max(...m0.wb)<=140,{pn:{x:m0.pn.x,w:m0.pn.w},max:Math.max(...m0.wb)}); await c.close(); continue; }
   if(!pc){
    ok('①スマホ：下の段が「✉ 送信／LINE／保管・登録」で同じ高さ32・LINEは幅56・画面に収まる', m0.send.t==='✉ 送信'&&m0.keep.t==='保管・登録'&&m0.send.h===32&&m0.line.h===32&&m0.keep.h===32&&m0.line.w===56&&m0.send.y===m0.keep.y&&m0.send.x<m0.line.x&&m0.line.x<m0.keep.x&&m0.keep.x+m0.keep.w<=m0.W&&m0.pn.y+m0.pn.h<=844, {send:m0.send,line:m0.line,keep:m0.keep});
    ok('①色：LINEは緑・保管は黄', m0.line.bg==='rgb(34, 186, 79)'&&m0.keep.bg==='rgb(255, 200, 0)', {l:m0.line.bg,k:m0.keep.bg});
   }else{
    ok('⑤パソコン：欄は左の幅300px・写真は右・ボタンの幅は140px以下', m0.pn.x===0&&m0.pn.w===300&&m0.st.x>=300&&m0.st.w>=1100&&Math.max(...m0.wb)<=140, {pn:{x:m0.pn.x,w:m0.pn.w},st:m0.st,wb:m0.wb});
    ok('⑥パソコン：左の道具は52×52', m0.tl.w===52&&m0.tl.h===52, m0.tl);
   }
   const s=m0.st, P=(fx,fy)=>[s.x+s.w*fx, s.y+s.h*fy];
   await drag(p,P(.4,.6),P(.6,.6)); await drag(p,P(.4,.59),P(.4,.4)); await p.click('.mt[data-m="bou"]'); await p.waitForTimeout(100);
   const m1=await M();
   ok('②'+(pc?'PC':'スマホ')+'：貼る前は3つとも押せない・貼ると押せる', m0.send.dis&&m0.line.dis&&m0.keep.dis&&!m1.send.dis&&!m1.line.dis&&!m1.keep.dis, {b:[m0.send.dis,m0.line.dis,m0.keep.dis],a:[m1.send.dis,m1.line.dis,m1.keep.dis]});
   if(!pc){
    const nm=await p.evaluate(()=>new Promise(res=>{ window.open=function(){ return null; }; const oc=HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click=function(){ if(this.download){ res(this.download+'|'+this.href.slice(0,5)); return; } return oc.call(this); }; setTimeout(()=>res('(作られない)'),5000); document.getElementById('bLine').click(); }));
    ok('④「LINE」で絵のファイルが作られる（納まり資料_….jpg）', /^納まり資料_\d+\.jpg\|blob:$/.test(nm), nm);
   }
   await p.click('#bKeep'); await p.waitForTimeout(900);
   const k=await p.evaluate(()=>{ const e=[...document.querySelectorAll('body *')].filter(x=>{ const s=getComputedStyle(x), r=x.getBoundingClientRect(); return s.position==='fixed'&&s.display!=='none'&&r.width>200&&r.height>200&&x.id!=='osChoose'; }); return {n:e.length,t:e.map(x=>(x.textContent||'').replace(/\s+/g,'').slice(0,60))}; });
   ok('③'+(pc?'PC':'スマホ')+'：「保管・登録」で保管の窓が開く', k.n>=1&&/できた絵を送る・残す/.test(k.t.join(''))&&/保管する/.test(k.t.join('')), k);
   ok((pc?'PC':'スマホ')+'：エラーなし', er.length===0, er);
   await c.close();
  }
 }catch(e){ ok('検査が最後まで走る',false,String(e).slice(0,300)); }
 await b.close(); console.log(NG?('★NG '+NG+' 件'):'全部○');
})();
