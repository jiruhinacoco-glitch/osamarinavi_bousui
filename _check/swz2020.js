// ★§2020 スマホの新規仕様登録の窓・納まりの窓（本人の実機の画面写し4枚）
//   ①名称が長くても、入れた文字が全部見える（欄が折り返して伸びる）・候補の札で同じ言葉が2回入らない
//   ②工法の絵を選ぶと、「これまでに入れた内容」に絵そのものが出る
//   ③使用量を数字のボタンで入れて「確定」しても、窓が閉じない（値も残る）
//   ④窓を指で引いても動かない（新規仕様登録・納まりを決める・新規物件登録）
// 使い方: node _check/swz2020.js [shiyo_toroku.html] [kirokucho_demo.html]
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F1=process.argv[2]||'shiyo_toroku.html', F2=process.argv[3]||'kirokucho_demo.html';
let ng=0; const ok=(name,c,info)=>{ console.log((c?'○ ':'★NG ')+name+(info!==undefined?'　'+info:'')); if(!c) ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const ctx=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const cdp=await ctx.newCDPSession(p);
 const drag=async(sel)=>{ const bx=await p.locator(sel).boundingBox(); const t=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
   await t('touchStart',bx.x+40,bx.y+bx.height/2); for(let i=1;i<=8;i++) await t('touchMove',bx.x+40+i*8,bx.y+bx.height/2+i*12); await t('touchEnd'); await p.waitForTimeout(300);
   const b2=await p.locator(sel).boundingBox(); return [Math.round(b2.x-bx.x),Math.round(b2.y-bx.y)]; };
 await p.goto('http://localhost:8899/'+F1); await p.waitForTimeout(1500);
 await p.evaluate(()=>document.body.classList.remove('nn-pick'));
 await p.tap('header button[onclick="createBlank()"]'); await p.waitForTimeout(400);
 const NAME='改質アスファルトシート防水 露出';
 await p.fill('#nnSwz [data-k="name"]',NAME);
 const N1=await p.evaluate(()=>{ const e=document.querySelector('#nnSwz [data-k="name"]'); return {tag:e.tagName, fit:e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1, h:e.clientHeight}; });
 ok('①名称の欄に、入れた文字が全部見える',N1.tag==='TEXTAREA'&&N1.fit,JSON.stringify(N1));
 await p.fill('#nnSwz [data-k="name"]',NAME+'・断熱・立上り共・保護塗料仕上げ（長い名前）');
 const N1b=await p.evaluate(()=>{ const e=document.querySelector('#nnSwz [data-k="name"]'); return {fit:e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1, h:e.clientHeight}; });
 ok('①長い名称は折り返して欄が伸び、全部見える',N1b.fit&&N1b.h>N1.h+10,JSON.stringify(N1b));
 await p.fill('#nnSwz [data-k="name"]',NAME);
 await p.tap('#nnSwz [data-sug="露出"]'); await p.waitForTimeout(200);
 const N2=await p.evaluate(()=>document.querySelector('#nnSwz [data-k="name"]').value);
 await p.tap('#nnSwz [data-sug="屋上"]'); await p.waitForTimeout(200);
 const N3=await p.evaluate(()=>document.querySelector('#nnSwz [data-k="name"]').value);
 ok('①もう入っている言葉の札を押すと外れ（2回入らない）、無い言葉は足される',N2==='改質アスファルトシート防水'&&N3==='改質アスファルトシート防水 屋上',N2+' → '+N3);
 const mv1=await drag('#nnSwz .swzM h3'); ok('④新規仕様登録の窓は、指で引いても動かない',mv1[0]===0&&mv1[1]===0,mv1.join(','));
 await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(250);
 await p.tap('#nnSwz [data-ic="./icons/kou_torch.png"]'); await p.waitForTimeout(250);
 const I2=await p.evaluate(()=>{ const r=[...document.querySelectorAll('#nnSwz .card .rw')].find(x=>/工法の絵/.test(x.textContent)); const im=r&&r.querySelector('img'); return {src:im?im.getAttribute('src'):'', txt:r?r.querySelector('span').textContent:''}; });
 ok('②工法の絵を選ぶと、「これまでに入れた内容」に絵そのものが出る',/torch/.test(I2.src)&&/トーチ/.test(I2.txt),JSON.stringify(I2));
 await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(300);
 await p.fill('#nnSwz .st[data-i="0"] input[data-sk="w"]','プライマー塗り');
 await p.tap('#nnSwz .st[data-i="0"] input[data-sk="u"]'); await p.waitForTimeout(400);
 const pad=await p.evaluate(()=>{ const e=document.getElementById('nnNumpad'); return !!(e&&e.classList.contains('open')); });
 for(const k of ['0','.','2']){ await p.tap('#nnNumpad [data-k="'+k+'"]'); await p.waitForTimeout(120); }
 await p.tap('#nnNumpad [data-k="ok"]'); await p.waitForTimeout(600);
 const U=await p.evaluate(()=>({open:document.getElementById('nnSwz').classList.contains('open'), val:(document.querySelector('#nnSwz .st input[data-sk="u"]')||{}).value}));
 ok('③数字のボタンが出る（検査の前提）',pad);
 ok('③使用量を入れて「確定」しても窓が閉じない・値が残る',U.open&&U.val==='0.2',JSON.stringify(U));
 // 保存 → 仕様の画面 → 納まりの窓
 if(U.open){ await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(300); await p.tap('#nnSwz [data-nx]'); await p.waitForTimeout(700);
   const sv=await p.evaluate(()=>{ const it=mySpecs[mySpecs.length-1]; return {name:it.name, icon:it.icon||'', u:it.steps[0].u}; });
   ok('保存した仕様に、名称・工法の絵・使用量が入っている',sv.name==='改質アスファルトシート防水 屋上'&&/kou_torch/.test(sv.icon)&&sv.u===0.2,JSON.stringify(sv));
   await p.evaluate(()=>document.getElementById('osmPanel').scrollIntoView({block:'center'})); await p.waitForTimeout(200);
   await p.tap('#osmPanel button'); await p.waitForFunction(()=>window.NN_OSM&&NN_OSM._three,null,{timeout:20000}); await p.waitForTimeout(500);
   const mv2=await drag('#nnOsm .oM h3'); ok('④納まりを決める窓は、指で引いても動かない',mv2[0]===0&&mv2[1]===0,mv2.join(',')); }
 const p2=await ctx.newPage(); await p2.goto('http://localhost:8899/'+F2); await p2.waitForTimeout(2000);
 const K=await p2.evaluate(()=>{ const m=document.querySelector('#modalbg .modal'); const a=m.getAttribute('data-nodrag'); m.removeAttribute('data-nodrag'); return new Promise(r=>setTimeout(()=>r({a,b:m.getAttribute('data-nodrag')}),100)); });
 ok('④新規物件登録・編集の窓（スマホ）は動かさない印がいつも付く（外されても付け直す）',K.a!=null&&K.b!=null,JSON.stringify(K));
 ok('ページのエラーなし',errs.length===0,errs.join(' / ').slice(0,200));
 await b.close(); console.log(ng?('★NG '+ng+'件'):'全部○'); process.exit(ng?1:0); })();
