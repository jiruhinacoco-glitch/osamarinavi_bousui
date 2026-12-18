/* ★§2063 元請別「表」の列のあいだに黒い縦線（本人の画面写し 2026-12-18）
   ・見出しと中身のどの行も、2列目から先のマスの左に 黒1px の線がある（1列目には付けない＝外枠と重ねない）
   ・「年ごと」の表には付けない（指示は「表」だけ）
   使い方：node _check/motoline.js [ページ] */
const {chromium}=require('/opt/node22/lib/node_modules/playwright');
const FILE=process.argv[2]||'kirokucho_demo.html';
let ng=0; const ok=(c,m)=>{ console.log((c?'○ ':'★NG ')+m); if(!c) ng++; };
(async()=>{ const b=await chromium.launch();
 for(const [nm,vw,sc] of [['PC',{width:1366,height:900},{width:1366,height:900}],['スマホ',{width:393,height:852},{width:393,height:852}]]){
  const ctx=await b.newContext({viewport:vw,screen:sc}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8899/'+FILE,{waitUntil:'load'}); await p.waitForTimeout(1500);
  await p.evaluate(()=>{ showView('dash'); nnMotoViewSet('tbl'); }); await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{ const t=document.querySelector('#dashboard .moto-tbl'); let bad=[],first=[],n=0;
    [...t.rows].forEach((tr,i)=>[...tr.cells].forEach((c,j)=>{ const s=getComputedStyle(c); const blk=s.borderLeftStyle==='solid'&&s.borderLeftWidth==='1px'&&s.borderLeftColor==='rgb(0, 0, 0)';
      if(j===0){ if(blk) first.push(i); } else { n++; if(!blk) bad.push(i+':'+j); } }));
    return {bad,first,n}; });
  ok(r.n>0&&!r.bad.length,`${nm}：2列目から先の全マス（${r.n}）の左に黒1pxの線`+(r.bad.length?'：無い '+r.bad.slice(0,5).join(','):''));
  ok(!r.first.length,`${nm}：1列目（外枠のとなり）には付けない`);
  /* ★§2065 ほかの表も（請求記録・要対応・施工中の現場・歩掛実績・入金予定の一覧・工法別受注）。ステータス分布と入金予定のカレンダーには付けない */
  const T={'請求記録':['請求記録','#nnSkPanel table'],'要対応':['要対応','#dashboard .taio-tbl'],'施工中の現場':['施工中','#dashboard .sekou-tbl'],'歩掛実績':['歩掛','#dashboard .bukake-tbl'],
    '入金予定':['入金予定','#dashboard .nyukin-tbl'],'工法別受注':['工法別','#dashboard .hou-tbl:not(.moto-tbl)'],'ステータス分布（付けない）':['ステータス','#dashboard .st-tbl'],'カレンダー（付けない）':['入金予定','#dashboard table.cal']};
  const o={};
  for(const [k,[nav,q]] of Object.entries(T)){
    await p.evaluate(nav=>{ const b=[...document.querySelectorAll('#dashboard .nn-dnav button')].find(x=>x.innerText.replace(/\s/g,'').includes(nav)); if(b) b.click(); },nav); await p.waitForTimeout(450);
    o[k]=await p.evaluate(([k,q])=>{ const t=document.querySelector(q); if(!t) return '表が無い';
      const blk=c=>{ const s=getComputedStyle(c); return s.borderLeftStyle==='solid'&&s.borderLeftWidth==='1px'&&s.borderLeftColor==='rgb(0, 0, 0)'; };
      let n=0,bad=0,f=0;
      /* スマホは列を隠す表がある → 見えているマスだけを、見えている順で数える */
      [...t.rows].forEach(tr=>[...tr.cells].filter(c=>c.getBoundingClientRect().width>0).forEach((c,j)=>{ if(j===0){ if(blk(c)) f++; } else { n++; if(!blk(c)) bad++; } }));
      /* スマホのカード表示（行が縦に積まれた札の形）は表ではないので付けない（要対応・施工中の現場） */
      const card=t.rows[1]&&getComputedStyle(t.rows[1]).display!=='table-row';
      if(card){ const any=[...t.querySelectorAll('td')].some(c=>c.getBoundingClientRect().width>0&&blk(c)); return any?'札の形なのに黒い線がある':'○'; }
      if(/付けない/.test(k)) return (n&&bad===n)?'○':`見えるマス${n}・線あり${n-bad}`;
      return (n&&!bad&&!f)?'○':`線なし${bad}/${n}・1列目${f}`; },[k,q]);
  }
  Object.entries(o).forEach(([k,v])=>ok(v==='○',`${nm}：${k} の表`+(v==='○'?'':'：'+v)));
  await p.evaluate(()=>nnMotoViewSet('yr')); await p.waitForTimeout(400);
  const y=await p.evaluate(()=>{ const t=document.querySelector('#dashboard .myr-tbl'); const c=t&&t.rows[1]&&t.rows[1].cells[1]; return c?getComputedStyle(c).borderLeftColor:''; });
  ok(y&&y!=='rgb(0, 0, 0)',`${nm}：「年ごと」の表には付けない（${y}）`);
  await p.evaluate(()=>{ try{ localStorage.removeItem('nn_moto_view_v1'); }catch(_){ } });
  ok(!errs.length,`${nm}：JSエラーなし`); await ctx.close(); }
 console.log(ng?'★NG 合計 '+ng:'○ すべて合格'); await b.close(); process.exit(ng?1:0); })();
