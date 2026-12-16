/* §2036 「きく」をAIで聞く（OpenAIの鍵）
   ①鍵があると🎤は録音→OpenAIで文字に（gpt-transcribe・現場名と「平米」を先に渡す）→ AIで条件に → 端末で数える
   ②「3000平米以上の屋根面積のある現場」→ 面積3000㎡以上の件数（期待値は検査の中で NN_BUKKEN から数える）
   ③1つの現場の項目・見積の一番大きい現場・その他（いつもの方法へ）
   ④AIに送る中身：鍵・決まった形（strict）・現場の番号と名前。★金額は送らない
   ⑤その種類が使えない（404）→ 次の種類で答え、使えた種類を覚える
   ⑥AIにつながらない → いつもの方法で答え、そう書く
   ⑦鍵が無ければ今までどおり（AIに送らない）
   OpenAI は作り物の返事に置き換える。使い方: node _check/ask2036.js [before] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const BEFORE=process.argv[2]==='before';
const OLD=BEFORE?require('child_process').execSync('git show HEAD:nn_ask.js').toString():'';
let NG=0;const ok=(c,m,x)=>{if(!c)NG++;console.log((c?'○ ':'★NG ')+m+(x!==undefined?'  '+JSON.stringify(x).slice(0,260):''));};
const F0={status:null,moto:null,area:null,amount_min:null,amount_max:null,m2_min:null,m2_max:null,tanka_min:null,tanka_max:null,progress_min:null,progress_max:null,date_field:null,date_from:null,date_to:null,kouhou:null,maker:null};
const Q={
  '3000平米以上の屋根面積のある現場':{kind:'list',site:null,field:null,filters:Object.assign({},F0,{m2_min:3000}),sort:null,limit:null,text:'3000平米以上の屋根面積のある現場'},
  'サン太平の入金日は？':{kind:'site',site:'J051',field:'nyukin',filters:F0,sort:null,limit:null,text:'サン太平の入金日は？'},
  '見積の現場で一番大きいのは？':{kind:'list',site:null,field:null,filters:Object.assign({},F0,{status:['mit','chosa']}),sort:'amount_desc',limit:1,text:'見積の現場で一番大きいのは？'},
  '丸彦渡辺建設の連絡先':{kind:'other',site:null,field:null,filters:F0,sort:null,limit:null,text:'丸彦渡辺建設の連絡先'},
};
(async()=>{
const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
async function page(o){ o=o||{}; const ctx=await b.newContext({serviceWorkers:'block',viewport:{width:390,height:800}});
  if(BEFORE) await ctx.route('**/nn_ask.js*',r=>r.fulfill({contentType:'application/javascript',body:OLD}));
  const reqs=[];
  await ctx.route('https://api.openai.com/**', async r=>{ const u=r.request().url(), h=r.request().headers();
    if(/audio\/transcriptions/.test(u)){ const body=r.request().postDataBuffer().toString('latin1');
      reqs.push({kind:'stt',auth:h.authorization,model:(body.match(/name="model"\r\n\r\n([^\r]+)/)||[])[1],hasHei:Buffer.from(body,'latin1').toString('utf8').includes('平米')});
      return r.fulfill({contentType:'application/json',body:JSON.stringify({text:'3000平米以上の屋根面積のある現場'})}); }
    const j=JSON.parse(r.request().postData()); const q=j.messages[1].content;
    reqs.push({kind:'chat',auth:h.authorization,model:j.model,strict:!!(j.response_format&&j.response_format.json_schema&&j.response_format.json_schema.strict),sys:j.messages[0].content,q});
    if(o.fail) return r.fulfill({status:500,contentType:'application/json',body:'{"error":{"message":"server"}}'});
    if(o.no54 && j.model==='gpt-5.4-mini') return r.fulfill({status:404,contentType:'application/json',body:'{"error":{"code":"model_not_found","message":"The model does not exist"}}'});
    const ans=Q[q]||{kind:'other',site:null,field:null,filters:F0,sort:null,limit:null,text:q};
    return r.fulfill({contentType:'application/json',body:JSON.stringify({choices:[{message:{content:JSON.stringify(ans)}}]})}); });
  await ctx.addInitScript(k=>{ localStorage.setItem('nn_ask_spk_v1','0'); if(k) localStorage.setItem('nn_ask_tts_v1',JSON.stringify({key:'sk-test123'})); }, o.nokey?'':'1');
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/index.html'); await p.waitForFunction(()=>window.NN_ASK&&Array.isArray(window.NN_BUKKEN));
  await p.evaluate(()=>NN_ASK.open()); await p.waitForSelector('#nnAsk.on'); await p.waitForFunction(()=>!!window.NN_YOMI_RAW);
  return {p,ctx,reqs,errs}; }
const card=p=>p.evaluate(()=>{ const a=document.querySelector('#nnAsk .nnAns:not(.tip)'); return a?{hd:a.querySelector('.hd').textContent,sub:(a.querySelector('.sub')||{}).textContent||'',ai:!!a.querySelector('.who .ai'),note:(a.querySelector('.note')||{}).textContent||'',li:[...a.querySelectorAll('li')].map(x=>x.textContent)}:null; });
async function typeAsk(p,q){ const n=await p.evaluate(()=>document.querySelectorAll('#nnAsk .nnAns:not(.tip)').length);
  await p.fill('#nnAskIn',q); await p.click('#nnAskGo');
  await p.waitForFunction(n=>document.querySelectorAll('#nnAsk .nnAns:not(.tip)').length>n,n,{timeout:8000}).catch(()=>{}); return card(p); }
