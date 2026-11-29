/* 不具合・現場条件タグの動作確認（★2026-11-30 今の決まりで書き直し・§1600）
   今の決まり：§1103（11-11v 本人「不具合の症状削除して。対応宿題と結果タグは残して」）で症状の組（膨れ〜植物繁茂）は出さない／
   §（カードの .defrow は隠す・本人「現場カードには表示しなくてよい」）。定義と保存データは消していない。
   1) 「不具合▼」で絞り込める（メニューに症状の組は出ない・件数・絞り込み中タグ・リセットで全件）
   2) 詳細のタグ行＋「✎ タグを編集」→ 1つ付ける → 保存される → 詳細に1つ増える
   3) 再読み込みしても残る
   使い方: node _check/kdef.js [ファイル名]  （スマホよこ 852×393） */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const F = process.argv[2] || 'kirokucho_demo.html';
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  const R = [];
  const ok = (n, c, ex) => R.push((c ? '○' : '★NG') + ' ' + n + (ex !== undefined ? '  ' + ex : ''));
  await p.goto('http://localhost:8899/' + F, { waitUntil: 'load' });
  await p.evaluate(() => localStorage.removeItem('nn_kirokucho_def_v1'));
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => showView('list'));
  await p.waitForFunction(() => document.querySelectorAll('#list .pcard').length >= 90, null, { timeout: 15000 }).catch(() => {});
  const total = await p.evaluate(() => props.length);

  // 1) 絞り込み
  await p.dispatchEvent('#chips .dfil[data-k="defect"] button', 'pointerdown'); await p.waitForTimeout(400);
  const menu = await p.evaluate(() => { const m = document.getElementById('nnPortal'); if (!m || !/dfmenu/.test(m.className)) return null;
    return { rows: [...m.querySelectorAll('label.dfrow .vn')].map(x => x.textContent), gh: m.querySelectorAll('.dfgh').length }; });
  ok('「不具合▼」でメニューが開く（1行以上）', menu && menu.rows.length >= 1, menu && menu.rows.length + '行');
  ok('メニューに症状の組（膨れ・漏水・口空き…）は出ない（§1103）', menu && !menu.rows.some(t => /^(膨れ|漏水|口空き|破断|ひび割れ)$/.test(t)), menu && menu.rows.slice(0, 6).join('・'));
  const pick = await p.evaluate(() => { const row = document.querySelector('#nnPortal label.dfrow'); const nm = row.querySelector('.vn').textContent;
    row.querySelector('input').click(); return { nm, n: +(row.querySelector('.vc').textContent.match(/\d+/) || [0])[0] }; });
  await p.waitForTimeout(600);
  const st1 = await p.evaluate(() => ({ lc: (document.getElementById('nnLC') || {}).innerText || '', tag: (document.querySelector('#list .listhead') || {}).innerText || '',
    n: document.querySelectorAll('#list .pcard').length, first: (document.querySelector('#list .pcard') || {}).dataset ? +document.querySelector('#list .pcard').dataset.pid : 0 }));
  ok(pick.nm + 'で絞り込み＝' + pick.n + '件', pick.n > 0 && st1.n === pick.n && st1.lc.replace(/\s/g, '').includes('表示' + pick.n + '件'), st1.lc.replace(/\s/g, '') + ' cards=' + st1.n);
  ok('絞り込み中タグに「' + pick.nm + '」', st1.tag.includes(pick.nm), st1.tag.replace(/\n/g, ' ').slice(0, 60));
  await p.evaluate(() => lfResetAll()); await p.waitForTimeout(400);
  await p.waitForFunction(t => document.querySelectorAll('#list .pcard').length >= Math.min(t, 90), total, { timeout: 15000 }).catch(() => {});
  const n2 = await p.evaluate(() => document.querySelectorAll('#list .pcard').length);
  ok('リセットで全件に戻る', n2 >= Math.min(total, 90), n2 + '件 / ' + total);

  // 2) 詳細＋編集（絞り込みで出た1件目の物件＝見えるタグが1つ以上ある）
  const pid = st1.first;
  const code = await p.evaluate(id => props.find(x => x.id === id).code, pid);
  await p.evaluate(id => { selectedId = id; showView('list'); openDetailFull(); }, pid); await p.waitForTimeout(600);
  const det = await p.evaluate(() => { const d = [...document.querySelectorAll('#detail .defrow')].find(e => e.offsetParent) || document.querySelector('#detail .defrow');
    return d ? { chips: d.querySelectorAll('.defchip').length, btn: !!d.querySelector('.defedit') } : null; });
  ok('詳細にタグ行（1つ以上）＋編集ボタン', det && det.chips >= 1 && det.btn, JSON.stringify(det));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#detail .defedit')].find(e => e.offsetParent) || document.querySelector('#detail .defedit'); b.click(); });
  await p.waitForTimeout(300);
  const modal = await p.evaluate(() => { const m = document.getElementById('nnDefModal'); if (!m || !m.classList.contains('open')) return null;
    return { all: m.querySelectorAll('.defchip').length, on: m.querySelectorAll('.defchip.on').length }; });
  ok('編集画面：選んでいる数＝詳細のタグの数', modal && modal.all > modal.on && modal.on === (det && det.chips), JSON.stringify(modal));
  const add = await p.evaluate(() => { const c = [...document.querySelectorAll('#nnDefModal .defchip')].find(x => !x.classList.contains('on')); c.click(); return c.textContent.trim(); });
  await p.waitForTimeout(200);
  const saved = await p.evaluate(c => (JSON.parse(localStorage.getItem('nn_kirokucho_def_v1') || '{}'))[c] || [], code);
  ok('「' + add + '」を付けると保存される（' + code + '）', saved.length >= (det ? det.chips : 0) + 1, JSON.stringify(saved));
  await p.evaluate(() => nnDefClose()); await p.waitForTimeout(500);
  const det2 = await p.evaluate(() => { const d = [...document.querySelectorAll('#detail .defrow')].find(e => e.offsetParent) || document.querySelector('#detail .defrow'); return d ? d.querySelectorAll('.defchip').length : -1; });
  ok('閉じると詳細のタグが1つ増える', det && det2 === det.chips + 1, det2 + '個');

  // 3) 再読み込みで残る
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(id => { selectedId = id; showView('list'); openDetailFull(); }, pid); await p.waitForTimeout(600);
  const det3 = await p.evaluate(() => { const d = [...document.querySelectorAll('#detail .defrow')].find(e => e.offsetParent) || document.querySelector('#detail .defrow'); return d ? d.querySelectorAll('.defchip').length : -1; });
  ok('再読み込み後も詳細のタグは増えたまま', det && det3 === det.chips + 1, det3 + '個');
  ok('JSエラーなし', errs.length === 0, errs.slice(0, 2).join(' / '));
  console.log(R.join('\n'));
  await browser.close(); process.exit(R.some(x => x.startsWith('★NG')) ? 1 : 0);
})().catch(e => { console.error('FATAL', e); console.log('★NG 実行エラー'); process.exit(1); });
