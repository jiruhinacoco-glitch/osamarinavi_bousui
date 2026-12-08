/* 保存キーが「設定→データの書き出し／読み込み」の一覧（index.html の LIST）に
   もれなく入っているか（§46）。もれると引っ越し・機種変更でそのデータだけ消える。
   ★ブラウザは使わない静的な検査。使い方: node _check/keylist.js */
const fs=require('fs'), path=require('path');
const ROOT=path.join(__dirname,'..');
const PAGES=fs.readdirSync(ROOT).filter(f=>/\.html$/.test(f) && !/^_/.test(f));
const JSF =fs.readdirSync(ROOT).filter(f=>/\.js$/.test(f) && !/^_/.test(f));
/* キーではないもの（保存の中身の目印・ファイル名・書きかけの前置き） */
const SKIP=new Set(['nn_backup','osamari_','osamarinavi_data_','osamarizu']);
/* ★2026-11-17 osamarizu ＝ 提出書類の種類「納まり図」の名前（記録帳 nnDocNew の T）。保存キーではない */
/* わざと入れていないもの（そのデータ自身ではなく「いつ書き出したか」の控えなど）
   ・nn_zumen_skipmenu ＝ sessionStorage の1回きりの印（§243。reloadをまたぐためだけ） */
/* ★nn_ask_tts_v1 ＝ 高品質音声のAPIキー（利用者の秘密）。書き出しのファイルに入れない（人に渡すことがあるため） */
/* nn_vm_view／nn_vm_toast ＝ 表示モード切替（reload）をまたぐだけの sessionStorage の印（§443） */
/* ★nn_auth_demo_v1 ＝ 登録デモのアカウント（パスワードの変換値を含む）。書き出しのファイルに入れない／nn_auth_sess ＝ ログイン中の sessionStorage の印 */
/* ★2026-10-08 nn_map_plan_transfer_v1 ＝ 現場マップ→図面へ渡す一時メモ（sessionStorage）／nn_photos_v1 ＝ 写真の IndexedDB の名前（中身は nnPhotos.exportAll で書き出し済み）。
   ★2026-11-30m（§1612）nn_submission_files_v1（提出書類のファイル・IndexedDB）は本人「おすすめでOK」で書き出しに入れた（index.html の nnSubExport／nnSubImport）*/
/* ★2026-10-28 nn_trans_v2 ＝ 画面を移るとき「通信中」の％を次のページへ渡すだけの sessionStorage の印（§848・nn_trans.js）。書き出さない */
/* ★2026-10-29（自動の不具合直し）nn_bootframe_（camera.html ほか・開いた直後に上下の帯の形を先に描くための位置のメモ）／
   nn_dashnav_sel（記録帳ダッシュボードの目次で選んでいた項目）＝どちらも sessionStorage の画面の印。書き出さない */
/* ★2026-11-13zr nn_from_kiroku ＝ 現場記録帳 → 発注／写真台帳へ「この現場で始める」を渡す一時メモ（sessionStorage・読んだら消す）。書き出さない */
/* ★2026-11-29（§1585）nn_kr_at ＝ 記録帳で見ている場所を、読み込み直しのときだけ戻すための sessionStorage の印／
   nn_mk_hide ＝ 図面・積算の3Dで「工程ごとに見る」の帯を閉じた印（sessionStorage・そのタブだけ）。どちらも書き出さない */
/* ★2026-12-09 nn_kr_ent ＝ 記録帳の入口（一覧／ダッシュボード／メニュー）を読み込み直しのときだけ戻す sessionStorage の印（kirokucho_demo.html）。書き出さない */
const OK_OUT=new Set(['nn_kr_ent','nn_kr_at','nn_mk_hide','nn_from_kiroku','nn_bootframe_','nn_dashnav_sel','nn_trans_v2','nn_map_plan_transfer_v1','nn_photos_v1','nn_bk_last','nn_auth_demo_v1','nn_auth_sess','nn_bk_snooze','nn_zumen_skipmenu','nn_zumen_doc','nn_ask_tts_v1','nn_vm_view','nn_vm_toast']);

const found=new Map();
[...PAGES,...JSF].forEach(f=>{
  const s=fs.readFileSync(path.join(ROOT,f),'utf8');
  (s.match(/'(nn_|osamari)[A-Za-z0-9_]+'/g)||[]).forEach(m=>{
    const k=m.slice(1,-1);
    if(SKIP.has(k))return;
    if(!found.has(k))found.set(k,f);
  });
});
const idx=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const m=idx.match(/const LIST\s*=\s*\[([\s\S]*?)\n\s*\];/);
if(!m){ console.log('★NG index.html の LIST が見つからない'); process.exit(1); }
const listed=new Set((m[1].match(/'[A-Za-z0-9_]+'/g)||[]).map(x=>x.slice(1,-1)));

let ng=0;
[...found.keys()].sort().forEach(k=>{
  if(listed.has(k)||OK_OUT.has(k))return;
  console.log('★NG 書き出しの一覧に無い保存キー: '+k+'  （'+found.get(k)+'）');
  ng++;
});
console.log('     見つけた保存キー '+found.size+'／一覧に '+listed.size+'件');
console.log(ng?('\n★NG '+ng+'件'):'\n全部○');
process.exit(ng?1:0);
