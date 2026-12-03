/* 図面・積算の入口：看板の下の説明文が言葉の途中（「3D投／影」「をな／ぞる」「敷／いて」）で折れないか（§1705）
   よこ（SE・iPhone13）：折れる所が「・」「 」「、」「を」「で」「に」のあと（＝<wbr> を入れた切れ目）だけ／たて（SE）：1行のまま
   使い方: node _check/zmpkwrap1.js [ファイル]（直す前の版では★NG） */
const {chromium,devices}=require('/opt/node22/lib/node_modules/playwright');
const F=process.argv[2]||'zumen_sekisan.html'; let NG=0;
const ok=(c,m)=>{ if(!c)NG++; console.log((c?'○ ':'★NG ')+m); };
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
for(const dev of ['iPhone SE landscape','iPhone 13 landscape','iPhone SE']){
 const c=await b.newContext({...devices[dev],serviceWorkers:'block'}); const p=await c.newPage();
 await p.goto('http://localhost:8899/'+F); await p.waitForTimeout(3000);
 const L=await p.evaluate(()=>[...document.querySelectorAll('#nnZMenu .zmPk small')].filter(e=>e.offsetWidth).map(e=>{const out=[];let cur=null,txt='';
  const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getClientRects()[0];if(!q)continue;const t=Math.round(q.top);if(cur!==null&&Math.abs(t-cur)>3){out.push(txt);txt='';}if(cur===null||Math.abs(t-cur)>3)cur=t;txt+=n.data[i];}}if(txt)out.push(txt);return out;}));
 const port=!/landscape/.test(dev);
 L.forEach(ls=>{ const s=ls.join('／');
  if(port) ok(ls.length===1, dev+' 1行 '+s);
  else ok(ls.length<=2 && ls.slice(0,-1).every(x=>/[・ 、をでに]$/.test(x)), dev+' 切れ目 '+s); });
 await c.close(); }
await b.close(); console.log(NG?'★NG '+NG+'件':'全項目○');})();
