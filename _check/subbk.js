/* 提出書類・保管資料のファイル（IndexedDB nn_submission_files_v1）が「設定→書き出し／読み込み」で引っ越せるか（§1612・2026-11-30）
   ① 記録帳の1件目の物件にファイル2つ（文字のファイル・絵）を入れる
   ② ホームで書き出す → ファイルの中に2件ある
   ③ 保管庫を空にしてから読み込む → 2件とも、名前・種類・中身（1バイトずつ）が同じに戻る
   ④ 記録帳を開くと、その物件の書類にファイル名が出る
   使い方: node _check/subbk.js [ホームのファイル名]   （先に python3 -m http.server 8899） */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const IDX=process.argv[2]||'index.html';
let ng=0; const ok=(c,m,d)=>{ console.log((c?'○ ':'★NG ')+m+(d!==undefined?'  '+JSON.stringify(d):'')); if(!c)ng++; };
(async()=>{ const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({viewport:{width:1366,height:800},serviceWorkers:'block'}); const p=await ctx.newPage(); const errs=[];
 p.on('pageerror',e=>errs.push(e.message.slice(0,90))); p.on('dialog',d=>d.accept());
 /* ① 記録帳で入れる（本物の入口 nnStoreSubmissionFiles） */
 await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(2500);
 const code=await p.evaluate(async()=>{ await new Promise(res=>{ const q=indexedDB.open('nn_submission_files_v1',1); q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'}); q.onsuccess=()=>{ const t=q.result.transaction('files','readwrite'); t.objectStore('files').clear(); t.oncomplete=()=>{ q.result.close(); res(); }; }; q.onerror=()=>res(); }); return props[0].code; });
 await p.reload(); await p.waitForTimeout(2500);
 await p.evaluate(async()=>{ const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg=='),c=>c.charCodeAt(0));
   const f1=new File(['見積の本文 abc 123'],'見積_テスト.txt',{type:'text/plain'}), f2=new File([png],'写真_テスト.png',{type:'image/png'});
   await nnStoreSubmissionFiles(props[0].id,[f1,f2]); });
 await p.waitForTimeout(800);
 const before=await p.evaluate(()=>new Promise(res=>{ const q=indexedDB.open('nn_submission_files_v1'); q.onsuccess=()=>{ const g=q.result.transaction('files').objectStore('files').getAll();
   g.onsuccess=async()=>{ const L=[]; for(const r of g.result){ const bb=new Uint8Array(await r.blob.arrayBuffer()); L.push({id:r.id,name:r.name,code:r.code,type:r.blob.type,fname:r.blob.name||'',bytes:Array.from(bb).join(',')}); } q.result.close(); res(L); }; }; }));
 ok(before.length===2,'① 記録帳でファイルを2つ保管できた',before.map(x=>x.name));
 /* ② ホームで書き出す */
 await p.goto('http://localhost:8899/'+IDX); await p.waitForTimeout(2000);
 const out=await p.evaluate(()=>window.nnDataMakeAll());
 const sub=out&&out.data&&out.data.nn_submission_files_v1; let arr=null; try{ arr=JSON.parse(sub); }catch(_){}
 ok(Array.isArray(arr)&&arr.length===2,'② 書き出しのファイルに提出書類のファイルが2件入る',arr?arr.length:String(sub).slice(0,40));
 /* ③ 空にしてから読み込む */
 await p.evaluate(()=>new Promise(res=>{ const q=indexedDB.open('nn_submission_files_v1'); q.onsuccess=()=>{ const t=q.result.transaction('files','readwrite'); t.objectStore('files').clear(); t.oncomplete=()=>{ q.result.close(); res(); }; }; }));
 await p.evaluate(async o=>{ window.nnDataApply(o); await window.nnDataApplyWait; },out);
 const after=await p.evaluate(()=>new Promise(res=>{ const q=indexedDB.open('nn_submission_files_v1'); q.onsuccess=()=>{ const g=q.result.transaction('files').objectStore('files').getAll();
   g.onsuccess=async()=>{ const L=[]; for(const r of g.result){ const bb=r.blob?new Uint8Array(await r.blob.arrayBuffer()):[]; L.push({id:r.id,name:r.name,code:r.code,type:r.blob&&r.blob.type,fname:(r.blob&&r.blob.name)||'',bytes:Array.from(bb).join(',')}); } q.result.close(); res(L); }; }; }));
 const key=x=>x.id; const A=new Map(before.map(x=>[key(x),x])), B=new Map(after.map(x=>[key(x),x]));
 ok(after.length===2,'③ 読み込むと2件に戻る',after.length);
 ok([...A].every(([k,x])=>B.has(k)&&B.get(k).name===x.name&&B.get(k).code===x.code&&B.get(k).type===x.type&&B.get(k).fname===x.fname),'③ 名前・物件・種類・ファイル名が同じ');
 ok([...A].every(([k,x])=>B.has(k)&&B.get(k).bytes===x.bytes&&x.bytes.length>0),'③ 中身が1バイトずつ同じ');
 /* ④ 記録帳に出る */
 await p.goto('http://localhost:8899/kirokucho_demo.html'); await p.waitForTimeout(3000);
 const names=await p.evaluate(c=>{ const q=props.find(x=>x.code===c); return (q&&q.files||[]).map(f=>f.name); },code);
 ok(names.includes('見積_テスト.txt')&&names.includes('写真_テスト.png'),'④ 記録帳を開くと物件の書類に2つとも出る',names.slice(-3));
 ok(errs.length===0,'JSエラーなし',errs.slice(0,2));
 await p.evaluate(()=>new Promise(res=>{ const q=indexedDB.open('nn_submission_files_v1',1); q.onupgradeneeded=()=>q.result.createObjectStore('files',{keyPath:'id'}); q.onsuccess=()=>{ const t=q.result.transaction('files','readwrite'); t.objectStore('files').clear(); t.oncomplete=()=>{ q.result.close(); res(); }; }; q.onerror=()=>res(); })).catch(()=>{});
 console.log(ng?'★NG '+ng+'件':'全部○'); await b.close(); process.exit(ng?1:0); })().catch(e=>{ console.log('★NG 実行エラー '+e.message.slice(0,200)); process.exit(1); });
