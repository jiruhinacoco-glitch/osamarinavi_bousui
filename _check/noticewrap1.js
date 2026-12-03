/* ホーム「お知らせ」：本文の最後の行が「た。」だけ（1〜2字）にならないか・カタカナ語の途中で折れないか（§1707）
   SE・SEよこ・iPhone13・iPhone13よこ・PC の5つで、どのお知らせも最後の行が3字以上
   使い方: node _check/noticewrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'index.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE','iPhone SE landscape','iPhone 13','iPhone 13 landscape','Desktop Chrome']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>[...document.querySelectorAll('.notice .item .tx')].map(e=>{const out=[];let cur=null,txt='';
  const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(!q||!q.width)continue;const t=Math.round(q.top);if(cur!==null&&Math.abs(t-cur)>3){out.push(txt);txt='';}if(cur===null||Math.abs(t-cur)>3)cur=t;txt+=n.data[i];}}if(txt)out.push(txt);return out;}).filter(x=>x.length));
 const bad=r.filter(x=>x.length>1&&(x[x.length-1].replace(/[。、]/g,'').length<=2||x.slice(0,-1).some((a,i)=>/[ァ-ヶー]$/.test(a)&&/^[ァ-ヶー]/.test(x[i+1])))).map(x=>x.join('／'));
 ok(r.length>=4&&bad.length===0, dev+' お知らせ'+r.length+'件 '+(bad.join(' | ')||'最後の行が1〜2字・語の途中の折れ なし'));
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
