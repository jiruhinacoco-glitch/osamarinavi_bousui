// ★§2025 新規仕様登録「工法の絵」：名前は本人指定の2行・切れずに全部入る／「アスファルト」「ウレタン」「塩ビ」は一覧に無い
// 使い方: node _check/kouname2025.js
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
const WANT={torch:'改質アスファルトシート防水\nトーチ工法',nenchaku:'改質アスファルトシート防水\n常温粘着工法',netsu:'アスファルト防水\n熱工法',ure_tsuki:'ウレタン塗膜防水\n通気緩衝工法',ure_micchaku:'ウレタン塗膜防水\n密着工法'};
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:8899/shiyo_toroku.html'); await p.waitForTimeout(1500); await p.evaluate(()=>document.body.classList.remove('nn-pick'));
 await p.tap('header button[onclick="createBlank()"]'); await p.waitForTimeout(400); await p.fill('#nnSwz [data-k="name"]','あ'); await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(700);
 const R=await p.evaluate(()=>[...document.querySelectorAll('#nnSwz .ics button')].map(bt=>{ const sp=bt.querySelector('span'), cs=getComputedStyle(bt), r=bt.getBoundingClientRect();
   const rg=document.createRange(); rg.selectNodeContents(sp); const tr=rg.getBoundingClientRect();
   return {ic:bt.getAttribute('data-ic'),t:sp.textContent,lines:Math.round(tr.height/(parseFloat(getComputedStyle(sp).lineHeight)*(r.width/bt.offsetWidth))),inL:tr.left>=r.left-0.5,inR:tr.right<=r.right+0.5,inB:tr.bottom<=r.bottom+0.5,fs:parseFloat(getComputedStyle(sp).fontSize),ell:getComputedStyle(sp).textOverflow}; }));
 for(const k in WANT){ const c=R.find(x=>x.ic==='./icons/kou_'+k+'.png');
   ok(k+'：名前が指定どおりの2行で、札の中に切れずに入っている',!!c&&c.t===WANT[k]&&c.lines===2&&c.inL&&c.inR&&c.inB&&c.ell!=='ellipsis',c?JSON.stringify({字:c.fs,行:c.lines,左:c.inL,右:c.inR,下:c.inB}):'札が無い'); }
 for(const k of ['as','ure','enbi']) ok(k+'：一覧から外れている',!R.some(x=>x.ic==='./icons/kou_'+k+'.png'));
 ok('残りの札（ウレタン吹付・塩ビ接着・塩ビ機械固定・FRP・なし）はそのまま',['ウレタン吹付','塩ビ接着','塩ビ機械固定','FRP','なし'].every(t=>R.some(x=>x.t===t))&&R.length===10,'札の数='+R.length);
 await p.tap('#nnSwz [data-ic="./icons/kou_torch.png"]'); await p.waitForTimeout(300);
 const row=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnSwz .card .rw')].find(x=>/工法の絵/.test(x.textContent)); const sp=r&&r.querySelector('span'); window.__cut=sp?(sp.scrollWidth>sp.clientWidth+1):true; return r?sp.textContent:''; });
 ok('選ぶと、下の確定欄に名前が1行で出る',row==='改質アスファルトシート防水 トーチ工法',row);
 ok('確定欄の名前も「…」で切れない',await p.evaluate(()=>window.__cut===false));
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await p.screenshot({path:'/tmp/kou2025.png'});
 console.log('絵の枠', JSON.stringify(await p.evaluate(()=>{ const im=document.querySelector('#nnSwz .ics button img'); const r=im.getBoundingClientRect(); return {w:+r.width.toFixed(1),h:+r.height.toFixed(1),比:+(r.width/r.height).toFixed(3),cssW:im.clientWidth,cssH:im.clientHeight}; })));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
