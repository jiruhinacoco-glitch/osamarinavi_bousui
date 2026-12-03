/* 図面・積算（スマホ）：画面上の案内（#hint）が言葉の途中（「筆をお／く」「閉じ／る」「天／端」「ドラ／ッグ」）で折れないか（§1708）
   7つの道具 × SE・SEよこ・iPhone13：行の切れ目が「ひらがな／ひらがな」「カタカナ／カタカナ」「漢字／漢字」でない・案内の高さの合計が増えすぎない
   使い方: node _check/hintwrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
const LIM={'iPhone SE':560,'iPhone SE landscape':360,'iPhone 13':460};   /* 直す前の合計：SE 499・SEよこ 359・13 429 */
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of Object.keys(LIM)){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
 await p.evaluate(()=>{const b=document.querySelector('[data-pick="zu"]'); if(b) b.click();}); await p.waitForTimeout(1500);
 let sum=0; const bad=[];
 for(const t of ['draw','box','addpt','sel','rect','hole','split']){
  const r=await p.evaluate(t=>{ tool=t; boxP1=null; updateHint(); const e=document.getElementById('hint'); if(!e||e.style.display==='none') return {L:[],h:0};
   const L=[];let cur=null,txt='';const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(!q||!q.width)continue;const tt=Math.round(q.top);if(cur!==null&&Math.abs(tt-cur)>3){L.push(txt);txt='';}if(cur===null||Math.abs(tt-cur)>3)cur=tt;txt+=n.data[i];}}if(txt)L.push(txt);return {L,h:e.offsetHeight};},t);
  sum+=r.h;
  for(let i=0;i<r.L.length-1;i++){ const a=r.L[i].trimEnd().slice(-1), z=r.L[i+1].trimStart()[0];
   if((/[ぁ-ん]/.test(a)&&/[ぁ-ん]/.test(z))||(/[ァ-ヶー]/.test(a)&&/[ァ-ヶー]/.test(z))||(/[一-龯]/.test(a)&&/[一-龯]/.test(z))) bad.push(t+':'+r.L[i].slice(-4)+'／'+r.L[i+1].slice(0,4)); } }
 ok(bad.length===0, dev+' 言葉の途中の折れ '+(bad.join(' ')||'なし'));
 ok(sum<=LIM[dev], dev+' 案内の高さの合計 '+sum+'px（上限 '+LIM[dev]+'）');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
