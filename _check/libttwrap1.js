/* ライブラリ：カードの題名が言葉の途中（「トー／チ端末」「ウレ／タン」「設備／回り」）で折れないか（§1709）
   SE・iPhone13・SEよこ・PC：行の切れ目が「かな／かな」「カナ／カナ」「漢字／漢字」でない・題名の行数の合計が増えすぎない
   使い方: node _check/libttwrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'library.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
const LIM={'iPhone SE':24,'iPhone 13':16,'iPhone SE landscape':9,'Desktop Chrome':16};   /* 直す前の行数の合計：SE 22（切れ目で折ると2枚が1行ふえて24）・13 16・SEよこ 9・PC 16 */
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of Object.keys(LIM)){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
 const R=await p.evaluate(()=>[...document.querySelectorAll('.lr3 .l3tt')].filter(e=>e.offsetWidth).map(e=>{const L=[];let cur=null,txt='';const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(!q||!q.width)continue;const tt=Math.round(q.top);if(cur!==null&&Math.abs(tt-cur)>3){L.push(txt);txt='';}if(cur===null||Math.abs(tt-cur)>3)cur=tt;txt+=n.data[i];}}if(txt)L.push(txt);return L;}));
 const bad=[]; let sum=0;
 R.forEach(L=>{ sum+=L.length; for(let i=0;i<L.length-1;i++){ const a=L[i].trimEnd().slice(-1), z=L[i+1].trimStart()[0];
  if((/[ぁ-ん]/.test(a)&&/[ぁ-ん]/.test(z))||(/[ァ-ヶー]/.test(a)&&/[ァ-ヶー]/.test(z))||(/[一-龯]/.test(a)&&/[一-龯]/.test(z))) bad.push(L[i].slice(-4)+'／'+L[i+1].slice(0,4)); } });
 ok(R.length>=6, dev+' 題名 '+R.length+'件');
 ok(bad.length===0, dev+' 言葉の途中の折れ '+(bad.join(' ')||'なし'));
 ok(sum<=LIM[dev], dev+' 行数の合計 '+sum+'（上限 '+LIM[dev]+'）');
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
