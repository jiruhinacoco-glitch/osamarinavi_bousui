// §1865 納まり資料作成を かんたんにした：角を4つ押す→「貼る ▶」で全面に貼られる→面のへりを押すと立上りができる
// 使い方：node _check/kantan1865.js [ファイル名]   （「途中」ではなく「出来上がり」を測る）
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'shisaku_sekou.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):'')); if(!c)NG++;};
const C=[[0.6916,0.6446],[0.5404,0.7598],[0.6976,0.9746],[0.8526,0.8176]];   // 見本写真の床の角（写真に対する割合）
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 try{ for(const [nm,vp] of [['スマホたて',{width:393,height:760}],['スマホよこ',{width:852,height:393}]]){
  const p=await b.newPage({viewport:vp,deviceScaleFactor:1,isMobile:true,hasTouch:true}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+FILE); await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:8000}).catch(()=>{});
  await p.evaluate(()=>{ window.nnGijiReady=false; });
  await p.setInputFiles('#fPick','shisaku_kaidan.jpg');
  await p.waitForFunction(()=>window.nnGijiReady,null,{timeout:8000}).catch(()=>{});
  await p.waitForTimeout(200);
  const geo=()=>p.evaluate(()=>new Promise(r=>{ const im=new Image(); im.onload=()=>{ const st=document.getElementById('stage'), q=st.getBoundingClientRect(); const s=Math.min(st.clientWidth/im.naturalWidth, st.clientHeight/im.naturalHeight); r({l:q.left,t:q.top,s, ox:(st.clientWidth-im.naturalWidth*s)/2, oy:(st.clientHeight-im.naturalHeight*s)/2, iw:im.naturalWidth, ih:im.naturalHeight}); }; im.src='./shisaku_kaidan.jpg?v=1'; }));
  let g=await geo();
  const scr=(c)=>({x:g.l+g.ox+c[0]*g.iw*g.s, y:g.t+g.oy+c[1]*g.ih*g.s});
  const tap=async(pt)=>{ await p.mouse.move(pt.x,pt.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(80); };
  const s0=await p.evaluate(()=>({n:nnGiji.pts.length, bo:nnGiji.boards.length, gd:(document.getElementById('gd')||{}).textContent||''}));
  ok(nm+' ①写真を入れた直後は 角0・板0で、写真の上に「角を4つ押す」の案内が出る', s0.n===0&&s0.bo===0&&/角/.test(s0.gd)&&/4/.test(s0.gd), s0);
  // わざと ばらばらの順で押す（順番を気にしなくてよいこと）
  for(const i of [2,0,3,1]) await tap(scr(C[i]));
  const s1=await p.evaluate(()=>({n:nnGiji.pts.length, cam:!!nnGiji.cam, gd:(document.getElementById('gd')||{}).textContent||''}));
  ok(nm+' ②角を4つ押すと（どの順でも）形が決まる', s1.n===4&&s1.cam, s1);
  // 板が床の「上」に乗る向きか：床の真ん中から 高さ300mm 上の点は、画面では上（yが小さい）へ行く
  const up=await p.evaluate(()=>{ const a=nnGiji.proj(250,250,0), c=nnGiji.proj(250,250,300); return a&&c?[a[1],c[1]]:null; });
  ok(nm+' ②高さは画面の上向きに立つ（裏返しになっていない）', !!up&&up[1]<up[0]-3, up);
  await p.click('#bGo'); await p.waitForTimeout(200);
  await p.click('#mats .fc[data-m="0"]'); await p.waitForTimeout(200);   // §1869 材料は自分で選ぶ（選ぶと床の全面に貼られる）
  const s2=await p.evaluate(()=>({bo:nnGiji.boards.length, onF:nnGiji.boards.every(b=>b.f===0), p2:!document.getElementById('p2').hidden, adv:(document.getElementById('adv')||{hidden:false}).hidden}));
  ok(nm+' ③「貼る ▶」を押すだけで 床の全面に貼られる（板を1枚ずつ置かなくてよい）', s2.bo>=1&&s2.onF&&s2.p2, s2);
  ok(nm+' ③こまかい道具は「くわしく」の中にしまってある', s2.adv===true, s2);
  // 立上り：面のへり（角0→角1 のまん中）を1回押すだけ
  const w0=await p.evaluate(()=>nnGiji.walls.length);
  await p.click('#faces .fc.add'); await p.waitForTimeout(100);
  const mid=await p.evaluate(()=>{ const P=nnGiji.pts; return [(P[2][0]+P[3][0])/2,(P[2][1]+P[3][1])/2]; });   // 奥のへり（壁が立つのは ふつう奥）
  g=await geo();   // 道具の段数が変わると写真の大きさも変わるので測り直す
  await tap({x:g.l+g.ox+mid[0]*g.s, y:g.t+g.oy+mid[1]*g.s}); await p.waitForTimeout(200);
  const s3=await p.evaluate(()=>({w:nnGiji.walls.length, cf:nnGiji.cf, onW:nnGiji.boards.filter(b=>b.f>0).length, fl:nnGiji.boards.map((b,i)=>b.f===0?nnGiji.pieces(i).length:0).reduce((x,y)=>x+y,0), info:document.getElementById('info').textContent}));
  ok(nm+' ④「＋立上り」→面のへりを1回押すと 立上りができ、そこにも貼られる', s3.w===w0+1&&s3.onW>=1, s3);
  ok(nm+' ④立上りを足しても 床の板は残っている', s3.fl>=1, s3);
  // 画面に収まっている（下の道具が切れない）
  const fitb=await p.evaluate(()=>{ const r=document.getElementById('pn').getBoundingClientRect(); return {b:Math.round(r.bottom), r:Math.round(r.right), h:document.documentElement.clientHeight, w:document.documentElement.clientWidth, sc:document.documentElement.scrollHeight}; });
  ok(nm+' ⑤道具は画面の中に収まる（めくらなくてよい）', fitb.b<=fitb.h+1&&fitb.r<=fitb.w+1&&fitb.sc<=fitb.h+1, fitb);
  ok(nm+' エラーなし', errs.length===0, errs);
  await p.screenshot({path:'/tmp/claude-0/s/254621840638/scratchpad/k1865_'+(nm==='スマホたて'?'t':'y')+'.png'});
  await p.close();
 } } finally{ await b.close(); }
 console.log(NG?'★NG '+NG+'件':'全部○');
})();
