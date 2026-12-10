/* §1926・§1928 入口の看板の右の▶が、どのページにも出ていない（スマホ縦・パソコン）
   使い方：node _check/noarrow1928.js   （http://localhost:8899 が要る。SHOT=置き場 で画面写し） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright'); let ng=0;
const ok=(c,t,x)=>{ if(!c) ng++; console.log((c?'○ ':'★NG ')+t+(c?'':'  '+JSON.stringify(x))); };
const P=[['hacchu.html','#nnPick .nnPk'],['shiyo_toroku.html','#nnPick .nnPk'],['zumen_sekisan.html','#nnZMenu .zmPk'],['camera.html','#nnEntry .nnEnCard'],['kirokucho_demo.html?view=menu','#nnKMenu .nnKm']];
const arg=process.argv[2];   /* 直す前の版を確かめるとき：node noarrow1928.js hacchu.html=_before.html */
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,o] of [['スマホ',{viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['PC',{viewport:{width:1366,height:768}}]]){
   for(let [f,sel] of P){ const cx=await b.newContext(o), p=await cx.newPage(); let url=f; if(arg&&arg.split('=')[0]===f.split('?')[0]) url=arg.split('=')[1]+(f.includes('?')?'?'+f.split('?')[1]:'');
    await p.goto('http://localhost:8899/'+url+(url.includes('?')?'&':'?')+'x='+Date.now()); await p.waitForTimeout(1800);
    const r=await p.evaluate(sel=>[].map.call(document.querySelectorAll(sel),c=>{ const q=c.getBoundingClientRect(), a=getComputedStyle(c,'::after'); return {vis:q.width>0&&q.height>0, d:a.display, c:a.content}; }),sel);
    const vis=r.filter(x=>x.vis);
    ok(vis.length>=2,nm+' '+f+'：入口の看板が見えている（'+vis.length+'枚）',r);
    ok(vis.every(x=>x.d==='none'||!/▶/.test(x.c)),nm+' '+f+'：右の▶が出ていない',vis);
    if(process.env.SHOT) await p.screenshot({path:process.env.SHOT+'/na_'+nm+'_'+f.split('.')[0]+'.png'});
    await cx.close(); } }
 }catch(e){ ng++; console.log('★NG 途中で止まった '+String(e.message).slice(0,200)); }
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
