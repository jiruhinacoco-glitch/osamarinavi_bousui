/* §2032 メモ欄の🎤（nn_voice.js）にもナスタPRサイトの設計を入れた。聞き取り・録音は作り物に差し替える。
   A iPhoneのホーム画面アプリ：録音して文字に → 欄の今の字の後ろに足す（聞き違いも直す）・標準の聞き取りは使わない
   B iPhoneのSafari：聞く前に「どうぞ」・途中で止めない・2回目も新しい聞き取りで文字が入る
   C iPhoneのSafari：文字が来ないまますぐ終わった → 録音方式へ切り替えを知らせ、次に押すと録音
   使い方: node _check/voice2032.js [before]（before＝直す前の nn_voice.js で流す） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';
const OLD=BEFORE?require('child_process').execSync('git show HEAD:nn_voice.js').toString():'';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,220):''));};
const IPH='Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const MOCK=(o)=>{ window.__log=[]; const L=x=>window.__log.push(x); let n=0;
  window.SpeechRecognition=window.webkitSpeechRecognition=function(){ const r=this, my=++n; L('sr.new');
    r.start=()=>{ L('sr.start'); setTimeout(()=>{ if(o.sr==='deaf'){ r.onend&&r.onend(); return; }
      const t=(o.texts||[])[my-1]||''; const alt={transcript:t}; const res=[Object.assign([alt],{isFinal:true,length:1,0:alt})];
      r.onresult&&r.onresult({resultIndex:0,results:res}); setTimeout(()=>r.onend&&r.onend(),80); },120); };
    r.stop=()=>L('sr.stop'); r.abort=()=>L('sr.abort'); };
  window.NNWhisper={ ok:true, prepare:()=>{ L('w.prepare'); return Promise.resolve(); }, stop:()=>L('w.stop'),
    record:(c)=>{ L('w.record'); setTimeout(()=>{ c.onStart&&c.onStart(); setTimeout(()=>{ c.onStatus&&c.onStatus('文字にしています…'); window.__yellow=document.querySelector('.nnVoB.wait')?1:0;
      setTimeout(()=>{ c.onText&&c.onText(o.wtext,true); c.onEnd&&c.onEnd(); },100); },100); },30); } };
  if(o.standalone) Object.defineProperty(navigator,'standalone',{get:()=>true});
  try{ speechSynthesis.speak=u=>{ L('say:'+u.text); setTimeout(()=>u.onend&&u.onend(),50); }; }catch(_){}
  sessionStorage.setItem('nn_vm_view','list'); };
async function open(b,o){
  const ctx=await b.newContext({userAgent:IPH,viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  if(BEFORE) await ctx.route('**/nn_voice.js*',r=>r.fulfill({contentType:'application/javascript',body:OLD}));
  await ctx.addInitScript(MOCK,o); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(2500);
  const pid=await p.evaluate(()=>props[3].id);
  await p.evaluate(pid=>{ selectedId=pid; showView('list'); openDetailFull(); },pid); await p.waitForTimeout(1000);
  await p.evaluate(()=>setTab('人工')); await p.waitForSelector('#j_m');
  await p.fill('#j_m','北面');
  return {p,ctx,errs}; }
const tap=p=>p.evaluate(()=>document.querySelector('#j_m').parentNode.querySelector('.nnVoB').click());
const val=p=>p.evaluate(()=>document.getElementById('j_m').value);
(async()=>{const b=await chromium.launch();
{ const {p,ctx,errs}=await open(b,{standalone:1,wtext:'立ち上がりの収まりを確認'});
  await tap(p); await p.waitForFunction(()=>/確認/.test(document.getElementById('j_m').value),null,{timeout:4000}).catch(()=>{});
  const v=await val(p), log=await p.evaluate(()=>__log), y=await p.evaluate(()=>window.__yellow);
  ok(log.includes('w.record')&&!log.includes('sr.start'),'A ホーム画面アプリ：🎤で録音する（標準の聞き取りは使わない）',log);
  ok(v==='北面　立上りの納まりを確認','A 録音した文字を、今の字の後ろに足す（聞き違いも直す）',v);
  ok(y===1,'A 文字にしている間は🎤が黄色');
  ok(!errs.length,'A JSエラーなし',errs.slice(0,2)); await ctx.close(); }
{ const {p,ctx}=await open(b,{texts:['南面','明日トップコート']});
  await tap(p); await p.waitForFunction(()=>/南面/.test(document.getElementById('j_m').value),null,{timeout:5000}).catch(()=>{});
  await p.waitForFunction(()=>!document.querySelector('.nnVoB.on'),null,{timeout:3000}).catch(()=>{});
  await tap(p); await p.waitForFunction(()=>/トップコート/.test(document.getElementById('j_m').value),null,{timeout:5000}).catch(()=>{});
  const v=await val(p), log=await p.evaluate(()=>__log);
  const i1=log.indexOf('say:どうぞ'), i2=log.indexOf('sr.start');
  ok(i1>=0&&i2>i1,'B 聞く前に「どうぞ」と言う',log);
  ok(!log.includes('sr.stop')&&!log.includes('sr.abort'),'B iPhoneは聞き取りを途中で止めない',log);
  ok(log.filter(x=>x==='sr.new').length===2&&v==='北面　南面　明日トップコート','B 2回目も新しい聞き取りで文字が入る',{v,log});
  await ctx.close(); }
{ const {p,ctx}=await open(b,{sr:'deaf',wtext:'ドレンまわり清掃'});
  await tap(p); await p.waitForFunction(()=>/切り替えました/.test((document.getElementById('toast')||{}).textContent||''),null,{timeout:6000}).catch(()=>{});
  const t=await p.evaluate(()=>(document.getElementById('toast')||{}).textContent||'');
  ok(/録音して文字にする方式に切り替えました/.test(t),'C 聞こえなくなったら、録音方式への切り替えを知らせる',t);
  await tap(p); await p.waitForFunction(()=>/ドレン/.test(document.getElementById('j_m').value),null,{timeout:4000}).catch(()=>{});
  const v=await val(p), log=await p.evaluate(()=>__log);
  ok(log.includes('w.record')&&v==='北面　ドレンまわり清掃','C 次に押すと録音して文字にする',{v,log});
  await ctx.close(); }
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
