/* ★§1777 寸法写真作成：声で入れるときの状態がわかる・iPhone のように「確定」が来なくても入る
   ①聞き始め＝窓の中に赤い「聞いています」・マイクのボタンも点滅・「声で入力」も赤く点滅（設定ONだけのときは緑で点滅しない）
   ②途中経過（interim）だけ来て確定が来ない→「聞こえた：…」と出て、1秒後にその数字が入る
   ③何も聞こえずに終わる→黙って消えず「声が聞こえませんでした」と窓に出る（窓は開いたまま・マイクのボタンは止まる）
   ④数字でない言葉で終わる→聞こえた言葉つきで「数字が聞き取れませんでした」
   ⑤マイクが許可されていない→その理由が出る
   ⑥スマホ横（852×393・667×375）で寸法の窓が写真の枠からはみ出さない（右のボタンが切れない）
   使い方: node _check/sunpo_micst.js [camera.html の代わり] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'camera.html';
let NG=0; const ok=(m,c,x)=>{console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,300):'')); if(!c)NG++;};
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const setup=async(vp)=>{ const p=await b.newPage({viewport:vp,deviceScaleFactor:2,isMobile:true,hasTouch:true});
   /* にせの音声認識：window.__plan＝[{at:ms,k:'start'|'interim'|'final'|'end'|'error',t:文字}] の順に起こす */
   await p.addInitScript(()=>{ window.__plan=[]; const SR=function(){ const r=this; r.abort=function(){ r._dead=true; }; r.stop=function(){ if(!r._dead&&r.onend) setTimeout(()=>{ if(!r._dead) r.onend(); },20); };
       r.start=function(){ const plan=window.__plan; window.__plan=[]; plan.forEach(s=>setTimeout(()=>{ if(r._dead) return;
         if(s.k==='start'){ if(r.onstart) r.onstart(); }
         else if(s.k==='interim'||s.k==='final'){ const res=[{transcript:s.t}]; res.isFinal=(s.k==='final'); if(r.onresult) r.onresult({resultIndex:0,results:[res]}); }
         else if(s.k==='end'){ if(r.onend) r.onend(); }
         else if(s.k==='error'){ if(r.onerror) r.onerror({error:s.t}); } },s.at)); }; };
     ['SpeechRecognition','webkitSpeechRecognition'].forEach(k=>Object.defineProperty(window,k,{value:SR,configurable:true,writable:true})); });
   await p.goto('http://localhost:8899/'+FILE); await p.waitForTimeout(1500);
   await p.evaluate(()=>{ nnEntryPick('dim'); const w0=document.getElementById('osChoose'); if(w0) w0.style.display='none'; });
   const src=await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=1600; c.height=1200; const g=c.getContext('2d'); g.fillStyle='#7d8a96'; g.fillRect(0,0,1600,1200); return c.toDataURL('image/jpeg',0.9); });
   await p.evaluate(s=>nnOsOpen(s),src); await p.waitForFunction(()=>nnOsState().img,null,{timeout:8000}).catch(()=>{}); await p.waitForTimeout(400); return p; };
 try{
  let p=await setup({width:393,height:852});
  const scr=(x,y)=>p.evaluate(([x,y])=>{ const r=document.getElementById('osCv').getBoundingClientRect(); for(let i=0;i<12;i++){ const z=document.getElementById('osZo'); if(!z||z.disabled) break; z.click(); } const F=nnOsFit(); return {x:r.left+F.x+x*F.s, y:r.top+F.y+y*F.s}; },[x,y]);
  const line=async(y)=>{ const A=await scr(200,y), B=await scr(1400,y); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); };
  const st=()=>p.evaluate(()=>{ const e=document.getElementById('osMicSt'), a=document.getElementById('osMicAuto'), m=document.getElementById('osMic'), ca=getComputedStyle(a);
    return {cls:e?e.className:null, txt:e?e.textContent:null, vis:!!(e&&e.offsetParent), bg:e?getComputedStyle(e).backgroundColor:'', autoBg:ca.backgroundImage.slice(0,60), autoAn:ca.animationName, mic:m.classList.contains('on'), micAn:getComputedStyle(m).animationName,
      sh:document.getElementById('osDimSh').classList.contains('on'), v:nnOsState().dims.map(d=>d.v)}; });
  await scr(0,0);
  await p.evaluate(()=>document.getElementById('osMicAuto').click()); await p.waitForTimeout(150);
  const s0=await st();
  // ①② 途中経過だけ
  await p.evaluate(()=>{ window.__plan=[{at:50,k:'start'},{at:400,k:'interim',t:'ご'},{at:600,k:'interim',t:'ごひゃく'}]; });
  await line(300); await p.waitForTimeout(250);
  const s1=await st(); await p.waitForTimeout(450); const s2=await st(); await p.waitForTimeout(1300); const s3=await st();
  ok('①設定ONだけ＝緑で点滅しない／聞き始め＝窓に赤い「聞いています」・マイクと「声で入力」が赤く点滅', /34, 160, 56/.test(s0.autoBg+await p.evaluate(()=>getComputedStyle(document.getElementById('osMicAuto')).backgroundImage))&&s0.autoAn==='none'
     &&s1.cls==='micst listen'&&s1.vis&&/聞いています/.test(s1.txt)&&/224, 30, 16/.test(s1.bg)&&s1.mic&&s1.micAn==='nnMicOn'&&s1.autoAn==='nnMicOn', {s0:{an:s0.autoAn},s1});
  ok('②確定が来なくても：「聞こえた：ごひゃく」→1秒後に 500 が入って窓が閉じる', s2.cls==='micst hear'&&/ごひゃく/.test(s2.txt)&&s2.sh&&s3.v[0]===500&&!s3.sh&&!s3.mic, {s2:{cls:s2.cls,txt:s2.txt},s3:{v:s3.v,sh:s3.sh}});
  // ③ 何も聞こえず終わる
  await p.waitForTimeout(500); await p.evaluate(()=>{ window.__plan=[{at:50,k:'start'},{at:500,k:'end'}]; });
  await line(550); await p.waitForTimeout(900); const s4=await st();
  ok('③何も聞こえずに終わる→窓に「声が聞こえませんでした」（窓は開いたまま・点滅は止まる）', s4.cls==='micst fail'&&s4.vis&&/聞こえませんでした/.test(s4.txt)&&s4.sh&&!s4.mic&&s4.autoAn==='none', s4);
  // ④ 数字でない言葉→終わり（マイクのボタンでやり直し）
  await p.evaluate(()=>{ window.__plan=[{at:50,k:'start'},{at:200,k:'interim',t:'こんにちは'},{at:400,k:'end'}]; });
  await p.evaluate(()=>document.getElementById('osMic').click()); await p.waitForTimeout(800); const s5=await st();
  ok('④数字でない言葉で終わる→聞こえた言葉つきで知らせる', s5.cls==='micst fail'&&/こんにちは/.test(s5.txt)&&s5.sh, {cls:s5.cls,txt:s5.txt});
  // ⑤ 許可なし
  await p.evaluate(()=>{ window.__plan=[{at:50,k:'error',t:'not-allowed'}]; });
  await p.evaluate(()=>document.getElementById('osMic').click()); await p.waitForTimeout(400); const s6=await st();
  ok('⑤マイクが許可されていない→理由が出る', s6.cls==='micst fail'&&/許可/.test(s6.txt), {cls:s6.cls,txt:s6.txt});
  // やり直して確定つきで入る
  await p.evaluate(()=>{ window.__plan=[{at:50,k:'start'},{at:200,k:'final',t:'1200ミリ'}]; });
  await p.evaluate(()=>document.getElementById('osMic').click()); await p.waitForTimeout(600); const s7=await st();
  ok('⑤b やり直して「1200ミリ」→ 1200 が入り、札は消える', s7.v[1]===1200&&!s7.sh&&(s7.txt||'')==='', {v:s7.v,sh:s7.sh,txt:s7.txt});
  await p.close();
  for(const vp of [{width:852,height:393},{width:667,height:375}]){
    p=await setup(vp); const A=await scr(300,500), B=await scr(1200,500); await p.mouse.move(A.x,A.y); await p.mouse.down(); await p.mouse.move(B.x,B.y,{steps:6}); await p.mouse.up(); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{ const sh=document.getElementById('osDimSh').getBoundingClientRect(), ph=document.getElementById('osPh').getBoundingClientRect(); const bt=[...document.querySelectorAll('#osDimSh button')].map(x=>x.getBoundingClientRect());
      return {on:document.getElementById('osDimSh').classList.contains('on'), l:Math.round(sh.left-ph.left), r:Math.round(ph.right-sh.right), h:Math.round(sh.height), out:bt.filter(q=>q.right>ph.right+0.5||q.left<ph.left-0.5).length, n:bt.length}; });
    ok('⑥スマホ横 '+vp.width+'×'+vp.height+'：寸法の窓が写真の枠の中（ボタンが切れない）', r.on&&r.l>=0&&r.r>=0&&!r.out&&r.n>=15, r);
    await p.close(); }
 }catch(e){ ok('例外なし',false,e.message); }
 await b.close(); console.log(NG?'★NG '+NG+' 件':'全部 ○'); process.exit(NG?1:0);
})();