/* ① 声 → 文字 → AI → 数える */
{ const {p,ctx,reqs,errs}=await page();
  await p.click('#nnAskMic'); await p.waitForFunction(()=>document.querySelector('#nnAskMic').classList.contains('rec'),null,{timeout:5000}).catch(()=>{});
  await p.waitForTimeout(1500); await p.click('#nnAskMic');
  await p.waitForFunction(()=>document.querySelector('#nnAsk .nnAns:not(.tip)'),null,{timeout:10000}).catch(()=>{});
  const c=await card(p), n=await p.evaluate(()=>NN_BUKKEN.filter(b=>+b.m>=3000).length);
  const stt=reqs.find(x=>x.kind==='stt');
  ok(stt&&stt.model==='gpt-transcribe'&&stt.auth==='Bearer sk-test123'&&stt.hasHei,'①🎤は録音してOpenAIで文字に（gpt-transcribe・現場名と「平米」を先に渡す）',stt);
  ok(c&&c.ai&&new RegExp('当てはまる現場 '+n+'件').test(c.hd)&&/面積 3,000㎡以上/.test(c.sub),'①②「3000平米以上の屋根面積のある現場」→ '+n+'件（条件を画面に書く）',c);
  const top=await p.evaluate(()=>NN_BUKKEN.filter(b=>+b.m>=3000).sort((x,y)=>y.m-x.m).map(b=>b.name));
  ok(c&&top.every((nm,i)=>c.li[i]&&c.li[i].includes(nm))&&/㎡/.test(c.li[0]||''),'②当てはまる現場を面積の広い順に、面積つきで並べる',c&&c.li.slice(0,2));
  /* ④ 送る中身 */
  const ch=reqs.find(x=>x.kind==='chat');
  ok(ch&&ch.auth==='Bearer sk-test123'&&ch.strict&&ch.model==='gpt-5.4-mini','④AIへ：鍵・決まった形（strict）・gpt-5.4-mini',ch&&{m:ch.model,s:ch.strict});
  const amts=await p.evaluate(()=>NN_BUKKEN.map(b=>String(b.amt)).filter(x=>x.length>=6));
  ok(ch&&ch.sys.includes('J051|サン太平レジデンス')&&!amts.some(a=>ch.sys.includes(a)),'④現場の番号・名前は送り、金額は送らない');
  /* ③ */
  let a=await typeAsk(p,'サン太平の入金日は？');
  ok(a&&a.ai&&/入金予定/.test(a.hd)&&/サン太平/.test(a.sub),'③1つの現場の項目（入金日）',a&&{hd:a.hd,sub:a.sub});
  a=await typeAsk(p,'見積の現場で一番大きいのは？');
  const big=await p.evaluate(()=>NN_BUKKEN.filter(b=>b.stk==='mit'||b.stk==='chosa').sort((x,y)=>y.amt-x.amt)[0].name);
  ok(a&&a.li[0]&&a.li[0].includes(big)&&a.li.length===1,'③見積の現場で一番大きい → '+big,a&&a.li);
  a=await typeAsk(p,'丸彦渡辺建設の連絡先');
  ok(a&&/丸彦渡辺建設/.test(a.hd+a.sub),'③その他（連絡先）はいつもの方法で答える',a&&a.hd);
  ok(!errs.length,'JSエラーなし',errs.slice(0,2)); await ctx.close(); }
/* ⑤ */
{ const {p,ctx,reqs}=await page({no54:1}); const a=await typeAsk(p,'サン太平の入金日は？');
  const ms=reqs.filter(x=>x.kind==='chat').map(x=>x.model), saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('nn_ask_tts_v1')).aiOk);
  ok(a&&/入金予定/.test(a.hd)&&ms[0]==='gpt-5.4-mini'&&ms[1]==='gpt-5.4-nano'&&saved==='gpt-5.4-nano','⑤その種類が使えない → 次の種類で答え、使えた種類を覚える',{ms,saved});
  await ctx.close(); }
/* ⑥ */
{ const {p,ctx}=await page({fail:1}); const a=await typeAsk(p,'サン太平の入金日は？');
  ok(a&&/入金予定/.test(a.hd)&&/いつもの方法/.test(a.note)&&!a.ai,'⑥AIにつながらない → いつもの方法で答え、そう書く',a&&{hd:a.hd,note:a.note});
  await ctx.close(); }
/* ⑦ */
{ const {p,ctx,reqs}=await page({nokey:1}); const a=await typeAsk(p,'サン太平の入金日は？');
  ok(a&&/入金予定/.test(a.hd)&&!reqs.length&&!a.ai,'⑦鍵が無ければ今までどおり（AIに送らない）',{n:reqs.length});
  await ctx.close(); }
console.log(NG?'★NG '+NG+'件':'全部○');await b.close();})();
