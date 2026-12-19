/* ============================================================
   納まりナビ サービスワーカー
   ------------------------------------------------------------
   ★2026-07-28
     すべて「端末に保存してある分を即返す」＝通信を待たないので一瞬で開く。
     新しい版への切り替えは、この CACHE の番号を上げることで行う。
     番号が変わると、
       ①新しい保存一式を作り直し（通信から取り直す）
       ②古い保存分を全部捨て
       ③ページ側が自動で1回読み込み直す（各HTMLの controllerchange）
     ので、こちらの修正が確実に端末へ届く。
     ★ページを直したら、必ずこの番号を1つ上げること。
   ============================================================ */
const CACHE = 'nn-cache-v2229';

const ASSETS = [
  './kouzu/kouzu.html',
  './repair_takeoff.js',
  './compact_buttons.js',
  './nn_numpad.js',
  './nn_voice.js',
  './nn_yomi.js',
  './nn_whisper.js',
  './nn_trans.js',
  './nn_navtip.js',
  './nn_dragwin.js',
  './kou_hq.js',
  './nn_select.js',
  './nn_scrolllock.js',
  './nn_master.js',
  './nn_seikyu.js',
  './nn_photos.js',
  './nn_hokan.js',
  './nn_matill.js',
  './icons/mat_asphalt_compound.png','./icons/mat_seal.png','./icons/mat_roofing.png','./icons/mat_roofing_sand.png','./icons/mat_pvc_sheet.png','./icons/mat_primer.png','./icons/mat_hokyofu.png','./icons/mat_kanshou.png','./icons/mat_dannetsu_a.png','./icons/mat_dannetsu_b.png','./icons/mat_dannetsu_c.png','./icons/mat_dakki.png','./icons/mat_drain_tate.png','./icons/mat_drain_yoko.png','./icons/mat_secchaku.png','./icons/mat_anchor_up.png','./icons/mat_anchor_pl.png','./icons/mat_corner_patch.png','./icons/mat_drain_cap_tate.png','./icons/mat_drain_cap_yoko.png',
  './a1_model.js','./a1_model.css',
  './osamari3d.js',
  './step3d.js',
  './icons/dashboard_settings.png',
  './icons/export_excel.png','./icons/dtab_kakidashi.png',
  './icons/view_cards.png','./icons/view_table.png',
  './icons/kou_enbi.png','./icons/kou_ure.png','./icons/kou_frp.png','./icons/kou_ure_tsuki.png','./icons/kou_as.png',
  './visible_face.js',
  './record_view.js','./record_excel.js',
  './document_register.js',
  './icons/doc_mitsumori_s.png','./icons/doc_houkoku_s.png',
  './icons/doc_other_s.png','./icons/dtab_gaiyo.png','./icons/dtab_shashin.png','./icons/dtab_shiryo.png','./icons/dtab_ninku.png','./icons/dtab_tsuika.png','./icons/dtab_zumen.png','./icons/zm_yaku.png',   /* ★2026-11-18w 役物作成の絵（入口の看板・見出しのフレーム） */
  './icons/doc_mitsumori_c.png','./icons/doc_youryou_c.png','./icons/doc_daicho_c.png','./icons/doc_osamarizu_c.png','./icons/doc_kenkai_c.png','./icons/doc_other_c.png',   /* ★2026-11-18m 一覧カードの資料の欄用（幅128px） */
  './icons/doc_mitsumori_m.png','./icons/doc_youryou_m.png','./icons/doc_daicho_m.png','./icons/doc_osamarizu_m.png','./icons/doc_kenkai_m.png','./icons/doc_other_m.png','./icons/doc_osamarizu_s.png','./icons/doc_kenkai_s.png',
  './icons/doc_hikaku_s.png','./icons/doc_osamari_s.png','./icons/doc_zumen_s.png','./icons/doc_daicho_s.png','./icons/yoto_dim_kyoyu.svg','./icons/yoto_dim_kyoyu2.svg','./icons/yoto_dim_kyoyu3.svg','./icons/yoto_scene_chosa.webp','./icons/yoto_scene_uchiawase.webp','./icons/yoto_scene_maker.webp','./icons/yoto_zm_zu_1.svg','./icons/yoto_zm_zu_2.svg','./icons/yoto_zm_zu_3.svg','./icons/yoto_zm_zu_1.jpg','./icons/yoto_zm_zu_2.jpg','./icons/yoto_zm_zu_3.jpg','./icons/yoto_zm_sec_1.svg','./icons/yoto_zm_sec_2.svg','./icons/yoto_zm_sec_3.svg','./icons/yoto_zm_yaku_1.svg','./icons/yoto_zm_yaku_2.svg','./icons/yoto_zm_yaku_3.svg','./icons/yoto_daicho_1.png','./icons/yoto_daicho_2.png','./icons/yoto_daicho_3.png','./icons/yoto_daicho_4.png','./icons/yoto_kdash_1.png','./icons/yoto_kdash_2.png','./icons/yoto_kdash_3.png','./icons/yoto_kdash_2_phone.png','./icons/yoto_kdash_3_phone.png','./icons/yoto_kdash_4.png','./icons/yoto_klist_1.png','./icons/yoto_klist_2.png','./icons/yoto_klist_3.png','./icons/yoto_klist_4.png','./icons/yoto_hnew_1.png','./icons/yoto_hnew_2.png','./icons/yoto_hnew_3.png','./icons/yoto_hkeizoku_1.png','./icons/yoto_hkeizoku_2.png','./icons/yoto_hkeizoku_3.png','./icons/yoto_shiyou_1.png','./icons/yoto_shiyou_2.png','./icons/yoto_shiyou_3.png','./icons/yoto_zairyo_1.png','./icons/yoto_zairyo_2.png','./icons/yoto_zairyo_3.png','./icons/yoto_giji_1.jpg','./icons/yoto_giji_2.png','./icons/yoto_giji_3.png','./icons/yoto_giji_4.png','./icons/yoto_dim_1.jpg','./icons/yoto_dim_2.jpg','./icons/yoto_dim_onsei.jpg','./icons/yoto_dim_menseki.jpg','./icons/yoto_dim_hani.jpg','./icons/yoto_dim_3.png','./icons/yoto_dim_4.png','./icons/yoto_zumen_1.png','./icons/yoto_zumen_2.png','./icons/yoto_zumen_3.png','./icons/yoto_zumen_4.png','./icons/doc_sunpo_s.png','./icons/kou_as_s.png','./icons/kou_ure_s.png','./icons/kou_enbi_s.png','./icons/doc_youryou_s.png',
  './dashboard_widgets.js','./nn_auth_demo.js','./dashboard_layout.js','./table_layout.js','./icons/httl_frame.svg',
  './table_resize.js',
  './icons/btn_kiku.png',
  './phone_portrait.css',
  './icons/btn_sel_edge.png',
  './icons/btn_drain_hole.png', './icons/btn_addpt.png', './icons/btn_sel_point.png', './icons/btn_sel_face.png', './icons/btn_slope.png',
  './icons/btn_d3_zin.png', './icons/btn_d3_zout.png', './icons/btn_d3_rl.png', './icons/btn_d3_rr.png',
  './icons/btn_d3_tup.png', './icons/btn_d3_tdn.png',
  './icons/btn_d3_plan.png', './icons/btn_d3_iso.png',
  './hacchu_sites.js',
  './bukken_list.js',
  './nn_ask.js',
  './icons/lib_th_L1.png',
  './icons/lib_th_L2.png',
  './icons/lib_th_L3.png',
  './icons/lib_th_L4.png',
  './icons/lib_th_L5.png',
  './icons/lib_th_L6.png',
  './icons/lib_th_L7.png',
  './icons/lib_th_L8.png',

  './',
  './index.html',
  './kirokucho_demo.html',
  './genba_map_v36.html',
  './hacchu.html',
  './kokkosho.html',
  './camera.html',
  './library.html',
  './shisaku_haru.html', './shisaku_sekou.html', './shisaku_kaidan.jpg',   /* ★§1852 擬似施工の試作（メニューには出さない） */
  './kadai_mihon.html',   /* ★2026-11-16k 架台の見本（メニューには出さない） */
  './shiyo_toroku.html',
  './zairyo_toroku.html',
  './yougo.html',
  './zumen_sekisan.html',
  './edge_profile.js',
  './roof_drain_tools.js',
  './roof_surface.js',
  './roof_slope_controls.js',
  './common.css',
  './faces_sample.js',
  './manifest.json',
  /* ver.txt は毎回通信で確認するので、あえて保存しない */
  './images/bg_home.webp',
  './nn_catalog.js',
  './vendor/three.min.js','./vendor/exceljs.min.js','./vendor/pptxgen.bundle.js',
  './textures/concrete_color.jpg', './textures/concrete_normal.jpg',
  './textures/concrete_rough.jpg',
  './textures/roof_macro.jpg',
  './textures/roof_as_new_c.jpg',
  './textures/roof_as_new_n.jpg',
  './textures/roof_as_new_r.jpg',
  './textures/roof_as_aged_c.jpg',
  './textures/roof_as_aged_n.jpg',
  './textures/roof_as_aged_r.jpg',
  './textures/roof_vinyl_c.jpg',
  './textures/roof_vinyl_n.jpg',
  './textures/roof_vinyl_r.jpg',
  './textures/roof_coat_c.jpg',
  './textures/roof_coat_n.jpg',
  './textures/roof_coat_r.jpg',
  './textures/roof_osae_c.jpg',
  './textures/roof_osae_n.jpg',
  './textures/roof_osae_r.jpg',
  './vendor/GLTFLoader.js',
  './models/vent.glb',
  './icons/frame_c_tl.png', './icons/frame_c_tr.png', './icons/frame_c_bl.png', './icons/frame_c_br.png',
  './icons/def_fukure.png', './icons/def_kuchiaki.png', './icons/def_shokubutsu.png',
  './icons/hpic_hou.png', './icons/hpic_moto.png', './icons/hpic_bugakari.png',
  './icons/hpic_sekou.png', './icons/hpic_status.png', './icons/hpic_nyukin.png',
  './icons/hpic_yojitsu.png', './icons/hpic_taio.png', './icons/hpic_juchu.png',
  './icons/hpic_genba.png', './icons/hpic_kokuban.png',
  './icons/btn_satsuei.png', './icons/btn_sentaku.png', './icons/btn_folder.png', './icons/btn_hozon_ichiran.png', './icons/btn_ari.png', './icons/btn_nashi.png', './icons/ic_search.png', './icons/ic_edit.png', './icons/ic_trash.png',
  './icons/hpic_tsukibetsu.png',
  './icons/logo.png',
  './icons/title.png',
  './icons/nav_home.png',      './icons/nav_home_on.png',
  './icons/nav_kiroku.png',    './icons/nav_kiroku_on.png',
  './icons/nav_map.png',       './icons/nav_map_on.png',
  './icons/nav_hacchu.png',    './icons/nav_hacchu_on.png',
  './icons/nav_kokkou.png',    './icons/nav_kokkou_on.png',
  './icons/nav_camera.png',    './icons/nav_camera_on.png',
  './icons/nav_library.png',   './icons/nav_library_on.png',
  './icons/nav_zumen.png',     './icons/nav_zumen_on.png',
  './icons/zumen_art.png', './icons/torikime.png', './icons/zm_gmap.png', './icons/zm_kizon.png',
  './fonts/zenkaku-ttl.woff2','./fonts/zenkaku-mtitle.woff2',
  './icons/nav_shiyou.png',    './icons/nav_shiyou_on.png',
  './icons/nav_yougo.png',     './icons/nav_yougo_on.png',
  './icons/nav_settei.png',    './icons/nav_settei_on.png',
  /* 各ページの見出し画像とアイコン（2026-07-30 追加） */
  './icons/title_hacchu.png',  './icons/icon_hacchu.png',
  './icons/title_camera.png',  './icons/icon_camera.png',
  './icons/title_kokkou.png',  './icons/icon_kokkou.png',
  './icons/title_library.png', './icons/icon_library.png',
  './icons/title_shiyou.png',  './icons/icon_shiyou.png', './icons/pk_zairyo.png', './icons/kiroku_icon.png', './icons/dn_genba.png', './icons/dn_zentai.png', './icons/km_dashboard.png', './icons/dn_seikyu.png','./icons/dn_kokuban.png','./icons/dn_yojitsu.png','./icons/dn_taio.png','./icons/dn_juchu.png','./icons/dn_tsukibetsu.png','./icons/dn_sekou.png','./icons/dn_status.png','./icons/dn_bugakari.png','./icons/dn_nyukin.png','./icons/dn_hou.png','./icons/dn_moto.png', './icons/pk_shiyou.png', './icons/pk_hacchu_new.png', './icons/pk_hacchu_keizoku.png',
  './icons/title_map.png',     './icons/icon_map.png', './icons/icon_zumen.png',
  './icons/title_zumen.png',
  /* 左上の戻るボタン（2026-07-30 追加） */
  './icons/btn_bukken_new.png','./icons/btn_edit.png','./icons/btn_print.png','./icons/btn_mail.png','./icons/btn_pencil.png','./icons/btn_camera.png','./icons/btn_draft_close.png','./icons/btn_kyakusaki.png',
  './icons/btn_back.png',      './icons/btn_menu.png',
  './icons/btn_ang.png','./icons/btn_draw.png','./icons/btn_rect.png','./icons/btn_pan.png','./icons/btn_box.png','./icons/btn_circle.png','./icons/btn_arc.png','./icons/btn_tesuri.png','./icons/btn_setsubi.png','./icons/btn_toriai.png','./icons/btn_uimg.png',
  './icons/btn_clear.png','./icons/btn_del.png','./icons/btn_rdel.png','./icons/btn_sel_sheet.png','./icons/btn_sel_sheetall.png','./icons/btn_dims.png','./icons/btn_sel.png','./icons/btn_grid.png',
  './icons/btn_sheet.png','./icons/btn_help.png',
  './icons/kou_nenchaku.png','./icons/kou_netsu.png','./icons/kou_torch.png','./icons/kou_ure_fukitsuke.png','./icons/kou_ure_micchaku.png','./icons/kou_enbi_kikai.png','./icons/kou_enbi_setchaku.png',
  './icons/ago_on.png',
  './icons/kz_rc.png','./icons/kz_s.png','./icons/kz_src.png','./icons/kz_w.png',
  './icons/kz_salc.png','./icons/kz_sdeck.png',
  './icons/kizon_as_roshutsu.png','./icons/kizon_osae.png','./icons/kizon_ure.png',
  './icons/kizon_enbi_setchaku.png','./icons/kizon_enbi_kikai.png',
  './icons/kizon_fumei.png','./icons/kizon_gomu.png','./icons/kizon_shinsetsu.png','./icons/dk_conc.png','./icons/dk_wood.png',
  './icons/zm_3d.png','./icons/zm_sekisan.png','./icons/zm_wari.png','./icons/zm_dansho.png',
  './icons/ago_off.png',
  './icons/zm_heimen.png','./icons/zm_kanabakari.png',
  './icons/httl_frame.png','./fonts/notosansjp-black.woff2',
  './icons/btn_split.png','./icons/btn_2pane.png',
  './icons/btn_wari_h.png','./icons/btn_wari_v.png','./icons/btn_hole.png',
  './icons/btn_p_hikomi.png','./icons/btn_p_oshidashi.png','./icons/btn_p_kasagi.png',
  './icons/btn_p_dakki.png','./icons/btn_p_tatedrain.png','./icons/btn_p_yokodrain.png',
  './icons/btn_night.png','./icons/btn_day.png','./icons/btn_photo.png','./icons/btn_keisoku.png',
  './icons/btn_sample.png','./icons/btn_save.png','./icons/btn_open.png',
  './icons/btn_undo.png','./icons/btn_redo.png','./icons/btn_rotate.png','./icons/btn_retake.png','./icons/btn_mic.png','./icons/btn_pick.png','./icons/btn_line.png','./icons/btn_menu_grid.png',
  './icons/roofph_1.jpg','./icons/roofph_2.jpg','./icons/roofph_3.jpg',
  './icons/roofph_4.jpg','./icons/roofph_5.jpg','./icons/roofph_6.jpg',
];
const STATIC_PATHS=new Set(ASSETS.map(u=>new URL(u,self.location.href).pathname));

