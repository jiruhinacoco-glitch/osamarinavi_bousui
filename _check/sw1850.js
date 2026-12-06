/* §1850 版を上げたとき、変わっていないファイルは取り直さない（前は毎回 ASSETS 全部＝約14MB を取り直していた）
   自前の小さなサーバーを立てて、「送った中身のバイト数」を版1の導入と版2の導入で数える。
   使い方：node _check/sw1850.js [sw.jsの写し]   （直す前の sw.js を渡すと★NG） */
const http=require('http'), fs=require('fs'), path=require('path');
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ROOT=path.resolve(__dirname,'..'), SW=process.argv[2]?path.resolve(process.argv[2]):path.join(ROOT,'sw.js'), PORT=8897;
let ng=0; const ok=(t,c,x)=>{ if(c) console.log('○ '+t); else { ng++; console.log('★NG '+t+'  '+(x===undefined?'':JSON.stringify(x).slice(0,400))); } };
const MT={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.txt':'text/plain','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary'};
let phase=1; const sent={1:{b:0,n200:0,n304:0},2:{b:0,n200:0,n304:0}};
const T0=new Date(Date.now()-86400000).toUTCString(), T2=new Date(Date.now()-3600000).toUTCString();
const srv=http.createServer((q,r)=>{ let u=decodeURIComponent(q.url.split('?')[0]); if(u==='/') u='/index.html'; const f=path.join(ROOT,u); if(!f.startsWith(ROOT)){ r.writeHead(403); return r.end(); }
  if(u==='/sw.js'){ let s=fs.readFileSync(SW,'utf8'); if(phase===2) s=s.replace(/nn-cache-v(\d+)/,(m,n)=>'nn-cache-v'+(+n+1)); r.writeHead(200,{'Content-Type':MT['.js'],'Cache-Control':'no-store'}); return r.end(s); }
  fs.readFile(f,(e,buf)=>{ if(e){ r.writeHead(404); return r.end(); }
    /* 版2では common.css だけ中身が変わったことにする（＝変わった物はちゃんと取り直すか） */
    let lm=T0; if(u==='/common.css'&&phase===2){ buf=Buffer.concat([buf,Buffer.from('\n/*CHANGED-IN-V2*/')]); lm=T2; }
    const S=sent[phase];
    if(q.headers['if-modified-since']===lm){ S.n304++; r.writeHead(304,{'Last-Modified':lm,'Cache-Control':'max-age=600'}); return r.end(); }
    S.n200++; S.b+=buf.length; r.writeHead(200,{'Content-Type':MT[path.extname(f)]||'application/octet-stream','Last-Modified':lm,'Cache-Control':'max-age=600','Content-Length':buf.length}); r.end(buf); }); });
(async()=>{ await new Promise(r=>srv.listen(PORT,r));
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}); const c=await b.newContext({viewport:{width:390,height:844}}); const p=await c.newPage();
 try{
 /* ★いまは全ページで NN_USE_SW=false（サービスワーカーは止めてある）ので、ページは sw.js を入れない。ここでは sw.js そのものを手で入れて確かめる（また動かす日のため） */
 await p.goto('http://localhost:'+PORT+'/ver.txt'); await p.evaluate(()=>navigator.serviceWorker.register('./sw.js'));
 const k1=await p.evaluate(async()=>{ await navigator.serviceWorker.ready; for(let i=0;i<450;i++){ const k=await caches.keys(); if(k.length){ const reg=await navigator.serviceWorker.getRegistration(); if(reg.active&&!reg.installing) { const c=await caches.open(k[0]); return {k:k[0], n:(await c.keys()).length}; } } await new Promise(r=>setTimeout(r,200)); } return null; });
 await p.waitForTimeout(1500); const s1=Object.assign({},sent[1]);
 phase=2;
 const k2=await p.evaluate(async(old)=>{ const reg=await navigator.serviceWorker.getRegistration(); await reg.update(); for(let i=0;i<450;i++){ const k=await caches.keys(); const nk=k.find(x=>x!==old); const rg=await navigator.serviceWorker.getRegistration(); if(nk&&k.length===1&&!rg.installing&&!rg.waiting){ const c=await caches.open(nk); const v=await c.match('./common.css')||await c.match('common.css'); const idx=await c.match('./index.html')||await c.match('index.html'); return {k:nk, n:(await c.keys()).length, ver:v?(await v.text()).slice(-18):null, idx:idx?(await idx.text()).length:0, left:k.length}; } await new Promise(r=>setTimeout(r,200)); } return null; },k1&&k1.k);
 await p.waitForTimeout(1000); const s2=sent[2];
 const mb=x=>Math.round(x/1048576*10)/10;
 console.log('  版1の導入：送った中身 '+mb(s1.b)+'MB（200＝'+s1.n200+'件・304＝'+s1.n304+'件）／版2の導入：'+mb(s2.b)+'MB（200＝'+s2.n200+'件・304＝'+s2.n304+'件）');
 ok('①版1の導入で ASSETS が保存される（100件以上・5MB以上を送った）', !!k1&&k1.n>=100&&s1.b>=5*1048576, {k1,mb:mb(s1.b)});
 ok('②版2の導入：変わっていないファイルは中身を送らない（送った量は版1の1割以下・「変わってない」の返事が100件以上）', !!k2&&s2.b<=s1.b*0.1&&s2.n304>=100, {mb1:mb(s1.b),mb2:mb(s2.b),n304:s2.n304,n200:s2.n200});
 ok('③それでも新しい保存分には全部そろっている（件数は版1と同じ・index.html の中身あり・古い保存分は消える）', !!k2&&k2.n===k1.n&&k2.idx>1000&&k2.left===1, k2);
 ok('④変わったファイル（common.css）だけは取り直して、新しい中身で保存される（古い中身を持ち越さない）', !!k2&&/\/\*CHANGED-IN-V2\*\/$/.test(k2.ver||'')&&s2.n200>=1&&s2.n200<=3, {ver:k2&&k2.ver,n200:s2.n200});
 }catch(e){ ok('途中で止まった', false, String(e.message||e).slice(0,300)); }
 console.log(ng?('★NG '+ng+' 件'):'全部○'); await b.close(); srv.close(); if(srv.closeAllConnections) srv.closeAllConnections(); process.exit(0); })();
