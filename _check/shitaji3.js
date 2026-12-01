/* 下地処理の3段目（§1618）：①3D（下地・既存防水の表示のときだけ・屋根の勾配に沿う）②保存に要約・別の図面を保存しても消えない
   ③現場記録帳の概要に「下地処理」パネル ④発注画面へ材料を送る（その物件の下書き・材料が先頭）。node _check/shitaji3.js [図面のファイル名]
   検算：屋根A（GL+9m・北の辺が水下で 1/100）。押えコン撤去 (3,3)〜(5,4)m の頂点 z=3m → 床 9＋(3−2)/100＝9.01m＋浮かせ0.055＝9.065m */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const ZF=process.argv[2]||'zumen_sekisan.html';
let ng=0; const ok=(t,c,d)=>{ console.log((c?'○ ':'★NG ')+t+(c?'':' '+JSON.stringify(d))); if(!c)ng++; };
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await ctx.addInitScript(()=>{ try{localStorage.setItem('nn_view_mode','pc')}catch(_){} window.print=function(){}; });
 const p=await ctx.newPage(); p.on('dialog',d=>d.accept()); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 /* 見本1（J110・物件）を入れておく */
 await p.goto('http://localhost:8899/index.html'); await p.waitForTimeout(800);
 await p.evaluate(()=>{ nnDataOpen(); window.nnTestSetDone=false; document.getElementById('nnBkTest3').click(); }); await p.waitForFunction(()=>window.nnTestSetDone,null,{timeout:40000});
 const code=await p.evaluate(()=>{ const d=JSON.parse(localStorage.getItem('nn_kirokucho_props_v1')); const q=d.add.map(t=>JSON.parse(t)).find(x=>/【見本】西区/.test(x.name)); return q.code; });
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ const m=document.getElementById('nnZMenu'); if(m) m.remove();
   const R=(x0,y0,x1,y1)=>[{x:x0*2,y:y0*2},{x:x1*2,y:y0*2},{x:x1*2,y:y1*2},{x:x0*2,y:y1*2}], E=()=>({h:300,w:250,k:'para'});
   state.scaleM=0.5; state.polys=[{name:'屋根A',lv:9,pts:R(2,2,12,10),edges:[E(),E(),E(),E()],kbS:100,kbE:0},{name:'屋根B',lv:6,pts:R(14,2,20,6),edges:[E(),E(),E(),E()]}];
   state.repairs=nnRepairNormalize([{id:'s1',type:'osae',kind:'area',pts:R(3,3,5,4),t:80,name:'押えコンクリート 撤去',price:6500,photos:[]},
     {id:'s2',type:'ume',kind:'area',pts:R(3,3,5,4),t:30,name:'撤去部 埋め戻し（ポリマーセメントモルタル）',price:4500,photos:[]},
     {id:'s3',type:'chosei',kind:'area',pts:state.polys[1].pts,roofAll:1,t:2,name:'下地調整材',price:1200,photos:[]},
     {id:'s4',type:'meji',kind:'line',pts:[{x:6,y:12},{x:20,y:12}],name:'伸縮目地 撤去・充てん',price:1200,photos:[]},
     {id:'s5',type:'fukure',kind:'point',pts:[{x:30,y:8}],name:'膨れ 切開・補修',price:3000,photos:[]}]);
   saveState(); draw(); recalc(); });
 const has=await p.evaluate(()=>typeof window.nnRepairDraw3D==='function'&&typeof window.nnRepairSummary==='function'&&typeof window.nnRepairToHacchu==='function');
 ok('①〜④の仕組みがある', has);
 if(!has){ await b.close(); console.log('★NG '+ng+'件'); return; }
 /* ①3D */
 const g3=async st=>{ await p.evaluate(st=>{ nnStageSet(st); setTab('d3'); dirty3d=true; build3D(); },st); await p.waitForTimeout(1200);
   return p.evaluate(()=>{ let G=null; T.group.traverse(o=>{ if(o.name==='nnRepair3D') G=o; }); if(!G) return null;
     const meshes=G.children.filter(o=>o.isMesh), spr=G.children.filter(o=>o.isSprite);
     let ys=[]; const m0=meshes[0]; if(m0){ const a=m0.geometry.attributes.position; for(let i=0;i<a.count;i++) ys.push({x:a.getX(i),y:a.getY(i),z:a.getZ(i)}); }
     return {meshes:meshes.length, spr:spr.length, v:ys}; }); };
 const e1=await g3('exist');
 ok('①「② 既存防水」の3Dに下地処理（面3・線1・点1＝板5枚・番号5つ）', e1&&e1.meshes===5&&e1.spr===5, e1&&{m:e1.meshes,s:e1.spr});
 const v3=e1?e1.v.find(q=>Math.abs(q.z-3)<1e-6):null;
 ok('①勾配に沿う：押えコン撤去の z=3m の頂点の高さ 9.065m（手計算）', v3&&Math.abs(v3.y-9.065)<0.002, v3);
 const e2=await g3('body'); ok('①「① 下地」でも出る', e2&&e2.meshes===5, e2&&e2.meshes);
 const e3=await g3(''); ok('①「③ 施工後」では出さない', e3===null, e3&&e3.meshes);
 await p.evaluate(()=>{ nnStageSet(''); setTab('zu'); });
 /* ②保存の要約 */
 await p.evaluate(c=>nnSaveDwgDo('検査の図面',c,'【見本】西区 RC4階マンション 屋上防水改修',false),code); await p.waitForTimeout(300);
 const s1=await p.evaluate(()=>{ const S=JSON.parse(localStorage.getItem('nn_zumen_saves_v1')); const it=S.find(x=>x.name==='検査の図面'); return it&&it.shitaji?{n:it.shitaji.rows.length,roof:it.shitaji.rows.map(r=>r.roof),mats:it.shitaji.mats.map(g=>g.m+':'+g.n),waste:it.shitaji.waste.map(w=>w.t)}:null; });
 ok('②保存に下地処理の要約（5行・屋根・材料・産廃）', s1&&s1.n===5&&s1.roof[0]==='屋根A'&&s1.roof[2]==='屋根B'&&s1.mats.length===2&&s1.waste.length===2, s1);
 await p.evaluate(()=>{ localStorage.removeItem('nn_zumen_cur'); }); await p.reload(); await p.waitForTimeout(2500);
 await p.evaluate(()=>{ nnSaveDwgDo('別の図面','','',false); }); await p.waitForTimeout(300);
 const s2=await p.evaluate(()=>{ const S=JSON.parse(localStorage.getItem('nn_zumen_saves_v1')); const it=S.find(x=>x.name==='検査の図面'); return !!(it&&it.shitaji); });
 ok('②別の図面を保存しても、前の図面の要約は消えない', s2);
 /* ③記録帳 */
 await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(3000);
 const k=await p.evaluate(c=>{ const q=props.find(x=>x.code===c); selectedId=q.id; curTab='概要'; showView('list'); openDetailFull();
   const e=document.querySelector('.nnsjp'); return e?{t:e.innerText.replace(/\s+/g,' '),href:(e.querySelector('a.nnsjL')||{}).href||''}:null; },code);
 ok('③記録帳の概要に「下地処理」：屋根A・屋根B・80mm・材料・産廃・下地処理図へのリンク', k&&/屋根A/.test(k.t)&&/屋根B/.test(k.t)&&/80mm/.test(k.t)&&/材料：下地調整材/.test(k.t)&&/産廃：/.test(k.t)&&/doc=shitaji/.test(k.href), k);
 /* ④発注 */
 await p.goto('http://localhost:8899/'+ZF); await p.waitForTimeout(2500);
 const sid=await p.evaluate(()=>JSON.parse(localStorage.getItem('nn_zumen_saves_v1')).find(x=>x.name==='検査の図面').id);
 await p.goto('http://localhost:8899/'+ZF+'?open='+encodeURIComponent(sid)); await p.waitForTimeout(3500);
 await Promise.all([p.waitForURL(/hacchu\.html/,{timeout:10000}).catch(()=>null), p.evaluate(()=>nnRepairToHacchu())]);
 await p.waitForFunction(()=>typeof draft!=='undefined'&&draft&&draft.lines&&draft.lines.length,null,{timeout:10000}).catch(()=>{});
 const d=await p.evaluate(()=>typeof draft!=='undefined'&&draft?{gid:draft.gid,l:draft.lines.slice(0,3).map(l=>l.n+'|'+l.q+'|'+l.u+'|'+l.p),note:draft.note}:null);
 /* 自分で計算：下地調整材 24㎡×2×1.6×1.1＝84.48kg→4袋／埋め戻し材 2×30×1.7×1.1＝112.2kg→5袋 */
 ok('④発注画面：その物件の下書き・下地の材料が先頭（埋め戻し材5袋・下地調整材4袋）', d&&d.gid===code&&d.l.some(t=>/^埋め戻し材.*\|5\|袋\|4800$/.test(t))&&d.l.some(t=>/^下地調整材.*\|4\|袋\|3600$/.test(t))&&/下地処理/.test(d.note), d);
 ok('JSエラーなし', !errs.length, errs.slice(0,3));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○');
})();