/* ページ本体（HTML）かどうかの判定 */
function isPage(req, url) {
  return req.mode === 'navigate'
      || (req.headers.get('accept') || '').includes('text/html')
      || /\.html$/.test(url.pathname)
      || url.pathname.endsWith('/');
}

/* 導入時：全部まとめて保存する（1つ失敗しても他は保存する） */
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* 導入のときは必ずサーバーに「変わった？」と聞く（古い保存分を持ち越さない）。
       ★§1850 前は cache:'reload'＝変わっていない物まで毎回全部取り直していた（版を上げるたびに約14MB）。
       cache:'no-cache'＝必ず聞くのは同じで、変わっていなければ中身は送られてこない（届く中身は同じまま、通信だけ減る） */
    const queue=[...new Set(ASSETS)];let next=0;
    await Promise.all(Array.from({length:6},async()=>{while(next<queue.length){const u=queue[next++];try{await c.add(new Request(u,{cache:'no-cache'}));}catch(_){}}}));
    await self.skipWaiting();
  })());
});

/* 有効化時：古い版の保存分を全部捨てて、すぐこのページを担当する */
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (url.origin !== self.location.origin) return;   /* 外部（Webフォント等）は素通し */
  if (url.pathname.endsWith('/ver.txt')) return;      /* 版の確認は必ず通信で（素通し） */
  if (url.pathname.includes('/lp/')) return;          /* 紹介ページ（LP）は保存せず素通し（直してもすぐ届くように・§1041） */

  /* --- ページ本体：保存分があれば通信を待たずに即返す（＝一瞬で開く） ---
     ★2026-07-28 再修正：一度「まず通信で取りに行く」方式にしたが、
       1ページ約300KBを毎回スマホの回線で取り直すことになり、
       開くのがかえって遅くなった。保存分を即返す方式に戻す。
       新しい版への切り替えは、下の「版が変わったら自動で入れ替える」
       仕組み（CACHE番号の更新＋ページ側の自動再読み込み）で行う。 */
  if (isPage(req, url)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req, { ignoreSearch: true });
      /* ★保存分があれば、裏で取り直すこともしない（2026-07-28）。
         1ページ約300KBを毎回こっそり通信で落としており、
         その通信と処理が、画面を組み立てる作業と取り合って遅くしていた。
         新しい版への入れ替えは ver.txt の確認だけで行う（数バイト）。 */
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.status === 200) c.put(req, res.clone()).catch(() => {});
        return res;
      } catch (_) {
        return (await c.match('./index.html')) || new Response('', { status: 504 });
      }
    })());
    return;
  }

  /* --- 画像・CSS・音など：保存分を即返す＋裏で最新版を取り直す（速い） --- */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(req, { ignoreSearch: true });
    // Release-managed static assets were already refreshed during installation.
    if(hit&&STATIC_PATHS.has(url.pathname))return hit;
    const net = fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic') c.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || new Response('', { status: 504 });
  })());
});

/* ページ側から「今すぐ全部保存して」と頼まれたときの処理 */
self.addEventListener('message', e => {
  if (e.data === 'nn-precache') {
    e.waitUntil((async () => {
      const c = await caches.open(CACHE);
      await Promise.all(ASSETS.map(u => c.add(u).catch(() => {})));
    })());
  }
});
