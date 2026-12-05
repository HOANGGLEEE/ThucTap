// VBDLIS Tự Động – BỘ MÁY XÃ BẮC LŨNG CHẠY TRONG TRANG (không giao diện): hồ sơ Bắc Lũng kiểu cũ và hồ sơ tồn đọng. Tách từ panel.js của tiện
// ích “VBDLIS Điền Nhanh” 1.22.8; từ 1.22.16 GHÉP TAY theo tiện ích, nay NGANG 1.22.24 (Trả hồ sơ ở bước 5, làm tác vụ xong mới tích “Đã xử lý”).
// Sửa thẳng tệp này; chỗ khác tiện ích ghi “// [app]”. Kiểm sau khi sửa: node tao-bo-may/kiem.js bo-may-bl.js (trùng khai báo, tên chưa khai báo).
// tao-bo-may/tao-bo-may.js chỉ dùng được với panel.js 1.22.8 (bản khác thì tự dừng) – giữ để tra nguồn. Không có bảng điền, không có tab Trường,
// không dùng chrome.* ngoài chrome.runtime.sendMessage.
//
// ============================== NẠP (thứ tự) – KHUNG TRÊN CÙNG, thế giới riêng 'vbdlis-tu-dong' ==============================
//  1. shim của app (window.chrome.runtime.sendMessage → kênh CDP __vtKenh) + trang/filler.js   (BoDien: trang.thuVien – mọi khung)
//  2. trang/bl-buoc1.js, trang/bl-buoc2.js, trang/bl-buoc4.js                              (window.__vbdlisBL.buoc1 / buoc2 / buoc4)
//  3. trang/bo-may-bl.js (tệp này)                                                         (window.__vtBL)
//  Trang tải lại / chuyển trang → thế giới riêng mất → app nạp lại 1–3, gọi batDau(...) rồi tick(). Nạp lại tệp này trong cùng thế giới:
//  không làm gì (đã có __vtBL cùng phiên bản). Khung con chỉ cần 1 (lệnh vbdlis-fill / act / scan chạy ở mọi khung như background.js cũ).
//
// ============================== GỌI ==============================
//  window.__vtDk = { dung, tamDung }      app đặt trước mỗi lần gọi. dung = ■ Dừng (lần chạy đang dở dừng ở chỗ kiểm tra kế tiếp – như tiện ích);
//                                         tamDung = không bắt đầu lần chạy mới, lần chạy đang dở chờ trước thao tác kế tiếp (send / sleep).
//  await __vtBL.batDau({ cauHinh, data, dau, file })  gọi trước MỖI tick được: lần đầu ở một trang thì nạp trạng thái (đọc vt-luu-doc), các lần
//                                         sau chỉ gộp phần app đổi (không xóa trạng thái trong trang). Trả { ok, ver, soTb, soFile, tuDong }.
//                                         Lần đầu ở trang hỏi thử vt-luu-doc: kênh nối chưa có (app chưa Runtime.addBinding __vtKenh) →
//                                         { ok:false, why } và bộ máy chưa chạy (không lưu được dấu thì không bấm nút không làm lại được).
//                                         Gộp: TB / dấu app gửi y như bản trong trang, như bản bộ máy đã gửi (vt-dau / vt-du-lieu chưa kịp lưu),
//                                         hoặc như bản app gửi lần trước → giữ bản trong trang; khác hẳn → bản của app (bạn sửa ở app) thắng.
//  await __vtBL.tick() → { sig, tb, kq, thongDiep, tatTuDong?, loiGhi? }   (loiGhi: app trả lỗi khi lưu vt-dau / vt-du-lieu / vt-luu-ghi)
//        kq: 'lam' (đã chạy một lần cho chữ ký sig) | 'nghi' (màn hình này không có việc / đang chờ chữ ký lặp lại / tạm dừng)
//            | 'cho-file' (TB thiếu file – dấu blWait, 🤖 làm TB khác) | 'cho-ban' (hộp hỏi chưa dạy / trang đăng nhập – đã gửi vt-cho-ban)
//            | 'loi' (lần chạy lỗi – thongDiep; TB có thể đã ⏸ / tạm giữ; tatTuDong: true = bộ ngắt 5 TB liên tiếp đã TẮT 🤖)
//        Gọi lại sau ~1 giây khi 'nghi' / 'cho-ban', ngay khi 'lam' / 'loi' / 'cho-file'. Bộ máy tự chuyển trang (location.assign / reload):
//        lời hứa có thể mất – app nạp lại rồi tick tiếp. Lỗi bất ngờ trả { kq: 'loi' }, không ném ra.
//  __vtBL.trangThai() → { ver, nap, tuDong, dangChay, sig, tbDangLam, ghiChu, loiGhi, tbs: [{ tb, so, trangThai, buoc, giu, dau }],
//                         lanChay: { sig, tb, at, endAt, failMsg }, nhatKy: [40 dòng cuối của lần chạy] }   (đồng bộ, gọi bất cứ lúc nào)
//  __vtBL.batTuDong()  như bấm bật 🤖 ở tiện ích: bỏ mọi tạm giữ / lỗi chữ ký / đếm tự làm tiếp, bật lại 🤖 (sau tatTuDong, hoặc khi bạn
//                      bấm chạy lại luồng). Không bỏ ⏸ Tạm hoãn (dấu hoan của TB) – bỏ ⏸ là sửa dau rồi batDau.
//
// ============================== CẦU NỐI (chrome.runtime.sendMessage = window.__vtGui(type, payload)) ==============================
//  Lệnh cũ của background.js – app trả lời như background.js: vbdlis-fill {section, values, speed} · vbdlis-act {action, …, speed} ·
//    vbdlis-scan {speed} → { ok, frames: [kết quả từng khung] }; vbdlis-select2 {label} → { ok, frames: [kết quả vbdlisFireSelect2] }.
//    Tệp này TỰ trả lời (không gửi): vbdlis-arm-file (app đưa file bằng vt-tai-len), vbdlis-notify / -clear / badge / beep (→ vt-cho-ban),
//    vbdlis-whoami / claim / shown / boot / config (tài khoản lấy ở cauHinh), vbdlis-bl-inject (app tự nạp bl-buoc*.js).
//  Lệnh mới (app trả lời { ok, … }; lỗi { ok:false, why }):
//    vt-dau      { tb, dau }            dấu (marks) của MỘT TB vừa đổi – cả object (null = xóa hết dấu). App lưu, lần batDau sau gửi lại.
//    vt-du-lieu  { tb, sua, moi? }      ô dữ liệu của MỘT TB vừa đổi: sua = { ô: giá trị mới } (vd. soBienNhan). moi: true = TB MỚI do bộ máy
//                                       tách (nhận hồ sơ bước 4: chủ có nhiều hồ sơ) – sua là cả TB; app thêm TB đó vào dữ liệu.
//    vt-tai-len  { chon, fileId, ten, tb } app: bật chặn hộp chọn file, bấm (cú bấm thật) phần tử document.querySelector(chon) của khung trên
//                                       cùng (nút “Tải lên” của dòng – đánh dấu data-vt-up), chờ hộp chọn file, đặt file fileId từ đĩa → { ok, why }.
//                                       ok = đã đặt file vào ô chọn file của trang (trang tự tải lên; bộ máy chờ dòng hiện tập tin như cũ).
//    vt-cho-ban  { tb, thongDiep, loai } cần người dùng (hộp hỏi chưa dạy, xác thực “không phải người máy”, hết phiên đăng nhập, Tải lên không
//                                       được…) – app báo người dùng; app KHÔNG giải captcha, KHÔNG gõ mật khẩu. Bộ máy vẫn chờ / xem trang như cũ.
//    vt-het-cho  { tb }                 lần chờ người dùng đã xong.
//    vt-nhat-ky  { muc, tb, noiDung }   muc: 'buoc' (bước ⏳/✓/•) | 'tin' | 'canh' (⏸ / ⚠) | 'loi' (✗). Gửi không chờ trả lời.
//    vt-luu-doc  { khoa } → { ok, giaTri }   vt-luu-ghi { khoa, giaTri }   bộ nhớ bền cho khóa của bộ máy (thay chrome.storage.local):
//                                       'tbRecv@bl' (con trỏ tiếp nhận), 'tbBlSkip' (hồ sơ bước 4 🤖 không nhận – cần người xem),
//                                       'vtFileBo' ({ fileId: lúc bỏ } – file bộ máy đã bỏ khỏi hàng chờ: đã đính xong / trang báo chưa ký số).
//                                       Khóa của MỘT luồng (tab) – app lưu theo luồng. Khóa khác (tbCur, tbOpts, scanQ…) chỉ trong trang.
//
// ============================== DỮ LIỆU (đúng mô hình của tiện ích) ==============================
//  cauHinh: { blCV, blLD, tocDo }  tài khoản chuyên viên / lãnh đạo (bỏ khoảng trắng); tocDo: 'nhanh' | 'vua' | 'cham' | 'ratcham' hoặc số (×).
//  data: [x]  x = { tb, soBienNhan, nguoiNop: { hoTen, soGiayTo, diaChi }, chu: [{ hoTen, namSinh, gioiTinh: 'Nam'|'Nữ', loaiGiayTo, soGiayTo
//         (CCCD 12 số), noiCap, diaChi }], thua: [{ soTo, soThua, dienTich, dienTichPL: '', mdsd: 'LUC', nguonGoc, thoiHan, diaChi }],
//         ghiChu ('Bắc Lũng – Số TB từng thửa: a, b, c'), diaChiTaiSan, giayTo: [], phuongXa, quyTrinh, buoc4?: 1 }
//         Bước 1 cần nguoiNop.hoTen + tờ/thửa; bước 2 cần chu[0] (họ tên, CCCD 12 số, giới tính, năm sinh), thôn (từ diaChi), thửa đủ ô.
//  dau: { [tb]: marks }  marks của tiện ích: số (giờ ms) tn, cv, ld, trk, tra, xong, sbn(chuỗi số), tnClick, htClick, bl4don/pl/gt/lk/iso,
//         bl2*…, kèm xxBy ('auto'|'suy'|'csv'|'tay'…); object: hoan {at, lyDo, loi}, fwd {k, at}, blWait {why, at}, bl4P {k, at, n},
//         bl2th {'tờ_thửa': {at, n}}. TB “◐ Bước 4 – hồ sơ đã có trên VBDLIS” (x.buoc4, chưa có dấu) → batDau ghi như tiện ích nạp CSV:
//         markStage(ld,'csv') = { tn, tnBy:'csv', ld, ldBy:'csv', cv, cvBy:'suy' } (dấu chỉ có ld mà thiếu tn / cv cũng được bổ sung –
//         thiếu tn/cv thì blRecvOk coi TB là chưa tiếp nhận → TIẾP NHẬN LẠI, trùng hồ sơ).
//  file: { [tb]: [{ id, ten, kind: 'tb'|'don', to, thua, signed, banSao, size, luc? }] }  chỉ mô tả (byte ở đĩa của app). ten = tên chuẩn
//         CHUACOGIAY_07498_<tờ>_<thửa>-TB_signed.pdf / …-don_signed.pdf; đơn theo thửa đầu. luc = giờ (ms) file vào app: file mới hơn dấu
//         blWait của TB thì TB hết chờ (như thả file vào bảng điền).
//
// ============================== GIỚI HẠN ĐÃ BIẾT ==============================
//  - Không có mẫu tab Trường (hộp đã dạy, mẫu cửa sổ): hộp hỏi chưa có luật → “đồng ý hết” như tiện ích (một nút Đồng ý, không phải hộp
//    xác thực / đăng nhập / xóa / hủy…), còn lại → vt-cho-ban và chờ.
//  - Chỉ vai trò Chuyên viên (bước 1, 2, 4 + nhận hồ sơ bước 4). Bước 3 (lãnh đạo) là bộ máy lãnh đạo dùng chung với Việt Yên – chưa chép.
//  - Trạng thái trong trang (thông báo vừa hiện, tạm giữ, “TB đang làm”…) như tiện ích: nằm ở trang / sessionStorage của tab – trang tải lại
//    mất phần trong bộ nhớ (dấu ghi trước cú bấm vẫn còn trong dau).
//  - Cú bấm thật của app (vt-tai-len) không bị tính là “bạn vừa thao tác”; cú bấm thật của NGƯỜI trên cửa sổ đó vẫn làm 🤖 chờ như tiện ích.
//  - Ngắt 5 TB liên tiếp ⏸ (NS_MAX) tắt 🤖 trong trang (tick trả tatTuDong) – app dừng luồng, báo người dùng; chạy lại: batTuDong().
//  - Mới thử trên trang giả lập (test/mock-bac-lung.html), chưa thử trên VBDLIS thật.
(() => {
  const VT_VER = 'bl-1.22.24-app.1'; // [app]
  if (window.__vtBL && window.__vtBL.ver === VT_VER) return; // [app] đã nạp ở thế giới này
  // ---------- [app] cầu nối app ----------
  window.__vtGui = window.__vtGui || ((t, p) => chrome.runtime.sendMessage({ type: t, ...(p || {}) }));
  if (!window.__vtDk) window.__vtDk = { dung: false, tamDung: false };
  const VT = { nap: false, run: null, nhapApp: 0, loiGhi: '', choDN: false, sig: '', dungTruoc: false, docRoi: {}, dauApp: {}, dataApp: {} }; // trạng thái riêng của app
  const vtGui = async (t, p) => {
    try {
      return await window.__vtGui(t, p);
    } catch (e) {
      return { ok: false, why: String((e && e.message) || e) };
    }
  };
  const vtClone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  // JSON với khóa xếp thứ tự (so sánh bản dữ liệu / dấu của app với bản trong trang không phụ thuộc thứ tự khóa)
  const vtJson = (v) => JSON.stringify(v === undefined ? null : v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => ((o[kk] = x[kk]), o), {}) : x));
  const vtText = (h) =>
    String(h ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
  // TB của lần chạy / màn hình đang làm (kèm vào nhật ký, vt-cho-ban)
  const vtTbNow = () => (S.running && VT.run && VT.run.tb ? String(VT.run.tb) : '');
  const vtLog = (muc, noiDung) => {
    const t = vtText(noiDung);
    if (!t) return;
    try {
      const p = window.__vtGui('vt-nhat-ky', { muc, tb: vtTbNow(), noiDung: t.slice(0, 1000) });
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };
  // tamDung: chờ trước thao tác kế tiếp (gọi ở waitPageIdle – mọi K.sleep / K.act / fillSec đi qua đó); dung: dừng như ■ Dừng
  const vtCho = async () => {
    let bao = false;
    while (window.__vtDk && window.__vtDk.tamDung && !window.__vtDk.dung) {
      if (!bao) {
        bao = true;
        vtLog('tin', '⏸ App tạm dừng – bộ máy chờ trước thao tác kế tiếp');
      }
      await new Promise((r) => setTimeout(r, 300));
    }
    if (window.__vtDk && window.__vtDk.dung && S.running) S.stopReq = true;
    // [app] 04.12-15 (bạn: “tôi muốn đổi được trạng thái khi vẫn đang chạy”): bạn đổi trạng thái đúng TB lần chạy đang làm → dừng lần chạy ở chỗ
    // kiểm tra kế tiếp (như ■ Dừng, chỉ TB này); app đổi trạng thái giữa hai lượt rồi 🤖 làm tiếp theo trạng thái mới
    if (window.__vtDk && window.__vtDk.boTb && S.running && String(window.__vtDk.boTb) === vtTbNow()) S.stopReq = true;
  };

  const HOST_ID = 'vbdlis-dien-nhanh-host';
  // [app] tiện ích: còn kết nối chrome.runtime (tiện ích chưa bị tải lại). App: còn kênh nối (shim của app đặt chrome.runtime.sendMessage)
  const isAlive = () => {
    try {
      return !!(window.chrome && chrome.runtime && typeof chrome.runtime.sendMessage === 'function');
    } catch (e) {
      return false;
    }
  };
  const DEFAULT_QUY_TRINH = 'XA_KH2959';
  const DEAD_MSG = 'Tiện ích vừa được tải lại nên bảng này đã mất kết nối. Bấm biểu tượng tiện ích (Alt+Q) để mở bảng mới – dữ liệu vẫn còn nguyên.';

  // ---------- tiện ích ----------
  const norm = (s) =>
    String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const debounce = (fn, ms) => {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  };
  // (01/12) ô Giấy tờ của TB luôn là MẢNG (bản thử 1.22.0 có lúc ghi chuỗi) – sửa khi đọc dữ liệu
  const fixGiayTo = (x) => {
    if (x && typeof x.giayTo === 'string') x.giayTo = x.giayTo.trim() ? [x.giayTo.trim()] : [];
    return x;
  };
  const byTb = (a, b) => (parseInt(a.tb, 10) || 0) - (parseInt(b.tb, 10) || 0) || String(a.tb).localeCompare(String(b.tb));

  // ---------- trạng thái ----------
  // ---------- (01/12 – bạn: “có 1 cái phường xã nó sẽ có 1 cái chọn … chọn xã bắc lũng nó sẽ có logic khác hoàn toàn xã Việt yên”) ô Xã/Phường ----------
  // Mỗi đơn vị một bộ dữ liệu TB + con trỏ + tiến độ (tbStage) + dấu ✓ (tbDone) riêng – số TB hai đơn vị có thể trùng. Việt Yên giữ NGUYÊN tên khóa
  // cũ (không đổi gì); Bắc Lũng thêm hậu tố “@bl”. Mẫu tab Trường, cài đặt (tbOpts – có ô donVi), hàng chờ file (mục Bắc Lũng có bl: 1) dùng chung
  const UNIT_KEYS = ['tbData', 'tbDeleted', 'tbCur', 'tbRecv', 'tbCurBy', 'tbResume', 'tbStage', 'tbDone'];
  const UNIT_SS = 'vbdlis-dien-nhanh-unit'; // đơn vị của các dấu riêng thẻ này (sessionStorage: tạm giữ, TB đang làm, làm lại, lượt soát…)
  let UNIT = 'bl'; // [app] app chỉ chạy Xã Bắc Lũng (tiện ích: 'vy' rồi đọc tbOpts.donVi)
  const isBL = () => UNIT === 'bl';
  const uKeyIn = (u, k) => (u !== 'vy' && UNIT_KEYS.includes(k) ? `${k}@${u}` : k);
  const uKey = (k) => uKeyIn(UNIT, k);
  const uBack = (k) => {
    const m = /^(.+)@([a-z]+)$/.exec(k);
    if (m) return UNIT_KEYS.includes(m[1]) && m[2] === UNIT ? m[1] : null;
    return UNIT !== 'vy' && UNIT_KEYS.includes(k) ? null : k;
  };
  const uBackObj = (o) => {
    const r = {};
    for (const [k, v] of Object.entries(o || {})) {
      const b = uBack(k);
      if (b != null) r[b] = v;
    }
    return r;
  };
  const uMapKeys = (keys) =>
    keys == null ? keys : typeof keys === 'string' ? uKey(keys) : Array.isArray(keys) ? keys.map(uKey) : Object.fromEntries(Object.entries(keys).map(([k, v]) => [uKey(k), v]));
  // [app] tiện ích: const rawStore = chrome.storage.local. App: bộ nhớ trong trang (VT_MEM) + app qua cầu nối:
  //   'tbStage@bl' (dấu mọi TB)  → vt-dau { tb, dau } cho từng TB đổi;  'tbData@bl' (dữ liệu TB) → vt-du-lieu { tb, sua[, moi] } cho từng TB đổi;
  //   VT_GHI → vt-luu-ghi { khoa, giaTri } (đọc lần đầu bằng vt-luu-doc); khóa khác (tbCur, tbTab, tbDone, scanQ, tbOpts…) chỉ trong trang.
  // get trả BẢN SAO (các hàm của tiện ích sửa rồi set lại – so với bản cũ mới biết TB nào đổi)
  const VT_MEM = {};
  const VT_GHI = ['tbRecv@bl', 'tbBlSkip', 'vtFileBo'];
  const VT_K_STAGE = 'tbStage@bl';
  const VT_K_DATA = 'tbData@bl';
  const vtSent = { dau: {}, data: {} }; // tb → [json đã gửi app] (batDau: bản app gửi lại trễ không ghi đè bản mới trong trang)
  const vtNoteSent = (kind, tb, json) => {
    const l = (vtSent[kind][tb] = vtSent[kind][tb] || []);
    l.push(json);
    if (l.length > 30) l.splice(0, l.length - 30);
  };
  const vtAns = (r, what) => {
    if (r && r.ok !== false) return;
    VT.loiGhi = `${what}: ${(r && (r.why || r.error)) || 'app không trả lời'}`;
    try {
      console.warn('[VBDLIS Tự Động]', VT.loiGhi);
    } catch (e) {}
  };
  async function vtGhi(k, v) {
    const cu = VT_MEM[k];
    if (v === undefined) delete VT_MEM[k];
    else VT_MEM[k] = vtClone(v);
    if (k === VT_K_STAGE) {
      const a = cu || {};
      const b = v || {};
      for (const tb of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const ja = vtJson(a[tb]);
        const jb = vtJson(b[tb]);
        if (ja === jb) continue;
        vtNoteSent('dau', tb, jb);
        vtAns(await vtGui('vt-dau', { tb, dau: b[tb] === undefined ? null : vtClone(b[tb]) }), `lưu dấu TB ${tb}`);
      }
      return;
    }
    if (k === VT_K_DATA) {
      const a = new Map((cu || []).map((x) => [String(x.tb), x]));
      for (const x of v || []) {
        const tb = String(x.tb);
        const o = a.get(tb);
        const jb = vtJson(x);
        if (o && vtJson(o) === jb) continue;
        vtNoteSent('data', tb, jb);
        if (!o) {
          vtAns(await vtGui('vt-du-lieu', { tb, sua: vtClone(x), moi: true }), `thêm TB ${tb}`);
          continue;
        }
        const sua = {};
        for (const f of new Set([...Object.keys(o), ...Object.keys(x)])) if (vtJson(o[f]) !== vtJson(x[f])) sua[f] = x[f] === undefined ? null : vtClone(x[f]);
        if (Object.keys(sua).length) vtAns(await vtGui('vt-du-lieu', { tb, sua }), `lưu dữ liệu TB ${tb}`);
      }
      return;
    }
    if (VT_GHI.includes(k) && vtJson(cu) !== vtJson(v)) vtAns(await vtGui('vt-luu-ghi', { khoa: k, giaTri: v === undefined ? null : vtClone(v) }), `lưu ${k}`);
  }
  const rawStore = {
    get: async (keys) => {
      const ks = keys == null ? Object.keys(VT_MEM) : typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      const out = {};
      for (const k of ks) {
        if (!(k in VT_MEM) && VT_GHI.includes(k) && !VT.docRoi[k]) {
          VT.docRoi[k] = 1; // đọc từ app một lần mỗi trang
          const r = await vtGui('vt-luu-doc', { khoa: k });
          if (r && r.ok && r.giaTri != null && !(k in VT_MEM)) VT_MEM[k] = vtClone(r.giaTri);
        }
        if (k in VT_MEM) out[k] = vtClone(VT_MEM[k]);
        else if (keys && typeof keys === 'object' && !Array.isArray(keys) && keys[k] !== undefined) out[k] = keys[k];
      }
      return out;
    },
    set: async (obj) => {
      for (const [k, v] of Object.entries(obj || {})) await vtGhi(k, v);
    },
    remove: async (keys) => {
      for (const k of [].concat(keys || [])) await vtGhi(k, undefined);
    },
    getKeys: async () => Object.keys(VT_MEM),
  };
  const store = {
    get: async (keys) => uBackObj(await rawStore.get(uMapKeys(keys))),
    set: (obj) => rawStore.set(Object.fromEntries(Object.entries(obj || {}).map(([k, v]) => [uKey(k), v]))),
    remove: (keys) => rawStore.remove(uMapKeys(keys)),
    getKeys: rawStore.getKeys ? async () => (await rawStore.getKeys()).map(uBack).filter((k) => k != null) : undefined,
  };
  // stage: tiến độ từng TB trên VBDLIS { "<tb>": { tn: lúc tiếp nhận, tnBy, don: lúc nhập đơn xong, donBy, lech: số ô lệch,
  //   xong: lúc xong hẳn (đã Trả hồ sơ – bạn chốt 23/11), xongBy } } – nhập đơn / lưu kho xong vẫn chưa Xong
  // armed: TB vừa chạy xong, đang chờ trang báo “Lưu … thành công” để tự đánh dấu
  const S = { data: [], cur: null, tab: 'bn', done: {}, stage: {}, armed: null, busy: false, running: false, pendingData: null, opts: {}, tpl: {}, tplDraft: null, autoSig: '', lastMsg: {}, toasts: [], autoFail: new Set(), autoPend: '', autoHold: new Map(), holdNote: '', tabId: undefined, autoTab: null, tplRan: new Set(), tplLast: {}, tplIdx: {}, resumeN: {}, stk: null, ld: { items: {}, cur: null, idleAt: 0, block: '', tt: null, pages: 0, refAt: 0 } };
  const safeSet = (obj) => {
    try {
      const p = store.set(obj);
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };
  const safeRemove = (k) => {
    try {
      const p = store.remove(k);
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };
  // Lưu theo từng TB vừa sửa (đọc bản mới nhất trong bộ nhớ rồi chỉ thay TB đó) – không ghi đè dữ liệu tab khác vừa nạp
  const dirtyTbs = new Set();
  const deletedTbs = new Set(); // TB vừa xóa – lần lưu đang chờ không được thêm lại
  // (01/12) ghi vào khóa của đơn vị lúc bắt đầu ghi (đổi Xã/Phường: switchUnit ghi hết phần đang chờ trước khi đổi)
  const saveDataNow = async () => {
    if (!dirtyTbs.size) return;
    const ids = [...dirtyTbs];
    dirtyTbs.clear();
    const key = uKeyIn(UNIT, 'tbData');
    try {
      const arr = (await rawStore.get(key))[key] || [];
      ids.forEach((id) => {
        const mine = S.data.find((x) => String(x.tb) === id);
        if (!mine) return;
        const k = arr.findIndex((x) => String(x.tb) === id);
        if (k >= 0) arr[k] = mine;
        else arr.push(mine);
      });
      const keep = arr.filter((x) => !deletedTbs.has(String(x.tb)));
      keep.sort(byTb);
      await rawStore.set({ [key]: keep });
    } catch (e) {}
  };
  const saveData = debounce(saveDataNow, 300);
  const markDirty = (tb) => {
    dirtyTbs.add(String(tb.tb));
    saveData();
  };
  // dấu ✓ từng mục (tbDone): chỉ ghi những khóa tab này đã đổi, lên bản mới nhất trong bộ nhớ
  // (tab VBDLIS khác có thể vừa ghi khóa của nó – không ghi đè cả bảng)
  let doneBase = {}; // tbDone như lần cuối tab này đọc / ghi
  let doneChain = Promise.resolve();
  const doneChanged = () =>
    [...new Set([...Object.keys(S.done), ...Object.keys(doneBase)])].filter((k) => S.done[k] !== doneBase[k]);
  const saveDone = () => {
    const u = UNIT; // (01/12) đơn vị lúc gọi – đổi Xã/Phường thì switchUnit ghi hết trước khi đổi
    doneChain = doneChain
      .then(async () => {
        if (u !== UNIT) return;
        const ch = doneChanged();
        if (!ch.length) return;
        const key = uKeyIn(u, 'tbDone');
        const all = (await rawStore.get(key))[key] || {};
        if (u !== UNIT) return;
        ch.forEach((k) => {
          if (k in S.done) all[k] = S.done[k];
          else delete all[k];
        });
        doneBase = { ...all };
        await rawStore.set({ [key]: all });
      })
      .catch(() => {});
  };
  const saveUi = () => {
    safeSet({ tbCur: S.cur, tbRecv: S.recv, tbCurBy: S.curBy || '', tbTab: S.tab });
    saveDone();
  };
  // TB đang hiện ở trên (bảng điền, nút ▶ của bạn). (25/11) chạy theo TB 🤖 / lần chạy đang làm (tìm, kiểm, mở hồ sơ cũ…)
  const curTB = () => S.data.find((x) => String(x.tb) === String(S.cur)) || S.data[0] || null;
  // (25/11) con trỏ tiếp nhận: TB chưa tiếp nhận tiếp theo của 🤖 tính từ đây (trước đây chính là TB đang hiện). Chỉ đổi khi BẠN chọn TB
  // (danh sách TB, ‹ ›, → TB chưa làm, nút của TB) hoặc 🤖 sang tiếp nhận TB sau – 🤖 làm hồ sơ cũ thì TB ở trên chạy theo, con trỏ giữ nguyên
  const recvTB = () => S.data.find((x) => String(x.tb) === String(S.recv)) || (S.recv != null ? S.data[0] || null : curTB());
  // chọn TB làm TB đang hiện VÀ con trỏ tiếp nhận (như trước 25/11)
  const setPtr = (id) => {
    S.cur = id == null ? null : String(id);
    S.recv = S.cur;
    S.curBy = '';
    S.viewWant = null;
  };
  // (25/11) TB ở trên chạy theo TB lần chạy đang làm – CHỈ đổi TB đang hiện. Bạn đang gõ / chọn trong bảng → chưa đổi (khỏi ghi chữ bạn gõ
  // sang TB khác), bạn rời ô là đổi
  function viewTb(x) {
    if (!x) return;
    const id = String(x.tb);
    if (String(S.cur) === id) {
      S.viewWant = null;
      return;
    }
    const a = root.activeElement;
    const typing =
      !!a &&
      !a.disabled &&
      (a.tagName === 'TEXTAREA' ||
        a.isContentEditable ||
        (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|range|color|image)$/i.test(a.type || '')) ||
        (a.tagName === 'SELECT' && a.id !== 'tbSel' && a.id !== 'tbStage'));
    if (typing) {
      S.viewWant = id;
      return;
    }
    S.viewWant = null;
    S.cur = id;
    S.curBy = id === String(S.recv) ? '' : 'auto';
    saveUi();
    render();
  }

  // ---------- tiến độ từng TB (chưa làm / đã tiếp nhận / xong) ----------
  // ghi tiến độ của MỘT TB lên bản mới nhất trong bộ nhớ (tab VBDLIS khác có thể vừa ghi TB khác);
  // các lần ghi nối đuôi nhau (không chồng lên nhau trong cùng tab)
  let stageChain = Promise.resolve();
  const stagePending = {}; // TB → số lần ghi đang chờ (onChanged không được ghi đè các TB này)
  const saveStage = (id) => {
    const k = id == null ? null : String(id);
    // (01/12) tiến độ của đơn vị lúc gọi (bảng S.stage đó) → đúng khóa của đơn vị đó, kể cả khi vừa đổi Xã/Phường
    const key = uKeyIn(UNIT, 'tbStage');
    const ref = S.stage;
    if (k) stagePending[k] = (stagePending[k] || 0) + 1;
    stageChain = stageChain
      .then(async () => {
        if (!k) return rawStore.set({ [key]: ref });
        const all = (await rawStore.get(key))[key] || {};
        if (ref[k]) all[k] = ref[k];
        else delete all[k];
        await rawStore.set({ [key]: all }); // onChanged đưa phần tab khác vừa ghi vào S.stage
      })
      .catch(() => {})
      .then(() => {
        if (k && !--stagePending[k]) delete stagePending[k];
      });
    return stageChain;
  };
  // Trạng thái của chuỗi: ○ chưa tiếp nhận → ◐ đã tiếp nhận (nhập đơn xong VẪN là đây) → ✓ Xong. Chữ hiện cho bạn: showStage (4 mức)
  const stageOf = (tb) => {
    const s = tb && S.stage[String(tb.tb)];
    return s && s.xong ? 'xong' : s && s.hoan ? 'hoan' : s && (s.tn || s.don) ? 'tn' : 'chua';
  };
  // Trạng thái HIỆN cho bạn (bạn yêu cầu 23/11 – 4 mức): ○ Chưa xong (cả TB đã tiếp nhận / đã nhập đơn mà chưa chuyển lãnh đạo) →
  // ◐ Đã nhập nhưng chưa xong (đã Thực thi chuyển lãnh đạo) → ✓ Xong; ⏸ Tạm hoãn. Chỉ để hiện: chuỗi tự động vẫn dùng stageOf
  // (TB đã tiếp nhận chưa – không tiếp nhận lại TB đã tiếp nhận)
  const STAGE_TEXT = {
    chua: 'Chưa xong', tn: 'Đã nhập nhưng chưa xong', xong: 'Xong', hoan: 'Tạm hoãn',
    b1: 'Bước 1 – Tiếp nhận', b2: 'Bước 2 – Nhập đơn', b3: 'Bước 3 – Chờ lãnh đạo', b4: 'Bước 4 – Hoàn tất hồ sơ', b5: 'Bước 5 – Trả kết quả',
  };
  // (1.22.21 – bạn 03/12: “trạng thái … bước 1 bước 2 bước 3 bước 4 bước 5 để dễ bề quản lí, tb đang ở trạng thái nào thì làm ở trạng thái ấy”)
  // Xã Bắc Lũng: trạng thái hiện = bước của hồ sơ trên VBDLIS (b1…b5) + ✓ Xong + ⏸ Tạm hoãn. Việt Yên giữ 4 mức cũ
  const VIEWS = () => (isBL() ? ['b1', 'b2', 'b3', 'b4', 'b5', 'xong', 'hoan'] : ['chua', 'tn', 'xong', 'hoan']);
  const viewStage = (tb) => {
    if (!isBL()) return showStage(tb);
    const st = stageOf(tb);
    return st === 'xong' || st === 'hoan' ? st : `b${blBuoc(tb)}`;
  };
  const showStage = (tb) => {
    const st = stageOf(tb);
    if (st === 'xong' || st === 'hoan') return st;
    const s = tb && S.stage[String(tb.tb)];
    // ◐ cả khi hồ sơ đã ở chặng cuối (lãnh đạo trả về, sang bước Trả kết quả, đang Trả hồ sơ) mà chưa Trả hồ sơ xong (bạn chốt 23/11:
    // “xong cái bước này (Trả hồ sơ) thì được tích là đã xong – chưa xong bước này thì phải ở trạng thái đã nhập nhưng chưa xong”)
    // (rà lại 1.21.4) cả khi đã bấm Thực thi chuyển lãnh đạo mà chưa xác nhận – dấu đang chuyển, không có dấu lỗi (kể cả BẠN tự bấm)
    // (24/11) cả TB đang ✓ mà lượt kiểm lại thấy hồ sơ vẫn còn trong Danh sách hồ sơ thụ lý (dấu sot – đã bỏ ✓)
    return s && (s.ld || s.daDung || s.kd || s.kq || s.trk || s.sot || (s.fwd && (/^(trk|tra)$/.test(s.fwd.k) || (s.fwd.k === 'ld' && !s.fwd.bad && !s.fwd.tt)))) ? 'tn' : 'chua';
  };
  // ghi dấu “đang chuyển tiếp” TRƯỚC khi bấm Thực thi (trang có thể tải lại ngay) – lần sau nhìn Quy trình là biết đã chuyển chưa
  // dấu phụ của một TB (không đổi trạng thái): tnClick (đã bấm Lưu hồ sơ), htClick (đã bấm Hoàn tất), fwd (đang chuyển tiếp)…
  // – ghi TRƯỚC khi bấm nút không làm lại được (trang có thể tải lại ngay); v = null → xóa dấu
  const setMark = (id, k, v) => {
    id = String(id);
    const s = { ...(S.stage[id] || {}) };
    if (v == null) delete s[k];
    else s[k] = v;
    if (Object.keys(s).length) S.stage[id] = s;
    else delete S.stage[id];
    return saveStage(id);
  };
  const setFwd = (id, k) => {
    const s0 = S.stage[String(id)];
    if (s0 && s0.traMiss) delete s0.traMiss; // lần bấm mới – dấu “không thấy khi tìm” của lần trước không còn giá trị
    return setMark(id, 'fwd', { k, at: Date.now() });
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const fmtTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  };
  function markStage(id, stage, by, extra) {
    id = String(id);
    const now = Date.now();
    const wasHoan = !!(S.stage[id] || {}).hoan;
    const before = JSON.stringify(S.stage[id] || {});
    const s = { ...(S.stage[id] || {}) };
    if (stage === 'chua') {
      [
        'tn', 'tnBy', 'don', 'donBy', 'lech', 'quet', 'quetBy', 'xong', 'xongBy', 'hoan', 'nhap', 'boQua',
        'cv', 'cvBy', 'ld', 'ldBy', 'trk', 'trkBy', 'tra', 'traBy', 'fwd', 'tnClick', 'htClick', 'kq', 'daDung', 'kd', 'traMiss', 'sot', 'chk', 'chkTry', 'dsNo', 'sotN', 'chkN', 'ldUnk', 'rd', 'bulkMiss',
        // (01/12) Bắc Lũng: chờ file, dấu từng việc bước 2 / bước 4 (số biên nhận sbn GIỮ – hồ sơ đã có trên VBDLIS)
        'b3', 'b4', 'dat', 'blWait', 'blLa', 'bl2stt', 'bl2sttN', 'blThonN', 'bl2ca', 'bl2ho', 'bl2hoN', 'bl2th', 'bl2bo', 'bl2lt', 'bl2htR', 'bl2tr', 'bl2so', 'bl4don', 'bl4pl', 'bl4gt', 'bl4lk', 'bl4iso', 'bl4P', 'bl4add', 'bl4L', 'bl4KG', 'bl4ky', 'bl4tr', 'bl4bo', 'bl4n2', 'bl4plL', 'bl4isoX', 'bl4plOk', 'bl4lkX', 'bl5miss', 'bl4E', 'b4tim', 'blUp', 'bl4xoa', 'bl4gtL', 'bl4kgLk', 'bl4xoaL', 'bl4xoaD', 'bl4mo',
      ].forEach((k) => delete s[k]);
    } else if (stage === 'hoan') {
      delete s.xong;
      delete s.xongBy;
      s.hoan = { at: now, lyDo: (extra && extra.lyDo) || '', ...(extra && extra.ask ? { ask: 1 } : {}), ...(extra && extra.loi ? { loi: String(extra.loi).slice(0, 240) } : {}) };
    } else {
      delete s.hoan;
      delete s.tnClick; // đã có mốc tiếp nhận → bỏ dấu “đã bấm Lưu hồ sơ, chưa thấy báo”
      delete s.rd; // có mốc mới → hết dấu “bạn vừa cho làm lại từ đầu”
      if (!s.tn) {
        s.tn = now;
        s.tnBy = by;
      }
      if (stage === 'don') delete s.htClick;
      if (stage === 'don' || stage === 'quet') {
        // nhập đơn xong / lưu kho hồ sơ quét xong: chỉ ghi mốc giờ (✓ Xong khi Trả hồ sơ xong)
        if (!s[stage]) {
          s[stage] = now;
          s[stage + 'By'] = by;
        }
        if (stage === 'don' && extra && 'lech' in extra) s.lech = extra.lech;
        // (bản cũ: đủ nhập đơn + lưu kho → Xong. Đã bỏ – bạn chốt 23/11: chỉ Trả hồ sơ xong mới ✓ Xong, chưa thì ◐ Đã nhập nhưng chưa xong)
      } else if (stage === 'cv' || stage === 'ld' || stage === 'trk' || stage === 'tra') {
        // đã chuyển tiếp cho chuyên viên / lãnh đạo / bước Trả kết quả, đã Trả hồ sơ (Tự động hết): chỉ ghi mốc giờ, không đổi trạng thái
        if (!s[stage]) {
          s[stage] = now;
          s[stage + 'By'] = by;
        }
        if (stage === 'ld' && !s.cv) {
          s.cv = now;
          s.cvBy = 'suy';
        }
        // Trả hồ sơ thành công → TB ✓ Xong (bạn yêu cầu 22/11: “khi hiện thành công thì đánh TB ý đã xong”)
        if (stage === 'tra' && !s.xong) {
          s.xong = now;
          s.xongBy = by;
          delete s.chkN; // ✓ mới – lượt kiểm đếm lại số lần chưa chắc
        }
        if (stage === 'tra') {
          if (by !== 'ds') delete s.ldUnk; // Trả hồ sơ thật (🤖 / bạn) → hết “chưa rõ lãnh đạo trả chưa”
          if (by === 'tay' && s.sot) s.chk = now; // bạn tự xác nhận đã trả → lượt kiểm thôi kiểm lại TB này
          delete s.sot; // đã trả xong → hết sót
          delete s.dsNo;
        }
        if (s.fwd && (s.fwd.k === stage || (stage === 'ld' && s.fwd.k === 'cv'))) delete s.fwd;
      } else if (stage === 'xong') {
        if (!s.xong) {
          s.xong = now;
          s.xongBy = by;
          delete s.chkN;
        }
        if (by === 'tay' && s.sot) s.chk = now; // bạn tích ✓ lại bằng tay sau khi lượt kiểm đổi về ◐ → quyết định của bạn, thôi kiểm lại
        if (by === 'tay') delete s.ldUnk; // bạn tích ✓ tay → thôi kiểm lại định kỳ
        delete s.sot;
      } else {
        // về “Đã tiếp nhận”: bỏ dấu Xong, giữ mốc nhập đơn (nếu có)
        delete s.xong;
        delete s.xongBy;
      }
    }
    if (Object.keys(s).length) S.stage[id] = s;
    else delete S.stage[id];
    if (by !== 'tay' && /^(ld|trk|tra|xong)$/.test(stage)) S.nsRun = 0; // 🤖 chạy liên tục: có TB đi được tới chuyển lãnh đạo / trả → đếm lại
    const changed = JSON.stringify(s) !== before; // (soát 24/11) ghi lại dấu đã có (vd. lưu kho lần 2) không phải tiến triển
    if (changed && by !== 'tay' && stage !== 'hoan' && stage !== 'chua') S.progN = (S.progN || 0) + 1; // số bước tiện ích ghi được (bộ ngắt 5 TB)
    if (changed && stage !== 'hoan' && S.resumeN) delete S.resumeN[id]; // TB đi tiếp được / bạn đổi trạng thái → đếm lại số lần 🤖 tự làm tiếp
    // (24/11) bạn bỏ tạm hoãn TB đang ở chặng trước lãnh đạo (○ đã tiếp nhận) → 🤖 tìm ở danh sách làm lại TB đó (lượt tìm thường chỉ tìm TB ◐)
    if (wasHoan && stage !== 'hoan' && by === 'tay' && s.tn && !s.ld) redoSet(id, true);
    else if (/^(ld|hoan|tra|xong|chua)$/.test(stage)) redoSet(id, false);
    if (S.armed && S.armed.tb === id && by === 'tay') S.armed = null; // bạn tự đổi → bỏ chờ tự ghi nhận
    if (S.armedScan && S.armedScan.tb === id && by === 'tay') S.armedScan = null;
    // TB 🤖 làm dở (mở từ Danh sách hồ sơ thụ lý) đã chuyển lãnh đạo / đã trả hồ sơ / bạn đổi trạng thái → thôi nhớ
    if (/^(ld|tra|chua|hoan)$/.test(stage) && S.chainTb && String(S.chainTb.tb) === id) setChainTb(null);
    saveStage(id);
    renderTop();
  }

  // ---------- hỏi bạn trước khi làm tiếp (nút riêng – bấm đúp “Chạy cả TB” không lọt qua) ----------
  // lỗi kèm nút: “Chạy cả TB” dừng, dòng báo có nút để bạn chủ động xác nhận rồi chạy lại
  const ask = (msg, html) => {
    const e = new Error(msg);
    e.actHtml = html;
    return e;
  };
  const actBtn = (act, tb, label, extra = '') =>
    `<button class="btn pri" data-act="${act}" data-tb="${esc(tb)}"${extra}>${esc(label)}</button>`;

  const friendly = (e) => {
    const m = String((e && e.message) || e);
    return /invalidated|receiving end/i.test(m) ? DEAD_MSG : m;
  };

  // (26/11 – bạn: “lúc nó hiện đang xử lý trên màn hình thì hãy chờ cho nó hết đang xử lý thì mới chạy tiếp để tránh bị lỗi hoặc sót dữ liệu”)
  // trong lúc chạy: trang đang “Đang xử lý…” (lớp phủ chờ, dấu tải của danh sách, chữ “Đang xử lý” nổi giữa trang – pageWorking) → chờ trang
  // xử lý xong (thêm 0,4 giây cho trang dựng lại) rồi mới điền / bấm / đọc tiếp. Có hộp hỏi đang mở → không chờ (hộp phải trả lời trước).
  // Tối đa 90 giây (chậm: lâu hơn) – quá thì làm tiếp như trước
  let idleWaiting = false;
  async function waitPageIdle() {
    await vtCho(); // [app] app tạm dừng (__vtDk.tamDung) → chờ ở đây, trước thao tác kế tiếp
    if (idleWaiting || !S.running) return;
    let busy = false;
    try {
      busy = pageWorking() && !pageDialog();
    } catch (e) {}
    if (!busy) return;
    idleWaiting = true;
    const t0 = Date.now();
    let told = false;
    try {
      while (Date.now() - t0 < 90000 * slowK() && !S.stopReq) {
        await new Promise((r) => setTimeout(r, 200));
        if (!told && Date.now() - t0 > 1200) {
          told = true;
          setStatus('⏳ Trang đang “Đang xử lý…” – tiện ích chờ trang xử lý xong rồi mới làm tiếp (tránh lỗi / sót dữ liệu)');
        }
        let still = false;
        try {
          still = pageWorking() && !pageDialog();
        } catch (e) {}
        if (!still) {
          await new Promise((r) => setTimeout(r, 400));
          try {
            still = pageWorking() && !pageDialog();
          } catch (e) {}
          if (!still) break;
        }
      }
    } finally {
      idleWaiting = false;
      S.idleWaitMs = (S.idleWaitMs || 0) + (Date.now() - t0);
      if (told) setStatus('');
    }
  }
  // [app] lệnh gửi “bộ chạy nền”: app trả lời vbdlis-fill / act / scan / select2 (như background.js); các lệnh chỉ phục vụ bảng điền / tiện ích
  // (đưa file đặt sẵn, thông báo nổi, dấu “!”, tiếng, số tab, cấu hình, nạp lại bl-buoc*.js) trả lời ngay ở đây – app làm việc đó theo cách riêng
  const VT_TU_TRA = {
    'vbdlis-arm-file': () => ({ ok: true, result: { ok: true, app: 1 } }), // app đưa file bằng vt-tai-len (uploadScanRow)
    'vbdlis-notify': () => ({ ok: true }),
    'vbdlis-notify-clear': () => ({ ok: true }),
    'vbdlis-badge': () => ({ ok: true }),
    'vbdlis-beep': () => ({ ok: true }),
    'vbdlis-shown': () => ({ ok: true }),
    'vbdlis-boot': () => ({ ok: true }),
    'vbdlis-whoami': () => ({ ok: true, tabId: null }),
    'vbdlis-claim': () => ({ ok: true, tabId: null }),
    'vbdlis-config': () => ({ ok: true, config: { bacLung: { cv: S.opts.blCV || '', ld: S.opts.blLD || '' } } }),
    'vbdlis-bl-inject': () => ({ ok: false, error: 'app tự nạp bl-buoc*.js – tải lại trang để app nạp lại' }),
  };
  async function send(msg) {
    if (!isAlive()) return { ok: false, error: DEAD_MSG };
    if (msg && VT_TU_TRA[msg.type]) return VT_TU_TRA[msg.type](msg); // [app]
    if (msg && (msg.type === 'vbdlis-fill' || msg.type === 'vbdlis-act')) await waitPageIdle();
    try {
      return await chrome.runtime.sendMessage({ ...msg, speed: SPEEDS[S.opts.tocDo] || 1 });
    } catch (e) {
      return { ok: false, error: friendly(e) };
    }
  }
// @thay host,root,$,pn,render,renderTop,renderScanQ,setResult,updateRunBtn,renderAutoBtn,applyRunLock,stopFlash,osNotify,beep,audioReady,autoKick
  // [app] không có bảng điền (shadow DOM): các hàm vẽ / nút / tiếng của bảng điền không làm gì. host: “bảng còn mở” luôn đúng
  // (msgObserver, các vòng chờ của tiện ích dừng khi bảng bị đóng – app dừng bằng __vtDk.dung)
  const host = { isConnected: true, style: { display: '' }, contains: () => false, getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {} };
  const root = document.createDocumentFragment(); // không nằm trong trang – querySelector… luôn rỗng
  const $ = (s) => root.querySelector(s);
  const pn = document.createElement('div');
  function render() {}
  function renderTop() {}
  function renderScanQ() {}
  function setResult() {}
  function updateRunBtn() {}
  function renderAutoBtn() {}
  function applyRunLock() {}
  function stopFlash() {}
  function osNotify() {}
  function beep() {}
  function audioReady() {}
  function autoKick() {}
  // ---------- tab “Trường”: lấy tất cả các trường của màn hình đang mở, tích trường cần điền ----------
  // Ô không được điền (quy tắc của bạn): Ngày sinh, Ngày cấp, Ngày hết hạn – xét trên nhãn đã bỏ *, :, (, ) và ký hiệu đầu dòng
  const TPL_BAN = /^(ngay sinh|ngay cap|ngay het han)\b/;
  const banNorm = (s) => norm(s).replace(/[*:：?()（）[\]]/g, ' ').replace(/^[^a-z0-9]+/, '').replace(/\s+/g, ' ').trim();
  const tplBan = (label) => TPL_BAN.test(banNorm(label));
  const qn = (s) => (/[“”]/.test(String(s)) ? String(s) : `“${s}”`);
  // tên dòng: bỏ * : ở cuối (mẫu vẫn giữ nhãn gốc để tìm lại đúng ô)
  const tplLabel = (x) => String(x.label || '').replace(/[\s*:：]+$/, '') + (x.nth && x.by !== 'idx' ? ` (${x.nth + 1})` : '');
  // mẫu → lệnh điền cho bộ điền. ts: các mẫu cùng phần (bộ điền chọn đúng mẫu của cửa sổ mở ra – mỗi cửa sổ một mẫu).
  // rows: ô dữ liệu TB của mẫu (tb = điền từ TB, fix = giá trị mẫu, off = bỏ tích); extra: ô giá trị mẫu đã tích (giá trị trống → không điền)
  function tplMsgOf(ts, kind, values, o = {}) {
    const v = { ...values };
    const empty = [];
    let anyField = false;
    const per = ts.map((t, j) => {
      const rows = (t.items || [])
        .filter((x) => x.key)
        .map((x) => {
          // “Giá trị mẫu” để trống (ô chữ / ô chọn) = không điền ô đó – như bỏ tích (giống bước tiếp nhận – recepPlan)
          const fixEmpty = x.src !== 'tb' && x.kind !== 'checkbox' && String(x.val ?? '') === '';
          return { key: x.key, label: x.label, nth: x.nth || 0, use: !x.on || x.ban || tplBan(x.label) || fixEmpty ? 'off' : x.src === 'tb' ? 'tb' : 'fix', vang: !!x.vang };
        });
      const extra = [];
      (t.items || []).forEach((x, i) => {
        if (!x.on || x.ban || tplBan(x.label)) return;
        anyField = true;
        if (x.src === 'tb' && x.key) return;
        if (o.noExtra) return;
        const val = x.kind === 'checkbox' ? x.val === true || x.val === 'true' : String(x.val ?? '');
        if (x.kind !== 'checkbox' && val === '') {
          empty.push(tplLabel(x));
          return;
        }
        const k = `x${j}_${i}`;
        v[k] = val;
        extra.push({ key: k, label: x.label, nth: x.nth || 0, kind: x.kind, by: x.by || '', loc: x.loc || null, ctl: x.ctl || null, vang: !!x.vang });
      });
      return { titleKey: t.key === t.base ? '' : t.titleKey || '', rows, extra };
    });
    const t0 = ts[0] || {};
    return { msg: { section: { tpl: true, base: kind, per, scope: t0.scope, titleKey: t0.titleKey || '', strict: !!o.strict }, values: v }, empty, anyField };
  }
  // hồ sơ đang mở là của TB nào (Số biên nhận trên trang; cửa sổ Nhập đơn đăng ký: ô Mã đơn) – để không điền dữ liệu TB khác vào hồ sơ
  async function openDossierTbs() {
    let so = '';
    try {
      so = await dossierSo();
    } catch (e) {}
    if (!so && isBL()) so = blDonSo(); // (01/12) Bắc Lũng: ô Mã đơn = số 15 chữ số
    if (!so)
      try {
        const f = (await act('donRead')).find((x) => x.ok);
        so = (f && f.maDon) || '';
      } catch (e) {}
    return so ? tbOfSo(so).list : [];
  }
  // [app] hộp hỏi bạn đã dạy ở tab Trường: app không có tab Trường → không có hộp đã dạy (hộp chưa có luật: “đồng ý hết” như tiện ích)
  function learnedDialogs() {
    return [];
  }

  const whoOf = (x) => (x && ((x.nguoiNop && x.nguoiNop.hoTen) || (x.chu && x.chu[0] && x.chu[0].hoTen))) || '';
  // [app] dòng báo sự kiện của bảng điền (HTML) → nhật ký app
  function setEvt(html, warn) {
    if (html) vtLog(warn ? 'canh' : 'tin', html);
  }
  // ---------- báo khi tiện ích cần bạn: tiếng “ting” + nháy tên tab (khi bạn đang ở cửa sổ khác) ----------
  const ATT = { ctx: null, timer: null, title: null };
// @thay stopNeed,needYou
  // [app] tiện ích: dấu “!” trên biểu tượng, tiếng “ting”, nháy tên tab, thông báo nổi Windows. App: vt-cho-ban (app báo người dùng);
  // stopNeed → vt-het-cho. Bộ máy vẫn chờ / xem trang như cũ (app không giải captcha, không gõ mật khẩu)
  function stopNeed() {
    if (!ATT.badge) return;
    ATT.badge = false;
    ATT.os = false;
    const tb = ATT.vtTb || vtTbNow();
    ATT.vtTb = '';
    ATT.vtText = '';
    vtGui('vt-het-cho', { tb });
  }
  function needYou(text, kind, opt) {
    const t = String(text || '');
    if (ATT.badge && ATT.vtText === t) return;
    ATT.badge = true;
    ATT.vtText = t;
    ATT.vtTb = vtTbNow();
    vtGui('vt-cho-ban', { tb: ATT.vtTb, thongDiep: t, loai: kind || (opt && opt.os ? 'xac-thuc' : '') });
  }

  // TB chưa tiếp nhận tiếp theo (sau con trỏ tiếp nhận, hết danh sách thì quay lại đầu)
  function nextTodo(noWrap, fromIdx) {
    const r0 = recvTB();
    const k0 = fromIdx != null && fromIdx >= 0 ? fromIdx : S.data.indexOf(r0);
    for (let j = 1; j <= S.data.length; j++) {
      // (27/11) cả 🤖 cũng quay lại các TB ○ phía trước con trỏ (trước đây không quay lại – TB ⏸ về Chưa xong / bỏ dở bị bỏ sót)
      const x = S.data[(k0 + j) % S.data.length];
      if (x && stageOf(x) === 'chua' && !(S.stage[String(x.tb)] || {}).tnClick && x !== r0 && !(AUTO() && S.autoHold.has(String(x.tb)))) return x;
    }
    return null;
  }
  // [app] dòng thông báo ngắn của bảng điền → nhật ký app (vt-nhat-ky 'tin' / 'canh'); câu giống câu trước thì không gửi lại
  let statusLast = '';
  function setStatus(text, bad) {
    const t = String(text || '');
    if (!t || t === statusLast) return;
    statusLast = t;
    vtLog(bad ? 'canh' : 'tin', t);
  }

  const TITLES = {
    bienNhan: 'màn hình tiếp nhận hồ sơ',
    chu: 'cửa sổ “Thông tin cá nhân” (hoặc “Nhập đơn đăng ký”)',
    thua: 'cửa sổ thửa đất',
    donDK: 'cửa sổ “Nhập đơn đăng ký”',
    giayTo: 'ô “Tên tài liệu muốn thêm” hoặc cửa sổ “Thông tin hồ sơ quét”',
  };

  // Chọn kết quả tốt nhất trong các khung; báo rõ khi cửa sổ sai / không mở được
  function pickFrame(resp, section, tplName) {
    const all = (resp.frames || []).filter(Boolean);
    const good = all.filter((f) => !f.noScope && !f.wrongScope);
    if (good.length) {
      const score = (f) => f.results.filter((x) => x.ok).length;
      good.sort((a, b) => score(b) - score(a));
      return { f: good[0] };
    }
    const d = all.find((f) => f.dup);
    if (d) return { dup: true, err: d.dup };
    const late = all.find((f) => f.noScope && f.opened);
    if (late)
      return {
        late: true,
        err: `Đã bấm “${late.opened}” nhưng sau 15 giây cửa sổ chưa hiện (máy chủ chậm?) – chờ cửa sổ hiện ra rồi bấm Điền lại, hoặc Hủy bỏ rồi chạy lại.`,
      };
    const w = all.find((f) => f.wrongScope);
    if (w) return { err: `Đang mở ${w.wrongScope}, không phải ${TITLES[section] || (tplName ? 'cửa sổ của mẫu ' + qn(tplName) : 'cửa sổ cần điền')} – đóng cửa sổ đó rồi bấm lại.` };
    const o = all.find((f) => f.openerErr);
    if (o) return { err: o.openerErr };
    const extra = section === 'thua' ? ', cũng không thấy nút “Thêm thửa đất” trên trang' : '';
    return { err: `Không thấy ${TITLES[section] || (tplName ? 'cửa sổ / màn hình của mẫu ' + qn(tplName) : 'màn hình cần điền')} đang mở${extra}. Mở nó trên VBDLIS rồi bấm lại.` };
  }

  // ---------- Chạy cả TB ----------
  // Thứ tự giống thao tác tay trên màn hình Tiếp nhận hồ sơ. Tiện ích KHÔNG bấm nút Lưu nào:
  // mỗi thửa được mở + điền sẵn rồi chờ bạn kiểm tra và tự bấm Lưu; cuối cùng chỉ tô vàng nút "Lưu hồ sơ"
  // khi mọi thứ khớp với dữ liệu.
  // tốc độ tự động (tab Biên nhận → Tự động hết): nhân thời gian chờ giữa các bước; thời hạn chờ trang chỉ dài ra, không ngắn đi
  const SPEEDS = { nhanh: 0.6, vua: 1, cham: 1.8, ratcham: 3 };
  const speedK = () => SPEEDS[S.opts.tocDo] || 1;
  const slowK = () => Math.max(1, speedK());
  const sleep = async (ms) => {
    await new Promise((r) => setTimeout(r, ms * speedK()));
    await waitPageIdle(); // (26/11) trang còn “Đang xử lý…” → chờ hết (chỉ trong lúc chạy)
  };
  const normVal = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  // số thửa / số tờ: bỏ khoảng trắng, bỏ số 0 ở đầu ("05" = "5")
  const idNorm = (s) => {
    const t = String(s ?? '').replace(/\s+/g, '');
    return /^\d+$/.test(t) ? String(parseInt(t, 10)) : t.toLowerCase();
  };
  const THUA_MODAL = /^((them|moi|thong tin|chi tiet|cap nhat|sua) )*thua dat\b/;
  const DON_MODAL = /^nhap don dang ky\b/;
  const CHU_MODAL = /^((thong tin|them|moi|cap nhat|sua|chi tiet) )*(ca nhan|chu su dung|nguoi su dung|chu so huu)\b/;
  const modalKey = (x) => x.key || norm(x.title || '').replace(/^[^a-z0-9]+/, '');
  const WAIT_MAX_MS = 20 * 60 * 1000; // chờ bạn bấm Lưu tối đa 20 phút
  // ---------- “🤖 Tự động hết” (bạn bật, 22/11) ----------
  // Bật: tiện ích tự chạy khi mở màn hình Tiếp nhận (trống) / Nhập đơn đăng ký / Quy trình xử lý, và TỰ BẤM Lưu thửa, Lưu chủ,
  // Đồng ý các hộp hỏi đã biết, Lưu hồ sơ, Lưu thông tin đăng ký, Hoàn tất, tác vụ 2–3. Ô lệch / hộp hỏi lạ / lỗi → dừng, kêu ting chờ bạn.
  // Kết ISO: chuỗi tự động chỉ làm khi bạn bật “Tự Kết ISO” (S.opts.tuISO, mặc định tắt – bạn yêu cầu 23/11).
  // chỉ ở ĐÚNG tab bạn bật (tbAutoTab) – tab VBDLIS khác coi như tắt (không tự chạy, không tự bấm).
  // S.tabId: undefined = đang hỏi tiện ích (chưa tự chạy), null = không biết tab (trang thử nghiệm) → coi là đúng tab
  const AUTO = () => S.opts.tuDong === true && S.tabId !== undefined && (S.tabId === null || String(S.autoTab) === String(S.tabId));
  // 🤖 bật thì coi như bật cả 3 ô “Nhập chủ / Lưu kho hồ sơ quét / Quy trình xử lý tự động” (không sửa lựa chọn của bạn – tắt 🤖 là về như cũ)
  const optOn = (k) => AUTO() || S.opts[k] !== false;
  // ---- tạm giữ TB (S.autoHold: TB → { kind, at, k, btn }) – bộ theo dõi không tự chạy TB đó (ở mọi màn hình) cho tới khi bạn
  // bấm ▶ / bật lại 🤖 / bấm nút của TB đó trong bảng điền:
  //   'err' lần chạy dừng vì lỗi / hỏi bạn (giữ cả khi trang tải lại – cùng tab)
  //   'tt'  Chạy thử / cửa sổ mở sẵn: chờ bạn tự bấm Thực thi / Thực hiện – bạn bấm (hoặc trang báo thành công) là tự thả, làm tiếp
  //   'don' dừng trước Lưu thông tin đăng ký – trang báo lưu đơn là tự thả
  const HOLD_KEY = 'vbdlis-dien-nhanh-hold';
  function saveHold() {
    try {
      const keep = [...S.autoHold.entries()];
      if (keep.length) sessionStorage.setItem(HOLD_KEY, JSON.stringify(keep));
      else sessionStorage.removeItem(HOLD_KEY);
    } catch (e) {}
  }
  function setHold(id, h) {
    S.autoHold.set(String(id), { at: Date.now(), ...h });
    saveHold();
    try {
      renderTop();
    } catch (e) {}
  }
  function dropHold(id) {
    if (id == null) S.autoHold.clear();
    else S.autoHold.delete(String(id));
    saveHold();
    try {
      renderTop();
    } catch (e) {}
  }
  // TB của chữ ký màn hình (bộ theo dõi): 'tn:1850', 'don:1850:…', 'qt:cv:1850:…', 'kq:1850:…', 'hs:1850:…', 'dsl:1850'…
  const sigTb = (sig) => {
    const m = /^(?:tn|don|kq|tra|ldx|next|hs|dsl|cho|resume|qt:(?:tn|cv)|bl(?:tn|hs|qt1|qt2|don|kq|go|cho|res|tra)):(\d+)/.exec(sig || ''); // (01/12) + Bắc Lũng
    return m ? m[1] : '';
  };
  // ---------- 🤖 chạy liên tục (bạn yêu cầu 24/11: “tự động liên tục không được dừng; popup lỗi chưa dạy thì mới dừng; lỗi đã dạy thì làm đúng
  // quy trình”) – vai trò Chuyên viên, lần chạy do 🤖 tự bắt đầu: vướng ở MỘT TB → ⏸ tạm hoãn TB đó (lý do chung), đóng cửa sổ của TB đó, làm TB khác
  // lỗi CHUNG (mọi TB đều vướng) → vẫn dừng: chưa có dữ liệu, sai / chưa đặt tài khoản, trang không trả lời lệnh, tiện ích vừa tải lại,
  // không thấy ô tìm của danh sách, không cài được phần đưa file vào trang, bấm chuyển trang mà trang không chuyển
  // (25/11 – trang báo “Xác thực người dùng – Vui lòng xác nhận bạn không phải là người máy!” sau nút Cập nhật; bạn hỏi tiện ích tự giải được không
  // → KHÔNG: đó là chỗ VBDLIS kiểm tra có người thật). Tiện ích chỉ NHẬN RA ô xác thực (reCAPTCHA / hCaptcha / Turnstile) và hộp báo đó để dừng
  // đúng chỗ, kêu bạn, chờ bạn tự xác nhận rồi 🤖 làm tiếp. Không bấm vào ô xác thực, không bấm “Đóng” hộp báo
  const CAPTCHA_SEL = 'textarea[name="g-recaptcha-response"], textarea.g-recaptcha-response, textarea[name="h-captcha-response"], input[name="cf-turnstile-response"]';
  // null = trang không có ô xác thực; { solved } = đã / chưa xác nhận (ô trả lời có mã)
  function captchaState() {
    const resp = [...document.querySelectorAll(CAPTCHA_SEL)].filter((t) => !t.closest('#' + HOST_ID));
    const frames = [...document.querySelectorAll('iframe')].filter((f) => /recaptcha|hcaptcha|turnstile|captcha/i.test((f.getAttribute('src') || '') + ' ' + (f.title || '')) && shownEl(f));
    if (!resp.length && !frames.length) return null;
    return { solved: resp.some((t) => String(t.value || '').trim().length > 20) };
  }
  const NS_CAPTCHA = /khong phai (la )?nguoi may|xac thuc nguoi dung|not a robot|captcha/;
  const NS_GLOBAL = /chua co du lieu tb|tai khoan dang dang nhap|chua dat tai khoan|chua co tai khoan|khong chay duoc lenh|tien ich vua duoc tai lai|mat ket noi|khong thay o tim|khong cai duoc|ma trang khong chuyen/;
  // dừng vì BẠN (bấm ■ Dừng / tắt 🤖, vừa bấm – gõ trên trang, bạn chọn người khác ở cửa sổ chọn người, Chạy thử…) → không tạm hoãn TB
  const NS_USER = /^da dung theo yeu cau|ban vua bam|ban dang (thao tac|bam|go|tat|chon)|ban da chon|chay thu|trong cua so dang chon/;
  // lỗi chung không tự hết (tài khoản đăng nhập, chưa có dữ liệu / tài khoản trong cài đặt, tiện ích vừa tải lại) → 🤖 không tự chạy lại TB đó
  const NS_HARD = /chua co du lieu tb|tai khoan dang dang nhap|chua dat tai khoan|chua co tai khoan|khong chay duoc lenh|tien ich vua duoc tai lai/;
  // dừng do BẠN chủ ý (■ Dừng, Chạy thử, tắt 🤖, bạn chọn người khác ở cửa sổ chọn người) → 🤖 không tự chạy lại TB đó
  const NS_STOP = /^da dung theo yeu cau|chay thu|trong cua so dang chon|ban da chon|ban dang (tat|chon)/;
  const NS_MAX = 5; // 5 TB liên tiếp bị tạm hoãn vì vướng (không TB nào làm được bước nào ở giữa) → có thể trang đổi / mạng lỗi: tắt 🤖, kêu
  // lý do tạm hoãn CHUNG: tên bước đang làm (không chép chữ lỗi / tên người – lý do được lưu cả trong file sao lưu)
  // câu lỗi của lần chạy (ghi kèm dấu ⏸): gọn, bỏ dãy số dài (CCCD, số hồ sơ)
  const loiOf = (m) => String(m || '').replace(/\s+/g, ' ').replace(/\d{9,}/g, '…').trim().slice(0, 240);
  const nsReason = (c) => {
    let t = String((c && c.l && c.l.text) || '').replace(/\s+/g, ' ').trim();
    // chỉ tên bước: bỏ phần sau “ – ” (tên tài khoản nhận…), tên file quét, tên chủ, dãy số dài
    t = t.split(' – ')[0].replace(/^Tải lên .+$/, 'Tải lên file quét').replace(/^(Chủ \d+):.*$/, '$1').replace(/\d{9,}/g, '…');
    if (t.length > 80) t = t.slice(0, 80) + '…';
    return `🤖 vướng ở bước “${t || 'tự động'}” – xem dòng báo của lần chạy; sửa xong bỏ tạm hoãn để 🤖 làm lại`;
  };
  // hộp báo LỖI bạn đã dạy (tab Trường) vừa được bấm theo mẫu → bước đang làm chưa xong (không coi là đã qua): báo lỗi để TB này tạm hoãn
  // (1.22.21) câu trong hộp báo lỗi (số dài như CCCD che bớt) – để biết trang báo gì khi TB bị ⏸
  const boxSaid = (hit) => {
    const s = String(hit.text || '').replace(/\s+/g, ' ').replace(/\d{9,}/g, (d) => `…${d.slice(-4)}`).trim().slice(0, 140);
    return s && s !== hit.title ? ` (hộp ghi: ${s})` : '';
  };
  const taughtErr = (hit) =>
    new Error(`trang báo lỗi “${String(hit.title || '').slice(0, 60)}” – tiện ích đã bấm “${hit.btn}” ${hit.agree ? '(đồng ý hết)' : 'theo hộp bạn dạy'}; bước này chưa xong${boxSaid(hit)}`);
  // dấu tạm giữ đã được thả chưa (bạn đã tự làm bước tiện ích chờ)
  function holdFree(id, h) {
    if (h.kind === 'tt') {
      // chỉ khi BẠN bấm đúng nút của bước đó (Thực thi ở đúng bước / Thực hiện, Đồng ý của Trả hồ sơ) CHO ĐÚNG hồ sơ của TB này
      // (số biên nhận của hồ sơ lúc bạn bấm → đúng TB này); câu báo thành công chỉ tính khi đến SAU cú bấm đó
      // (không lấy câu báo của hồ sơ khác bạn vừa tự làm)
      const okRe = h.k === 'tra' ? /tra ho so/ : h.k === 'iso' ? /ket iso/ : /chuyen tiep|chuyen ho so|thuc thi/;
      const ul = USER.btnSo ? tbOfSo(USER.btnSo).list : [];
      const mine = USER.btnAt > h.at && ul.length === 1 && String(ul[0].tb) === String(id);
      const me = mine && (h.k === 'tra' || h.k === 'iso' ? /^(thuc hien|dong y)$/.test(USER.btn) : USER.btn === 'thuc thi' && (!h.st || USER.btnStep === h.st));
      if (!me) return false;
      const ok = toastsSince(USER.btnAt - 500).some((t) => toastOk(t) && okRe.test(t.text || ''));
      // bạn tự bấm: có câu báo thành công → ghi xong bước đó; chưa có → ghi “đang chuyển” (bước sau kiểm lại, không bấm lại). Kết ISO: chỉ thả dấu
      if (h.k && h.k !== 'iso') {
        const f0 = (S.stage[String(id)] || {}).fwd;
        // (1.22.18) Bắc Lũng như Việt Yên: chuyển bước 5 xong chưa phải ✓ – 🤖 còn Trả hồ sơ
        if (ok) {
          markStage(id, h.k, 'auto');
        }
        // dấu do bộ theo dõi cú bấm của bạn ghi (user) → để bộ theo dõi đó kết luận (Hủy / lỗi / xong), không ghi đè
        else if (!(f0 && f0.k === h.k && f0.user))
          setMark(id, 'fwd', { k: h.k, at: USER.btnAt || Date.now(), ...(toastsSince(USER.btnAt - 500).some(toastBad) ? { bad: 'err' } : {}) });
      }
      return true;
    }
    if (h.kind === 'don') return (S.lastMsg.don || 0) > h.at || (S.lastMsg.lt || 0) > h.at;
    return false;
  }
  // hộp CẢNH BÁO “HỒ SƠ CHƯA ĐÁP ỨNG LIÊN KẾT 3 KHỐI LIÊN KẾT KHÔNG GIAN – Thửa đất … không tồn tại dữ liệu không gian. Bạn có thật sự muốn
  // tiếp tục thực hiện kết ISO hay không?” (ĐỒNG Ý / KHÔNG) – bạn yêu cầu 24/11 (ảnh trang thật ở Kết ISO): “đồng ý và làm các bước bình thường”
  const LK3_DIALOGS = [{ re: 'lien ket 3 khoi.*tiep tuc', btn: ['Đồng ý', 'Có', 'OK'] }];
  // hộp hỏi của trang tiện ích được tự trả lời khi bật Tự động hết (chữ đã bỏ dấu)
  const AUTO_DIALOGS = [
    { re: 'cap nhat (lai )?dia chi tai san', btn: 'Đồng ý' },
    { re: 'giay to tuy than da ton tai', btn: 'Đồng ý' },
    ...LK3_DIALOGS,
  ];
  // hộp xác nhận ngay sau khi tiện ích bấm “Lưu hồ sơ” (VBDLIS thật, ảnh 22/11):
  // “XÁC NHẬN THÊM MỚI HỒ SƠ – Bạn có thật sự muốn thêm mới hồ sơ hay không?  ĐỒNG Ý / KHÔNG” → Đồng ý
  const LHS_DIALOGS = [...AUTO_DIALOGS, { re: '(xac nhan them moi ho so|that su muon them moi ho so)', btn: ['Đồng ý'] }];
  // hộp báo sau Lưu hồ sơ: số biên nhận đã được dùng cho hồ sơ khác (trang thật 23/11 – hồ sơ của số này đã có trên VBDLIS)
  // (27/11) chữ hộp do bộ điền đọc dính liền (“…tồn tạiĐỒNG Ý”) – không dùng \b ở cuối
  const SBN_USED = /da (duoc )?su dung cho ho so khac|ho so (nay )?da ton tai/;
  // hộp hỏi ngay sau khi tiện ích bấm “Thực hiện” ở cửa sổ “Kết ISO” (bạn bật “Tự Kết ISO”) → Đồng ý, chỉ 1 lần;
  // hộp báo lỗi / hộp khác → dừng chờ bạn
  const ISO_DIALOGS = [
    {
      re: '^(?!.*(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi|chua nhap|chua chon|bat buoc|khong co quyen|xoa)).*(xac nhan|ban co|co chac|chac chan|that su|co muon).*(ket iso|thuc hien)',
      btn: ['Đồng ý', 'Có', 'OK', 'Xác nhận'],
    },
  ];
  // hộp xác nhận khi tích “Đã xử lý” / Chuyển tiếp / Thực thi (bước chuyển tiếp bạn cho phép): chỉ hộp HỎI xác nhận việc đó
  const FWD_DIALOGS = [
    ...AUTO_DIALOGS,
    { re: '(ban co chac|co chac chan|xac nhan|co muon).*(chuyen tiep|thuc thi|da xu ly|xu ly xong|hoan thanh|chuyen ho so)', btn: ['Đồng ý', 'Có', 'OK', 'Xác nhận'] },
  ];
  // chuỗi tự điền (▶ / 🤖) phần kind → mọi mẫu tab Trường của phần đó (bộ điền chọn mẫu của đúng cửa sổ mở ra – mỗi cửa sổ một mẫu).
  // Màn hình Tiếp nhận: các bước Phường/Xã, Quy trình, Số biên nhận, Người nộp điền theo recepPlan (đã tính mẫu) – không qua đây
  function tplMsg(kind, values) {
    const ts = Object.values(S.tpl || {}).filter((t) => t && t.items && kind && (t.base || '') === kind);
    if (!ts.length) return { section: kind, values };
    return tplMsgOf(ts, kind, values).msg;
  }

  // ---------- đọc cây Chủ sử dụng / Thửa đất của cửa sổ “Nhập đơn đăng ký” ----------
  // VBDLIS ghi: “Bà: Nguyễn Thị Loan - Năm sinh:1957 - Địa chỉ: … - Số CCCD:027…”
  //             “22 (231) - Diện tích: 78.1 m² - Địa chỉ: …” (con: “LUC: - Số thứ tự:1 - Diện tích:78.1 m² - Thời hạn: …”)
  const digitsOf = (s) => String(s ?? '').replace(/\D/g, '');
  // so họ tên: không phân biệt hoa/thường, GIỮ dấu (Cừ ≠ Cử) nhưng không câu nệ chỗ đặt dấu thanh
  // (Thủy = Thuỷ, Hòa = Hoà, Thúy = Thuý): mỗi tiếng → chữ không dấu thanh + dấu thanh của tiếng đó
  const nameFold = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('vi');
  const TONE_MARKS = /[̣̀́̃̉]/g; // huyền, sắc, ngã, hỏi, nặng
  const toneFold = (s) =>
    nameFold(s)
      .normalize('NFD')
      .split(' ')
      .map((w) => w.replace(TONE_MARKS, '').normalize('NFC') + (w.match(TONE_MARKS) || []).sort().join(''))
      .join(' ');
  const thuaKey = (t) => idNorm(t.soTo) + '|' + idNorm(t.soThua);

  async function act(action, extra = {}) {
    const msg = { type: 'vbdlis-act', action, ...extra };
    // 🤖 bật: hộp hỏi bạn đã dạy (lấy hộp ở tab Trường, tích nút trả lời) được tự trả lời ở các chỗ tiện ích chờ / trả lời hộp hỏi.
    // Chỗ chỉ XEM hộp để biết trang báo gì (sau Xử lý hồ sơ, hộp thành công của Trả hồ sơ / Kết ISO…) gửi learned: [] → không bấm hộp đã dạy
    if (action === 'answerDialog' && hopTienTrinh()) return [{ ok: false, open: false }]; // [app] trang đang kiểm tra ngăn chặn: chờ, không trả lời
    if (action === 'answerDialog' && AUTO() && !msg.learned) msg.learned = learnedDialogs();
    const r = await send(msg);
    if (!r || !r.ok) throw new Error(friendly((r && r.error) || 'Không chạy được lệnh trên trang'));
    return (r.frames || []).filter(Boolean);
  }
  async function readField(label) {
    const f = (await act('readField', { label })).find((x) => x.ok);
    return f ? f.value : null;
  }
  async function fillSec(section, values, plain) {
    // cửa sổ “Nhập đơn đăng ký” có mẫu trường (tab Trường) → điền theo mẫu; plain: các bước màn hình Tiếp nhận (đã tính mẫu ở recepPlan)
    const r = await send({ type: 'vbdlis-fill', ...(plain ? { section, values } : tplMsg(section, values)) });
    if (!r || !r.ok) throw new Error(friendly((r && r.error) || 'Không chạy được'));
    const p = pickFrame(r, section);
    if (!p.f) throw new Error(p.err);
    return p.f;
  }
  // Báo lỗi nếu có ô chưa điền được
  function mustFill(f) {
    const bad = f.results.filter((x) => !x.ok);
    if (bad.length) throw new Error(bad.map((x) => `${x.name}: ${x.msg}`).join('; '));
    return f;
  }
  const shownEl = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const scanKindOf = (s) => {
    const n = ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ') + ' ';
    if (/ ddk | don dang ky /.test(n)) return 'don';
    if (/ tbxn | thong bao xac nhan /.test(n)) return 'tbxn';
    return '';
  };
  // các cặp “tờ.thửa” trong số biên nhận / tên file: “KH 2959.07777.254.10-254.11…” → ["254|10", "254|11"]
  const khPairs = (s) => {
    const m = /kh\s*2959\.07777\.([\d.\-]+)/i.exec(String(s || ''));
    if (!m) return null;
    return m[1]
      .replace(/[.\-]+$/, '')
      .split('-')
      .map((p) => p.split('.').filter(Boolean))
      .filter((p) => p.length === 2)
      .map(([to, th]) => idNorm(to) + '|' + idNorm(th));
  };
  // cửa sổ “Hồ sơ quét”: bảng “Danh sách tập tin” đang hiện (kể cả khi chưa có dòng nào)
  function hsqTable() {
    return (
      [...document.querySelectorAll('#tbDanhSachFile, table')].find(
        (t) => shownEl(t) && !t.closest('#' + HOST_ID) && (t.id === 'tbDanhSachFile' || t.querySelector('tbody tr input[type="file"]'))
      ) || null
    );
  }
  // các dòng của bảng “Danh sách tập tin” (null: cửa sổ “Hồ sơ quét” không mở)
  function scanRows() {
    const t = hsqTable();
    if (!t) return null;
    return [...t.querySelectorAll('tbody tr')]
      .map((tr) => {
        const input = tr.querySelector('input[type="file"]');
        if (!input) return null;
        const cells = [...tr.children].map((td) => (td.textContent || '').replace(/\s+/g, ' ').trim());
        const kind = scanKindOf(cells[2] || '') || scanKindOf(cells[0] || '');
        const btn = (re) => [...tr.querySelectorAll('a, button')].find((b) => re.test(b.id || '') || re.test(norm(b.textContent)));
        return {
          tr,
          input,
          id: input.getAttribute('data-id') || tr.getAttribute('data-id') || '',
          kind,
          label: cells[0] || cells[2] || '',
          upBtn: btn(/^btnUploadFile$|^tai len$/),
          uploaded: () => shownEl(btn(/^btnReviewFile|^xem tap tin$/)) || shownEl(btn(/^btnDeleteFile|^xoa tap tin$/)),
        };
      })
      .filter(Boolean);
  }
  const ringScan = (el, on) => {
    if (el) el.style.boxShadow = on ? '0 0 0 4px #f59e0b' : '';
  };
  // tô vàng một nút trong ms rồi bỏ – hủy hẹn giờ cũ của cùng nút
  const ringFor = (el, ms) => {
    if (!el) return;
    ringScan(el, true);
    clearTimeout(el.__vbdlisRingOff);
    el.__vbdlisRingOff = setTimeout(() => ringScan(el, false), ms);
  };
  // chờ tới khi cond() đúng (xem lại mỗi 250 ms); hết giờ → false; alive() ném lỗi khi bạn bấm Dừng
  const waitUntil = async (cond, ms, alive) => {
    const t0 = Date.now();
    for (;;) {
      if (!alive()) return false;
      try {
        if (cond()) return true;
      } catch (e) {}
      if (Date.now() - t0 >= ms * slowK()) return false;
      await new Promise((r) => setTimeout(r, 250));
    }
  };
  // bấm một nút / link của trang; nút là <a href=""> mà trang quên chặn thì không cho trang tải lại (chỉ cho đúng cú bấm này)
  const clickPage = (el) => {
    if (!(el instanceof HTMLAnchorElement)) return el.click();
    const noNav = (e) => {
      if (e.target === el || el.contains(e.target)) e.preventDefault();
    };
    window.addEventListener('click', noNav);
    try {
      el.click();
    } finally {
      window.removeEventListener('click', noNav);
    }
  };
  const visIn = (sel, scope = document) => [...scope.querySelectorAll(sel)].find((el) => shownEl(el) && !el.closest('#' + HOST_ID)) || null;
  const uniq = (a) => [...new Set(a || [])];
  const sameSet = (a, b) => {
    const x = uniq(a);
    const y = uniq(b);
    return x.length === y.length && x.every((v) => y.includes(v));
  };
  // bộ thửa (“tờ|thửa”) của một TB: theo số biên nhận (giống tên file quét), không có thì theo danh sách thửa
  const tbPairs = (x) => {
    const k = uniq(khPairs(x && x.soBienNhan) || []);
    return k.length ? k : uniq(((x && x.thua) || []).filter((t) => t && t.soTo && t.soThua).map(thuaKey));
  };
  // [app] bỏ file khỏi hàng chờ (đã đính xong / trang báo chưa ký số): app giữ file trên đĩa → bỏ khỏi hàng chờ trong trang và ghi
  // 'vtFileBo' { fileId: lúc bỏ } (vt-luu-ghi) – batDau sau không đưa lại file đó (trừ khi file mới hơn: luc > lúc bỏ)
  async function unqueueScan(ids) {
    ids = uniq(ids).filter(Boolean);
    if (!ids.length) return;
    const bo = (await rawStore.get('vtFileBo')).vtFileBo || {};
    const now = Date.now();
    ids.forEach((id) => (bo[id] = now));
    const keys = Object.keys(bo).sort((a, b) => bo[b] - bo[a]);
    keys.slice(2000).forEach((k) => delete bo[k]); // giữ 2000 file gần nhất
    await rawStore.set({ vtFileBo: bo });
    S.scanQ = S.scanQ.filter((x) => !ids.includes(x.id));
  }
  // [app] 04.12-6 (trang thật 01:17, TB 2711, 2776, 2787, 2790): Giấy tờ đính kèm lưu xong thì file đã ký của TB bị bỏ khỏi hàng chờ (vtFileBo) → khi
  // Lưu kho bị từ chối vì dòng có sẵn bản chưa ký, không còn file để thay. Đưa lại các file của TB này vào hàng chờ (file vẫn nằm trong thư mục TB)
  async function blRequeue(x) {
    const raw = VT_MEM.fileRaw && typeof VT_MEM.fileRaw === 'object' ? VT_MEM.fileRaw : {};
    const list = Array.isArray(raw[String(x && x.tb)]) ? raw[String(x.tb)] : [];
    if (!list.length) return 0;
    const bo = (await rawStore.get('vtFileBo')).vtFileBo || {};
    let n = 0;
    for (const f of list) if (f && f.id != null && bo[String(f.id)]) {
      delete bo[String(f.id)];
      n++;
    }
    if (n) await rawStore.set({ vtFileBo: bo });
    vtNhanFile(raw);
    return n;
  }

  // ----- các cửa sổ của tác vụ “Lưu kho hồ sơ quét” (đều ở khung chính, như bản ghi thao tác của bạn) -----
  // nút “Xử lý tác vụ” của một tác vụ trong cửa sổ Quy trình xử lý (theo mã tác vụ; không có thì theo tên)
  function qtTaskLink(code, name) {
    const a = visIn(`a.btnXuLyTacVu[data-actioncode="${code}"], .btnXuLyTacVu[data-actioncode="${code}"]`);
    if (a) return a;
    for (const tr of document.querySelectorAll('tr')) {
      if (tr.closest('#' + HOST_ID) || !shownEl(tr)) continue;
      if (![...tr.children].some((td) => norm(td.textContent) === norm(name))) continue;
      const b = [...tr.querySelectorAll('a, button')].find((x) => norm(x.textContent) === 'xu ly tac vu' && shownEl(x));
      if (b) return b;
    }
    return null;
  }
  const qtTaskCheck = (code) => visIn(`input[type="checkbox"][data-actioncode="${code}"]`);
  // nút “+” của cửa sổ Lưu kho đang hiện
  const luuKhoPlus = () => [...document.querySelectorAll('#btnAddHoSoQuet')].find((x) => shownEl(x) && !x.closest('#' + HOST_ID)) || null;
  // cửa sổ nào đang hiện (cửa sổ con trước): 'tthsq' Thông tin hồ sơ quét | 'hsq' Hồ sơ quét | 'luukho' | 'cndlpl' Cập nhật dữ liệu pháp lý |
  // 'quytrinh' | ''
  function scanScreen() {
    if (visIn('select[name="loaiHoSoQuet"]') && visIn('#btnLuuHoSoQuet')) return 'tthsq';
    if (visIn('#btnAddFileHoSoQuet') || visIn('#tbDanhSachFile')) return 'hsq';
    if (luuKhoPlus()) return 'luukho';
    if (visIn('#btnCapNhatDuLieuPhapLy') || visIn('a[href="#paneGiayChungNhanSBD"]')) return 'cndlpl';
    if (qtTaskLink('LuuKhoHoSoQuet', 'Lưu kho hồ sơ quét') || qtTaskLink('CapNhatDuLieuPhapLy', 'Cập nhật dữ liệu pháp lý')) return 'quytrinh';
    return '';
  }
  // tải 1 file lên 1 dòng: đặt sẵn file trong bảng điền → bấm “Tải lên” của dòng → móc đưa file vào thay hộp chọn file
  // → chờ dòng hiện “Xem tập tin”. Trang không nhận → nhờ bạn bấm “Tải lên” (file vẫn tự vào). File tạm bỏ ngay sau đó.
  // [app] file nằm trên đĩa của app (file ở đây chỉ là bản giữ chỗ – vtFileId(file) là mã file của app): thay “file đặt sẵn + móc trong trang”
  // bằng vt-tai-len – app bấm nút “Tải lên” của dòng (cú bấm thật) và đặt file vào hộp chọn file. Phần chờ / kiểm tra giữ như tiện ích.
  async function vtTaiLen(btn, fileId, ten) {
    const tok = 'vt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    try {
      btn.setAttribute('data-vt-up', tok);
    } catch (e) {
      return { ok: false, why: 'không đánh dấu được nút “Tải lên”' };
    }
    VT.nhapApp = Date.now() + 60000; // cú bấm thật của app – noteUserAct không tính là bạn thao tác
    try {
      const r = await vtGui('vt-tai-len', { chon: `[data-vt-up="${tok}"]`, fileId, ten: ten || '', tb: vtTbNow() });
      return r && r.ok ? { ok: true } : { ok: false, why: String((r && (r.why || r.error)) || 'app không đưa được file') };
    } finally {
      VT.nhapApp = Date.now() + 800;
      try {
        btn.removeAttribute('data-vt-up');
      } catch (e) {}
    }
  }
  async function uploadScanRow(row, file, c, stopIf) {
    const alive = () => {
      stopIf();
      return true;
    };
    const fileId = vtFileId(file); // [app]
    if (!fileId) throw new Error(`không biết file “${(file && file.name) || ''}” ở app – tiện ích không tự đưa file vào được`);
    const rowNow = () => (row.id && (scanRows() || []).find((r) => r.id === row.id)) || row;
    let why = '';
    try {
      const kyErr = () => {
        const kd = kySoDlg();
        if (!kd) return;
        const e = new Error('trang báo tập tin chưa được ký số');
        e.kySoDlg = kd;
        throw e;
      };
      // [app] bấm “Tải lên” (app) – took: app đã đặt file vào ô chọn file của trang (tiện ích: trang đã lấy file đặt sẵn)
      const press = async () => {
        stopIf();
        const btn = rowNow().upBtn;
        if (!(btn && shownEl(btn))) {
          why = 'không thấy nút “Tải lên” của dòng';
          return false;
        }
        const r = await vtTaiLen(btn, fileId, file.name);
        why = r.why || '';
        return r.ok;
      };
      let took = (await press()) || rowNow().uploaded() || !!kySoDlg();
      kyErr();
      if (!took && AUTO() && !S.opts.thuThucThi) {
        // 🤖 (soát 24/11): trang chưa nhận file → bấm “Tải lên” thêm 1 lần, chờ 8 giây; vẫn chưa → dừng TB này (🤖 tạm hoãn, làm TB khác) – không chờ bạn 20 phút
        await waitUntil(() => rowNow().uploaded() || !!kySoDlg(), 2000, alive);
        took = rowNow().uploaded() || !!kySoDlg() || (await press()) || rowNow().uploaded() || !!kySoDlg();
        kyErr();
        if (!took) throw new Error(`trang chưa nhận file quét (đã bấm “Tải lên” 2 lần${why ? ' – ' + why : ''}) – 🤖 không đứng chờ bạn`);
      }
      if (!took) throw new Error(`trang chưa nhận file quét${why ? ' – ' + why : ''}`); // [app] (tiện ích: 🤖 tắt → nhờ bạn bấm “Tải lên”) – app luôn 🤖
      c.wait('trang đang tải lên…');
      // [app] 03/12 19:19 (TB 1928; mã trang thật): tải hỏng → nút của dòng thành “Thử lại” + hộp báo (“Tải tập tin lên không thành công” hoặc câu của máy chủ)
      // → đồng ý hộp, tải lại tới 3 lần; không ngồi chờ 2 phút
      const hong = () => {
        const b = rowNow().upBtn;
        return !!b && shownEl(b) && /^thu lai$/.test(norm(b.textContent));
      };
      for (let lan = 1; ; lan++) {
        await sleep(500);
        const ra = () => rowNow().uploaded() || !!kySoDlg() || hong();
        // (1.22.16) hết 2 phút mà trang còn “Đang xử lý…” / đang tải → chờ tiếp (tới ~6 phút)
        let up = await waitUntil(ra, 120000, alive);
        for (const tU = Date.now(); !up && pageWorking() && Date.now() - tU < 240000; ) up = await waitUntil(ra, 10000, alive);
        kyErr();
        if (rowNow().uploaded() || !hong()) break;
        await waitUntil(() => !!pageDialog(), 2000, alive);
        kyErr();
        const d = pageDialog();
        const ct = d && d.box.querySelector('.jconfirm-content, .bootbox-body, .modal-body, .swal2-html-container');
        const cau = ct ? String(ct.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 150) : '';
        if (d) await act('answerDialog', { rules: [], learned: [], agreeAll: true });
        if (lan >= 3) throw new Error(`VBDLIS không nhận file 3 lần liền${cau ? ` (“${cau}”)` : ' (nút “Thử lại”)'}`);
        c.wait(`VBDLIS báo tải không thành công${cau ? ` (“${cau}”)` : ''} – tải lại lần ${lan + 1}/3…`);
        await waitUntil(() => !pageDialog(), 5000, alive);
        for (const tN = Date.now(); Date.now() - tN < lan * 5000; ) {
          alive();
          await sleep(400);
        }
        await press();
      }
      if (!rowNow().uploaded())
        throw new Error('2 phút chưa thấy tải xong – xem lại dòng này trên trang (Xem tập tin), rồi tắt rồi bật lại 🤖');
    } finally {
      document.querySelectorAll('[data-vt-up]').forEach((x) => x.removeAttribute('data-vt-up')); // [app]
    }
  }
  // hộp hỏi / thông báo của trang đang hiện (jconfirm, bootbox, swal…): { box, title, text, buttons }
  // [app] 03/12 17:55 (trang thật, TB 472, VBDLIS chậm): Đồng ý Trả hồ sơ xong, trang hiện hộp tiến trình “Kiểm tra ngăn chặn trả hồ sơ – Đang xử lý kiểm tra ngăn
  // chặn... 0% – Vui lòng không đóng cửa sổ này hoặc làm mới trang…” = trang đang làm → CHỜ, không phải hộp hỏi. Hiện liền quá 5 phút thì thôi coi là đang làm
  // 18:26 (TB 2967): mã trang thật – hộp là .modal #mdlProcess-… (có nút × = HỦY kiểm tra, không bấm) nằm TRONG cửa sổ Trả hồ sơ và luôn có sẵn (ẩn) ở đó → chỉ tính chữ
  // đang hiện, ở hộp trên cùng. Có ngăn chặn thì trang hỏi bằng hộp riêng “Cảnh báo ngăn chặn” (không phải hộp này)
  function hopTienTrinh() {
    const ds = [...document.querySelectorAll('.modal, [role="dialog"], .jconfirm-box, .bootbox .modal-content, .swal2-popup')].filter((m) => shownEl(m) && !m.closest('#' + HOST_ID));
    const b = ds.filter((m) => !ds.some((o) => o !== m && m.contains(o))).pop();
    const t = b ? [...b.querySelectorAll('*')].filter((e) => !e.children.length && shownEl(e)).map((e) => norm(String(e.textContent || '').replace(/\s+/g, ' '))) : [];
    if (!t.some((x) => /^vui long khong dong cua so nay/.test(x)) || !t.some((x) => /^dang (xu ly|kiem tra)/.test(x))) {
      S.ttTu = 0;
      return false;
    }
    if (!S.ttTu) S.ttTu = Date.now();
    return Date.now() - S.ttTu < 5 * 60000;
  }
  function pageDialog() {
    const boxes = [...document.querySelectorAll('.jconfirm-box, .bootbox .modal-content, .swal2-popup')].filter((b) => shownEl(b) && !b.closest('#' + HOST_ID));
    const b = boxes[boxes.length - 1];
    if (!b || hopTienTrinh()) return null; // [app]
    const title = ((b.querySelector('.jconfirm-title, .modal-title, .swal2-title') || {}).textContent || '').replace(/\s+/g, ' ').trim();
    const text = (b.textContent || '').replace(/\s+/g, ' ').trim();
    const buttons = [...b.querySelectorAll('button, .btn')].filter(shownEl);
    return { box: b, title, text, buttons };
  }
  // chữ NỘI DUNG của hộp (không dính tiêu đề / nút – hộp jconfirm dính liền chữ: “thong baoco loi…”), đã bỏ dấu
  function dlgBody(pd) {
    if (!pd || !pd.box) return '';
    const c = pd.box.querySelector('.jconfirm-content, .bootbox-body, .modal-body, .swal2-html-container, .swal2-content');
    return norm(String((c && c.textContent) || pd.text || '').replace(/\s+/g, ' '));
  }
  // tích ô “Đã xử lý” của một tác vụ (bạn cho phép): trang thường tự tích sau khi làm xong; chưa tích thì tiện ích tích
  async function tickTask(code, alive) {
    let chk = null;
    await waitUntil(() => (chk = qtTaskCheck(code)), 15000, alive);
    if (!chk) return 'chưa thấy ô “Đã xử lý” (cửa sổ Quy trình xử lý chưa mở lại) – bạn tự tích';
    await sleep(900); // trang có thể tự tích ngay sau khi mở lại
    chk = qtTaskCheck(code) || chk;
    if (chk.checked) return 'ô “Đã xử lý” đã được tích';
    if (!optOn('tuQT')) {
      ringScan(chk, true);
      setTimeout(() => ringScan(chk, false), 60000);
      return 'bạn tích ô “Đã xử lý” (tô vàng)';
    }
    chk.click(); // ô tích: bấm thường (không chặn hành động mặc định)
    await sleep(1200);
    const now = qtTaskCheck(code);
    if (now && now.checked) return 'đã tích “Đã xử lý”';
    const d = pageDialog();
    return d ? `trang hỏi “${(d.title || d.text).slice(0, 80)}” – bạn tự trả lời` : 'chưa tích được ô “Đã xử lý” – bạn tự tích';
  }
  // hộp “không cập nhật được gì” của tác vụ Cập nhật dữ liệu pháp lý (ảnh trang thật 24/11: “KHÔNG THỂ CẬP NHẬT DỮ LIỆU PHÁP LÝ – Thông tin đăng ký
  // chưa đáp ứng nhóm 1 …”; “không có … để cập nhật”). (26/11) không tạm hoãn nữa: đóng cửa sổ, tích “Đã xử lý”, làm tiếp (plNone)
  const PL_HOAN = /khong the cap nhat du lieu phap ly|chua dap ung nhom \d|khong co .{0,40}(de|can) cap nhat/;
  // hộp CHỈ BÁO như ảnh trang thật (một nút “ĐỒNG Ý”): đúng MỘT nút có chữ (Đồng ý / OK / Đóng), không có câu hỏi → được bấm.
  // Hộp hỏi (“?”, “có muốn”, “xác nhận”…) / nhiều nút → tiện ích không tự bấm (bấm Đồng ý ở hộp hỏi là đồng ý một việc bạn chưa cho)
  const plSole = (d) => {
    const btns = d.buttons.filter((b) => {
      const s = norm(b.value || b.textContent || '');
      return s && !/^[×x]$/.test(s);
    });
    const t = norm(`${d.title || ''} ${dlgBody(d)}`);
    return btns.length === 1 && /^(dong y|ok|dong)$/.test(norm(btns[0].value || btns[0].textContent || '')) && !/\?|co muon|co chac|ban muon|that su muon|hay khong|xac nhan/.test(t);
  };
  // (26/11 – bạn: “nếu ở đây mà không có gì thì tích cái ý là đã xử lý luôn rồi làm các bước như thường nếu các bước sau mà lỗi thì mới cho vào
  // tạm hoãn”) tác vụ Cập nhật dữ liệu pháp lý KHÔNG có gì cập nhật được – trang báo “Không thể cập nhật dữ liệu pháp lý” (d = hộp CHỈ BÁO, plSole)
  // hoặc tab “Thông tin sau biến động” trống (d = null):
  //  1) bấm “Đồng ý” của hộp, chờ hộp đóng; 2) đóng cửa sổ Cập nhật dữ liệu pháp lý (không lưu); 3) chờ cửa sổ Quy trình xử lý mở lại (có khi chậm –
  //  tới 15 giây) → người gọi tích “Đã xử lý” rồi làm tiếp như thường. KHÔNG tạm hoãn TB ở đây: bước sau lỗi thì 🤖 tạm hoãn như mọi lỗi khác.
  //  Hộp / cửa sổ không đóng được → dừng, báo bạn đóng giúp. Trả về chữ “đã làm gì”
  async function plNone(d, ctx, what) {
    const alive = () => {
      ctx.stopIf();
      return true;
    };
    const did = [];
    if (d) {
      // nút của hộp (hộp vừa vẽ lại → đọc lại hộp)
      let box = d;
      if (!box.buttons.some((b) => b.isConnected)) {
        const d1 = pageDialog();
        if (d1 && PL_HOAN.test(norm(`${d1.title} ${d1.text}`)) && plSole(d1)) box = d1;
      }
      const ok = box.buttons.find((b) => b.isConnected && /^(dong y|ok|dong)$/.test(norm(b.value || b.textContent || '')));
      if (ok) ok.click();
      if (!(await waitUntil(() => !pageDialog(), 5000, alive)))
        throw ask(`${what} – hộp báo của trang chưa đóng được: bạn đóng giúp rồi tắt rồi bật lại 🤖 (tiện ích sẽ tích “Đã xử lý”, làm tiếp)`, '');
      if (ok) did.push('đã bấm “Đồng ý”');
    }
    // cửa sổ Cập nhật dữ liệu pháp lý: theo tên; tên khác thì theo tên của cửa sổ có nút “Thực hiện” của tác vụ (#btnCapNhatDuLieuPhapLy)
    if (scanScreen() === 'cndlpl') {
      const top = (await act('modalState')).find((m) => m.open) || null;
      const k = top ? modalKey(top) : '';
      const own = visIn('#btnCapNhatDuLieuPhapLy') || visIn('a[href="#paneGiayChungNhanSBD"]');
      const ownM = own && own.closest('.modal, [role="dialog"]');
      const win = /^cap nhat du lieu phap ly/.test(k) ? '^cap nhat du lieu phap ly' : k && ownM && titleOf(ownM) === k ? '^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';
      if (win && (await act('closeTop', { win })).some((y) => y.ok)) await waitUntil(() => scanScreen() !== 'cndlpl', 5000, alive);
      if (scanScreen() === 'cndlpl')
        throw ask(`${what} – cửa sổ “Cập nhật dữ liệu pháp lý” chưa đóng được: bạn bấm “Đóng” giúp rồi tắt rồi bật lại 🤖 (tiện ích sẽ tích “Đã xử lý”, làm tiếp)`, '');
      did.push('đã đóng cửa sổ (không lưu)');
    }
    // Quy trình xử lý mở lại sau khi đóng cửa sổ tác vụ (có khi chậm)
    if (!(await waitUntil(() => scanScreen() === 'quytrinh' || pageDialog(), 15000, alive)) || scanScreen() !== 'quytrinh')
      throw ask(`${what} – đã đóng cửa sổ mà chưa thấy cửa sổ “Quy trình xử lý”: bạn mở lại Quy trình xử lý của hồ sơ này, tích “Đã xử lý” tác vụ 2 rồi tắt rồi bật lại 🤖`, '');
    await sleep(600); // trang vẽ xong cửa sổ
    return did.join(', ');
  }
  // hộp “Tập tin … chưa được ký số! Vui lòng ký số tập tin trước khi đính kèm!” ở cửa sổ Hồ sơ quét (bạn yêu cầu 24/11, ảnh trang thật):
  // bấm Đồng ý → Thoát cửa sổ Hồ sơ quét (không lưu) → ⏸ tạm hoãn TB, lý do là lỗi (chữ chung: loại tập tin DDK / TBXN – không chép tên tập tin)
  // → 🤖 đóng nốt cửa sổ (Lưu kho, Quy trình), về danh sách làm TB khác. Hộp có câu hỏi / nhiều nút, hoặc chưa biết chắc TB → dừng chờ bạn
  const KY_SO = /chua duoc ky so|ky so tap tin/;
  const kySoDlg = () => {
    const d = pageDialog();
    return d && KY_SO.test(norm(`${d.title || ''} ${d.text || ''}`)) ? d : null;
  };
  // ---------- Chuyển tiếp hồ sơ (Tự động hết – theo 6 ảnh của bạn, 22/11) ----------
  // Lưu hồ sơ → “Xử lý hồ sơ” → Quy trình chỉ có “Tiếp nhận hồ sơ”: tích Đã xử lý → Chuyển tiếp → chọn ĐÚNG tài khoản chuyên viên → Thực thi
  // → “Xử lý hồ sơ” → Quy trình “Nhập đăng ký” + “Giấy tờ đính kèm”: nhập đơn (Lưu thông tin đăng ký, Hoàn tất, Đóng) → tích cả 2
  // → Chuyển tiếp → chọn ĐÚNG tài khoản lãnh đạo → Thực thi → TB ◐ Đã tiếp nhận → TB chưa làm tiếp theo.
  // Quy trình 5 tác vụ (có Kết ISO): KHÔNG tự chuyển tiếp (chỉ làm tác vụ 2–3 như cũ).
  const btnText = (b) => norm((b && (b.value || b.textContent)) || '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const titleOf = (m) => {
    if (!m) return '';
    // ưu tiên phần tử tiêu đề (theo thứ tự này, không theo thứ tự trên trang – thanh đầu cửa sổ đứng trước tiêu đề của nó)
    for (const sel of ['.modal-title', '.ui-dialog-title', '.jconfirm-title', '.k-window-title', '.modal-header h4', '.modal-header h3', '.panel-heading .panel-title']) {
      const t = m.querySelector(sel);
      if (t) return norm(t.textContent).replace(/^[^a-z0-9]+/, '');
    }
    // chỉ có thanh đầu cửa sổ: bỏ nút × và chữ ẩn của nó (“Đóng” / “Close”) – không thì tên thành “đóng trả hồ sơ”
    const h = m.querySelector('.modal-header, .panel-heading');
    if (!h) return '';
    const c = h.cloneNode(true);
    c.querySelectorAll('button, .close, .sr-only, [aria-hidden="true"]').forEach((x) => x.remove());
    return norm(c.textContent).replace(/^[^a-z0-9]+/, '');
  };
  // cửa sổ “ma”: Bootstrap đã bỏ lớp in / show (đang đóng) hoặc gần như trong suốt – trên màn hình không còn thấy
  function modalPhantom(m) {
    if (m.classList.contains('modal') && m.classList.contains('fade') && !m.classList.contains('in') && !m.classList.contains('show')) return true;
    let op = 1;
    for (let e = m.querySelector('.modal-dialog, .modal-content') || m; e && e !== document.documentElement; e = e.parentElement) {
      const v = parseFloat(getComputedStyle(e).opacity);
      if (!isNaN(v)) op *= v;
    }
    return op < 0.1;
  }
  const shownModals = () =>
    [...document.querySelectorAll('.modal, [role="dialog"], .ui-dialog')].filter((m) => shownEl(m) && !m.closest('#' + HOST_ID) && !modalPhantom(m));
  // cửa sổ con thật sự đang hiện và có ô nhập (như bộ điền tính “cửa sổ đang mở”)
  const realModals = () =>
    outer(
      [...document.querySelectorAll('.modal, [role="dialog"], .ui-dialog, .k-window, .bootbox, .swal2-popup, .layui-layer')].filter(
        (m) => shownEl(m) && !m.closest('#' + HOST_ID) && !modalPhantom(m)
      )
    ).filter((m) => [...m.querySelectorAll('input:not([type=hidden]), select, textarea')].some((c) => shownEl(c) || (c.parentElement && shownEl(c.parentElement))));
  const outer = (ms) => ms.filter((m) => !ms.some((o) => o !== m && o.contains(m)));
  // nút “Xử lý hồ sơ” của màn hình hồ sơ đã lưu (ảnh 1) – ngoài cửa sổ con
  function btnXuLyHoSo() {
    const ok = (b) => b && shownEl(b) && !b.closest('#' + HOST_ID) && !b.closest('.modal, [role="dialog"]');
    const byId = [...document.querySelectorAll('#btnXuLyHoSo')].find(ok);
    if (byId) return byId;
    const c = [...document.querySelectorAll('a, button')].filter((b) => ok(b) && btnText(b) === 'xu ly ho so');
    return c.length === 1 ? c[0] : null;
  }
  // nút “Lưu hồ sơ” của màn hình tiếp nhận (ngoài cửa sổ con)
  function btnLuuHoSo() {
    return (
      [...document.querySelectorAll('a, button')].find(
        (b) => shownEl(b) && !b.closest('#' + HOST_ID) && !b.closest('.modal, [role="dialog"]') && btnText(b) === 'luu ho so'
      ) || null
    );
  }
  // link “Về trang tiếp nhận hồ sơ” (ảnh 1, góc dưới trái)
  function linkVeTiepNhan() {
    const c = [...document.querySelectorAll('a, button')].filter(
      (b) => shownEl(b) && !b.closest('#' + HOST_ID) && !b.closest('.modal, [role="dialog"]') && btnText(b) === 've trang tiep nhan ho so'
    );
    return c.length === 1 ? c[0] : null;
  }
  // cửa sổ “Quy trình xử lý” đang hiện
  function qtModal() {
    const ms = outer(shownModals().filter((m) => /^quy trinh xu ly\b/.test(titleOf(m))));
    if (ms.length) return ms[ms.length - 1];
    const tb = visIn('#bindQuyTrinhXuLy');
    return tb ? tb.closest('.modal, [role="dialog"]') : null;
  }
  // MỌI tác vụ của Quy trình (kể cả dòng đang bị ô tìm tác vụ ẩn):
  // { tr, name (cột Công việc), key, code (data-actioncode), link (Xử lý tác vụ), chk (ô Đã xử lý), shown }
  function qtRows(m) {
    const tbody = (m && (m.querySelector('#bindQuyTrinhXuLy') || m.querySelector('table tbody'))) || null;
    if (!tbody) return [];
    const table = tbody.closest('table');
    const heads = table ? [...table.querySelectorAll('thead th, thead td')].map((h) => norm(h.textContent)) : [];
    let iName = heads.findIndex((h) => /^cong viec\b/.test(h));
    if (iName < 0) iName = 1;
    return [...tbody.querySelectorAll(':scope > tr')]
      .map((tr) => {
        const cells = [...tr.children];
        const name = cells[iName] ? cells[iName].textContent.replace(/\s+/g, ' ').trim() : '';
        const chk = tr.querySelector('input[type="checkbox"]');
        const link = [...tr.querySelectorAll('a, button')].find((b) => btnText(b) === 'xu ly tac vu') || null;
        const code = (chk && chk.getAttribute('data-actioncode')) || (link && link.getAttribute('data-actioncode')) || '';
        return { tr, name, key: norm(name), code, link, chk, shown: shownEl(tr) };
      })
      .filter((r) => r.key && !/^(khong co du lieu|dang tai|loading)/.test(r.key));
  }
  // ô “Nhập tên tác vụ cần tìm…” của Quy trình – có chữ thì một số tác vụ đang bị ẩn
  const qtFilterText = (m) => {
    const i = m && [...m.querySelectorAll('input')].find((x) => /tac vu/.test(norm(x.placeholder || '')));
    return i ? String(i.value || '').trim() : '';
  };
  // tên tác vụ phải khớp CẢ CHUỖI (bỏ dấu); có data-actioncode thì mã cũng phải hợp với tên
  const QT_KIND = [
    { k: 'tn', name: 'tiep nhan ho so', code: /^tiepnhan/i },
    { k: 'nhap', name: 'nhap dang ky', code: /^nhapdangky$/i },
    { k: 'gt', name: 'giay to dinh kem', code: /^giaytodinhkem$/i },
    { k: 'pl', name: 'cap nhat du lieu phap ly', code: /^capnhatdulieuphaply$/i },
    { k: 'lk', name: 'luu kho ho so quet', code: /^luukhohosoquet$/i },
    { k: 'iso', name: 'ket iso', code: /^ketiso$/i },
    { k: 'tra', name: 'tra ho so', code: /^tra/i },
    { k: 'kd', name: 'ky duyet ho so', code: /^kyduyet/i }, // bước lãnh đạo (vai trò Lãnh đạo, như bản 0.9.3: KyDuyetHoSo)
  ];
  const qtKindOf = (r) => {
    const x = QT_KIND.find((q) => q.name === r.key);
    if (!x && /^kyduyethoso$/i.test(r.code || '') && /^ky duyet\b/.test(r.key)) return 'kd'; // tên “Ký duyệt …” khác chữ, mã đúng KyDuyetHoSo
    return x && (!r.code || x.code.test(r.code)) ? x.k : '';
  };
  // loại Quy trình (ảnh 2, 4, 7, 9 của bạn):
  //  'tn'  đúng 1 tác vụ “Tiếp nhận hồ sơ” → tích Đã xử lý, chuyển chuyên viên
  //  'cv'  đúng 2 tác vụ “Nhập đăng ký” + “Giấy tờ đính kèm” → nhập đơn, tích, chuyển lãnh đạo
  //  'kq'  đúng 5 tác vụ (Giấy tờ đính kèm, Cập nhật dữ liệu pháp lý, Lưu kho hồ sơ quét, Kết ISO, Nhập đăng ký)
  //        → tác vụ 2–3; tích đủ cả 5 (bạn đã Kết ISO) → chuyển bước “Trả kết quả”
  //  'tra' đúng 2 tác vụ “Kết ISO” + “Trả hồ sơ” → Trả hồ sơ (Thực hiện, Đồng ý)
  //  'la'  có tác vụ lạ / dòng không có ô Đã xử lý → tiện ích không tự chuyển; '' chưa có dòng nào
  function qtVariant(rows) {
    if (!rows.length) return '';
    const ks = rows.map((r) => (r.chk ? qtKindOf(r) : ''));
    if (ks.includes('')) return 'la';
    const exactly = (a) => ks.length === a.length && a.every((k) => ks.includes(k));
    if (exactly(['tn'])) return 'tn';
    if (exactly(['nhap', 'gt'])) return 'cv';
    if (exactly(['iso', 'tra']) || (isBL() && exactly(['tra']))) return 'tra';
    if (exactly(['kd'])) return 'kd'; // đúng 1 tác vụ “Ký duyệt hồ sơ” – vai trò Lãnh đạo: tích, chuyển bước 4
    if (exactly(['gt', 'pl', 'lk', 'iso', 'nhap'])) return 'kq';
    return 'la';
  }
  const qtSig = (rows) => rows.map((r) => `${r.key}:${r.chk ? (r.chk.checked ? 1 : 0) : '-'}`).join('|');
  // đọc Quy trình khi đã ổn định: 2 lần đọc cách 0,7 giây giống hệt nhau (trang nạp bảng chậm / còn bảng cũ)
  async function qtSettled(alive, ms = 20000) {
    const t0 = Date.now();
    let prev = '';
    for (;;) {
      if (!alive()) return null;
      const m = qtModal();
      const rows = m ? qtRows(m) : [];
      const sig = m && rows.length ? qtSig(rows) : '';
      if (sig && sig === prev) return { m, rows, v: qtVariant(rows) };
      prev = sig;
      if (Date.now() - t0 > ms * slowK()) return null;
      await sleep(700);
    }
  }
  // cửa sổ “Chọn người xử lý tác vụ tiếp theo” (ảnh 3, 6)
  const CHOOSER_MODAL = /^chon nguoi xu ly\b/;
  function chooserModal() {
    const ms = outer(shownModals().filter((m) => CHOOSER_MODAL.test(titleOf(m))));
    return ms.length ? ms[ms.length - 1] : null;
  }
  // tài khoản: so CẢ CHUỖI – bỏ dấu cách (cả NBSP), ký tự vô hình, không phân biệt hoa / thường
  const accNorm = (s) =>
    String(s || '')
      .normalize('NFC')
      .replace(/[​-‍﻿]/g, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  // ô bước nhận (vd. “2. Chuyên viên (Tiếp theo)”) + các dòng người nhận { tr, acc, name, unit, accCell }
  function chooserInfo(m) {
    const sel = [...m.querySelectorAll('select')].find((s) => shownEl(s) || (s.parentElement && shownEl(s.parentElement))) || null;
    const opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
    const step = opt ? opt.text.replace(/\s+/g, ' ').trim() : '';
    const loading =
      [...m.querySelectorAll('td')].some((c) => (c.colSpan || 1) > 1 && /dang tai|loading/.test(norm(c.textContent))) ||
      [...m.querySelectorAll('.dataTables_processing')].some(shownEl);
    // cột theo tiêu đề bảng (bảng có thể tách phần tiêu đề / phần thân cuộn được thành 2 bảng)
    const head = [...m.querySelectorAll('thead tr, tr')].find((tr) => [...tr.children].some((h) => /^ten tai khoan\b/.test(norm(h.textContent))));
    if (!head) return { sel, step, rows: [], loading };
    const heads = [...head.children].map((h) => norm(h.textContent));
    const iAcc = heads.findIndex((h) => /^ten tai khoan\b/.test(h));
    const iName = heads.findIndex((h) => /^ho (& |va )?ten\b/.test(h));
    const iUnit = heads.findIndex((h) => /^don vi\b/.test(h));
    const txt = (c) => (c ? c.textContent.replace(/\s+/g, ' ').trim() : '');
    const rows = [...m.querySelectorAll('tbody tr')]
      .map((tr) => {
        const cells = [...tr.children].filter((c) => c.tagName === 'TD');
        // dòng “Đang tải…”, “Không có dữ liệu” (1 ô gộp cột) / dòng thiếu cột → bỏ
        if (cells.length <= Math.max(iAcc, iName, iUnit) || cells.some((c) => (c.colSpan || 1) > 1)) return null;
        return { tr, acc: txt(cells[iAcc]), name: iName >= 0 ? txt(cells[iName]) : '', unit: iUnit >= 0 ? txt(cells[iUnit]) : '', accCell: cells[iAcc] };
      })
      .filter((r) => r && r.acc);
    return { sel, step, rows, loading };
  }
  // dấu “dòng đang được chọn” RÕ RÀNG: ô STT mất số thứ tự, thay bằng biểu tượng ✓ (ảnh 3); lớp selected / active / success…;
  // aria-selected; ô radio / checkbox của dòng đã chọn; biểu tượng fa-check… (không dùng màu nền – dễ nhầm khi chuột đang trỏ)
  // phần tử ĐANG HIỆN (không bị ẩn bằng CSS): trang có thể để sẵn số thứ tự + dấu ✓ ở mọi dòng, chỉ hiện một trong hai
  const visEl = (el) => {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    return el.getClientRects().length > 0;
  };
  // chữ đang hiện của một ô (bỏ phần tử con bị ẩn)
  function visText(el) {
    let t = '';
    for (const n of el.childNodes) {
      if (n.nodeType === 3) t += n.textContent;
      else if (n.nodeType === 1 && visEl(n)) t += visText(n);
    }
    return t;
  }
  // trang thật (23/11): dòng đã chọn chỉ có lớp “selectUser” (ô STT vẫn là số, không có ✓) – bản 0.9.3 kiểm đúng lớp này.
  // Trang thật (24/11, ảnh bạn gửi): dòng bạn chọn có MÀU XANH và ô STT thành dấu ✓ – mà tiện ích đếm cả dòng khác chỉ còn lớp (selectUser /
  // active / success…) là “đang chọn” → báo 2 dòng được chọn, không bấm Thực thi, đứng im. Nay xếp MỨC của dấu chọn, dòng “đang được chọn” là
  // các dòng ở mức CAO NHẤT có trong bảng:
  //  3 – ô STT mất số thứ tự, hiện dấu tích (✓ / biểu tượng check / ok)
  //  2 – dấu tích ở chỗ khác trong dòng, ô radio / checkbox đã tích, aria-selected, nền dòng (hoặc ô STT) màu xanh lá
  //  1 – chỉ có lớp (selected / selectUser / success / active…), hoặc ô STT là một biểu tượng khác
  const CHECK_CLS = /(^|[\s_-])(check|checked|ok|tick)([\s_-]|$)|fa-check|glyphicon-ok|check-circle|checkmark/;
  const sttCell = (tr) => [...tr.children].find((x) => x.tagName === 'TD') || null;
  // nền màu xanh lá (vd. #dff0d8 của dòng “success”) – màu nền trong suốt / xám / trắng thì không
  const greenBg = (el) => {
    if (!el) return false;
    const mm = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(getComputedStyle(el).backgroundColor || '');
    if (!mm || (mm[4] != null && +mm[4] < 0.2)) return false;
    const r = +mm[1];
    const g = +mm[2];
    const b = +mm[3];
    return g >= 120 && g >= r + 10 && g >= b + 10;
  };
  function rowMarkTier(tr) {
    const c = sttCell(tr);
    const noNum = !!c && !/\d/.test(visText(c));
    const icons = c ? [...c.querySelectorAll('i, svg, img, span, [class*="check"], [class*="icon"]')].filter(visEl) : [];
    const isCheck = (el) => CHECK_CLS.test(String(el.getAttribute('class') || '').toLowerCase()) || /[✓✔☑]/.test(el.textContent || '');
    if (noNum && (icons.some(isCheck) || /[✓✔☑]/.test(visText(c)))) return 3;
    if (
      [...tr.querySelectorAll('.fa-check, .fa-check-circle, .fa-check-circle-o, .fa-check-square, .fa-check-square-o, .glyphicon-ok, .glyphicon-check')].some(visEl) ||
      !!tr.querySelector('input[type="radio"]:checked, input[type="checkbox"]:checked') ||
      tr.getAttribute('aria-selected') === 'true' ||
      greenBg(tr) ||
      greenBg(c)
    )
      return 2;
    if (/(^|\s)(selected|selectuser|select-user|is-selected|selected-row|row-selected|active|success|highlight|chosen)(\s|$)/i.test(tr.className || '') || (noNum && icons.length))
      return 1;
    return 0;
  }
  // các dòng “đang được chọn”: dòng có dấu ở mức cao nhất trong bảng (không dòng nào có dấu → [])
  // [app] 04.12-13 (trang thật 07:07, TB 2432 / 2448 – chuyển bước 5): bảng người nhận #gridUser của VBDLIS có CSS “tr:hover .chkSelect hiện, .stt ẩn” →
  // dòng đang có CHUỘT nằm trên (bgi.thaoptp_baclung) trông y như dòng đã chọn (mức 3) → app tưởng 2 dòng được chọn, không Thực thi. Mã trang: bấm dòng = chỉ
  // một dòng mang lớp “selectUser”, nút Thực thi lấy người nhận ở “#gridUser tbody .selectUser” → ở bảng này lớp selectUser là dấu chọn thật (bỏ hiệu ứng rê chuột)
  const markedRows = (rows) => {
    if (rows.length && rows.every((r) => r.tr && r.tr.closest && r.tr.closest('#gridUser'))) return rows.filter((r) => /(^|\s)selectUser(\s|$)/.test(r.tr.className || ''));
    const t = rows.map((r) => rowMarkTier(r.tr));
    const top = Math.max(0, ...t);
    return top ? rows.filter((r, i) => t[i] === top) : [];
  };
  const chooserSig = (info) => (info.loading || !info.rows.length ? '' : `${norm(info.step)}#${info.rows.map((r) => accNorm(r.acc)).join(',')}`);
  // (26/11 – bạn, ảnh trang thật: bảng người nhận ghi “Không có dữ liệu”) bảng tài khoản đã tải xong mà TRỐNG (dòng “Không có dữ liệu”)
  const chooserEmpty = (m) =>
    !!m &&
    !chooserInfo(m).loading &&
    [...m.querySelectorAll('tbody tr')].some((tr) => shownEl(tr) && tr.children.length === 1 && /^(khong co du lieu|khong tim thay)/.test(norm(tr.textContent || '')));
  // đường link “Tải lại danh sách tài khoản” của cửa sổ chọn người
  const chooserReloadLink = (m) =>
    [...m.querySelectorAll('a, button, span, label')].find((b) => shownEl(b) && !b.querySelector('a, button') && /^tai lai danh sach tai khoan$/.test(btnText(b))) || null;
  // cửa sổ chọn người đọc xong (có người nhận, hoặc bảng trống – lần chạy sẽ bấm Tải lại danh sách tài khoản)
  const chooserReady = (m, info) => !!info && !info.loading && (info.rows.length > 0 || chooserEmpty(m));
  const CHOOSER_RELOAD_MAX = 3;
  let chooserWhy = ''; // lý do lần chờ cuối không xong (bảng vẫn trống sau khi tải lại…)
  const chooserNotReady = () => chooserWhy || 'danh sách người nhận chưa tải xong (hoặc còn đang thay đổi)';
  // danh sách người nhận đã ổn định: không còn “Đang tải…”, 2 lần đọc cách 0,7 giây giống hệt (bước + danh sách tài khoản).
  // (26/11) bảng tải xong mà “Không có dữ liệu” (1,5 giây) → bấm “Tải lại danh sách tài khoản” (bạn yêu cầu), chờ bảng tải lại; tối đa
  // CHOOSER_RELOAD_MAX lần – vẫn trống thì thôi (chooserWhy). info.reloads = số lần đã bấm
  async function chooserSettled(m, alive, ms = 15000) {
    let t0 = Date.now();
    let prev = '';
    let emptyAt = 0;
    let reloads = 0;
    chooserWhy = '';
    for (;;) {
      if (!alive()) return null;
      const info = chooserInfo(m);
      const sig = chooserSig(info);
      if (sig && sig === prev) return { ...info, reloads };
      prev = sig;
      if (!sig && chooserEmpty(m)) {
        if (!emptyAt) emptyAt = Date.now();
        else if (Date.now() - emptyAt >= 1500) {
          const a = chooserReloadLink(m);
          if (!a) {
            chooserWhy = 'bảng người nhận “Không có dữ liệu” và không thấy nút “Tải lại danh sách tài khoản” – bạn tải lại danh sách giúp';
            return null;
          }
          if (reloads >= CHOOSER_RELOAD_MAX) {
            chooserWhy = `bảng người nhận vẫn “Không có dữ liệu” sau ${reloads} lần bấm “Tải lại danh sách tài khoản” – bạn xem trên VBDLIS`;
            return null;
          }
          reloads++;
          setStatus(`Bảng người nhận “Không có dữ liệu” – tiện ích bấm “Tải lại danh sách tài khoản” (lần ${reloads}/${CHOOSER_RELOAD_MAX})…`);
          clickPage(a);
          emptyAt = 0;
          t0 = Date.now(); // chờ bảng tải lại từ đầu
        }
      } else emptyAt = 0;
      if (Date.now() - t0 > ms * slowK()) return null;
      await sleep(700);
    }
  }
  // chọn ĐÚNG MỘT dòng có Tên tài khoản = acc rồi kiểm tra CHỈ dòng đó có dấu chọn. Không gõ vào ô tìm kiếm (phím Enter có thể
  // làm trang chạy lệnh). Không thấy / thấy nhiều / không chắc đã chọn → { ok: false, why }
  async function pickAccount(m, acc, alive) {
    const want = accNorm(acc);
    let info = await chooserSettled(m, alive);
    if (!info) return { ok: false, why: chooserNotReady() };
    const hits = info.rows.filter((r) => accNorm(r.acc) === want);
    if (hits.length !== 1)
      return {
        ok: false,
        why: hits.length ? `thấy ${hits.length} dòng tài khoản “${acc}”` : `không thấy tài khoản “${acc}” trong danh sách người nhận (${info.rows.length} dòng)`,
      };
    if (!shownEl(hits[0].tr)) return { ok: false, why: `dòng tài khoản “${acc}” đang bị ẩn (ô tìm kiếm đang lọc?)` };
    try {
      hits[0].tr.scrollIntoView({ block: 'nearest' });
    } catch (e) {}
    const onlyMine = () => {
      const mk = markedRows(info.rows);
      return mk.length === 1 && accNorm(mk[0].acc) === want;
    };
    // đã được chọn sẵn đúng dòng (vd. trang chọn sẵn tài khoản của bạn) → không bấm nữa (bấm lại có thể bỏ chọn)
    if (!onlyMine()) {
      // [app] 04.12-7 (trang thật 02:01, TB 3858 – chuyển bước 5): bảng người nhận chọn NHIỀU (bấm = bật/tắt) và trang chọn sẵn một tài khoản khác →
      // bấm dòng mình thành 2 dòng có dấu, lần chạy lại bấm nữa thành bỏ chọn dòng mình. Nay: dòng khác đang có dấu chọn → bấm dòng đó để bỏ chọn trước
      // (mỗi tài khoản một lần, tối đa 3), dòng mình chưa có dấu mới bấm; vẫn chỉ “Thực thi” khi CHỈ dòng mình có dấu
      const mineOn = () => markedRows(info.rows).some((r) => accNorm(r.acc) === want);
      const boChon = new Set();
      for (let i = 0; i < 3; i++) {
        info = chooserInfo(m);
        const o = markedRows(info.rows).find((r) => accNorm(r.acc) !== want && !boChon.has(accNorm(r.acc)));
        if (!o || !shownEl(o.tr)) break;
        boChon.add(accNorm(o.acc));
        try {
          o.tr.scrollIntoView({ block: 'nearest' });
        } catch (e) {}
        (o.accCell || o.tr).click();
        await waitUntil(() => {
          info = chooserInfo(m);
          return !markedRows(info.rows).some((r) => accNorm(r.acc) === accNorm(o.acc));
        }, 3000, alive);
        await sleep(300);
      }
      info = chooserInfo(m);
      if (!onlyMine() && !mineOn()) {
        const me = info.rows.find((r) => accNorm(r.acc) === want) || hits[0];
        try {
          me.tr.scrollIntoView({ block: 'nearest' });
        } catch (e) {}
        (me.accCell || me.tr).click(); // bấm vào dòng như bạn bấm
        await waitUntil(() => {
          info = chooserInfo(m);
          return onlyMine();
        }, 5000, alive);
      }
    }
    await sleep(500); // trang có thể vẽ lại bảng sau khi chọn
    info = chooserInfo(m);
    if (!onlyMine()) {
      const mk = markedRows(info.rows);
      const mine = info.rows.find((r) => accNorm(r.acc) === want);
      const td = mine && [...mine.tr.children].find((x) => x.tagName === 'TD');
      // dòng khác cũng có dấu chọn: lớp + mã ô STT của dòng đó (để chỉnh tiện ích)
      const other = mk.find((r) => accNorm(r.acc) !== want);
      const otd = other && [...other.tr.children].find((x) => x.tagName === 'TD');
      return {
        ok: false,
        why: `đã bấm vào dòng “${acc}” nhưng không thấy dấu chọn rõ ràng (✓ ở cột STT / màu xanh / lớp selectUser…) CHỈ ở dòng đó (${mk.length} dòng có dấu chọn${
          mk.length ? ': ' + mk.map((r) => `${r.acc} (mức ${rowMarkTier(r.tr)})`).join(', ') : ''
        }) – không bấm Thực thi`,
        // để báo lỗi / chỉnh tiện ích: lớp của dòng + mã ô STT (không có tên, số giấy tờ)
        diag:
          `dòng của bạn: mức ${mine ? rowMarkTier(mine.tr) : '-'}, lớp “${(mine && mine.tr.className) || ''}”, ô STT: ${td ? td.outerHTML.replace(/\s+/g, ' ').slice(0, 300) : '(không có)'}` +
          (other ? ` | dòng khác: lớp “${other.tr.className || ''}”, ô STT: ${otd ? otd.outerHTML.replace(/\s+/g, ' ').slice(0, 300) : '(không có)'}` : ''),
      };
    }
    return { ok: true, row: info.rows.find((r) => accNorm(r.acc) === want), step: info.step };
  }
// @them 1.22.22 – Trả hồ sơ ở bước 5 (runTra của panel.js)
  // chữ hộp (bạn dạy) hiện sau Thực hiện Trả hồ sơ cho biết CHƯA xong
  const TAUGHT_BAD = /loi|that bai|khong thanh cong|chua thanh cong|khong the|khong duoc|chua duoc|vui long|de nghi|kiem tra lai|khong hop le|chua ky so/;
  // hộp hỏi ngay sau khi tiện ích bấm “Thực hiện” ở cửa sổ “Trả hồ sơ” → Đồng ý (bạn yêu cầu “bấm thực hiện rồi đồng ý”);
  // hộp báo lỗi (vui lòng…, không thể…, thất bại…) thì không
  // chỉ hộp HỎI xác nhận việc trả hồ sơ (vd. “Bạn có chắc chắn muốn trả hồ sơ này?”), chỉ 1 lần; hộp báo lỗi / hộp khác → dừng chờ bạn
  // (chữ của hộp gồm cả chữ trên nút, vd. “Đồng ý Hủy” – không loại chữ “hủy”)
  const TRA_DIALOGS = [
    {
      re: '^(?!.*(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi|chua nhap|chua chon|bat buoc|khong co quyen|xoa)).*(xac nhan|ban co|co chac|chac chan|that su|co muon).*(tra ho so|tra ket qua|thuc hien)',
      btn: ['Đồng ý', 'Có', 'OK', 'Xác nhận'],
    },
  ];
  // hộp báo trả hồ sơ thành công (nếu trang báo bằng hộp thay vì thông báo nổi) → Đóng
  const TRA_DONE_DIALOGS = [
    { re: '^(?!.*(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi)).*(thanh cong|da (duoc )?tra (ho so|ket qua))', btn: ['Đóng', 'OK', 'Đồng ý'] },
  ];
  // hộp báo Kết ISO thành công (nếu trang báo bằng hộp) → Đóng
  const ISO_DONE_DIALOGS = [
    { re: '^(?!.*(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi)).*(thanh cong|da ket iso)', btn: ['Đóng', 'OK', 'Đồng ý'] },
  ];
  const OVERLAY_CLS = ['modal', 'modal-backdrop', 'ui-widget-overlay', 'k-overlay', 'swal2-container', 'layui-layer-shade'];
  // để báo lỗi: các cửa sổ con đang có trên trang (tên, lớp, độ mờ) – kể cả cửa sổ “ma”
  function modalDiag() {
    const all = [...document.querySelectorAll('.modal, [role="dialog"], .ui-dialog, .bootbox, .swal2-popup')].filter((m) => shownEl(m) && !m.closest('#' + HOST_ID));
    return (
      all
        .slice(0, 5)
        .map((m) => {
          const cls = typeof m.className === 'string' ? m.className.trim().split(/\s+/).slice(0, 4).join('.') : '';
          return `“${(titleOf(m) || '?').slice(0, 30)}” .${cls} mờ=${getComputedStyle(m).opacity}${modalPhantom(m) ? ' (ma)' : ''}`;
        })
        .join(', ') || 'không có'
    );
  }
  // cửa sổ “Trả hồ sơ” (ảnh 10: Ghi chú, Thực hiện, Đóng)
  function traModal() {
    return taskWin(/^tra ho so\b/);
  }
  // cửa sổ “Kết ISO” (bạn bật “Tự Kết ISO”): nhận ra như cửa sổ Trả hồ sơ
  function isoModal() {
    return taskWin(/^ket iso\b/);
  }
  // cửa sổ tác vụ theo tiêu đề (re: chữ đã bỏ dấu)
  function taskWin(re) {
    const ms = outer(shownModals().filter((m) => re.test(titleOf(m))));
    if (ms.length) return ms[ms.length - 1];
    // dự phòng (trang thật 23/11: cửa sổ Trả hồ sơ hiện mà tiện ích không nhận ra theo khung chuẩn):
    // khối nhỏ nhất chứa nút “Thực hiện”, ô Ghi chú (textarea) và một tiêu đề khớp re (vd. bắt đầu bằng “Trả hồ sơ”)
    for (const b of document.querySelectorAll('button, a, input[type="button"], input[type="submit"]')) {
      if (b.closest('#' + HOST_ID) || !shownEl(b) || btnText(b) !== 'thuc hien') continue;
      for (let e = b.parentElement, k = 0; e && e !== document.body && k < 10; e = e.parentElement, k++) {
        if (!e.querySelector('textarea')) continue;
        const head = [...e.querySelectorAll('h1, h2, h3, h4, h5, .modal-title, .panel-title, [class*="title"], [class*="header"], [class*="heading"]')].find(
          (hh) => shownEl(hh) && re.test(norm(hh.textContent || '').replace(/^[^a-z0-9]+/, ''))
        );
        if (head) return e;
        break; // khối nhỏ nhất có ô Ghi chú mà không có tiêu đề khớp → không phải cửa sổ này
      }
    }
    return null;
  }
  // để báo lỗi khi không nhận ra cửa sổ Trả hồ sơ: các cửa sổ / khối đang hiện có nút “Thực hiện” (thẻ, lớp, tiêu đề)
  function traDiag() {
    const out = [];
    for (const b of document.querySelectorAll('button, a, input[type="button"], input[type="submit"]')) {
      if (b.closest('#' + HOST_ID) || !shownEl(b) || btnText(b) !== 'thuc hien') continue;
      const w = b.closest('.modal, [role="dialog"], .ui-dialog, .k-window, .bootbox, .swal2-popup, .layui-layer, .panel, form') || b.parentElement;
      const cls = w && typeof w.className === 'string' ? w.className.trim().split(/\s+/).slice(0, 4).join('.') : '';
      const hd = w ? (w.querySelector('.modal-header, .modal-title, [class*="title"], [class*="header"], h4, h3') || {}).textContent || '' : '';
      out.push(`${w ? w.tagName.toLowerCase() : '?'}.${cls} tiêu đề “${String(hd).replace(/\s+/g, ' ').trim().slice(0, 40)}” ô Ghi chú: ${w && w.querySelector('textarea') ? 'có' : 'không'}`);
    }
    return out.slice(0, 3).join(' | ') || 'không thấy nút “Thực hiện” nào';
  }
  const isoAuto = () => AUTO(); // [app] Kết ISO luôn tự động (bạn chốt 02/12)
  const noteQtSo = () => {}; // [app] chỉ bảng điền dùng
  const listDiag = () => ''; // [app]
  const qtLeave = async () => false; // [app] Kết ISO luôn tự động
  const tplChainExtras = async () => ''; // [app] không có mẫu tab Trường
// @het
  // lần cuối BẠN bấm / gõ trên trang (không tính bảng điền) – tiện ích không bấm nút quan trọng ngay lúc bạn đang thao tác
  const USER = { at: 0, btn: '', btnAt: 0, btnStep: '' };
// @thay noteUserAct,noteUserView
  // [app] bạn bấm / gõ trên trang (cú bấm THẬT – e.isTrusted) → USER.at (🤖 chờ bạn ngưng như tiện ích); nút bạn bấm → USER.btn / btnAt /
  // btnStep (Thực thi ở cửa sổ chọn người). Bỏ phần Việt Yên của noteUserAct (Trả hồ sơ, tự ghi chuyển lãnh đạo khi BẠN bấm Thực thi) và
  // “tắt dấu !” (app tự lo vt-cho-ban / vt-het-cho). Cú bấm thật do APP làm (vt-tai-len: VT.nhapApp) không tính.
  const noteUserAct = (e) => {
    if (!e.isTrusted || Date.now() < (VT.nhapApp || 0)) return;
    const t = e.target;
    if (t === host || (t && t.closest && t.closest('#' + HOST_ID))) return;
    USER.at = Date.now();
    const key = e.type === 'keydown' ? String(e.key || '') : '';
    // Esc, hoặc bấm ra nền ngoài cửa sổ = đóng cửa sổ / hộp (tiện ích đang Trả hồ sơ: cửa sổ đóng vì bạn → không coi là đã trả)
    const closeAct = /^(Escape|Esc)$/.test(key) || (!key && t && t.classList && OVERLAY_CLS.some((c) => t.classList.contains(c)));
    if (closeAct) S.traCloseAt = Date.now();
    // bấm vào cửa sổ Trả hồ sơ (trừ nút Thực hiện / Đồng ý, ô Ghi chú) hoặc vào nút đóng kiểu khác (× / .close / data-dismiss…) → có thể bạn đóng cửa sổ
    if (!key && t && t.closest) {
      try {
        const tmC = traModal();
        const bt = t.closest('button, a, .btn');
        const inTra = !!tmC && tmC.contains(t) && !t.closest('textarea, input, select') && !(bt && /^(thuc hien|dong y|co|ok|xac nhan)$/.test(btnText(bt)));
        const closeEl = t.closest('.close, [data-dismiss], [data-bs-dismiss], [aria-label*="close" i], [aria-label*="đóng" i], .fa-times, .fa-close, .jconfirm-closeIcon');
        if (inTra || closeEl) S.traCloseAt = Date.now();
      } catch (e) {}
    }
    const b = key && !/^(Enter| |Spacebar)$/.test(key) ? null : t && t.closest && t.closest('button, a, .btn');
    if (b) {
      USER.btn = btnText(b);
      USER.btnAt = Date.now();
      if (/^(dong|khong|huy|thoat|bo qua|close|cancel|x|)$/.test(USER.btn)) S.traCloseAt = Date.now(); // nút đóng / hủy / ×
      USER.btnStep = '';
      if (USER.btn === 'thuc thi') {
        try {
          const cm = chooserModal();
          if (cm && cm.contains(b)) USER.btnStep = norm(chooserInfo(cm).step);
        } catch (e2) {}
      }
    }
  };
  document.addEventListener('pointerdown', noteUserAct, true);
  document.addEventListener('keydown', noteUserAct, true);
  // (soát 24/11) lăn / rê chuột trên trang = bạn đang xem: chỉ dùng cho 🤖 tự làm tiếp / rời cửa sổ (không tính là bấm / gõ)
  const noteUserView = (e) => {
    if (!e.isTrusted || Date.now() < (VT.nhapApp || 0)) return; // [app]
    const t = e.target;
    if (t === host || (t && t.closest && t.closest('#' + HOST_ID))) return;
    USER.viewAt = Date.now();
  };
  document.addEventListener('wheel', noteUserView, { capture: true, passive: true });
  document.addEventListener('mousemove', noteUserView, { capture: true, passive: true });
  // [app] trang bắt đầu chuyển (link vừa bấm có tác dụng) – goAndWait (tiện ích: window beforeunload, kèm lưu mẫu tab Trường)
  window.addEventListener('beforeunload', () => {
    S.leaving = Date.now();
  });
  // ngay trước khi bấm Thực thi – KHÔNG có await giữa kiểm tra và bấm: đúng cửa sổ, đúng bước, CHỈ dòng tài khoản đó được chọn,
  // không có hộp hỏi, bạn không vừa thao tác / tự bấm Thực thi. Trả '' khi đã bấm, ngược lại là lý do không bấm
  function chooserFinalClick(m, acc, st) {
    if (!(m.isConnected && shownEl(m)) || chooserModal() !== m) return 'cửa sổ chọn người đã đổi / đã đóng';
    const info = chooserInfo(m);
    if (norm(info.step) !== st) return `bước nhận đã đổi thành “${info.step}”`;
    const mk = markedRows(info.rows);
    if (!(mk.length === 1 && accNorm(mk[0].acc) === accNorm(acc))) return 'dòng được chọn đã đổi';
    if (pageDialog()) return 'trang đang hiện hộp hỏi';
    if (Date.now() - USER.at < 2000) return 'bạn vừa bấm / gõ trên trang';
    // bạn đã tự bấm “Thực thi” ở cửa sổ chọn người của ĐÚNG bước này (60 giây) → không bấm lần nữa (tránh chuyển 2 lần).
    // Bạn tự bấm “Chuyển tiếp” để mở cửa sổ thì vẫn bấm Thực thi (ảnh 14: trước đây dừng “bạn vừa tự bấm Chuyển tiếp”)
    if (Date.now() - USER.btnAt < 60000 && USER.btn === 'thuc thi' && USER.btnStep && USER.btnStep === st) return 'bạn vừa tự bấm “Thực thi” ở bước này';
    const go = [...m.querySelectorAll('button, a')].find((b) => shownEl(b) && (b.id === 'btnExecuteCommand' || btnText(b) === 'thuc thi'));
    if (!go) return 'không thấy nút “Thực thi”';
    clickPage(go);
    return '';
  }
  // Số biên nhận ở nhãn “Số biên nhận” trên trang (ngoài cửa sổ con, ngoài bảng điền, bỏ link “Lấy lại thông tin biên nhận”).
  // Không lấy chữ “KH …” bất kỳ (danh sách thông báo, danh sách hồ sơ… có thể có số của hồ sơ khác)
  function labelDossierNumbers() {
    if (isBL()) return blLabelNumbers(); // (01/12) Bắc Lũng: số 15 chữ số VBDLIS cấp
    const SKIP = '.modal, [role="dialog"], .toast, #toast-container, .notifyjs-corner, .notifyjs-container, .jconfirm, .dropdown-menu, #' + HOST_ID;
    const KH = /KH\s*2959\.07777\.[\d.\-]+/i;
    const clean = (s) => s.replace(/\s+/g, ' ').replace(/[.\-]+$/, '').toUpperCase();
    const ok = (el) => !!el && !el.closest(SKIP) && shownEl(el);
    const textOfBox = (el) => {
      const c = el.cloneNode(true);
      c.querySelectorAll('#btnBindInfoLastBienNhan, a, button').forEach((x) => /lay lai thong tin bien nhan/.test(norm(x.textContent)) && x.remove());
      return (c.textContent || '').replace(/\s+/g, '');
    };
    const vals = new Set();
    for (const lab of document.querySelectorAll('label, span, div, td, th, b, strong, p, dt')) {
      if (lab.children.length > 1 || !/^so bien nhan$/.test(norm(lab.textContent).replace(/[:\s]+$/, '')) || !ok(lab)) continue;
      let hit = null;
      for (let sib = lab.nextElementSibling, k = 0; sib && k < 3 && !hit; sib = sib.nextElementSibling, k++)
        hit = KH.exec(khNorm(textOfBox(sib)).replace(/\s+/g, '').replace(/^KH/i, 'KH '));
      if (hit) vals.add(clean(hit[0]));
    }
    return [...vals];
  }
  // Số biên nhận của hồ sơ đang mở: ô “Số biên nhận” (màn hình hồ sơ) hoặc chữ ngay sau nhãn “Số biên nhận” (danh sách hồ sơ thụ lý)
  async function dossierSo() {
    if (isBL()) return blDossierSo(); // (01/12) Bắc Lũng: số 15 chữ số VBDLIS cấp
    let v = '';
    try {
      v = (await readField('Số biên nhận')) || '';
    } catch (e) {}
    if (!/KH\s*2959\.07777\.\d/i.test(v)) {
      const nums = labelDossierNumbers();
      v = nums.length === 1 ? nums[0] : '';
    }
    // Danh sách hồ sơ thụ lý (trang thật không có nhãn “Số biên nhận”): danh sách đang lọc còn ĐÚNG 1 hồ sơ → số của hồ sơ đó
    if (!v && onListPage()) {
      const rows = listDataRows();
      const nums = [...new Set(rows.map((r) => soKey(rowSo(r))).filter(Boolean))];
      if (rows.length === 1 || (rows.length > 1 && nums.length === 1)) v = rowSo(rows[0]);
      else if (S.listPick && Date.now() - S.listPick.at < 3 * 60 * 1000) {
        // danh sách có nhiều hồ sơ (trang tìm theo “chứa chữ”): CHỈ MỘT dòng đang được chọn và đó là dòng tiện ích vừa bấm (đúng số)
        const sel = rows.filter(rowSelected);
        if (sel.length === 1 && soKey(rowSo(sel[0])) === soKey(S.listPick.so)) v = rowSo(sel[0]);
      }
    }
    return String(v).replace(/\s+/g, ' ').replace(/[.\-]+$/, '').trim();
  }
  // TB có đúng bộ tờ.thửa của số biên nhận
  function tbOfSo(so) {
    if (isBL()) return { pairs: [], list: blTbsOfSo(blSoKey(so)) }; // (01/12) Bắc Lũng: theo số đã đọc lại / cột Số biên nhận (số không có tờ.thửa)
    const p = uniq(khPairs(so) || []);
    return { pairs: p, list: p.length ? S.data.filter((x) => sameSet(tbPairs(x), p)) : [] };
  }
  // dòng của hồ sơ trong “Danh sách hồ sơ thụ lý” (ảnh 7, 8): dòng bảng có số biên nhận đúng bộ tờ.thửa của TB
  // chữ của một dòng / khối để đọc số biên nhận: nối số bị xuống dòng sau dấu “-” / “.” (vd. “…255.198-⏎255.136”), gộp dấu cách
  function khText(el) {
    return khNorm((el && el.textContent) || '');
  }
  // bỏ ký tự ẩn (ngắt dòng mềm, khoảng trắng rộng 0…), đổi các loại gạch về “-”, nối số xuống dòng sau “-” / “.”, gộp dấu cách
  function khNorm(s) {
    return String(s || '')
      .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .replace(/([.\-])\s+(?=\d)/g, '$1')
      .replace(/\s+/g, ' ');
  }
  // ---------- Danh sách hồ sơ thụ lý (thanh trái “Xử lý công việc”, ảnh 15–17): tìm hồ sơ theo Số biên nhận ----------
  // chữ gợi ý của ô nhập (chữ mờ / aria-label / title), đã bỏ dấu
  const inputHint = (i) => norm([i.placeholder, i.getAttribute('aria-label'), i.title].filter(Boolean).join(' '));
  // nút 🔍 cạnh ô tìm (trong 3 lớp khung bao quanh ô): biểu tượng search / tên “Tìm (kiếm)”
  function searchBtnNear(input) {
    for (let box = input.parentElement, k = 0; box && k < 3; box = box.parentElement, k++) {
      const b = [
        ...box.querySelectorAll('button, a, .btn, [role="button"], input[type="button"], input[type="submit"], .input-group-addon, .input-group-text'),
      ].find(
        (el) =>
          el !== input &&
          !el.contains(input) &&
          shownEl(el) &&
          (!!el.querySelector('.fa-search, .glyphicon-search, .icon-search, [class*="fa-search"]') ||
            /(^|\s)(fa-search|glyphicon-search)(\s|$)/.test(el.className || '') ||
            /^tim( kiem)?$/.test(norm(el.title || el.getAttribute('aria-label') || el.value || el.textContent || '')))
      );
      if (b) return b;
    }
    return null;
  }
  // ô tìm “Số biên nhận” của Danh sách hồ sơ thụ lý: chữ mờ CÓ “số biên nhận” (ngoài cửa sổ con, ngoài bảng điền).
  // Nhiều ô như vậy → ô có nút 🔍 bên cạnh (đúng 1 ô)
  function sbnSearch() {
    const ins = [...document.querySelectorAll('input')]
      .filter(
        (i) =>
          /^(text|search|)$/.test(i.type || '') &&
          !i.closest('#' + HOST_ID) &&
          !i.closest('.modal, [role="dialog"]') &&
          /so bien nhan/.test(inputHint(i)) &&
          shownEl(i)
      )
      .map((input) => ({ input, btn: searchBtnNear(input) }));
    if (ins.length === 1) return ins[0];
    const withBtn = ins.filter((x) => x.btn);
    if (withBtn.length === 1) return withBtn[0];
    if (ins.length) return null;
    // chữ gợi ý của ô tìm không có “số biên nhận” → ô chữ có nút 🔍 cạnh, nằm TRÊN bảng danh sách hồ sơ (không phải ô tìm ở thanh trên cùng)
    const box = listBox();
    if (!box) return null;
    const top = box.getBoundingClientRect().top;
    const near = [...document.querySelectorAll('input')]
      .filter(
        (i) =>
          /^(text|search|)$/.test(i.type || '') &&
          !i.closest('#' + HOST_ID) &&
          !i.closest('.modal, [role="dialog"], header, nav, .navbar, .main-header, aside, .sidebar, .main-sidebar, .left-side, [class*="sidebar"]') &&
          shownEl(i) &&
          i.getBoundingClientRect().bottom <= top + 5
      )
      .map((input) => ({ input, btn: searchBtnNear(input) }))
      .filter((x) => x.btn);
    return near.length === 1 ? near[0] : null;
  }
  // màn hình hồ sơ / tiếp nhận: có nhãn “Người nộp hồ sơ” đang hiện (trang danh sách thì không)
  const hasNguoiNopLabel = () =>
    [...document.querySelectorAll('label')].some(
      (l) => !l.closest('#' + HOST_ID) && !l.closest('.modal, [role="dialog"]') && /^nguoi nop ho so\b/.test(norm(l.textContent || '')) && shownEl(l)
    );
  // đang ở trang Danh sách hồ sơ thụ lý: có ô tìm “Số biên nhận”, KHÔNG có nhãn “Người nộp hồ sơ”, và có nút “Xử lý hồ sơ”
  // (hoặc cột “Thông tin hồ sơ” / tiêu đề “Danh sách hồ sơ thụ lý”)
  function onListPage() {
    if (hasNguoiNopLabel()) return false;
    // không có ô tìm nhận ra được → vẫn là trang danh sách nếu có bảng danh sách hồ sơ (cột Thông tin hồ sơ / biên nhận / luân chuyển) + nút Xử lý hồ sơ
    if (!sbnSearch()) return !!listBox() && !!btnXuLyHoSo();
    if (btnXuLyHoSo()) return true;
    return [...document.querySelectorAll('th, thead td, [role="columnheader"], h1, h2, h3, h4, .page-title, .content-header, header span, .navbar span')].some(
      (el) => !el.closest('#' + HOST_ID) && /^(thong tin ho so|danh sach ho so thu ly)$/.test(norm(el.textContent || '')) && shownEl(el)
    );
  }
  // bảng danh sách hồ sơ: hàng tiêu đề có cột “Thông tin hồ sơ” + “Thông tin biên nhận” / “Thông tin luân chuyển” (ảnh 22/11).
  // DataTables cuộn (tiêu đề, thân là 2 bảng riêng) → bảng thân. Không thấy → null (tìm dòng trên cả trang như trước)
  function listBox() {
    const c = S.listBoxCache;
    if (c && Date.now() - c.at < 1500 && (!c.el || c.el.isConnected)) return c.el;
    const el = findListBox();
    S.listBoxCache = { at: Date.now(), el };
    return el;
  }
  function findListBox() {
    // trang thật (bản ghi thao tác 22/11): bảng danh sách hồ sơ thụ lý là table#tblTraCuuHoSoTiepNhan (tiêu đề cột là thanh div riêng)
    const real = document.getElementById('tblTraCuuHoSoTiepNhan');
    if (real && shownEl(real) && !real.closest('#' + HOST_ID)) return real;
    const ok = (h) => !h.closest('#' + HOST_ID) && !h.closest('.modal, [role="dialog"]') && /^thong tin ho so$/.test(norm(h.textContent || '').trim()) && shownEl(h);
    const boxOf = (h) => {
      const hr = h.closest('tr, [role="row"]');
      if (!hr || !/thong tin (bien nhan|luan chuyen)/.test(norm(hr.textContent || ''))) return null;
      const t = h.closest('table, [role="grid"], [role="table"]');
      if (!t) return null;
      const w = t.closest('.dataTables_scrollHead') ? t.closest('.dataTables_scroll, .dataTables_wrapper') : null;
      const body = w && w.querySelector('.dataTables_scrollBody table');
      return body || t;
    };
    for (const h of document.querySelectorAll('th, thead td, [role="columnheader"]')) {
      const b = ok(h) && boxOf(h);
      if (b) return b;
    }
    // tiêu đề cột không phải th (vd. hàng tiêu đề là td trong tbody) → ô td có đúng chữ “Thông tin hồ sơ”
    for (const h of document.querySelectorAll('td')) {
      const b = h.children.length <= 1 && ok(h) && boxOf(h);
      if (b) return b;
    }
    return null;
  }
  // dòng nhãn – giá trị “Số biên nhận | KH …” (khung Thông tin hồ sơ bên phải), không phải dòng hồ sơ của danh sách.
  // (trang thật 23/11: nhãn và số dính liền “Số biên nhậnKH 2959…” → trước đây bị tính là dòng hồ sơ thứ 2)
  function isLabelRow(r) {
    if (/^so bien nhan/.test(norm(r.textContent || '').trim())) return true;
    return [...r.querySelectorAll('td, th, dt, dd, label, span, div, b, strong, p')].some(
      (e) => e.children.length <= 1 && /^so bien nhan\s*:?$/.test(norm(e.textContent || '').trim())
    );
  }
  // các dòng cùng ĐÚNG một số biên nhận: cùng MỘT hồ sơ hiện 2 lần (bảng cố định cột, dòng chi tiết…) → giữ dòng chính (nhiều ô nhất);
  // ngày giờ tiếp nhận khác nhau → 2 hồ sơ thật trùng số → giữ cả (tiện ích không chọn)
  function groupSame(ex) {
    if (ex.length <= 1) return ex;
    const tnOf = (r) => ((/tiep nhan:?\s*(\d{1,2}\/\d{1,2}\/\d{4}(\s+\d{1,2}:\d{2})?)/.exec(norm(r.textContent || '')) || [])[1] || '').trim();
    if (new Set(ex.map(tnOf).filter(Boolean)).size > 1) return ex;
    const cellsOf = (r) => r.querySelectorAll('td, [role="gridcell"], [role="cell"]').length;
    return [ex.slice().sort((a, b) => cellsOf(b) - cellsOf(a) || (b.textContent || '').length - (a.textContent || '').length)[0]];
  }
  // dòng của hồ sơ có ĐÚNG số biên nhận này (đã gộp bản lặp của cùng hồ sơ)
  const exactRows = (want) => groupSame(listDataRows().filter((r) => soKey(rowSo(r)) === want));
  // các dòng hồ sơ đang hiện của danh sách: dòng bảng (tr) / [role=row] (không thấy bảng danh sách thì cả li / khối item) có số biên nhận KH …
  // – lấy khối trong cùng; bỏ dòng nhãn “Số biên nhận …” (khung Thông tin hồ sơ bên phải), danh sách thông báo (menu thả xuống)
  function listDataRows() {
    if (isBL()) return blListRows(); // (01/12) Bắc Lũng: dòng có số 15 chữ số
    const pick = (root, sel) => {
      const cand = [...root.querySelectorAll(sel)].filter(
        (r) =>
          !r.closest('#' + HOST_ID) &&
          !r.closest('.modal, [role="dialog"], thead, .toast, #toast-container, .dropdown-menu') &&
          /KH\s*2959\.07777\.\d/i.test(khText(r)) &&
          shownEl(r) &&
          !isLabelRow(r)
      );
      return cand.filter((r) => !cand.some((o) => o !== r && r.contains(o)));
    };
    const box = listBox();
    // bảng danh sách có dòng (kể cả dòng “Không có dữ liệu”) → chỉ lấy dòng của bảng đó
    if (box && box.querySelector('tbody tr')) return pick(box, 'tbody tr, [role="row"]');
    // không thấy bảng / bảng chỉ có tiêu đề (thân bảng nằm chỗ khác) → tìm trên cả trang như trước
    return pick(document, 'tbody tr, [role="row"], li, .list-group-item, .item');
  }
  const rowSo = (tr) => {
    if (isBL()) return blRowSo(tr); // (01/12) Bắc Lũng: số 15 chữ số
    const m = /KH\s*2959\.07777\.[\d.\-]+/i.exec(khText(tr));
    return m ? m[0].replace(/[.\-]+$/, '') : '';
  };
  // gõ vào ô của trang (như bạn gõ): giá trị + sự kiện input / change / keyup
  function typeInto(el, v) {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    try {
      el.focus();
    } catch (e) {}
    set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: 'End' }));
  }
  const setNative = (el, v) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  function pressEnter(el) {
    for (const t of ['keydown', 'keypress', 'keyup'])
      el.dispatchEvent(new KeyboardEvent(t, { bubbles: true, cancelable: true, key: 'Enter', code: 'Enter', keyCode: 13, which: 13 }));
  }
  // gõ Số biên nhận của TB vào ô tìm → bấm 🔍 (không có nút thì Enter) → chờ ≤ 6 giây danh sách còn ĐÚNG 1 hồ sơ và đó là hồ sơ của TB
  // số biên nhận so CẢ CHUỖI (bỏ dấu cách, không phân biệt hoa / thường, bỏ dấu chấm / gạch cuối)
  const soKey = (v) => (isBL() && blSoKey(v)) || khNorm(v).replace(/\s+/g, '').replace(/[.\-]+$/, '').toUpperCase(); // (01/12) Bắc Lũng: số 15 chữ số → chỉ chữ số
  // danh sách đang tải (DataTables “Đang xử lý…”, lớp phủ chờ, dòng “Đang tải…”)
  function listLoading() {
    const vis = (el) => !el.closest('#' + HOST_ID) && shownEl(el);
    if ([...document.querySelectorAll('.dataTables_processing, .blockUI, .blockOverlay, .loading-mask, .k-loading-mask')].some(vis)) return true;
    const b0 = listBox();
    const box = b0 && b0.querySelector('tbody tr') ? b0 : null; // bảng chỉ có tiêu đề (thân bảng nằm chỗ khác) → xét cả trang
    if (box && [...box.querySelectorAll('.loading, .loader, .spinner')].some(vis)) return true;
    // dòng chờ của bảng: dòng CHỈ có 1 ô “Đang tải… / Đang xử lý… / Loading…” (ô trạng thái của hồ sơ thì không tính)
    return [...(box || document).querySelectorAll('tbody tr')].some((tr) => {
      if (!vis(tr)) return false;
      const tds = [...tr.children].filter((c) => shownEl(c));
      return tds.length === 1 && /^(dang tai|dang xu ly|loading)/.test(norm(tds[0].textContent || '').trim());
    });
  }
  // danh sách đang tải – dấu chờ còn hiện liền quá 6 giây (trang quên tắt) thì coi như đã tải xong
  function listBusy() {
    if (!listLoading()) {
      S.busySince = 0;
      return false;
    }
    if (!S.busySince) S.busySince = Date.now();
    return Date.now() - S.busySince < 6000;
  }
  // trang đang xử lý: dấu tải của danh sách / lớp phủ chờ (blockUI…), hoặc chữ “Đang xử lý…” nổi giữa trang (khung cố định / tuyệt đối – trang thật
  // 23/11: bấm Thực hiện Trả hồ sơ, cửa sổ vẫn mở, giữa trang hiện “Đang xử lý...”). Chữ “Đang xử lý” trong bảng / nhãn / nút / tab thì không tính
  function pageWorking() {
    if (hopTienTrinh()) return true; // [app]
    // dấu tải của danh sách / lớp phủ chờ: còn hiện liền quá 20 giây (trang quên tắt) thì thôi tính
    let ind = false;
    try {
      ind = listLoading();
    } catch (e) {}
    if (ind) {
      if (!S.pwSince) S.pwSince = Date.now();
      if (Date.now() - S.pwSince < 20000) return true;
    } else S.pwSince = 0;
    try {
      const xp = document.evaluate(
        "//body//text()[not(ancestor::td or ancestor::th or ancestor::tr or ancestor::script or ancestor::style or ancestor::option)][starts-with(normalize-space(.), 'Đang xử lý') or starts-with(normalize-space(.), 'ĐANG XỬ LÝ') or starts-with(normalize-space(.), 'đang xử lý')]",
        document,
        null,
        XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
        null
      );
      for (let i = 0; i < Math.min(xp.snapshotLength, 40); i++) {
        const tn = xp.snapshotItem(i);
        const t = norm(tn.nodeValue || '');
        if (!/^dang xu ly\b/.test(t) || t.length > 30) continue;
        const el = tn.parentElement;
        if (!el || el.closest('#' + HOST_ID) || el.closest('td, th, tr, select, option, label, a, button, [role="tab"], .nav, .nav-tabs') || !seenEl(el)) continue;
        for (let p = el, k = 0; p && p !== document.body && k < 8; p = p.parentElement, k++) {
          const pos = getComputedStyle(p).position;
          if (pos === 'fixed' || pos === 'absolute') {
            // (soát 24/11) chữ “Đang xử lý…” hiện liền quá 60 giây (nhãn tĩnh của trang?) → thôi tính là trang đang xử lý
            if (!S.pwTextSince) S.pwTextSince = Date.now();
            return Date.now() - S.pwTextSince < 60000;
          }
        }
      }
    } catch (e) {}
    S.pwTextSince = 0;
    return false;
  }
  // phần tử nhìn thấy thật: có kích thước, nằm trong màn hình, không ẩn / trong suốt (cả khung cha)
  function seenEl(el) {
    if (!shownEl(el)) return false;
    const rc = el.getBoundingClientRect();
    if (rc.right <= 0 || rc.bottom <= 0 || rc.left >= innerWidth || rc.top >= innerHeight) return false;
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  }
  // gõ Số biên nhận của TB vào ô tìm → bấm 🔍 (không có nút thì Enter) → CHẬM: chờ trang tải xong, danh sách còn ĐÚNG 1 hồ sơ và ô thông tin hồ sơ
  // của dòng đó có ĐÚNG số biên nhận vừa gõ, đọc lại sau 0,8 giây vẫn vậy (danh sách đã ổn định) – mới trả dòng đó (bạn yêu cầu: chậm lại, ra đúng hồ sơ
  // giống số biên nhận rồi mới bấm)
  async function searchList(x, alive) {
    const sb = sbnSearch();
    if (!sb) return { err: 'không thấy ô tìm “Số biên nhận” của Danh sách hồ sơ thụ lý' };
    const want0 = String(x.soBienNhan || '').replace(/\s+/g, ' ').trim();
    // x.go (1.22.16 – Bắc Lũng): đúng chữ cần gõ vào ô tìm
    const want = isBL() && blSoKey(want0) ? x.go || blSoDisp(blSoKey(want0)) : want0; // (1.22.8) Bắc Lũng: khóa “KH2959.…” → gõ “KH 2959.…” như trang ghi
    if (!want) return { err: `TB ${x.tb} chưa có số biên nhận trong dữ liệu` };
    typeInto(sb.input, want);
    S.sweepTyped = sb.input.value; // chữ tiện ích gõ (ô tìm có chữ khác = bạn gõ → 🤖 chờ lâu hơn, không gõ đè ngay)
    await sleep(500);
    // danh sách có tải lại sau cú tìm này không (bảng đổi / có dấu đang tải) – bảng cũ còn nằm đó (trang chưa tìm / tìm lỗi) thì “trống” không có giá trị
    const box0 = listBox();
    let moved = false;
    let mo = null;
    try {
      if (box0) {
        mo = new MutationObserver(() => (moved = true));
        mo.observe(box0, { childList: true, subtree: true, characterData: true });
      }
    } catch (e) {}
    const d0 = pageDialog(); // hộp của trang đang mở trước cú tìm – hộp MỚI hiện sau cú tìm (trang báo lỗi jconfirm…) = lần tìm hỏng
    const clickAt = Date.now();
    if (sb.btn) clickPage(sb.btn);
    else pressEnter(sb.input);
    S.busySince = 0; // lần tìm mới – “đang tải” tính lại từ đầu
    try {
    await sleep(1500); // cho trang bắt đầu tải danh sách
    const t0 = Date.now();
    let prev = null;
    let none = 0;
    let dupN = 0;
    let sawBusy = false;
    while (Date.now() - t0 < 12000 * slowK()) {
      if (!alive()) return { row: null };
      const busy = listBusy();
      const working = pageWorking();
      if (busy || working) sawBusy = true;
      if (!moved && (listBox() !== box0 || (box0 && !box0.isConnected))) moved = true; // trang thay bảng mới
      // trang báo lỗi sau cú tìm → lần tìm này không có giá trị (không kết luận gì)
      if (toastsSince(clickAt).some(toastBad)) return { row: null, failed: true };
      const pd = pageDialog();
      if (pd && (!d0 || pd.box !== d0.box)) return { row: null, failed: true };
      const rows = busy ? [] : listDataRows();
      // dòng có ĐÚNG số biên nhận đã gõ (cả chuỗi). Trang tìm theo “chứa chữ” có thể ra thêm hồ sơ số dài hơn
      // (vd. …237.51 và …237.51-237.50): bỏ qua các dòng đó, chỉ nhận khi có đúng MỘT dòng đúng số
      const exact = groupSame(rows.filter((r) => soKey(rowSo(r)) === soKey(want)));
      const r = !busy && exact.length === 1 ? exact[0] : null;
      if (r && r === prev && r.isConnected) return { row: r, many: rows.length > 1 }; // 2 lần đọc liền nhau vẫn đúng dòng đó
      prev = r;
      // danh sách đã tải lại cho lần tìm này, hết dấu tải / “Đang xử lý”, trống 3 lần đọc liền (≈ 2,4 giây) → chưa có hồ sơ này
      none = (moved || sawBusy) && !listLoading() && !working && !rows.length ? none + 1 : 0;
      if (none >= 3) {
        const sb1 = sbnSearch();
        // fresh: BẢNG danh sách đổi / được thay sau cú tìm (dấu đang tải không thôi chưa đủ – dòng “Không tìm thấy” cũ của TB trước có thể còn nằm đó);
        // emptyShown: dòng một ô “Không tìm thấy hồ sơ nào” / “Không có dữ liệu” NGAY TRONG bảng (trang thật 24/11) – chữ ở chỗ khác không tính
        return { row: null, none: true, fresh: moved, emptyShown: listEmptyShown(), typed: !!sb1 && soKey(sb1.input.value) === soKey(want) };
      }
      // nhiều hồ sơ cùng ĐÚNG số (ngày tiếp nhận khác nhau – trùng hồ sơ thật), đọc 2 lần liền vẫn vậy → báo, không chọn
      dupN = !busy && exact.length > 1 ? dupN + 1 : 0;
      if (dupN >= 2) return { row: null, dup: exact.length };
      await sleep(800);
    }
    return { row: null };
    } finally {
      try {
        if (mo) mo.disconnect();
      } catch (e) {}
    }
  }
  // bấm vào một ô CHỮ của dòng (không bấm link số biên nhận / nút / ô nhập): như bạn bấm chuột (nhấn – nhả – bấm).
  // how: 'plain' (ô chữ dài nhất) | 'first' (ô đầu dòng – cột #) | 'row' (chính dòng)
  function clickRowCell(row, how = 'plain') {
    const cells = [...row.children].filter((c) => shownEl(c));
    const plain = cells.filter((c) => !c.querySelector('a, button, input, select, textarea'));
    const cell =
      how === 'row'
        ? row
        : how === 'first'
        ? cells[0] || row
        : plain.sort((a, b) => (b.textContent || '').trim().length - (a.textContent || '').trim().length)[0] || cells[cells.length - 1] || row;
    const rc = cell.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: window, button: 0, clientX: rc.left + Math.min(12, rc.width / 2), clientY: rc.top + Math.min(12, rc.height / 2) };
    try {
      cell.dispatchEvent(new PointerEvent('pointerdown', o));
    } catch (e) {}
    cell.dispatchEvent(new MouseEvent('mousedown', o));
    try {
      cell.dispatchEvent(new PointerEvent('pointerup', o));
    } catch (e) {}
    cell.dispatchEvent(new MouseEvent('mouseup', o));
    cell.dispatchEvent(new MouseEvent('click', o));
  }
  // bấm đường link chuyển trang (Xử lý công việc, Tiếp nhận hồ sơ, Về trang tiếp nhận…). Link có địa chỉ thật (cùng trang web) → mở địa chỉ đó
  // NGAY TRONG TAB NÀY (location.assign): không bị trình duyệt chặn như mở tab mới khi không có người bấm (trang thật 22/11: 🤖 bấm
  // “Xử lý công việc” mà trang không chuyển, bạn bấm ▶ thì chuyển). Không có địa chỉ (javascript:, #) → bấm như chuột (nhấn – nhả – bấm).
  // Trả cách đã dùng: 'url' | 'href' | 'click'
  function goLink(el) {
    if (!el) return '';
    if (el.menu) {
      el.click(); // mục cha “Tiếp nhận hồ sơ” → mục con (tnMenuPath)
      return 'menu';
    }
    if (el.byUrl) {
      el.click();
      return 'url';
    }
    const a = el.tagName === 'A' ? el : (el.querySelector && el.querySelector('a[href]')) || (el.closest && el.closest('a[href]')) || null;
    const raw = a ? (a.getAttribute('href') || '').trim() : '';
    if (raw && !/^(#|javascript:)/i.test(raw)) {
      try {
        const u = new URL(raw, location.href);
        if (/^https?:$/.test(u.protocol) && u.origin === location.origin && u.href !== location.href) {
          location.assign(u.href);
          return 'href';
        }
      } catch (e) {}
    }
    const t = a || el;
    const rc = t.getBoundingClientRect();
    const o = { bubbles: true, cancelable: true, view: window, button: 0, clientX: rc.left + Math.min(10, rc.width / 2), clientY: rc.top + Math.min(10, rc.height / 2) };
    try {
      t.dispatchEvent(new PointerEvent('pointerdown', o));
    } catch (e) {}
    t.dispatchEvent(new MouseEvent('mousedown', o));
    try {
      t.dispatchEvent(new PointerEvent('pointerup', o));
    } catch (e) {}
    t.dispatchEvent(new MouseEvent('mouseup', o));
    t.click();
    return 'click';
  }
  // để báo lỗi khi bấm đường link mà trang không chuyển: thẻ, địa chỉ link, target, onclick (không có tên, giấy tờ)
  function navDiag(el, how) {
    if (!el) return 'không có mục để bấm';
    if (el.menu) return `mục cha “Tiếp nhận hồ sơ” rồi mục con; ${navDiag(el.el, how)}`;
    if (el.byUrl) return `cách bấm: ${how} (địa chỉ đã nhớ); trang: ${location.pathname}`;
    const a = el.tagName === 'A' ? el : (el.querySelector && el.querySelector('a[href]')) || (el.closest && el.closest('a[href]')) || null;
    const at = (x, k) => String((x && x.getAttribute(k)) || '').slice(0, 90);
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.') : '';
    return `cách bấm: ${how}; thẻ ${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}; ${
      a ? `link href="${at(a, 'href')}" target="${at(a, 'target')}" onclick: ${a.hasAttribute('onclick') ? 'có' : 'không'}; data-toggle="${at(a, 'data-toggle') || at(a, 'data-bs-toggle')}"` : 'không có thẻ a'
    }; trang: ${location.pathname}${(location.hash || '').slice(0, 40)}`;
  }
  // địa chỉ trang Danh sách hồ sơ thụ lý (tiện ích đã gặp) – đi thẳng tới khi link “Xử lý công việc” không chuyển được trang
  function noteListUrl() {
    const u = location.href;
    if (S.listUrl === u) return;
    S.listUrl = u;
    safeSet({ tbListUrl: u });
  }
  // thanh bên trái: mục “Tiếp nhận hồ sơ” là ĐƯỜNG LINK thật (có địa chỉ trang) – nút mở menu con (▾) thì không dùng
  function navTiepNhan() {
    const as = [...document.querySelectorAll('a')].filter(
      (a) =>
        !a.closest('#' + HOST_ID) &&
        !a.closest('.modal, [role="dialog"]') &&
        /^tiep nhan ho so$/.test(norm(a.textContent || '')) &&
        /^(https?:|\/)/i.test(a.getAttribute('href') || '') &&
        shownEl(a)
    );
    if (as.length === 1) return as[0];
    // (25/11) mục thanh trái chỉ mở menu con (▾) → bấm mục đó rồi chọn “Tiếp nhận hồ sơ” trong menu con
    const m = tnMenuPath();
    if (m) return m;
    // không thấy menu → địa chỉ màn hình Tiếp nhận hồ sơ (trống) tiện ích đã gặp, cùng trang web
    try {
      const u = S.recvUrl ? new URL(S.recvUrl, location.href) : null;
      if (u && u.origin === location.origin && u.href !== location.href) return { click: () => location.assign(u.href), byUrl: true };
    } catch (e) {}
    return null;
  }
  // (25/11 – bạn: “khi đang ở trang xử lý công việc mà tb ý đang ở trạng thái chưa xong thì bấm vào tiếp nhận hồ sơ và chọn tiếp nhận hồ sơ
  // tiếp”) thanh trái: “Tiếp nhận hồ sơ” là mục MỞ MENU CON → bấm mục đó, chờ menu con hiện (≤ 3 giây), bấm “Tiếp nhận hồ sơ” trong menu con.
  // Menu con đang mở sẵn → bấm thẳng mục con. Menu con không hiện mà mục con có địa chỉ thật → đi thẳng địa chỉ đó.
  const tnText = (el) =>
    norm(el.textContent || '')
      .replace(/[^a-z0-9 ]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() === 'tiep nhan ho so';
  const TN_SEL = 'a, [role="menuitem"], [role="treeitem"], li > span, li > div';
  const tnInner = (l) => l.filter((el) => !l.some((o) => o !== el && el.contains(o)));
  function tnMenuPath() {
    const cands = tnInner([...document.querySelectorAll(TN_SEL)].filter((el) => !el.closest('#' + HOST_ID) && !el.closest('.modal, [role="dialog"]') && tnText(el)));
    // mục con = nằm trong khung của mục khác (li của mục cha chứa cả menu con)
    const isKid = (b) => cands.some((a) => a !== b && !a.contains(b) && a.parentElement && a.parentElement.contains(b));
    const side = (el) => !!el.closest('nav, aside, .sidebar, .main-sidebar, .sidebar-menu, .page-sidebar, .left-side, [class*="sidebar"], [class*="menu"]');
    const ps = cands.filter((el) => !isKid(el) && shownEl(el));
    const p = ps.length === 1 ? ps[0] : ps.filter(side).length === 1 ? ps.filter(side)[0] : null;
    if (!p) return null;
    const box = p.parentElement || document;
    const kid = () => tnInner([...box.querySelectorAll(TN_SEL)].filter((b) => b !== p && !b.contains(p) && !p.contains(b) && tnText(b) && shownEl(b)))[0] || null;
    const k0 = kid();
    if (k0) return k0;
    return {
      menu: true,
      el: p,
      click: async () => {
        goLink(p); // mở menu con
        let k = null;
        for (let i = 0; i < 20 && !(k = kid()); i++) await new Promise((r) => setTimeout(r, 150));
        if (k) return goLink(k);
        const hid = [...box.querySelectorAll('a')].find((b) => b !== p && tnText(b) && /^(https?:|\/)/i.test(b.getAttribute('href') || ''));
        if (hid) goLink(hid);
      },
    };
  }
  // thanh bên trái: “Xử lý công việc” (ảnh 17) → trang Danh sách hồ sơ thụ lý
  function navXuLyCongViec() {
    const as = [...document.querySelectorAll('a, li, [role="menuitem"], [role="link"]')].filter(
      (a) =>
        !a.closest('#' + HOST_ID) &&
        !a.closest('.modal, [role="dialog"]') &&
        /^xu ly cong viec( \(?\d+\)?)?$/.test(norm(a.textContent || '')) &&
        shownEl(a)
    );
    // thẻ trong cùng (li chứa a cùng chữ → lấy a)
    const inner = as.filter((a) => !as.some((o) => o !== a && a.contains(o)));
    if (inner.length === 1) return inner[0];
    // nhiều chỗ có chữ này (menu + đường dẫn trang…) → chỗ ở thanh menu bên trái
    const side = inner.filter((a) => a.closest('nav, aside, .sidebar, .main-sidebar, .sidebar-menu, .page-sidebar, .left-side, [class*="sidebar"], [class*="menu"]'));
    if (side.length === 1) return side[0];
    return listUrlLink();
  }
  // địa chỉ Danh sách hồ sơ thụ lý đã nhớ (cùng trang web, khác trang đang mở) → “link” đi thẳng tới đó
  function listUrlLink() {
    try {
      const u = S.listUrl ? new URL(S.listUrl, location.href) : null;
      if (u && u.origin === location.origin && u.href !== location.href) return { click: () => location.assign(u.href), byUrl: true };
    } catch (e) {}
    return null;
  }
  // TB còn phải xử lý trên VBDLIS (bạn yêu cầu 22/11): “◐ Đã tiếp nhận” mà chưa xong (đang chờ lãnh đạo trả về, nhập đơn dở…)
  // + TB đang ở chặng cuối (lãnh đạo đã trả về / Trả kết quả) chưa trả hồ sơ. Bỏ TB tạm hoãn, TB đang tạm giữ, TB chưa có số biên nhận,
  // TB tìm đã mở mà chưa có gì mới (S.sweepSeen – tránh mở đi mở lại). Chặng cuối làm trước
  // TB 🤖 đang làm dở ngoài TB đang chọn (mở từ Danh sách hồ sơ thụ lý): trang tải lại giữa chừng vẫn nhận ra, làm tiếp TB đó (30 phút)
  function chainTbId() {
    const c = S.chainTb;
    return c && Date.now() - (c.at || 0) < 30 * 60 * 1000 ? String(c.tb) : '';
  }
  function setChainTb(id) {
    S.chainTb = id == null ? null : { tb: String(id), at: Date.now() };
    try {
      if (S.chainTb) sessionStorage.setItem('vbdlis-dien-nhanh-chain', JSON.stringify(S.chainTb));
      else sessionStorage.removeItem('vbdlis-dien-nhanh-chain');
    } catch (e) {}
  }
  // địa chỉ màn hình Tiếp nhận hồ sơ (trống) – để 🤖 tự sang tiếp nhận TB sau khi thanh trái không có đường link thật
  function noteRecvUrl() {
    const u = location.href;
    if (S.recvUrl === u) return;
    S.recvUrl = u;
    safeSet({ tbRecvUrl: u });
  }
  // màn hình Tiếp nhận có chữ bạn đã gõ (người nộp, giấy tờ, điện thoại, email, nội dung) → trả tên ô đó (🤖 không rời trang).
  // Không xét “Địa chỉ tài sản” – trang tự điền sẵn theo Phường/Xã
  async function recvTyped() {
    for (const L of ['Người nộp hồ sơ', 'Số giấy tờ', 'Số điện thoại', 'Email', 'Nội dung hồ sơ']) {
      const v = await readField(L);
      if (v != null && String(v).trim()) return L;
    }
    return '';
  }
  // dòng danh sách đang được chọn: lớp selected / row-selected / active… hoặc aria-selected (KHÔNG theo biểu tượng – trang thật luôn có ▶ ở ô đầu)
  function rowSelected(r) {
    return !!r && (/(^|\s)(selected|row-selected|active|highlight|chosen)(\s|$)/i.test(r.className || '') || r.getAttribute('aria-selected') === 'true');
  }
  // TB bạn vừa bỏ tạm hoãn ở chặng trước lãnh đạo – 🤖 tìm ở danh sách làm lại (giữ qua tải lại trang)
  const REDO_KEY = 'vbdlis-dien-nhanh-redo';
  function redoSet(id, on) {
    const cur0 = (S.redo || []).map(String);
    const nx = on ? [...new Set([...cur0, String(id)])] : cur0.filter((x) => x !== String(id));
    if (nx.length === cur0.length && nx.every((x, i) => x === cur0[i])) return;
    S.redo = nx;
    try {
      if (nx.length) sessionStorage.setItem(REDO_KEY, JSON.stringify(nx));
      else sessionStorage.removeItem(REDO_KEY);
    } catch (e) {}
  }
  // ---------- Vai trò Lãnh đạo (bạn yêu cầu 23/11: “tôi cần cái vai trò lãnh đạo giống exten 0.9.3 kia”) ----------
  // Máy đăng nhập tài khoản lãnh đạo, Danh sách hồ sơ thụ lý: hồ sơ KH 2959.07777… đang ở bước “… Lãnh đạo …” → bấm vào hồ sơ → Xử lý hồ sơ
  // → Quy trình CHỈ có “Ký duyệt hồ sơ” → tích Đã xử lý → Chuyển tiếp → bước “4. Chuyên viên hoàn tất hồ sơ (Tiếp theo)” → đúng tài khoản
  // nhận bước 4 → Thực thi → kiểm tra hồ sơ đã rời bước lãnh đạo. Không cần dữ liệu TB. Bạn chọn 23/11: người nhận bước 4 = tài khoản
  // Chuyên viên (tab Biên nhận; 27/11 bỏ ô riêng “Người nhận bước 4”); hồ sơ lỗi → kêu ting, làm hồ sơ khác, thử lại sau – tối đa 3 lần rồi
  // bỏ qua; ký duyệt = chỉ tích “Đã xử lý” rồi Chuyển tiếp (không ký số). Hết hồ sơ → 🤖 tải lại danh sách sau N giây (Chạy liên tục)
  const isLd = () => S.opts.vaiTro === 'ld';
  // Bước XL của dòng danh sách (“Bước XL: 3. Lãnh đạo UBND xã  CB chuyển: …”): chữ như trên trang
  const rowStepText = (tr) => {
    const t = khText(tr).normalize('NFC');
    const m = /Bước\s*XL\s*:?\s*(.+?)\s*(?:CB\s*chuyển|Vào\s*lúc|Ghi\s*chú|Người\s*nộp|Thửa\s*đất|$)/i.exec(t);
    if (m) return m[1].trim();
    const n = /buoc xl\s*:?\s*(.+?)\s*(?:cb chuyen|vao luc|ghi chu|nguoi nop|thua dat|$)/.exec(norm(t));
    return n ? n[1].trim() : '';
  };
  // các hồ sơ trên trang danh sách đang hiện: { tr, so, key, step, dup } – bản lặp của cùng hồ sơ gộp lại; 2 hồ sơ thật trùng số → dup
  function ldPageRows() {
    const g = new Map();
    for (const tr of listDataRows()) {
      const so = rowSo(tr);
      if (!so) continue;
      const key = soKey(so);
      g.set(key, (g.get(key) || []).concat(tr));
    }
    return [...g].map(([key, trs]) => {
      const one = groupSame(trs);
      const st = rowStepText(one[0]);
      return { tr: one[0], so: rowSo(one[0]), key, step: norm(st), stepText: st, dup: one.length > 1 };
    });
  }
  // bảng danh sách đang hiện dòng “Không có dữ liệu / Không tìm thấy” (danh sách trống thật, không phải đang tải)
  function listEmptyShown() {
    const box = listBox();
    return [...((box && box.querySelectorAll('tbody tr')) || [])].some(
      (tr) => shownEl(tr) && tr.children.length === 1 && /^(khong co du lieu|khong tim thay)/.test(norm(tr.textContent || ''))
    );
  }
  // phân trang của bảng danh sách (DataTables / pagination): nút “trang sau” chưa bị khóa + số trang đang xem
  function ldPager() {
    let box = listBox();
    let w = null;
    if (box) {
      // DataTables: thanh phân trang id “<bảng>_paginate”, hoặc trong khung .dataTables_wrapper bao bảng
      const wr = box.closest('.dataTables_wrapper');
      w = (box.id && document.getElementById(box.id + '_paginate')) || (wr && wr.querySelector('.dataTables_paginate, .pagination')) || null;
    }
    for (let k = 0; box && k < 6 && !w; k++, box = box.parentElement) w = box.querySelector('.dataTables_paginate, .pagination');
    if (!w || !shownEl(w)) return null;
    const off = (el) =>
      !!el.disabled ||
      /(^|\s)disabled(\s|$)/.test(el.className || '') ||
      el.getAttribute('aria-disabled') === 'true' ||
      !!(el.parentElement && /(^|\s)disabled(\s|$)/.test(el.parentElement.className || ''));
    const nx =
      [...w.querySelectorAll('.next, .paginate_button.next, li.next > a, a[rel="next"]')].find((el) => shownEl(el)) ||
      [...w.querySelectorAll('a, button, li')].find((el) => shownEl(el) && /^(›|»|>|sau|tiep|trang sau|next)$/.test(norm(el.textContent || '')));
    const curEl = w.querySelector('.current, .active, [aria-current="page"]');
    // (25/11 – soát hàng loạt) nút “trang trước” (có / đang dùng được) và nút trang “1” / “đầu” – để về trang 1 trước khi đọc hết danh sách
    const pv =
      [...w.querySelectorAll('.previous, .paginate_button.previous, li.prev > a, li.previous > a, a[rel="prev"]')].find((el) => shownEl(el)) ||
      [...w.querySelectorAll('a, button, li')].find((el) => shownEl(el) && /^(‹|«|<|truoc|trang truoc|prev|previous)$/.test(norm(el.textContent || '')));
    const p1 =
      [...w.querySelectorAll('.first, .paginate_button.first, li.first > a')].find((el) => shownEl(el) && !off(el)) ||
      [...w.querySelectorAll('a, button')].find((el) => shownEl(el) && !off(el) && (el.textContent || '').trim() === '1' && el !== curEl && !el.contains(curEl));
    return { next: nx && !off(nx) ? nx : null, cur: curEl ? (curEl.textContent || '').trim() : '', prevAny: !!pv, prev: pv && !off(pv) ? pv : null, first: p1 || null };
  }
  // thông báo của trang (toastr…) – 30 câu gần nhất, để biết Thực thi / tích Đã xử lý / Trả hồ sơ thành công hay lỗi
  // (“loi” sau khi bỏ dấu có thể là “lời” → chỉ tính “Lỗi …” ở đầu thông báo, hoặc “có / bị / gặp / xảy ra lỗi”)
  const ERR_TOAST = /(khong thanh cong|that bai|^loi\b|\b(co|bi|gap|xay ra) loi\b|vui long|chua chon|khong the|khong duoc|khong co quyen|\berror\b)/;
  // chỉ thông báo nổi (toastr, swal, noty…) – không tính chữ cố định trong cửa sổ (.alert)
  const toastsSince = (t0) => S.toasts.filter((x) => x.t >= t0 && x.toast);
  const toastOk = (x) => !ERR_TOAST.test(x.text) && (/toast-success|swal2-success/.test(x.cls || '') || /thanh cong/.test(x.text));
  const toastBad = (x) => ERR_TOAST.test(x.text) || /toast-error|toast-warning|swal2-error/.test(x.cls || '');

  // ---------- tự ghi nhận tiến độ: nghe thông báo của trang ----------
  // Sau khi BẠN bấm Lưu hồ sơ / Hoàn tất, VBDLIS hiện “Thành công – Lưu hồ sơ thành công” / “… Lưu đơn đăng ký thành công”.
  // Tiện ích chỉ ĐỌC thông báo đó (không bấm gì) và đánh dấu TB vừa chạy “Chạy cả TB”.
  const MSG_SEL =
    '.toast, .toast-message, .toast-title, .alert, .swal2-popup, .bootbox-body, .noty_body, .jq-toast-single, .ui-pnotify-text, .notifyjs-container, .jconfirm-content';
  const MSG_BOX = '.toast, .alert, .swal2-popup, .bootbox, .noty_bar, .jq-toast-single, .ui-pnotify, .notifyjs-container, .jconfirm-box';
  // (trang ghép liền tiêu đề + nội dung: “Thành côngLưu hồ sơ thành công” → không đòi ranh giới từ ở đầu)
  const SAVE_EVENTS = [
    { stage: 'tn', re: /luu ho so thanh cong/, say: 'Lưu hồ sơ thành công' },
    { stage: 'don', re: /luu don dang ky thanh cong/, say: 'Lưu đơn đăng ký thành công' },
    // sau “Lưu thông tin đăng ký” (Tự động hết chờ câu này rồi mới bấm Hoàn tất)
    { stage: 'lt', re: /cap nhat don dang ky thanh cong/, say: 'Cập nhật đơn đăng ký thành công' },
    // sau khi BẠN bấm “Cập nhật” ở cửa sổ Hồ sơ quét (không nhầm “Cập nhật đơn đăng ký / dữ liệu pháp lý thành công”)
    { stage: 'quet', re: /cap nhat thanh cong/, say: 'Cập nhật thành công' },
    // tác vụ Cập nhật dữ liệu pháp lý xong (runTask2 chờ câu này)
    { stage: 'pl', re: /cap nhat du lieu phap ly thanh cong/, say: 'Cập nhật dữ liệu pháp lý thành công' },
  ];
  // chữ của thông báo, các mẩu chữ cách nhau bằng dấu cách
  const textOf = (el) => {
    const parts = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n && parts.length < 200; n = w.nextNode()) parts.push(n.nodeValue);
    return parts.join(' ');
  };
  const lastEvt = {};
  function onPageMessage(text, cls) {
    const t = norm(text);
    // nhớ mọi thông báo của trang (Thực thi / tích Đã xử lý thành công hay lỗi) kèm lớp của khung (toast-success, toast-error…)
    const c = String(cls || '');
    S.toasts.push({ t: Date.now(), text: t, raw: String(text || '').replace(/\s+/g, ' ').trim(), cls: c, toast: /toast|swal|noty|jq-toast|pnotify|notifyjs/.test(c) });
    if (S.toasts.length > 30) S.toasts.splice(0, S.toasts.length - 30);
    for (const ev of SAVE_EVENTS) {
      if (!ev.re.test(t)) continue;
      if (Date.now() - (lastEvt[ev.stage] || 0) < 4000) return; // tiêu đề + nội dung của cùng một thông báo
      lastEvt[ev.stage] = Date.now();
      S.lastMsg[ev.stage] = Date.now();
      if (ev.stage === 'lt') return;
      if (ev.stage === 'pl') S.lastPl = Date.now();
      else if (isBL()) return; // (01/12) Xã Bắc Lũng: các tệp bước tự chờ câu báo (S.lastMsg) – không có S.armed, không báo “không biết của TB nào”
      // [app] (Việt Yên: onScanSaved / onSaved – không chép, app chỉ chạy Bắc Lũng)
      return;
    }
  }
  const msgObserver = new MutationObserver((muts) => {
    if (!host.isConnected) return msgObserver.disconnect(); // bảng đã được thay bằng bảng mới
    for (const m of muts)
      for (const n of m.addedNodes) {
        if (n === host) continue;
        let el = null;
        if (n.nodeType === 1) el = n.matches(MSG_SEL) ? n : n.querySelector(MSG_SEL);
        else if (n.nodeType === 3 && n.parentElement) el = n.parentElement.closest(MSG_SEL); // chữ được gắn vào thông báo sau
        if (!el) continue;
        const box = el.closest(MSG_BOX) || el;
        onPageMessage(textOf(box), box.className);
      }
  });
  try {
    msgObserver.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  // ---------- Tự động hết: tự chạy khi mở màn hình cần làm ----------
  // Mỗi 2,5 giây xem màn hình đang mở; màn hình MỚI (khác lần trước) cần làm thì tự bấm “▶ Chạy cả TB”.
  // Chạy dừng giữa chừng (lỗi / chờ bạn) thì không tự chạy lại trên cùng màn hình đó – bạn sửa xong bấm ▶, hoặc mở màn hình khác.
  let autoTicking = false;
  // cửa sổ tiện ích tự làm theo cách riêng (🤖 không chạy mẫu thay chuỗi – phần bạn tích ở các cửa sổ này 🤖 làm thêm trước nút chốt):
  // đơn, chủ, thửa, chọn người, Quy trình, Trả hồ sơ
  const CHAIN_WIN = [DON_MODAL, CHU_MODAL, THUA_MODAL, CHOOSER_MODAL, /^quy trinh xu ly\b/, /^tra ho so\b/];
  // cửa sổ của chuỗi mà 🤖 được tự đóng (không lưu) khi rời TB vừa tạm hoãn (chạy liên tục, 24/11) – cửa sổ khác thì không đụng
  const CV_LEAVE_WIN = [...CHAIN_WIN, /^ket iso\b/, /^cap nhat du lieu phap ly\b/, /^luu kho ho so quet\b/, /^(thong tin )?ho so quet\b/];
  // cửa sổ của chuỗi chỉ có nút, KHÔNG có ô nhập (Lưu kho hồ sơ quét, Hồ sơ quét, Cập nhật dữ liệu pháp lý) – bộ điền (dialogState) đếm là “hộp”
  // nhưng không phải hộp hỏi / báo của trang (soát 24/11: 🤖 tưởng hộp chưa dạy → đứng im, hoặc dừng chờ bạn bấm ▶). Chỉ số các hộp THẬT của một
  // kết quả dialogState / có hộp thật đang mở không
  const BOX_WIN = [/^luu kho ho so quet\b/, /^(thong tin )?ho so quet\b/, /^cap nhat du lieu phap ly\b/];
  const realDlgIdx = (x) =>
    x && x.open
      ? pageDialog()
        ? (x.titles || []).map((t, i) => i)
        : (x.titles || []).map((t, i) => ((isBL() ? BL_BOX_WIN : BOX_WIN).some((re) => re.test(norm(t || '').replace(/^[^a-z0-9]+/, ''))) ? -1 : i)).filter((i) => i >= 0)
      : [];
  const realDlgOpen = (rs) => (rs || []).some((x) => realDlgIdx(x).length > 0);
  // [app] mẫu cửa sổ tab Trường: app không có → không có mẫu
  function autoTplFor(k) {
    return null;
  }
  const STEP_NAME = { 1: 'bước 1 – Tiếp nhận', 2: 'bước 2 – Chuyên viên', 3: 'bước 3 – Lãnh đạo', 4: 'bước 4 – lãnh đạo đã trả về', 5: 'bước 5 – Trả kết quả' };
  // số bước của chữ “Bước XL” (“4. Chuyên viên hoàn tất hồ sơ”) – không có số thì theo chữ
  const stepNo = (t) => {
    const n = +((/^\s*(\d)\s*\./.exec(t || '') || [])[1] || 0);
    if (n >= 1 && n <= 5) return n;
    const q = norm(t || '');
    return /tra ket qua/.test(q) ? 5 : /hoan tat ho so/.test(q) ? 4 : /lanh dao/.test(q) ? 3 : /chuyen vien/.test(q) ? 2 : /tiep nhan/.test(q) ? 1 : 0;
  };
  // ---------- 🤖 tự làm tiếp (bạn yêu cầu 24/11: “khi đang ở tự động thì phải xem nó đang ở đâu thì bắt đầu làm tiếp các bước còn lại; nhiều lúc nó
  // dừng lại, tôi phải bấm chạy cả tb nó mới chạy tiếp; không được có thời gian chờ chết”) ----------
  // Màn hình hồ sơ / cửa sổ của chuỗi đứng yên RESUME_MS mà 🤖 không chạy gì (lần chạy trước dừng / bộ theo dõi không nhận ra việc), bạn không thao
  // tác, không có hộp hỏi chưa dạy → làm như bạn bấm ▶ cho màn hình đó (vẫn là 🤖: vướng thì tạm hoãn TB, làm TB khác). Mỗi TB tự làm tiếp tối đa
  // RESUME_MAX lần (đếm lại khi TB đi tiếp được); vẫn đứng → ⏸ tạm hoãn TB đó (lý do chung), 🤖 đóng cửa sổ của TB đó, làm TB khác.
  // Màn hình của TB đã xong / đã tạm hoãn / đang chờ lãnh đạo (không còn việc ở đây) → 🤖 đóng cửa sổ (không lưu), về danh sách làm TB khác.
  // Không tự làm tiếp: vai trò Lãnh đạo (bộ theo dõi riêng), đang “Chạy thử”, bạn bấm ■ Dừng, TB chờ bạn tự bấm Thực thi / Thực hiện
  const RESUME_MS = 10000; // (25/11) trước 30 giây
  const RESUME_MAX = 2;
  const RESUME_WIN_MS = 15 * 60 * 1000;
  const HOLD_RETRY_MS = 15000; // TB “đã dừng” (lần chạy 🤖 lỗi) → 15 giây sau (bạn không thao tác) 🤖 tự chạy lại (25/11: trước 45 giây)
  // (25/11 – bạn: “chế độ tự động phản ứng rất chậm”) bạn ngưng thao tác bao lâu thì 🤖 làm: bấm / gõ trên trang theo ms; rê / lăn chuột
  // (chỉ đang xem) tối đa 3 giây; dùng bảng điền tối đa 8 giây. Trước 25/11: rê chuột cũng bắt chờ đủ 20 giây
  const QUIET_MS = 8000;
  const userQuiet = (ms) =>
    Date.now() - USER.at >= ms && Date.now() - (USER.viewAt || 0) >= Math.min(ms, 3000) && Date.now() - (S.panelAt || 0) >= Math.min(ms, QUIET_MS);
  const resumeN = (id) => {
    const r = (S.resumeN || {})[id];
    return r && Date.now() - (r.at || 0) < RESUME_WIN_MS ? r.n || 0 : 0;
  };
  // 🤖 tự rời một màn hình (đóng cửa sổ / đi trang) tối đa 2 lần mỗi 15 phút – trang không chuyển được thì thôi, báo 1 lần (không lặp, không kêu mãi)
  function leaveCap(key) {
    const lk = 'leave|' + key;
    if (resumeN(lk) >= 2) {
      if (S.holdNote !== lk) {
        S.holdNote = lk;
        setStatus('🤖 đã thử rời màn hình này 2 lần mà chưa được – bạn chuyển trang giúp (Xử lý công việc / Tiếp nhận hồ sơ).', true);
      }
      return true;
    }
    S.resumeN = { ...(S.resumeN || {}), [lk]: { n: resumeN(lk) + 1, at: Date.now() } };
    return false;
  }
  // TB “đã dừng” (lần chạy lỗi, KHÔNG phải ■ Dừng / Chạy thử / lỗi chung) → 🤖 tự chạy lại (bạn yêu cầu 24/11: không phải bấm ▶):
  //  - dừng vì bạn vừa bấm / gõ trên trang → bạn ngưng 20 giây là chạy lại (không tính là TB lỗi);
  //  - dừng vì hộp hỏi chưa dạy → hộp đã đóng (bạn trả lời), bạn ngưng 5 giây là chạy lại;
  //  - lỗi khác → HOLD_RETRY_MS sau (bạn không thao tác) chạy lại.
  // Đã chạy lại RESUME_MAX lần vẫn dừng → ⏸ tạm hoãn TB (lý do của lần dừng), 🤖 đóng cửa sổ của TB đó, làm TB khác.
  // Màn hình đã dừng không có số TB (vd. sang danh sách / tiếp nhận lỗi vì trang chậm) → 5 phút sau (bạn không thao tác) cho chạy lại
  async function holdRetry() {
    if (!AUTO() || isLd() || S.sweepPause || S.userStopAt) return;
    const now = Date.now();
    // màn hình đã dừng không có số TB: 5 phút sau (bạn không thao tác) cho chạy lại – mỗi chữ ký tối đa 2 lần
    if (userQuiet(QUIET_MS))
      for (const s0 of [...S.autoFail]) {
        if (sigTb(s0) || now - ((S.autoFailAt || {})[s0] || 0) <= 5 * 60 * 1000) continue;
        const ne = ((S.autoFailN || {})[s0] || 0) + 1;
        if (ne > 2) continue;
        S.autoFailN = { ...(S.autoFailN || {}), [s0]: ne };
        S.autoFail.delete(s0);
        if (S.autoFailAt) delete S.autoFailAt[s0];
      }
    const due = [...S.autoHold].filter(([hid, h]) => {
      if (h.kind !== 'err' || h.stop || h.hard || h.noted) return false;
      if (h.cap) {
        // chờ bạn xác nhận “không phải người máy”: hộp báo đã đóng và ô xác thực đã có mã (không nhận ra ô: bạn ngưng 5 giây)
        const cs = captchaState();
        return now - (h.at || 0) >= 2000 && !pageDialog() && (cs ? cs.solved : userQuiet(5000));
      }
      if (h.user) return now - (h.at || 0) >= 5000 && userQuiet(QUIET_MS);
      if (h.nav || h.glob) return now - (h.at || 0) >= 12000 && userQuiet(QUIET_MS);
      if (h.dlg) return now - (h.at || 0) >= 3000 && userQuiet(5000);
      return now - (h.at || 0) >= HOLD_RETRY_MS && userQuiet(QUIET_MS);
    });
    if (!due.length || pageDialog() || realDlgOpen(await act('dialogState'))) return;
    for (const [id, h] of due) {
      if (h.nav || h.glob) {
        // trang chậm / lỗi chung: chạy lại (đếm riêng, tối đa 4 lần, không tính là TB lỗi); vẫn vậy → báo bạn 1 lần, KHÔNG tạm hoãn hàng loạt TB
        const nk = 'glob:' + id;
        if (resumeN(nk) >= 4) {
          setHold(id, { ...h, noted: 1 });
          needYou('Trang VBDLIS / mạng có vấn đề – bạn xem', 'bad');
          log0(`🤖 TB ${id}: lỗi chung lặp lại (trang không chuyển / không đưa được file…) – 🤖 không tự chạy lại TB này nữa, bạn xem rồi tắt / bật lại 🤖`);
          continue;
        }
        S.resumeN = { ...(S.resumeN || {}), [nk]: { n: resumeN(nk) + 1, at: now } };
        dropHold(id);
        for (const s0 of [...S.autoFail]) if (sigTb(s0) === id) S.autoFail.delete(s0);
        S.autoSig = '';
        log0(`🤖 TB ${id}: lỗi chung (trang chậm / không đưa được file…) – tự chạy lại`);
        continue;
      }
      const n0 = h.user || h.cap ? 0 : resumeN(id); // dừng vì bạn thao tác / chờ bạn xác thực không tính là TB lỗi
      if (n0 >= RESUME_MAX) {
        if (!(S.stage[id] || {}).hoan) markStage(id, 'hoan', 'auto', { lyDo: h.why || `🤖 dừng ở TB này nhiều lần – sửa xong bỏ tạm hoãn để 🤖 làm lại`, loi: h.loi });
        delete S.resumeN[id];
        dropHold(id);
        if (nsBump(id)) return;
        S.cvLeave = { tb: id, at: now, now: 1 }; // cửa sổ của TB này còn mở thì 🤖 đóng (không lưu), làm TB khác
        log0(`⏸ TB ${id}: 🤖 đã tự chạy lại ${RESUME_MAX} lần vẫn dừng – tạm hoãn, làm TB khác`);
        continue;
      }
      if (!h.user && !h.cap) S.resumeN = { ...(S.resumeN || {}), [id]: { n: n0 + 1, at: now } };
      dropHold(id);
      for (const s0 of [...S.autoFail]) if (sigTb(s0) === id) S.autoFail.delete(s0);
      S.autoSig = '';
      log0(`🤖 TB ${id}: ${h.cap ? 'bạn đã xác nhận “không phải người máy”' : 'lần chạy trước dừng'} – tự chạy lại${h.user || h.cap ? '' : ` (lần ${n0 + 1}/${RESUME_MAX})`}`);
    }
  }
  // (soát 24/11) ⏸ do 🤖 tự làm tiếp / tự chạy lại cũng đếm vào bộ ngắt 5 TB: nhiều TB liền nhau đều vướng → có thể trang đổi / mạng lỗi → tắt 🤖, kêu
  function nsBump(id) {
    // [app] 04.12-10 (trang thật 03:18: 5 TB hồ sơ cũ 24xx liền nhau cùng “Xóa tập tin không thành công” → bộ ngắt tắt 🤖, nghỉ 2 phút): TB tạm hoãn vì VBDLIS chặn
    // có câu báo rõ (không phải trang đổi / mạng lỗi) → không đếm
    const ho = (S.stage[String(id)] || {}).hoan;
    if (ho && /VBDLIS không cho Kết ISO|Xóa tập tin không thành công|không xóa lần nữa|thay bản đã ký một lần/.test(`${ho.lyDo || ''} ${ho.loi || ''}`)) return false;
    S.nsRun = (S.nsRun || 0) + 1;
    if (S.nsRun < NS_MAX) return false;
    S.nsRun = 0;
    S.cvLeave = null;
    S.opts = { ...S.opts, tuDong: false };
    safeSet({ tbOpts: S.opts });
    setStatus(`${NS_MAX} TB liên tiếp bị tạm hoãn vì vướng (TB ${id} là TB thứ ${NS_MAX}) – có thể trang VBDLIS đổi / mạng lỗi: tiện ích TẮT 🤖. Bạn xem các TB ⏸ ở bảng Tiến độ rồi bật lại 🤖`, true);
    needYou('🤖 đã tắt – xem bảng điền', 'bad');
    try {
      renderTop();
    } catch (e) {}
    return true;
  }
  // ■ Dừng lúc 🤖 đang chạy → thôi tự làm tiếp / tự chạy lại (giữ qua tải lại trang) tới khi bạn bấm ▶ / tắt – bật lại 🤖
  const USTOP_KEY = 'vbdlis-dien-nhanh-ustop';
  function userStopSet(on) {
    S.userStopAt = on ? Date.now() : 0;
    try {
      if (on) sessionStorage.setItem(USTOP_KEY, String(S.userStopAt));
      else sessionStorage.removeItem(USTOP_KEY);
    } catch (e) {}
  }
  // (soát 24/11) trang không có thanh trái “Xử lý công việc”, không phải danh sách / tiếp nhận / hồ sơ, không có cửa sổ (vd. trang lỗi sau khi tải lại) –
  // bạn không thao tác → tải lại trang, chờ tăng dần (1, 2, 5, 10 phút); trang đăng nhập (có ô mật khẩu) → không tải lại
  const DEAD_KEY = 'vbdlis-dien-nhanh-dead';
  function deadPageReload() {
    if (!AUTO() || !userQuiet(QUIET_MS) || document.querySelector('input[type="password"]')) return;
    const now = Date.now();
    let st = null;
    try {
      st = JSON.parse(sessionStorage.getItem(DEAD_KEY) || 'null');
    } catch (e) {}
    if (!st || now - (st.seen || 0) > 15 * 60 * 1000) st = { seen: now, n: 0, next: now + 60000 };
    if (now < (st.next || 0)) {
      try {
        sessionStorage.setItem(DEAD_KEY, JSON.stringify(st));
      } catch (e) {}
      return;
    }
    st.n = (st.n || 0) + 1;
    st.next = now + [60, 120, 300, 600][Math.min(3, st.n)] * 1000;
    st.seen = now;
    try {
      sessionStorage.setItem(DEAD_KEY, JSON.stringify(st));
    } catch (e) {}
    setStatus(`🤖 trang không có mục “Xử lý công việc” (trang lỗi?) – tải lại trang (lần ${st.n})…`);
    S.autoCool = now + 8000;
    setTimeout(() => {
      try {
        location.reload();
      } catch (e) {}
    }, 1500);
  }
  // dòng báo ngắn của 🤖 (không xóa nhật ký lần chạy trước)
  function log0(t) {
    setStatus(t);
    try {
      console.info('[VBDLIS Điền Nhanh]', t);
    } catch (e) {}
  }

  // ---------- (01/12) XÃ BẮC LŨNG – bộ máy riêng (BL_ENGINE) ----------
  // Ô “Xã/Phường” = Xã Bắc Lũng, vai trò Chuyên viên: bộ theo dõi (blScreen) đọc màn hình thành chữ ký “bl<việc>:<TB>:…”; MỘT tài khoản chuyên viên
  // (ô “Chuyên viên” của mục “Tài khoản Xã Bắc Lũng”, tab Biên nhận) làm bước 1, 2, 4; runAll rẽ vào blRun (dùng chung khung nhật ký / dừng / ⏸ tạm hoãn
  // của Việt Yên), blRun gọi phần việc ở 3 tệp nạp TRƯỚC panel.js: window.__vbdlisBL.buoc1 / buoc2 / buoc4 (K, C, x, sig). Việt Yên không đi qua đoạn này.
  //   bước 1: bltn (Tiếp nhận trống – TB chưa tiếp nhận) · blhs (hồ sơ vừa lưu) · blqt1 (Quy trình “Tiếp nhận hồ sơ”) · blcho:<TB>:2
  //   bước 2 / 4: bldon (cửa sổ đơn) · blqt2 (Quy trình bước 2) · blkq (Quy trình 5 tác vụ) · blcho:<TB>:3|5 · blres (cửa sổ khác của TB đang làm)
  //   chung: blgo (Danh sách hồ sơ thụ lý → mở hồ sơ) · blnav1 (→ Tiếp nhận hồ sơ) · blnav2 (→ Xử lý công việc) · cvback (rời TB vừa ⏸ / chờ file)
  const BL_MA_XA = '07498';
  // số biên nhận ở Bắc Lũng: (1) VBDLIS tự cấp – 15 chữ số liền = 74981 + năm + 6 số thứ tự (nhận cả khi trang tách nhóm bằng dấu cách / chấm / gạch);
  // (2) (1.22.8 – bạn 01/12: “tự đặt tên theo mẫu đi”, chọn mẫu “KH 2959.07498.tờ.thửa”) 🤖 gõ ở bước 1 như Việt Yên: KH 2959.07498.<tờ>.<thửa>-<tờ>.<thửa>…
  const BL_SBN_PREFIX = 'KH 2959.' + BL_MA_XA + '.';
  // (3) (1.22.16 – hồ sơ tồn đọng cũ, người khác gõ tay) “KH.2959.<tờ>.<thửa>”, “KH2959.<tờ>.<thửa>”, “KH.2959.07498.…”, “KH 2959.07498<tờ>.…” – mã xã khác
  // (5 chữ số, vd. 07777) không nhận; mỗi cách viết là một số riêng (“KH.2959” ≠ “KH2959”), chỉ bỏ qua dấu cách
  // [app] 04/12: nhận cả số gõ sai trên chính VBDLIS (“KH259.07498.43.515”, “KH2959.077498.122.129”, “KH2929.129.176”) – gõ đúng chữ để tìm
  const BL_SO_SRC =
    '(?<!\\d)7498\\d[\\s.\\-]?20\\d{2}[\\s.\\-]?\\d{6}(?!\\d)|[Kk][Hh][\\s.]*2\\d{2,3}\\.(?:0*7+498\\.?\\d|\\d{1,3}\\.\\d)[\\d.\\-]*';
  // khóa so số: 15 chữ số → chỉ chữ số; KH … → bỏ dấu cách, chữ hoa, bỏ dấu chấm / gạch cuối (KH2959.07498.57.40-76.149)
  const blSoKey = (s) => {
    const m = new RegExp(BL_SO_SRC).exec(khNorm(String(s ?? '')));
    if (!m) return '';
    return /^kh/i.test(m[0]) ? m[0].replace(/\s+/g, '').replace(/[.\-]+$/, '').toUpperCase() : digitsOf(m[0]);
  };
  // số để hiện / gõ vào ô của trang: khóa KH2959.… → “KH 2959.…” (như trang ghi); 15 chữ số giữ nguyên
  const blSoDisp = (k) => (/^KH\s*2959/i.test(String(k || '')) ? String(k).replace(/^KH\s*/i, 'KH ') : String(k || ''));
  // (1.22.8) số biên nhận 🤖 gõ ở bước 1 cho TB: KH 2959.07498. + các <tờ>.<thửa> nối bằng “-”, đúng thứ tự thửa của TB (như Việt Yên)
  const blSbnPlan = (x) => {
    const ts = ((x && x.thua) || []).filter((t) => t && String(t.soTo || '').trim() && String(t.soThua || '').trim());
    return ts.length ? BL_SBN_PREFIX + ts.map((t) => `${String(t.soTo).trim()}.${String(t.soThua).trim()}`).join('-') : '';
  };
  const blSt = (x) => (x && S.stage[String(x.tb)]) || {};
  // số biên nhận của TB: cột Số biên nhận (CSV) hoặc số tiện ích đọc lại sau Lưu hồ sơ (tbStage.sbn – còn khi nạp lại CSV)
  // [app] đợt file KH 2959.07498.….DDK / .TBXN: CSV do skill làm điền sẵn số theo mẫu = số SẼ gõ ở bước 1, chưa phải hồ sơ đã có (TB chưa có dấu tiếp nhận
  // nào) – như blSoPlanned của tiện ích 1.22.14; số đã có hồ sơ thì trang từ chối lúc Lưu, bộ máy tìm hồ sơ đó, không nhận lần 2
  const blSoPlanned = (x) => {
    const s = blSt(x);
    if (!x || x.buoc2 || x.buoc4 || x.kieuFile !== 'vy' || s.sbn || s.tn || s.cv || s.ld || s.trk || s.xong || s.tra) return false;
    const k = blSoKey(x.soBienNhan);
    return !!k && k === blSoKey(blSbnPlan(x));
  };
  const blSoOf = (x) => (x ? (blSoPlanned(x) ? '' : blSoKey(x.soBienNhan) || blSoKey(blSt(x).sbn)) : '');
  // (1.22.16) các cách gõ vào ô tìm của trang (trang tìm đúng từng chữ, kể cả dấu cách): số của TB đọc từ VBDLIS (Tiến độ “Bước 2” / “Bước 4”) → đúng chữ
  // trong dữ liệu trước; số “KH2959…” → thử cả “KH 2959…” lẫn “KH2959…”
  const blSoGo = (x) => {
    const k = blSoOf(x);
    if (!/^KH/i.test(k)) return k ? [k] : [];
    const raw = String((x && x.soBienNhan) || '').replace(/\s+/g, ' ').trim().replace(/[.\-]+$/, '');
    const r = blSoKey(raw) === k ? [raw] : [];
    return uniq([...(x.buoc2 || x.buoc4 ? r : []), blSoDisp(k), k, ...r]);
  };
  const blTbsOfSo = (k) => (k ? S.data.filter((x) => blSoOf(x) === k) : []);
  const blTbOfSo = (so) => {
    const l = blTbsOfSo(blSoKey(so));
    return l.length === 1 ? l[0] : null;
  };
  const BL_WHO_TEXT = { cv: 'chuyên viên', ld: 'lãnh đạo' };
  const BL_QT_STEP = { tn: 1, cv: 2, kd: 3, kq: 4, tra: 5 };
  // cửa sổ riêng của quy trình Bắc Lũng (tiêu đề đã bỏ dấu)
  const BL_WIN = [/^(thong tin )?ho gia dinh\b/, /^(danh sach )?giay to dinh kem\b/, /^chon file ho so quet\b/];
  // được tự đóng (không lưu) khi rời TB vừa ⏸ / chờ file (cvGoBack)
  const BL_LEAVE_WIN = [...CV_LEAVE_WIN, ...BL_WIN];
  // cửa sổ con của TB đang làm (bước 2 / 4) → bộ máy Bắc Lũng làm tiếp (không chạy mẫu tab Trường thay)
  const BL_TASK_WIN = [CHU_MODAL, THUA_MODAL, ...BL_WIN, /^ket iso\b/, /^cap nhat du lieu phap ly\b/, /^luu kho ho so quet\b/, /^(thong tin )?ho so quet\b/, /^tra ho so\b/];
  // cửa sổ chỉ có nút (bộ điền đếm là “hộp”) mà không phải hộp hỏi của trang
  const BL_BOX_WIN = [...BOX_WIN, ...BL_WIN];
  const BL_KIND_TEXT = {
    bltn: 'tiếp nhận hồ sơ (bước 1)',
    blhs: 'hồ sơ vừa lưu (bước 1)',
    blqt1: 'Quy trình – Tiếp nhận hồ sơ (bước 1)',
    blqt2: 'Quy trình – Nhập đăng ký (bước 2)',
    bldon: 'cửa sổ Nhập đơn đăng ký',
    blkq: 'Quy trình 5 tác vụ (bước 4)',
    bltra: 'Trả hồ sơ (bước 5)',
    blcho: 'chọn người xử lý tiếp theo',
    blgo: 'mở hồ sơ từ Danh sách hồ sơ thụ lý',
    blres: 'làm tiếp cửa sổ đang mở',
    blnav1: 'sang Tiếp nhận hồ sơ',
    blnav2: 'sang Danh sách hồ sơ thụ lý',
    blnhan: 'nhận hồ sơ đã có trên VBDLIS (bước 4)',
    blpg: 'bỏ lọc / lật trang Danh sách hồ sơ thụ lý',
  };
  // việc bước 1 (con trỏ tiếp nhận đi theo TB này); TB các bước sau là “TB đang làm” – cửa sổ con mở sau đó vẫn biết của TB nào
  const BL_STEP1 = /^bl(tn|hs|qt1)$/;
  const BL_C = {
    MA_XA: BL_MA_XA,
    PHUONG: 'Xã Bắc Lũng (xã Yên Sơn - huyện Lục Nam cũ)',
    QUY_TRINH: 'XA_KH2959',
    GIAY_TO: 'Đơn đăng ký+GT',
    THOI_HAN: '50 năm kể từ ngày cấp Giấy chứng nhận',
    NGUON_GOC: 'Nhà nước giao đất không thu tiền sử dụng đất',
    MDSD: { LUC: 'LUC (Đất chuyên trồng lúa)' },
    DK_CAP_GIAY: 'Chưa đủ điều kiện cấp giấy',
    LOAI_HSQ: { don: 'Đơn đăng ký', gt: 'Giấy tờ hồ sơ', tb: 'Thông báo xác nhận kết quả đăng ký' },
    GT_ROWS: (x) => ['ĐƠN ĐĂNG KÝ', 'GIẤY TỜ', ...((x && x.thua) || []).map((t) => 'THÔNG BÁO THỬA ' + t.soTo + '_' + t.soThua)],
  };
  // dòng báo của 🤖 Bắc Lũng (mỗi câu một lần); S.blWhy: lý do không có việc (bấm ▶ thì hiện)
  const blNote = (t, bad) => {
    S.blWhy = t;
    if (S.holdNote === 'bl|' + t) return;
    S.holdNote = 'bl|' + t;
    setStatus(t, bad);
  };
  const blMin = () => Math.floor(Date.now() / 60000);
  // bạn không thao tác trên trang / bảng điền ms (vừa bật 🤖 mà chưa đụng trang thì đi ngay) – trước khi 🤖 tự rời trang
  const blQuiet = (ms) => (Date.now() - USER.at >= ms && Date.now() - (S.panelAt || 0) >= Math.min(ms, QUIET_MS)) || (S.autoOnAt || 0) > USER.at;
  // Danh sách hồ sơ thụ lý: bạn không thao tác (ô tìm có chữ BẠN gõ → 30 giây), không bấm ■ Dừng – như Việt Yên
  const blListQuiet = () => {
    const sb = sbnSearch();
    const userQ = !!sb && !!sb.input.value.trim() && sb.input.value !== S.sweepTyped;
    const quiet = Date.now() - USER.at >= (userQ ? 30000 : 5000) || (!userQ && (S.autoOnAt || 0) > USER.at);
    return quiet && Date.now() - (S.panelAt || 0) >= QUIET_MS && !S.sweepPause;
  };
  // TB 🤖 không tự làm lúc này: ⏸ tạm hoãn, đang chờ file (thả file mới thì làm lại)
  const blSkip = (x) => !x || !!blSt(x).hoan || !!blSt(x).blWait;
  // TB đã ✓ Xong (1.22.18: đã Trả hồ sơ; bản trước: đã chuyển bước 5) – cửa sổ / Quy trình đang mở không phải việc của TB này nữa
  const blDone = (x) => !!x && (!!blSt(x).xong || !!blSt(x).tra);
  const blChainX = () => {
    const id = chainTbId();
    return id ? S.data.find((y) => String(y.tb) === id) || null : null;
  };

  // tài khoản đang đăng nhập (góc trên phải) so với 2 ô tài khoản Bắc Lũng – nhận cả tài khoản không có tiền tố “bgi.”. Không rõ / trùng → ''
  function blWho() {
    const acc = { cv: accNorm(S.opts.blCV), ld: accNorm(S.opts.blLD) };
    const roles = new Set();
    for (const el of document.querySelectorAll('header *, nav *, .navbar *, .main-header *, .page-header *, .top-menu *, .user-info *, .dropdown-user *')) {
      if (el.children.length || el.closest('#' + HOST_ID) || el.closest('.modal, [role="dialog"], table, .dropdown-menu') || !shownEl(el)) continue;
      const raw = String(el.textContent || '');
      const t = accNorm(raw);
      if (!t || t.length > 120) continue;
      const toks = new Set([t, ...raw.split(/[\s,;:()[\]|]+/).map(accNorm).filter(Boolean)]);
      for (const [r, a] of Object.entries(acc)) if (a && toks.has(a)) roles.add(r);
    }
    return roles.size === 1 ? [...roles][0] : '';
  }

  // ----- số biên nhận trên trang (Bắc Lũng): các hàm dùng chung (dossierSo, tbOfSo, rowSo, listDataRows…) rẽ vào đây khi isBL() -----
  // số sau nhãn “Số biên nhận” (ô / chữ ngay sau nhãn, khung Thông tin hồ sơ) – ngoài cửa sổ con, bỏ link “Lấy lại thông tin biên nhận”
  function blLabelNumbers() {
    const SKIP = '.modal, [role="dialog"], .toast, #toast-container, .notifyjs-corner, .notifyjs-container, .jconfirm, .dropdown-menu, #' + HOST_ID;
    const ok = (el) => !!el && !el.closest(SKIP) && shownEl(el);
    const valOf = (el) => {
      if (!el) return '';
      if (/^(INPUT|TEXTAREA)$/.test(el.tagName)) return blSoKey(el.value);
      const c = el.cloneNode(true);
      c.querySelectorAll('#btnBindInfoLastBienNhan, a, button').forEach((y) => /lay lai thong tin bien nhan/.test(norm(y.textContent)) && y.remove());
      const inp = el.querySelector('input, textarea');
      return blSoKey(khNorm(c.textContent || '')) || (inp ? blSoKey(inp.value) : '');
    };
    const vals = new Set();
    for (const lab of document.querySelectorAll('label, span, div, td, th, b, strong, p, dt')) {
      if (lab.children.length > 1 || !/^so bien nhan$/.test(norm(lab.textContent).replace(/[:*\s]+$/, '')) || !ok(lab)) continue;
      let hit = lab.htmlFor ? valOf(document.getElementById(lab.htmlFor)) : '';
      for (let sib = lab.nextElementSibling, k = 0; sib && k < 3 && !hit; sib = sib.nextElementSibling, k++) hit = valOf(sib);
      if (!hit) {
        const grp = lab.parentElement && lab.parentElement.closest('.form-group, tr');
        const inp = grp && grp.querySelector('input, textarea');
        if (inp) hit = valOf(inp);
      }
      if (hit) vals.add(hit);
    }
    return [...vals];
  }
  // dòng hồ sơ của Danh sách hồ sơ thụ lý = dòng có số 15 chữ số (cách lấy dòng như listDataRows của Việt Yên)
  function blListRows() {
    const re = new RegExp(BL_SO_SRC);
    const pick = (root0, sel) => {
      const cand = [...root0.querySelectorAll(sel)].filter(
        (r) => !r.closest('#' + HOST_ID) && !r.closest('.modal, [role="dialog"], thead, .toast, #toast-container, .dropdown-menu') && re.test(khText(r)) && shownEl(r) && !isLabelRow(r)
      );
      return cand.filter((r) => !cand.some((o) => o !== r && r.contains(o)));
    };
    const box = listBox();
    if (box && box.querySelector('tbody tr')) return pick(box, 'tbody tr, [role="row"]');
    return pick(document, 'tbody tr, [role="row"], li, .list-group-item, .item');
  }
  const blRowSo = (tr) => blSoKey(khText(tr));
  // số của hồ sơ đang hiện, đọc ngay (không qua bộ điền): nhãn “Số biên nhận”; ở danh sách: còn đúng 1 hồ sơ / dòng tiện ích vừa chọn
  function blSoNow() {
    const n = blLabelNumbers();
    if (n.length) return n.length === 1 ? n[0] : '';
    if (!onListPage()) return '';
    const rows = blListRows();
    const ks = uniq(rows.map(blRowSo).filter(Boolean));
    if (ks.length === 1) return ks[0];
    if (S.listPick && Date.now() - S.listPick.at < 3 * 60 * 1000) {
      const sel = uniq(rows.filter(rowSelected).map(blRowSo).filter(Boolean));
      if (sel.length === 1 && sel[0] === blSoKey(S.listPick.so)) return sel[0];
    }
    return '';
  }
  async function blDossierSo() {
    let v = '';
    try {
      v = blSoKey((await readField('Số biên nhận')) || '');
    } catch (e) {}
    return v || blSoNow();
  }
  // ô “Mã đơn” của cửa sổ Nhập đơn đăng ký (trang tự điền = số biên nhận)
  function blDonSo() {
    const ms = outer(shownModals().filter((m) => DON_MODAL.test(titleOf(m))));
    const m = ms[ms.length - 1];
    if (!m) return '';
    for (const lab of m.querySelectorAll('label, span, td, th, b, strong, dt, div')) {
      if (lab.children.length > 1 || !/^ma don$/.test(norm(lab.textContent || '').replace(/[:*\s]+$/, ''))) continue;
      const f = lab.htmlFor ? document.getElementById(lab.htmlFor) : null;
      const grp = (lab.parentElement && lab.parentElement.closest('.form-group, tr')) || lab.parentElement;
      const inp = (f && /^(INPUT|TEXTAREA)$/.test(f.tagName) ? f : null) || (grp && grp.querySelector('input, textarea'));
      const k = blSoKey(inp ? inp.value : '');
      if (k) return k;
    }
    const vals = uniq([...m.querySelectorAll('input')].map((i) => blSoKey(i.value)).filter(Boolean));
    return vals.length === 1 ? vals[0] : '';
  }
  // số biên nhận 15 chữ số đang hiện (cửa sổ đơn: Mã đơn; màn hình hồ sơ / khung Thông tin hồ sơ / dòng đang chọn ở danh sách) – không thì ''
  const blReadSo = () => blDonSo() || blSoNow();
  // hồ sơ của Quy trình tiện ích vừa mở (đã kiểm đúng số) – khi trang không còn hiện số: chỉ khi cửa sổ trên cùng vẫn là Quy trình của ĐÚNG lượt
  // mở đó (mã lượt mở của bộ điền). Trang dùng lại MỘT cửa sổ Quy trình cho mọi hồ sơ – bạn mở hồ sơ khác là lượt mở mới, không bị gán nhầm TB
  const blOpenedSo = async () => {
    const o = S.blOpened;
    if (!o || !o.oid || Date.now() - o.at >= 30 * 60 * 1000 || !qtModal()) return '';
    let tp = null;
    try {
      tp = (await act('modalState')).find((y) => y && y.open) || null;
    } catch (e) {}
    return tp && /^quy trinh xu ly\b/.test(modalKey(tp)) && tp.oid === o.oid ? o.so : '';
  };
  const blSoHere = async () => (await blDossierSo()) || (await blOpenedSo());
  // TB của hồ sơ đang hiện. byName (bước 1): số chưa ghi cho TB nào → TB đã bấm Lưu hồ sơ (chưa có số) đúng người nộp – bước 1 đọc lại số
  async function blScreenTb(byName) {
    const so = await blSoHere();
    if (!so) return null;
    const l = blTbsOfSo(so);
    if (l.length === 1) return l[0];
    if (l.length || !byName) return null;
    // (1.22.8) số KH 🤖 đã gõ ở bước 1 – TB đã bấm Lưu hồ sơ mà chưa đọc số → đúng TB đó (chắc hơn theo tên người nộp)
    const byPlan = S.data.filter((y) => !!blSt(y).tnClick && !blSoOf(y) && blSoKey(blSbnPlan(y)) === so);
    if (byPlan.length === 1) return byPlan[0];
    let nn = '';
    try {
      nn = (await readField('Người nộp hồ sơ')) || '';
    } catch (e) {}
    if (!nn) return null;
    const c = S.data.filter((x) => {
      const h = (x.nguoiNop && x.nguoiNop.hoTen) || '';
      return !!blSt(x).tnClick && !blSoOf(x) && !!h && (normVal(h) === normVal(nn) || toneFold(h) === toneFold(nn));
    });
    return c.length === 1 ? c[0] : null;
  }
  // bước 2 / 4: TB của hồ sơ đang hiện; không đọc được số → TB đang làm (mở từ danh sách); đọc được mà không phải TB nào → null
  // noChain: KHÔNG lấy TB đang làm khi không đọc được số (Quy trình – có thể là hồ sơ khác bạn tự mở; ghi mốc theo Quy trình phải đúng hồ sơ)
  async function blHereTb(noChain) {
    const so = await blSoHere();
    return so ? blTbOfSo(so) : noChain ? null : blChainX();
  }
  // “Thôn …” của TB (địa chỉ thửa đầu / chủ / người nộp: đoạn trước dấu phẩy), viết hoa chữ đầu từng tiếng như danh sách của trang
  function blThon(x) {
    const src = [...((x && x.thua) || []).map((t) => t && t.diaChi), ...((x && x.chu) || []).map((p) => p && p.diaChi), x && x.nguoiNop && x.nguoiNop.diaChi];
    for (const s of src)
      for (const part of String(s || '').split(',')) {
        const p = part.normalize('NFC').replace(/\s+/g, ' ').trim();
        if (/^thon\s/.test(norm(p))) return p.split(' ').map((w) => w.charAt(0).toLocaleUpperCase('vi') + w.slice(1).toLocaleLowerCase('vi')).join(' ');
      }
    return '';
  }
  // ---- (1.22.18 – trang thật 03/12: TB 7179 “danh sách không có mục Thôn Yên Thịnh – thấy: Thêm tổ dân phố”) danh mục Tổ dân phố của trang ----
  // Trang cất danh mục này trong trình duyệt; kho bị rỗng (trang tải lại lúc đang ghi) thì KHÔNG thôn nào chọn được. Nhờ trang tải lại (vbdlisDanhMuc),
  // xem thôn của TB có trong danh mục chưa – TRƯỚC khi bấm “…” lấy số thứ tự. Nhớ theo lần tải trang
  let blDM = null;
  let blDMrun = null;
  let blDMcu = false;
  function blDanhMuc() {
    if (blDM) return Promise.resolve(blDM);
    if (!blDMrun)
      blDMrun = (async () => {
        const r = await send({ type: 'vbdlis-danhmuc', xaId: +BL_MA_XA });
        if (!r || !r.ok) {
          if (!blDMcu && /khong hop le/.test(norm((r && r.error) || ''))) {
            blDMcu = true;
            setEvt(
              '⚠ Chrome còn chạy <b>phần nền bản cũ</b> của tiện ích (chưa tải lại được danh mục Tổ dân phố): mở <b>chrome://extensions</b>, bấm nút <b>↻ (Tải lại)</b> ở “VBDLIS Điền Nhanh”, rồi F5 trang VBDLIS.',
              true
            );
          }
          return { none: true };
        }
        const f = r.result;
        if (!f || f.none) return { none: true };
        if (f.n) blDM = f;
        if (f.tai)
          log0(
            f.n
              ? `📚 danh mục Tổ dân phố trong trình duyệt bị rỗng – đã nhờ trang tải lại: ${f.n} tổ dân phố, xã Bắc Lũng ${f.thon.length}`
              : `⚠ danh mục Tổ dân phố trong trình duyệt bị rỗng, tải lại chưa được (${f.why || 'không rõ'})`
          );
        if (f.n) blThonNha(f);
        return f;
      })().finally(() => {
        blDMrun = null;
      });
    return blDMrun;
  }
  const vN = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  const thonTran = (s) => vN(s).replace(/^(thôn|tdp|tổ dân phố|khu phố|khu|xóm|bản|làng)\s+/, '');
  // tên thôn của TB đúng chữ danh mục: trùng cả chữ; không thì trùng phần tên riêng (chỉ khi đúng một tên). '' = không có
  function blThonDM(x, f) {
    const t = blThon(x);
    if (!t || !f || !f.thon) return '';
    const d = f.thon.find((y) => vN(y) === vN(t));
    if (d) return d;
    const gan = uniq(f.thon.filter((y) => thonTran(y) === thonTran(t)));
    return gan.length === 1 ? gan[0] : '';
  }
  // (1.22.24) đang điền mà ô Tổ dân phố không có thôn → xem lại danh mục của trang, rỗng thì nhờ trang tải lại
  async function blTaiThon() {
    blDM = null;
    await blDanhMuc();
  }
  const blThonTen = (x) => (blDM && blThonDM(x, blDM)) || blThon(x);
  async function blCanThon(C, x) {
    const f = await blDanhMuc();
    if (!f || f.none || (f.n && !f.thon.length)) return; // không hỏi được trang / danh mục không ghi theo xã này → làm như cũ
    const c = C.step('Danh mục Tổ dân phố của trang');
    if (!f.n) throw new Error(`danh mục Tổ dân phố trong trình duyệt đang rỗng, nhờ trang tải lại mà chưa có (${f.why || 'không rõ'}) – F5 trang VBDLIS, 🤖 làm lại`);
    const t = blThonDM(x, f);
    if (!t) throw new Error(`danh mục Tổ dân phố xã Bắc Lũng trên VBDLIS không có thôn của TB ${x.tb} (${blThon(x)}) – có ${f.thon.length} tên: ${f.thon.slice(0, 12).join(', ')}`);
    c.ok(`${t}${f.tai ? ' (danh mục bị rỗng – trang vừa tải lại)' : ''}`);
  }
  // ⏸ vì Tổ dân phố mà giờ danh mục có thôn của TB → bỏ ⏸, 🤖 làm tiếp (tới 2 lần mỗi TB)
  function blThonNha(f) {
    if (!isBL() || !S.initDone) return;
    const out = [];
    for (const x of S.data) {
      const id = String(x.tb);
      const s = blSt(x);
      if (!s.hoan || s.don || s.ld || (+s.blThonN || 0) >= 2) continue;
      if (!/khong chon duoc to dan pho|danh muc to dan pho/.test(norm(s.hoan.loi || '')) || !blThonDM(x, f)) continue;
      const n = (+s.blThonN || 0) + 1;
      blUnhold(id);
      S.stage[id] = { ...(S.stage[id] || {}), blThonN: n };
      saveStage(id);
      out.push(id);
    }
    if (!out.length) return;
    log0(`🔓 danh mục Tổ dân phố đã có – bỏ ⏸ TB ${out.join(', ')}`);
    setEvt(`🔓 Danh mục <b>Tổ dân phố</b> của trang đã có lại – bỏ ⏸ TB ${esc(out.join(', '))}, 🤖 làm tiếp.`);
    try {
      renderTop();
    } catch (e) {}
  }
  // sau “Lưu hồ sơ thành công” (bước 1): đọc ô Số biên nhận tới khi có số (15 chữ số VBDLIS cấp / KH 2959.07498.… 🤖 gõ – 1.22.8) → ghi cho TB
  // (cột Số biên nhận + tbStage.sbn, dạng trang ghi)
  async function blCaptureSo(x, C) {
    const c = C && C.step ? C.step('Đọc lại số biên nhận VBDLIS vừa cấp') : null;
    let so = '';
    for (const t0 = Date.now(); Date.now() - t0 < 8000 * slowK(); ) {
      if (C && C.stopIf) C.stopIf();
      let v = '';
      try {
        v = (await readField('Số biên nhận')) || '';
      } catch (e) {}
      so = blSoKey(v) || blSoNow();
      if (so) break;
      await sleep(500);
    }
    if (!so) throw new Error('đã lưu hồ sơ mà chưa đọc được Số biên nhận trên trang (KH 2959.07498.… / 15 chữ số) – bạn xem số trên VBDLIS, ghi vào cột Số biên nhận của TB này rồi bỏ tạm hoãn');
    const had = blSoOf(x);
    if (had && had !== so) throw new Error(`số biên nhận trên trang là ${so}, khác số đã ghi cho TB ${x.tb} (${had}) – tiện ích không ghi đè`);
    const other = S.data.filter((y) => y !== x && blSoOf(y) === so);
    if (other.length) throw new Error(`số biên nhận ${so} trên trang đã là của TB ${other.map((y) => y.tb).join(', ')} – tiện ích không ghi cho TB ${x.tb}`);
    const disp = blSoDisp(so); // (1.22.8) số KH ghi đúng dạng trang (“KH 2959.…”) – tìm trên VBDLIS gõ đúng chữ này
    if (String(x.soBienNhan || '') !== disp) {
      x.soBienNhan = disp;
      markDirty(x);
    }
    await setMark(x.tb, 'sbn', disp);
    if (c) c.ok(disp);
    renderTop();
    return so;
  }
  // màn hình cho biết hồ sơ đã ở bước n → ghi các mốc còn thiếu tới bước đó (không lùi, không bỏ mốc). (1.22.18) Bước 5 chỉ ghi “đã chuyển bước
  // Trả kết quả” – ✓ Xong khi Trả hồ sơ xong
  // ----- (1.22.21 – bạn 03/12) trạng thái = bước của hồ sơ trên VBDLIS -----
  // 1 chưa lưu / đã lưu mà chưa chuyển bước 2 · 2 nhập đơn · 3 đang ở lãnh đạo · 4 lãnh đạo đã trả về, hoàn tất · 5 đã chuyển Trả kết quả, chưa Trả hồ sơ.
  // ld chỉ cho biết ĐÃ chuyển lãnh đạo; về bước 4 hay chưa: dấu b4 (trang đã hiện bước 4 / bạn đặt), việc bước 4 đã làm, CSV ghi “Bước 4”
  function blBuoc(x) {
    const s = blSt(x);
    if (s.trk || s.tra) return 5;
    if (s.ld || s.kd || s.kq) {
      if (s.b3 && s.b3 >= (+s.b4 || 0)) return 3;
      return s.b4 || s.kq || s.ldBy === 'csv' || (x && x.buoc4 && s.ldBy !== 'auto') || Object.keys(s).some((k) => /^bl4/.test(k)) ? 4 : 3;
    }
    if (s.cv) return 2;
    return blSoOf(x) && !s.tn ? (x.buoc4 ? 4 : 2) : 1; // có số mà chưa có mốc nào (dữ liệu từ máy khác): hồ sơ đã có trên VBDLIS – trang sẽ cho biết đúng bước
  }
  // đặt TB đúng bước n (giữ Số biên nhận): ghi mốc còn thiếu, bỏ mốc của bước sau; việc bước 4 đã làm giữ lại khi n ≥ 4
  function blDat(x, n, by) {
    const id = String(x.tb);
    const s0 = S.stage[id] || {};
    const s = { ...s0 };
    const now = Date.now();
    const bo = (re) => Object.keys(s).forEach((k) => re.test(k) && delete s[k]);
    bo(/^(xong|xongBy|tra|traBy|traMiss|ldUnk|sot|hoan|tnClick|rd|fwd|bl5miss|blLa|blWait|daDung)$/);
    if (by === 'tay' && (s0.xongBy === 'ds' || s0.traBy === 'ds')) s.dsNo = now; // ✓ do tiện ích suy ra mà bạn đổi lại → không tự tích ✓ lại
    if (n < 5) bo(/^trk/);
    if (n < 4) bo(/^(bl4.*|b4|kq|kqBy)$/);
    if (n === 4 && by === 'tay' && s.bl4P && s.bl4P.k === 'lk' && !s.bl4lk) s.bl4P = { ...s.bl4P, n: 0 }; // (1.22.29) bạn đã xem → được bấm “Cập nhật” Lưu kho lại (giữ recs0: đã có hồ sơ quét mới thì không thêm nữa)
    if (n === 4 && by === 'tay' && !s.bl4iso) bo(/^bl4(L|KG)$/); // (1.22.27) bạn đổi tay sang Bước 4 → đếm lại, không “Không giải quyết” theo lần trước
    if (n < 3) bo(/^(ld|ldBy|kd|kdBy|b3)$/);
    // về bước 2: làm lại từ nhập đơn (mục đã có trong đơn thì 🤖 bỏ qua), đếm lại số lần thử; giữ số thứ tự hồ sơ đã lấy
    if (n === 2) bo(/^(don|donBy|lech|htClick|bl2(sttN|ca|ho|hoN|th|bo|lt|htR|tr))$/);
    if (n < 2) bo(/^(cv|cvBy|don|donBy|lech|htClick|bl2.*)$/);
    for (const [k, m] of [['tn', 1], ['cv', 2], ['ld', 3], ['trk', 5]])
      if (n >= m && !s[k]) {
        s[k] = now;
        s[`${k}By`] = by;
      }
    if (n === 3) s.b3 = now;
    else delete s.b3;
    if (n === 4) s.b4 = now;
    if (by === 'tay') s.dat = now;
    else delete s.dat;
    S.stage[id] = s;
    saveStage(id);
  }
  // mốc chuyển bước vừa ghi (10 phút) – cột Bước XL / Quy trình có thể còn là bản cũ → không lùi bước theo trang
  const blMoi = (x) => {
    const s = blSt(x);
    const t = Math.max(...['cv', 'ld', 'trk'].map((k) => +s[k] || 0), (s.fwd && +s.fwd.at) || 0);
    return Date.now() - t < 10 * 60 * 1000 && !(+s.dat >= t); // mốc do BẠN đặt tay (dat) thì trang luôn đúng hơn
  };
  // mốc ld do chuyển thật vừa xong (3 phút, lãnh đạo chưa kịp trả) → chưa tìm; bạn vừa đặt tay Bước 3 / 4 → tìm ngay
  const blMoiLd = (x) => {
    const s = blSt(x);
    return blFresh(x, 'ld') && !(+s.dat >= +s.ld);
  };
  // trang cho biết hồ sơ đang ở bước n → đổi trạng thái TB theo trang (lên hoặc lùi). ⏸ / ✓ giữ nguyên
  function blTheoTrang(x, n) {
    if (!x || !n || blSt(x).hoan || blDone(x)) return false;
    const cu = blBuoc(x);
    if (n > cu) {
      blSyncMin(x, n);
      if (blBuoc(x) !== n) blDat(x, n, 'suy');
      return true;
    }
    if (n === cu || blMoi(x)) return false;
    blDat(x, n, 'suy');
    return true;
  }
  let blListSig = '';
  function blListSync() {
    if (S.running || pageWorking() || listBusy()) return;
    const rows = ldPageRows().filter((r) => !r.dup && stepNo(r.stepText));
    const ds = rows.map((r) => `${r.so}:${r.stepText}`).join('|');
    const sig = `${Math.floor(Date.now() / 300000)}|${ds}`; // danh sách đổi, hoặc 5 phút một lần (dòng vừa bỏ qua vì mốc mới)
    if (!ds || sig === blListSig) return;
    blListSig = sig;
    const doi = [];
    for (const r of rows) {
      const x = blTbOfSo(r.so);
      const cu = x && blBuoc(x);
      if (x && blTheoTrang(x, stepNo(r.stepText))) doi.push(`${x.tb} (${cu}→${blBuoc(x)})`);
    }
    if (!doi.length) return;
    log0(`🔎 cột Bước XL của danh sách → đổi trạng thái: TB ${doi.join(', ')}`);
    renderTop();
  }
  function blSyncMin(x, n) {
    if (!x || blSt(x).hoan) return;
    if (n >= 2 && !blSt(x).cv) markStage(x.tb, 'cv', 'suy');
    if (n >= 3 && !blSt(x).ld) markStage(x.tb, 'ld', 'suy');
    if (n >= 5 && !blSt(x).trk) markStage(x.tb, 'trk', 'suy');
    if (n === 4 && !blSt(x).trk && blBuoc(x) !== 4) setMark(x.tb, 'b4', Date.now()); // (1.22.21) lãnh đạo đã trả về: 3 → 4
    else if (n === 4 && !blSt(x).b4) setMark(x.tb, 'b4', Date.now());
  }
  // (1.22.20 – bạn 03/12: “chưa làm từng bước mà đã tích đã xử lý”; TB 8699, 8756, 8833) dấu từng việc (bl2…, bl4…) là của MỘT hồ sơ: số tbStage.sbn.
  // CSV ghi số biên nhận KHÁC cho TB → dấu cũ là của hồ sơ khác: 🤖 tưởng đã xong nên bỏ qua đơn / pháp lý / giấy tờ. Hồ sơ mở theo số mới → bỏ các dấu
  // việc của hồ sơ cũ, ghi lại mốc tới bước n đang hiện rồi làm đủ. TB ✓ / ⏸ không đụng
  const BL_VIEC = /^(b3$|b4$|dat$|bl2|bl4|bl5miss$|blWait$|blLa$|trk|fwd$|don$|donBy$|lech$|cv$|cvBy$|ld$|ldBy$)/;
  function blDoiHs(C, x, n) {
    const s = blSt(x);
    const cu = blSoKey(s.sbn);
    const so = blSoKey(x && x.soBienNhan);
    if (!cu || !so || cu === so || s.hoan || s.xong || s.tra) return false;
    const s2 = { ...s, sbn: blSoDisp(so) };
    const bo = Object.keys(s2).filter((k) => BL_VIEC.test(k));
    bo.forEach((k) => delete s2[k]);
    S.stage[String(x.tb)] = s2;
    saveStage(String(x.tb));
    if (n) blSyncMin(x, n);
    C.step(`TB ${x.tb} đã đổi sang hồ sơ ${so}`).ok(`dấu đã làm là của hồ sơ cũ ${cu} – bỏ, làm đủ từng việc`);
    log0(`TB ${x.tb}: số biên nhận đổi ${cu} → ${so}, bỏ dấu việc của hồ sơ cũ (${bo.filter((k) => /^bl|^trk$/.test(k)).join(', ')})`);
    return true;
  }
  // bước của hồ sơ đang làm (bước 2 / 4): theo Quy trình đang mở (dưới cửa sổ con), không có thì theo dấu đã chuyển lãnh đạo
  const BL_WIN4 = /^((cap nhat|chinh sua) du lieu phap ly|luu kho ho so quet|(thong tin )?ho so quet|chon file ho so quet|ket iso)\b/;
  const blStepOf = (x, k) => {
    const m = qtModal();
    const v = m ? qtVariant(qtRows(m)) : '';
    if (v === 'kq') return 4;
    if (v === 'cv') return 2;
    if (k && BL_WIN4.test(k)) return 4; // cửa sổ chỉ có ở bước 4 (trang ẩn Quy trình khi mở cửa sổ tác vụ)
    const s = blSt(x);
    return s.ld || s.trk || Object.keys(s).some((kk) => /^bl4/.test(kk)) ? 4 : 2;
  };

  // ----- việc phải làm -----
  // bước 1 – TB tiếp nhận được: chưa có số, chưa bấm Lưu hồ sơ, chưa ⏸ / chờ file / tạm giữ
  const blRecvOk = (x) => {
    const s = blSt(x);
    return !!x && !blSoOf(x) && !s.tn && !s.tnClick && !s.cv && !s.hoan && !s.xong && !s.blWait && !S.autoHold.has(String(x.tb));
  };
  // TB tiếp nhận kế tiếp: từ con trỏ tiếp nhận trở đi (quay vòng)
  function blRecvNext() {
    if (!S.data.length) return null;
    const i0 = Math.max(0, S.data.indexOf(recvTB()));
    for (let j = 0; j < S.data.length; j++) {
      const x = S.data[(i0 + j) % S.data.length];
      if (blRecvOk(x)) return x;
    }
    return null;
  }
  // bước 1: TB đã lưu hồ sơ (có số) mà chưa chuyển bước 2 – tìm ở danh sách
  const blNeed1 = (x) => {
    const s = blSt(x);
    return !!blSoOf(x) && !s.cv && !s.ld && !s.trk && !s.xong && !s.tra;
  };
  // bước 2: có số, chưa chuyển lãnh đạo (có dấu đã chuyển bước 2, hoặc dữ liệu từ máy khác chưa có dấu nào)
  const blNeed2 = (x) => {
    const s = blSt(x);
    return !!blSoOf(x) && !s.ld && !s.trk && !s.xong && !s.tra && (!!s.cv || !s.tn);
  };
  // bước 4: đã chuyển lãnh đạo, chưa chuyển bước 5 (tìm định kỳ xem lãnh đạo đã trả về chưa)
  const blNeed4 = (x) => {
    const s = blSt(x);
    return !!blSoOf(x) && !!s.ld && !s.trk && !s.xong && !s.tra;
  };
  // (1.22.18 – bạn 03/12: “đã kết iso nhưng nó không thực hiện trả hồ sơ”) bước 5: đã chuyển “5. Trả kết quả”, chưa Trả hồ sơ
  const blNeed5 = (x) => {
    const s = blSt(x);
    return !!blSoOf(x) && !!s.trk && !s.xong && !s.tra;
  };
  // tìm ở danh sách mà không thấy → 90 giây sau mới tìm lại TB đó (đang chờ lãnh đạo: 3 phút)
  const BL_SEEN_MS = 90 * 1000;
  // (1.22.18) TB đã chuyển bước 5 mà vừa tìm không thấy (bl5miss) → 10 phút sau mới tìm lần 2 (giữ qua tải lại trang)
  const BL5_MS = 10 * 60 * 1000;
  const blSeenOk = (x) => {
    const s = blSt(x);
    if (s.trk && !s.tra && s.bl5miss && Date.now() - s.bl5miss < BL5_MS) return false;
    return Date.now() - ((S.blSeen || {})[String(x.tb)] || 0) >= (s.ld ? 2 * BL_SEEN_MS : BL_SEEN_MS);
  };
  const blSeenSet = (x) => {
    S.blSeen = { ...(S.blSeen || {}), [String(x.tb)]: Date.now() };
  };
  // mốc k vừa ghi (3 phút) – danh sách (chưa tải lại) có thể còn ghi bước cũ
  const blFresh = (x, k) => {
    const t = +blSt(x)[k] || 0;
    return !!t && Date.now() - t < 3 * 60 * 1000;
  };
  // TB mở ở Danh sách hồ sơ thụ lý – phase 'o' (○: bước 1, 2) / 'd' (◐: bước 5 Trả hồ sơ trước, rồi bước 4): dòng đang hiện (cột Bước XL cho biết đúng bước) trước,
  // rồi TB phải tìm theo số biên nhận
  function blListPick(phase) {
    const ok = (x) => blPickable(x) && !blSt(x).xong && !blSt(x).tra;
    // dòng danh sách có thể là dòng CŨ chưa vẽ lại sau Thực thi → TB cũng phải còn việc đúng pha theo tiến độ
    const need = phase === 'o' ? (x) => blNeed1(x) || blNeed2(x) : (x) => blNeed5(x) || blNeed4(x);
    const rows = ldPageRows().filter((r) => !r.dup);
    const steps = phase === 'o' ? [[1, 'cv'], [2, 'ld']] : [[5, 'tra'], [4, 'trk']];
    for (const [n, k] of steps)
      for (const r of rows) {
        if (stepNo(r.stepText) !== n) continue;
        const x = blTbOfSo(r.so);
        if (ok(x) && need(x) && !blFresh(x, k)) return x;
      }
    // tìm theo số: TB vừa chuyển lãnh đạo (< 3 phút) chưa tìm (lãnh đạo chưa kịp trả)
    const l = phase === 'o' ? [...S.data.filter(blNeed1), ...S.data.filter(blNeed2)] : [...S.data.filter(blNeed5), ...S.data.filter((x) => blNeed4(x) && !blMoiLd(x)).sort((a, b) => (blBuoc(a) === 3) - (blBuoc(b) === 3))]; // (1.22.21) bước 4 trước, bước 3 (chờ lãnh đạo) tìm sau
    return l.find(ok) || null;
  }
  // TB đã bấm Lưu hồ sơ (bước 1) mà 3 phút vẫn chưa đọc được số, màn hình đã về Tiếp nhận → ⏸ (không tiếp nhận lại – tránh hồ sơ trùng)
  function blStaleClick() {
    for (const x of S.data) {
      const s = blSt(x);
      if (!s.tnClick || s.tn || s.hoan || blSoOf(x) || Date.now() - (+s.tnClick || 0) < 3 * 60 * 1000) continue;
      markStage(x.tb, 'hoan', 'auto', {
        lyDo: 'đã bấm Lưu hồ sơ mà chưa đọc được số biên nhận VBDLIS cấp – bạn tìm hồ sơ trên VBDLIS: đã có thì bỏ tạm hoãn rồi mở hồ sơ đó (🤖 đọc số, làm tiếp); chưa có thì đổi TB về “Chưa xong” để tiếp nhận lại',
      });
    }
  }
  // thả file mới vào hàng chờ (sau lúc TB bắt đầu chờ file) → bỏ dấu chờ, TB được làm lại
  // (soát 01/12) hoặc file của TB nay đã đủ (bạn bỏ file sai bằng ✕, gán file ở tab Giấy tờ…) → bỏ dấu chờ
  function blWaitLift() {
    for (const x of S.data) {
      const w = blSt(x).blWait;
      if (!w) continue;
      let ready = S.scanQ.some((it) => it.bl && (it.at || 0) > (w.at || 0));
      if (!ready) {
        try {
          const s = blSt(x);
          ready = !blSoOf(x) && !s.tn && x.kieuFile !== 'vy' ? !!blFileTB(x, (x.thua || [])[0]) : !blFilesSigned(x).missing.length;
        } catch (e) {}
      }
      if (ready) setMark(x.tb, 'blWait', null);
    }
  }
  // 🤖 vừa ⏸ một TB (hoặc TB chờ file): đóng cửa sổ của TB đó (không lưu), về trang khác – như Việt Yên (autoScreen), cửa sổ Bắc Lũng thêm ở cvGoBack
  function blLeaveSig(top) {
    const lv = S.cvLeave && Date.now() - S.cvLeave.at < 15 * 60 * 1000 ? S.cvLeave : null;
    if (lv && lv.box && (blSt({ tb: lv.tb }).hoan || lv.done)) {
      S.cvLeave = { ...lv, at: Date.now(), box: 0 };
      return '';
    }
    if (!lv || (!blSt({ tb: lv.tb }).hoan && !lv.done) || USER.at > lv.at + 1500 || (!top && onListPage())) {
      S.cvLeave = null;
      return null;
    }
    return (!lv.now && Date.now() - lv.at < QUIET_MS) || Date.now() - USER.at < QUIET_MS || Date.now() - (S.panelAt || 0) < QUIET_MS ? '' : `cvback:${lv.tb}:${lv.at}`;
  }
  // cửa sổ không do bộ máy Bắc Lũng làm mà bạn đã lưu mẫu (tab Trường) → 🤖 chạy mẫu đó (như Việt Yên)
  const blTplSig = (top, k) => ''; // [app] không có mẫu tab Trường

  // (01/12) cửa sổ Bắc Lũng đang mở mà bộ điền không đếm là cửa sổ (không có ô nhập: Lưu kho hồ sơ quét, Hồ sơ quét, Cập nhật dữ liệu pháp lý…)
  // → cửa sổ trên cùng lấy thẳng từ trang (chỉ các cửa sổ bộ máy Bắc Lũng biết – BL_TASK_WIN); không có → null
  function blDomTop() {
    const ms = outer(shownModals()).filter((m) => {
      const t = titleOf(m);
      return !!t && BL_TASK_WIN.some((re) => re.test(modalKey({ title: t })));
    });
    if (!ms.length) return null;
    const z = (el) => {
      const v = parseInt(getComputedStyle(el).zIndex, 10);
      return isNaN(v) ? 0 : v;
    };
    ms.sort((a, b) => z(a) - z(b) || (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    const title = titleOf(ms[ms.length - 1]);
    return { open: true, title, name: title, key: modalKey({ title }), dom: 1 };
  }
  // “ – N TB đang chờ file …” (ghi kèm dòng báo hết việc)
  const blWaitTxt = () => {
    const n = S.data.filter((x) => blSt(x).blWait).length;
    return n ? ` – ${n} TB đang chờ file (thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra”)` : '';
  };
  // ----- bộ theo dõi: màn hình → chữ ký ('' không có việc). manual: bạn bấm ▶ (không chờ bạn ngưng thao tác) -----
  async function blScreen(top, manual) {
    S.blWhy = '';
    if (!S.data.length) {
      blNote('🤖 Xã Bắc Lũng: chưa có dữ liệu TB – bấm “Dữ liệu” nạp file CSV Bắc Lũng.');
      return '';
    }
    if (!top) top = blDomTop(); // cửa sổ không có ô nhập (Lưu kho…) – vẫn là cửa sổ của TB đang làm, không làm ở trang phía sau
    const lv = blLeaveSig(top);
    if (lv !== null) return lv;
    if (pageWorking() && !pageDialog()) return '';
    const who = blWho();
    if (!who) {
      const a = [S.opts.blCV, S.opts.blLD].map(accNorm);
      blNote(
        a.some((v) => !v)
          ? '🤖 Xã Bắc Lũng: chưa đặt đủ 2 tài khoản (chuyên viên, lãnh đạo) ở tab Biên nhận – 🤖 chờ, không làm gì.'
          : a[0] === a[1]
          ? '🤖 Xã Bắc Lũng: ô Chuyên viên và ô Lãnh đạo đang là cùng một tài khoản – sửa ở tab Biên nhận; 🤖 chờ, không làm gì.'
          : '🤖 Xã Bắc Lũng: không nhận ra tài khoản đang đăng nhập (so với 2 ô “Tài khoản Xã Bắc Lũng” ở tab Biên nhận) – 🤖 chờ, không làm gì.',
        true
      );
      return '';
    }
    if (who === 'ld') {
      blNote('🤖 Xã Bắc Lũng: đang đăng nhập tài khoản lãnh đạo – chọn Vai trò “Lãnh đạo” ở đầu bảng để 🤖 ký duyệt (bước 3).', true);
      return '';
    }
    blWaitLift();
    return blScreenCV(top, top ? modalKey(top) : '', manual);
  }
  // TB được 🤖 làm lúc này: không ⏸ / chờ file / tạm giữ, không vừa tìm ở danh sách mà không thấy
  const blPickable = (x) => !!x && !blSkip(x) && !S.autoHold.has(String(x.tb)) && blSeenOk(x);
  // (bạn: “phải làm hết các đơn ở trạng thái chưa xong mới làm đến các đơn ở trạng thái đã nhập chưa xong, không được làm lẫn lộn”)
  // ○ còn việc: TB chưa tiếp nhận, TB đã có số mà chưa chuyển bước 2 / chưa chuyển lãnh đạo
  const blOWork = () => !!blRecvNext() || S.data.some((x) => (blNeed1(x) || blNeed2(x)) && blPickable(x));
  // ◐ còn việc: TB đã chuyển lãnh đạo, chưa chuyển bước 5 (tìm xem lãnh đạo đã trả về bước 4 chưa); (1.22.18) TB đã chuyển bước 5, chưa Trả hồ sơ
  const blDWork = () => S.data.some((x) => (blNeed4(x) || blNeed5(x)) && blPickable(x)) || blAdoptTbs().length > 0;
  // ----- (01/12) hồ sơ đã có trên VBDLIS ở bước 4 mà TB chưa có số (CSV “Bước 4 – đã có trên VBDLIS”) → 🤖 nhận hồ sơ -----
  const BL_FOREIGN_KEY = 'vbdlis-dien-nhanh-blforeign';
  const blForeignGet = () => {
    try {
      return JSON.parse(sessionStorage.getItem(BL_FOREIGN_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  };
  // số hồ sơ đã xét mà không nhận cho TB nào: 6 giờ không xét lại; soft (chưa chắc: chưa đọc được thửa, TB đang ⏸, trang chậm) → xét lại sau
  // 20 phút, 1 giờ, rồi 6 giờ. (1.22.1) dấu ghi kèm v: 2 – dấu của bản 1.22.0 (đọc cây đơn quá sớm, CCCD đọc nhầm) không tính → xét lại một lần
  const blForeignSet = (so, why, soft) => {
    const m = blForeignGet();
    const p = m[so] && m[so].v === 2 && m[so].soft ? m[so].n || 1 : 0;
    m[so] = { at: Date.now(), why: String(why || '').slice(0, 240), v: 2, ...(soft ? { soft: 1, n: p + 1 } : {}) };
    try {
      sessionStorage.setItem(BL_FOREIGN_KEY, JSON.stringify(m));
    } catch (e) {}
  };
  const blForeignTtl = (f) => (!f.soft || (f.n || 1) >= 3 ? 6 * 3600 * 1000 : (f.n || 1) === 2 ? 3600 * 1000 : 20 * 60 * 1000);
  const blForeignHas = (so) => {
    const f = blForeignGet()[so];
    return !!f && f.v === 2 && Date.now() - (f.at || 0) < blForeignTtl(f);
  };
  // TB chờ nhận hồ sơ: ◐ (đã ở bước 4 trên VBDLIS) mà chưa có số
  // [app] 04.12-18 (bạn 04/12 09:0x, ảnh: Tìm nâng cao theo tên ra 1 hồ sơ ở “2. Chuyên viên” mà 🤖 bỏ đi – “ra đây nhưng nó lại bỏ đi”): dòng danh sách ở
  // bước 1, 2 hoặc 4 đều nhận được (blAdopt: bước 1 / 2 chỉ đọc khung “Thông tin hồ sơ”, đúng TB thì ghi số + đổi TB về bước đó, 🤖 làm tiếp như thường);
  // TB Bước 2 chưa có số (không có số để mở hồ sơ) cũng là TB chờ nhận – tìm theo số mẫu + tên như TB bước 4, tìm đủ 5 lần không thấy → ⏸
  const blChoNhan2 = (x) => {
    const s = blSt(x);
    return !!s.cv && !s.ld && !s.hoan;
  };
  const blNhanStep = (r) => [1, 2, 4].includes(stepNo(r.stepText));
  const blAdoptTbs = () => S.data.filter((x) => !blSoOf(x) && (blSt(x).ld || blChoNhan2(x)) && !blSkip(x) && !blDone(x) && !S.autoHold.has(String(x.tb)));
  // tên người nộp / chủ của TB chờ nhận hồ sơ (bỏ dấu, từ 2 tiếng) – chỉ mở dòng danh sách ghi đúng tên đó (không mở hồ sơ của người khác)
  const blAdoptNames = () =>
    uniq(
      blAdoptTbs()
        .flatMap((x) => [x.nguoiNop && x.nguoiNop.hoTen, ...((x.chu || []).map((p) => p && p.hoTen))])
        .map((n) => norm(n || ''))
        .filter((n) => n.split(' ').length >= 2)
    );
  // dòng bước 4 ở trang danh sách đang hiện: số chưa thuộc TB nào, chưa xét, dòng có tên người nộp của một TB chờ nhận → số đó
  // [app] 03.12-18 (trang thật 23:41: tìm theo số ra 1 dòng bước 4 mà tên trên dòng không khớp dữ liệu): dòng có Số biên nhận trùng ĐỦ dãy tờ.thửa theo mẫu
  // của đúng một TB chờ nhận (blSbnPlan) → cũng nhận; mở ra 🤖 vẫn đối chiếu thửa / CCCD / tên như cũ (blnhan)
  function blAdoptPick() {
    if (!blAdoptTbs().length) return '';
    const names = blAdoptNames();
    const plans = {};
    for (const y of blAdoptTbs()) {
      const k = blSoKey(blSbnPlan(y));
      if (k) plans[k] = (plans[k] || 0) + 1;
    }
    if (!names.length && !Object.keys(plans).length) return '';
    for (const r of ldPageRows()) {
      if (r.dup || !blNhanStep(r)) continue; // [app] 04.12-18: cả dòng bước 1 / 2 (blAdopt đối chiếu khung Thông tin hồ sơ rồi mới nhận)
      const so = blSoKey(r.so);
      if (!so || blTbsOfSo(so).length || blForeignHas(so)) continue;
      if (plans[so] === 1) return so;
      if (S.blNcHit && S.blNcHit.so === so && Date.now() - S.blNcHit.at < 3 * 60 * 1000) return so; // [app] 04.12-16: dòng duy nhất Tìm nâng cao ra cho một TB
      const txt = ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;]/g, ' ')} `; // innerText: có khoảng cách giữa các ô (textContent dính chữ)
      if (names.some((n) => txt.includes(` ${n} `) || txt.includes(`:${n}`) || txt.includes(` ${n},`))) return so;
    }
    return '';
  }
  // không còn dòng nào để xét ở trang này → bỏ lọc (ô tìm có số) / trang sau / 5 phút sau về trang 1
  // [app] 03.12-17 (bạn 03/12 23:31: “sao không tìm số biên nhận mà lật trang làm gì”): TB chờ nhận hồ sơ ở bước 4 chưa có số trong app → trước khi lật
  // trang, gõ số theo mẫu KH 2959.07498.<tờ>.<thửa>-… của từng TB vào ô tìm (mỗi TB một lần mỗi 30 phút); dòng tìm ra ghi đúng tên người nộp → blAdoptPick
  // nhận như cũ. Tìm hết mà chưa thấy mới bỏ lọc / lật trang như cũ
  // [app] 04.12-15 (bạn gửi video “đây là cách tìm kiếm theo tên”: đọc cột Người nộp của Danh sách hồ sơ thụ lý, mở hồ sơ xem Nhập đăng ký; trang thật 08:00:
  // 16 TB chờ nhận, mỗi TB cứ 5 phút gõ số + gõ tên một lần → gõ hết vòng mất ~4,7 phút, không bao giờ tới lượt lật trang đọc tên, mà mỗi lần gõ lại tính
  // một “lần tìm” → ✓ nhầm sau 5 lần). Nay: mỗi TB gõ tìm một lần, rồi phải LẬT HẾT danh sách (trang 1 → trang cuối, blAdoptPick đọc tên từng dòng) xong
  // một lượt mới gõ tìm lại TB đó → “tìm 5 lần” = 5 lượt gõ + lật hết danh sách
  function blAdoptPage() {
    if (!blAdoptTbs().length || listBusy()) return '';
    const sb = sbnSearch();
    const tim = S.blAdTim || (S.blAdTim = {});
    const loc = !!(sb && String(sb.input.value || '').trim()) || !!S.blNc; // [app] 04.12-16: bảng còn lọc theo khung Tìm kiếm nâng cao → cũng bỏ lọc
    const pg0 = ldPager();
    if (!loc && S.blQuaTu && (!pg0 || !pg0.next)) {
      S.blQua = Date.now(); // trang cuối, không lọc: lượt lật hết danh sách vừa xong (blAdoptPick đã đọc trang này trước khi tới đây)
      S.blQuaTu = 0;
    }
    const xt = sb ? blAdoptTbs().find((y) => blSoKey(blSbnPlan(y)) && (!tim[y.tb] || ((S.blQua || 0) > tim[y.tb] && Date.now() - tim[y.tb] > 5 * 60 * 1000))) : null; // [app] 04.12-2: tìm tối đa 5 lần rồi ✓
    if (xt) return `blpg:tim${xt.tb}:${blMin()}`;
    if (loc) return `blpg:reset:${blMin()}`;
    const pg = pg0;
    if (pg && pg.next) return `blpg:next:${pg.cur || blMin()}`;
    if (pg && pg.first && Date.now() - (S.blPgLast || 0) > 5 * 60 * 1000) return `blpg:first:${blMin()}`;
    return '';
  }
  const blIdleNote = () => {
    const nLd = S.data.filter((x) => blNeed4(x) && !blSkip(x)).length;
    const nTra = S.data.filter((x) => blNeed5(x) && !blSkip(x)).length;
    const nAd = blAdoptTbs().length;
    const nF = Object.keys(blForeignGet()).filter(blForeignHas).length;
    // dòng bước 4 ở trang này chưa thuộc TB nào mà không ghi tên người nộp của TB chờ nhận → 🤖 không mở (không đụng hồ sơ người khác)
    const r4 = nAd && onListPage() ? ldPageRows().filter((r) => !r.dup && stepNo(r.stepText) === 4 && !blTbsOfSo(blSoKey(r.so)).length && !blForeignHas(blSoKey(r.so))).length : 0;
    blNote(
      `🤖 Xã Bắc Lũng: chưa có việc – ${
        nAd
          ? `${nAd} TB chờ nhận hồ sơ ở bước 4 nhưng danh sách không còn dòng bước 4 nào chưa xét${nF ? ` (${nF} hồ sơ không thuộc dữ liệu)` : ''}${
              r4 ? ` – trang này có ${r4} hồ sơ bước 4 không ghi tên người nộp của TB nào đang chờ (🤖 không mở hồ sơ của người khác)` : ''
            } – 🤖 xét lại sau; `
          : ''
      }${
        [
          nLd ? `${nLd} TB đang chờ lãnh đạo trả về bước 4 (🤖 tìm lại định kỳ)` : '',
          nTra ? `${nTra} TB đã chuyển bước 5 mà chưa thấy ở danh sách để Trả hồ sơ (🤖 tìm lại sau 10 phút)` : '',
        ]
          .filter(Boolean)
          .join('; ') || (nAd ? '' : 'mọi TB đã xong hoặc đang tạm hoãn')
      }${blWaitTxt()}.`
    );
  };
  // một tài khoản chuyên viên làm hết: tiếp nhận (bước 1) → chuyển bước 2 cho chính mình → nhập đơn (bước 2) → chuyển lãnh đạo; lãnh đạo trả về →
  // bước 4 → chuyển bước 5. Thứ tự: hết TB ○ (tiếp nhận, nhập đơn) rồi mới làm TB ◐ (bước 4); việc đang dở trên màn hình thì làm tiếp
  // (1.22.2) hồ sơ bước 4 đang mở (Quy trình 5 tác vụ / cửa sổ đơn mở từ đó) mà số chưa thuộc TB nào → chữ ký nhận hồ sơ tại chỗ (còn TB chờ nhận,
  // hồ sơ chưa xét)
  function blNhanHere(so, from) {
    const k = blSoKey(so || '');
    if (!k || blTbsOfSo(k).length || blForeignHas(k) || !blAdoptTbs().length) return '';
    const m = qtModal();
    if (!m || qtVariant(qtRows(m)) !== 'kq') return '';
    return `blnhan:${k}:${from}`;
  }
  async function blScreenCV(top, k, manual) {
    if (top) {
      if (DON_MODAL.test(k)) {
        const so = blDonSo() || (await blSoHere());
        const x = so ? blTbOfSo(so) : blChainX();
        if (x) return !blSkip(x) && !blDone(x) ? `bldon:${x.tb}:${so || '-'}` : '';
        // (1.22.2 – bạn 01/12: “bấm nhập đơn đăng kí mà ra tên ai thì hãy chuyển sang tb ý và làm luôn”) đơn của hồ sơ bước 4 chưa thuộc TB nào
        // (bạn tự mở / lượt trước dừng giữa chừng) → nhận hồ sơ ngay từ cửa sổ đơn đang mở
        return blNhanHere(so, 'don');
      }
      if (CHOOSER_MODAL.test(k)) {
        const cm = chooserModal();
        const info = cm ? chooserInfo(cm) : null;
        if (!chooserReady(cm, info)) return '';
        const st = norm(info.step);
        const n = /^2\b.*chuyen vien/.test(st) ? 2 : /^3\b.*lanh dao/.test(st) ? 3 : /^5\b.*tra ket qua/.test(st) ? 5 : 0;
        if (!n) return '';
        const x = n === 2 ? await blScreenTb(false) : await blHereTb();
        return x && !blSkip(x) && !blDone(x) ? `blcho:${x.tb}:${n}` : '';
      }
      if (/^quy trinh xu ly\b/.test(k)) {
        const m = qtModal();
        const rows = m ? qtRows(m) : [];
        const v = qtVariant(rows);
        if (!['tn', 'cv', 'kq', 'tra'].includes(v) || qtFilterText(m)) return '';
        const x = v === 'tn' ? await blScreenTb(true) : await blHereTb(true);
        if (!x && v === 'kq') return blNhanHere(await blSoHere(), 'qt'); // (1.22.2) Quy trình bước 4 của hồ sơ chưa thuộc TB nào → nhận tại chỗ
        if (!x || blSkip(x) || blDone(x)) return '';
        const ticks = rows.map((r) => (r.chk && r.chk.checked ? 1 : 0)).join('');
        if (v === 'tra') return `bltra:${x.tb}:${ticks}`;
        return v === 'tn' ? `blqt1:${x.tb}:${ticks}` : v === 'cv' ? `blqt2:${x.tb}:${ticks}` : `blkq:${x.tb}:${qtSig(rows)}`;
      }
      if (BL_TASK_WIN.some((re) => re.test(k))) {
        const x = await blHereTb();
        return x && !blSkip(x) && !blDone(x) ? `blres:${x.tb}:${k.slice(0, 40)}` : '';
      }
      return blTplSig(top, k);
    }
    const onList = onListPage();
    if (btnXuLyHoSo() && !onList) {
      // màn hình hồ sơ (nút “Xử lý hồ sơ”): TB chưa đọc được số (vừa Lưu hồ sơ) → bước 1 đọc lại số; TB đã có số mà còn việc → mở Quy trình và làm
      // đúng bước Quy trình đang ở (blgo – dấu có thể chưa kịp ghi: trang tải lại ngay sau Thực thi, dữ liệu từ máy khác…); bước 4 chỉ khi hết ○
      const x = await blScreenTb(true);
      if (x && !blSkip(x) && !blDone(x) && !S.autoHold.has(String(x.tb))) {
        const s = blSt(x);
        if (!blSoOf(x)) return `blhs:${x.tb}`;
        if ((!s.cv && !s.ld) || blNeed2(x) || ((blNeed4(x) || (blNeed5(x) && blSeenOk(x))) && !blOWork())) return `blgo:${x.tb}:${blMin()}`;
      }
    } else if (btnLuuHoSo() && !onList) {
      // màn hình Tiếp nhận hồ sơ
      noteRecvUrl();
      blStaleClick();
      const sbn = blSoKey((await readField('Số biên nhận')) || '');
      // (1.22.8) ô Số biên nhận có số KH 🤖 đã gõ cho TB đang tiếp nhận dở (chưa bấm Lưu hồ sơ) → làm tiếp tiếp nhận TB đó (không coi là hồ sơ đã lưu)
      const xGo = /^KH/.test(sbn) ? S.data.filter((y) => !blSoOf(y) && !blSt(y).tnClick && !blSt(y).tn && blSoKey(blSbnPlan(y)) === sbn) : [];
      if (xGo.length === 1) {
        const y = xGo[0];
        if (blSkip(y) || blDone(y) || S.autoHold.has(String(y.tb))) return '';
        if (!manual && Date.now() - USER.at < QUIET_MS) return '';
        return `bltn:${y.tb}`;
      }
      if (sbn) {
        // ô Số biên nhận đã có số (hồ sơ vừa lưu, trang chưa hiện nút Xử lý hồ sơ) → TB của số đó: bước 1 chờ trang hiện hồ sơ rồi làm tiếp;
        // trang đứng ở đây quá 90 giây → sang Danh sách hồ sơ thụ lý làm tiếp từ đó (không tiếp nhận lại)
        const x = await blScreenTb(true);
        if (!x || blSkip(x) || blSt(x).cv) return '';
        if (!S.blSbnSeen || S.blSbnSeen.so !== sbn) S.blSbnSeen = { so: sbn, at: Date.now() };
        if (blSoOf(x) && Date.now() - S.blSbnSeen.at > 90 * 1000) return navXuLyCongViec() ? blNavSig(2) : '';
        return `blhs:${x.tb}`;
      }
      const x = blRecvNext();
      if (x) {
        // bạn đang gõ trên màn hình này → chờ bạn ngưng
        if (!manual && Date.now() - USER.at < QUIET_MS && (await recvTyped())) return '';
        return `bltn:${x.tb}`;
      }
      if (!blOWork() && !blDWork()) {
        blIdleNote();
        return '';
      }
      if (!manual && (!blQuiet(QUIET_MS) || (await recvTyped()))) return '';
      return navXuLyCongViec() ? blNavSig(2) : '';
    }
    if (onList) {
      noteListUrl();
      blListSync(); // (1.22.21) cột Bước XL → trạng thái TB
      if (!manual && !blListQuiet()) return '';
      // ○ trước: TB đã có số còn ở bước 1 / 2; còn TB chưa tiếp nhận → sang Tiếp nhận hồ sơ; hết ○ mới làm ◐ (bước 4)
      const x1 = blListPick('o');
      if (x1) return `blgo:${x1.tb}:${blMin()}`;
      if (blRecvNext()) return linkVeTiepNhan() || navTiepNhan() ? blNavSig(1) : '';
      const x4 = blListPick('d');
      if (x4) return `blgo:${x4.tb}:${blMin()}`;
      // (01/12) hồ sơ đã có trên VBDLIS ở bước 4 mà TB chưa có số → nhận hồ sơ; hết dòng ở trang → bỏ lọc / lật trang
      const na = blAdoptPick();
      if (na) return `blnhan:${na}`;
      const pg = blAdoptPage();
      if (pg) return pg;
      blIdleNote();
      return '';
    }
    // trang khác → Tiếp nhận hồ sơ (còn TB chưa tiếp nhận) / Danh sách hồ sơ thụ lý (còn TB phải làm / phải tìm)
    if (blRecvNext()) {
      if (!manual && !blQuiet(QUIET_MS)) return '';
      if (!linkVeTiepNhan() && !navTiepNhan()) {
        if (!btnLuuHoSo() && !btnXuLyHoSo() && !navXuLyCongViec()) deadPageReload();
        return '';
      }
      return blNavSig(1);
    }
    if (!blOWork() && !blDWork()) {
      blIdleNote();
      return '';
    }
    if (!manual && !blQuiet(QUIET_MS)) return '';
    if (!navXuLyCongViec()) {
      if (!btnLuuHoSo() && !btnXuLyHoSo()) deadPageReload();
      return '';
    }
    return blNavSig(2);
  }
  // chữ ký đi trang (k = 1 Tiếp nhận hồ sơ, 2 Danh sách hồ sơ thụ lý); đã thử 2 lần không sang được trong 15 phút → thôi, báo một lần
  // (bạn thao tác trên trang / 15 phút sau thì thử lại)
  function blNavSig(k) {
    const f = S.blNavFail;
    if (f && f.k === k && f.n >= 2) {
      if (Date.now() - f.at < 15 * 60 * 1000 && USER.at <= f.at) {
        blNote(`🤖 Xã Bắc Lũng: đã thử ${f.n} lần mà không sang được ${k === 1 ? 'màn hình Tiếp nhận hồ sơ' : 'Danh sách hồ sơ thụ lý (Xử lý công việc)'} – bạn mở trang đó, 🤖 làm tiếp.`, true);
        return '';
      }
      S.blNavFail = null;
    }
    return `blnav${k}:${blMin()}`;
  }
  // màn hình Bắc Lũng đứng yên (cùng chữ ký) sau lần chạy: 10 giây (bạn không thao tác, trang không xử lý, không hộp) → chạy lại chữ ký đó;
  // tối đa RESUME_MAX lần mỗi chữ ký → ⏸ TB đó, đóng cửa sổ của nó, làm TB khác (như Việt Yên tự làm tiếp)
  async function blResume(sig) {
    if (!sig || !/^bl/.test(sig) || S.autoFail.has(sig)) {
      S.stk = null;
      return;
    }
    const id = sigTb(sig);
    if (id && S.autoHold.has(id)) return; // tạm giữ: holdRetry lo
    const now = Date.now();
    const key = 'bl|' + sig;
    if (!S.stk || S.stk.key !== key) {
      S.stk = { key, at: now };
      return;
    }
    if (now - S.stk.at < RESUME_MS || !userQuiet(QUIET_MS) || now - (S.runEndAt || 0) < 5000 || pageWorking()) return;
    if (pageDialog() || realDlgOpen(await act('dialogState'))) return;
    S.stk = { key, at: now };
    if (!id) {
      if (leaveCap(key)) return;
      S.autoSig = '';
      return;
    }
    const rk = 'blr|' + sig;
    const n0 = resumeN(rk);
    if (n0 >= RESUME_MAX) {
      delete S.resumeN[rk];
      if (!blSt({ tb: id }).hoan) markStage(id, 'hoan', 'auto', { lyDo: `🤖 đứng ở một màn hình (Xã Bắc Lũng) – đã tự làm tiếp ${RESUME_MAX} lần không xong; xem dòng báo của lần chạy, sửa xong bỏ tạm hoãn để 🤖 làm lại` });
      if (nsBump(id)) return;
      S.cvLeave = { tb: id, at: now, now: 1 };
      setEvt(`⏸ TB ${esc(id)}: 🤖 đứng ở một màn hình, tự làm tiếp ${RESUME_MAX} lần không xong → <b>tạm hoãn</b>, làm TB khác.`, true);
      return;
    }
    S.resumeN = { ...(S.resumeN || {}), [rk]: { n: n0 + 1, at: now } };
    S.autoSig = '';
    log0(`🤖 Xã Bắc Lũng: màn hình đứng yên – tự làm tiếp TB ${id} (lần ${n0 + 1}/${RESUME_MAX})`);
  }

  // ----- chạy (trong runAll – khung catch / finally như Việt Yên): chữ ký → phần việc -----
  async function blRun(sig0, C) {
    blRelSweep(); // (1.22.2) dấu ⏸ đã bỏ khi cập nhật mà bị ghi đè trở lại → bỏ lại
    // (soát 01/12) 🤖 tắt → bộ máy Bắc Lũng không tự làm gì (các bước có bấm Lưu hồ sơ / Lưu / Hoàn tất / Chuyển tiếp – như luật “tắt 🤖 = không bấm nút lưu”)
    if (!AUTO()) {
      C.setTitle('🤖 Xã Bắc Lũng');
      C.step('Xã Bắc Lũng').skip('🤖 đang tắt – ở Xã Bắc Lũng tiện ích chỉ tự làm khi bật 🤖 (bấm nút 🤖)');
      return;
    }
    let sig = String(sig0 || '');
    if (!sig) {
      // ▶ / nút trong dòng báo (bấm tay): việc theo màn hình đang mở
      sig = (await blScreen(await C.topNow(), true)) || '';
      if (!sig) {
        C.setTitle('🤖 Xã Bắc Lũng');
        C.step('Xem màn hình đang mở').skip(S.blWhy || 'màn hình này không có việc của 🤖 Bắc Lũng (theo tài khoản đang đăng nhập)');
        return;
      }
    }
    if (sig.startsWith('cvback:')) return C.cvGoBack();
    const [kind, a1, a2] = sig.split(':');
    if (!BL_KIND_TEXT[kind]) {
      C.step('Xã Bắc Lũng').skip(`chữ ký “${kind}” không thuộc quy trình Bắc Lũng – bỏ qua`);
      return;
    }
    C.setTitle(`🤖 Xã Bắc Lũng – ${BL_KIND_TEXT[kind]}`);
    const who = blWho();
    if (who !== 'cv')
      throw new Error(`tài khoản đang đăng nhập ${who ? 'là tài khoản lãnh đạo – chọn Vai trò “Lãnh đạo”' : 'không khớp ô “Chuyên viên” của mục “Tài khoản Xã Bắc Lũng” (tab Biên nhận)'} – 🤖 Bắc Lũng không làm`);
    if (kind === 'blnav1' || kind === 'blnav2') return blNav(C, kind === 'blnav1');
    if (kind === 'blnhan') return blAdopt(C, a1, a2);
    if (kind === 'blpg') return blAdoptNav(C, a1);
    const x = S.data.find((y) => String(y.tb) === String(a1));
    if (!x) throw new Error(`không thấy TB ${a1} trong dữ liệu Xã Bắc Lũng`);
    const step1 = BL_STEP1.test(kind) || (kind === 'blcho' && +a2 === 2);
    C.setTb(x, { ptr: step1 });
    if (!step1 && chainTbId() !== String(x.tb)) setChainTb(x.tb); // TB đang làm (bước 2 / 4) – cửa sổ con mở sau đó vẫn biết của TB nào
    try {
      if (kind === 'blcho') return await blForward(C, x, { step: +a2 });
      if (kind === 'blgo') return await blGo(C, x, sig);
      if (BL_STEP1.test(kind)) return await blCall('buoc1', C, x, sig);
      if (kind === 'blqt2') {
        blTheoTrang(x, 2); // (1.22.21)
        blSyncMin(x, 2); // Quy trình bước 2 đang mở → hồ sơ đã chuyển bước 2 (dấu có thể chưa kịp ghi)
        setChainTb(x.tb); // (ghi mốc ld bỏ “TB đang làm” – đặt lại)
        return await blCall('buoc2', C, x, sig);
      }
      if (kind === 'bltra') return await blTra(C, x);
      if (kind === 'blres' && /^tra ho so\b/.test(sig.split(':').slice(2).join(':'))) return await blTraWin(C, x);
      if (kind === 'blkq') {
        blDoiHs(C, x, 4); // (1.22.20)
        if (blSt(x).trk && !blDone(x)) return await blLai4(C, x);
        blSyncMin(x, 4); // Quy trình 5 tác vụ → lãnh đạo đã trả về bước 4: ghi mốc còn thiếu – lần làm tiếp ở cửa sổ con rẽ đúng bước 4
        setChainTb(x.tb);
        return await blCall('buoc4', C, x, sig);
      }
      // bldon, blres: bước theo Quy trình / cửa sổ đang mở / dấu
      return await blCall(blStepOf(x, kind === 'blres' ? sig.split(':').slice(2).join(':') : '') === 4 ? 'buoc4' : 'buoc2', C, x, sig);
    } catch (e) {
      if (e && e.blWait) return blWaitMark(C, x, e);
      throw e;
    }
  }
  // phần việc ở tệp bl-buoc*.js (window.__vbdlisBL – nạp trước panel.js)
  async function blCall(name, C, x, sig) {
    let f = (window.__vbdlisBL || {})[name];
    if (typeof f !== 'function') {
      // (01/12 – trang thật) thiếu phần Bắc Lũng: nhờ bộ chạy nền nạp lại 3 tệp bl-buoc*.js rồi xem lại
      await blEnsureModules();
      f = (window.__vbdlisBL || {})[name];
    }
    if (typeof f !== 'function') blModsStop(name);
    if (name !== 'buoc1') blDoiHs(C, x, name === 'buoc4' ? 4 : 2); // (1.22.20)
    return f(blKit(), C, x, sig);
  }
  // (1.22.1) không có phần Bắc Lũng thì 🤖 không làm được gì ở Bắc Lũng → TẮT 🤖, không ⏸ TB (không phải lỗi của TB; bản 1.22.0 ⏸ từng TB vừa
  // nhận hồ sơ rồi nhận tiếp hồ sơ khác)
  function blModsStop(name) {
    if (S.opts.tuDong) {
      S.opts = { ...S.opts, tuDong: false };
      safeSet({ tbOpts: S.opts });
    }
    try {
      needYou('🤖 đã tắt – thiếu phần Bắc Lũng', 'bad');
    } catch (e) {}
    const er = new Error(
      `thiếu phần Bắc Lũng “${name}” (tệp bl-${name}.js chưa nạp) – tiện ích đã TẮT 🤖. Chrome còn chạy bản cũ của tiện ích: mở chrome://extensions, bấm nút ↻ (Tải lại) ở “VBDLIS Điền Nhanh”, rồi F5 trang VBDLIS và bật lại 🤖`
    );
    er.noFail = true;
    throw er;
  }
  // 3 phần việc Bắc Lũng (bl-buoc1/2/4.js) đã nạp chưa; thiếu → nhờ bộ chạy nền nạp lại (bộ chạy nền bản cũ không biết lệnh này → vẫn thiếu)
  const BL_MODS = ['buoc1', 'buoc2', 'buoc4'];
  const blModsOk = () => BL_MODS.every((k) => typeof (window.__vbdlisBL || {})[k] === 'function');
  async function blEnsureModules() {
    if (blModsOk()) return true;
    try {
      await send({ type: 'vbdlis-bl-inject' });
    } catch (e) {}
    for (let i = 0; i < 10 && !blModsOk(); i++) await sleep(200);
    return blModsOk();
  }
  function blUnhold(id) {
    const s = S.stage[id] || {};
    if (s.hoan) {
      const s2 = { ...s };
      delete s2.hoan;
      S.stage[id] = s2;
      saveStage(id);
    }
    if (S.autoHold.has(id)) dropHold(id);
    for (const s0 of [...S.autoFail]) if (sigTb(s0) === id) S.autoFail.delete(s0);
    if (S.resumeN) delete S.resumeN[id];
    if (S.redoN) delete S.redoN[id];
    if (S.cvLeave && String(S.cvLeave.tb) === id) S.cvLeave = null;
  }
  // dấu ⏸ đã bỏ (đúng giờ cũ) quay lại → bỏ lại
  function blRelSweep() {
    try {
      const rel = (S.opts && S.opts.blRelAt) || {};
      if (!isBL() || !Object.keys(rel).length) return;
      const back = Object.keys(rel).filter((id) => {
        const s = S.stage[id];
        return !!s && !!s.hoan && !!rel[id] && s.hoan.at === rel[id];
      });
      back.forEach(blUnhold);
      if (back.length) log0(`🔓 dấu ⏸ cũ của TB ${back.join(', ')} quay lại (lần ghi trễ của trang trước) – đã bỏ lại`);
    } catch (e) {}
  }
  // thiếu file (K.bl.wait): ghi dấu chờ cho TB (KHÔNG ⏸), rời màn hình của TB đó, 🤖 làm TB khác; thả file mới vào hàng chờ là TB được làm lại
  async function blWaitMark(C, x, e) {
    const id = String(x.tb);
    const why = String((e && e.message) || 'thiếu file').slice(0, 200);
    await setMark(id, 'blWait', { why, at: Date.now() });
    const c = C.cur();
    if (c && (c.l.icon === '⏳' || c.l.icon === '⏸')) c.wait(why);
    else C.log('⏸', 'warn', esc(why));
    C.log('•', 'muted', esc(`TB ${id} chờ file – 🤖 làm TB khác; thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra” là TB này được làm lại`));
    C.tail(`<div class="hint">⏸ TB <b>${esc(id)}</b> đang <b>chờ file</b>: ${esc(why)}. Thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra” – 🤖 làm lại TB này khi có file mới.</div>`);
    setEvt(`⏸ TB ${esc(id)} – ${esc(whoOf(x))}: <b>chờ file</b> (${esc(why)}) – 🤖 làm TB khác.`, true);
    if (chainTbId() === id) setChainTb(null);
    if (await C.topNow()) S.cvLeave = { tb: id, at: Date.now(), now: 1, done: 1 };
    else if (AUTO() && btnLuuHoSo() && !btnXuLyHoSo()) {
      // màn hình Tiếp nhận đang điền dở cho TB này → tải lại (như F5) cho trống, 🤖 tiếp nhận TB khác
      C.log('•', 'muted', esc('tải lại màn hình Tiếp nhận hồ sơ (như F5) cho trống – 🤖 tiếp nhận TB khác'));
      S.autoCool = Date.now() + 6000;
      setTimeout(() => {
        try {
          location.reload();
        } catch (e2) {}
      }, 1200);
    }
  }
  // ----- (1.22.18 – bạn 03/12: “đã kết iso nhưng nó không thực hiện trả hồ sơ”) bước 5: Trả hồ sơ → ✓ Xong -----
  const blCloseQt = async () => (await act('closeTop', { win: '^quy trinh xu ly' })).some((f) => f && f.ok);
  // Quy trình “Kết ISO” + “Trả hồ sơ” đang mở: kiểm đúng hồ sơ của TB → phần Trả hồ sơ của Việt Yên (Xử lý tác vụ → Thực hiện → Đồng ý → ✓ Xong)
  async function blTra(C, x) {
    const id = String(x.tb);
    const q = await qtSettled(C.alive);
    if (!q || q.v !== 'tra') throw new Error('cửa sổ Quy trình xử lý (Kết ISO + Trả hồ sơ) chưa tải xong hoặc vừa đổi – chưa Trả hồ sơ');
    await blCheckSo(x);
    blSyncMin(x, 5);
    setChainTb(x.tb);
    await C.runTra(q);
    if (!blSt(x).tra) return;
    if (chainTbId() === id) setChainTb(null);
    // ô “Đã xử lý” của Trả hồ sơ đã tích sẵn (đã trả từ trước): Quy trình còn mở → đóng
    const m = qtModal();
    if (m && qtVariant(qtRows(m)) === 'tra') await blCloseQt();
  }
  // Quy trình bước 4 còn mở / vừa mở lại của TB đã ghi chuyển bước 5 → đóng (không lưu gì), 3 phút sau mở lại từ danh sách mới kết luận
  async function blLai4(C, x) {
    blSeenSet(x);
    if (chainTbId() === String(x.tb)) setChainTb(null);
    const c = C.step('Quy trình bước 4 của TB đã chuyển bước 5');
    if (!(await blCloseQt())) throw new Error('chưa đóng được Quy trình xử lý – bạn đóng giúp rồi 🤖 làm tiếp');
    c.skip('đóng Quy trình – lát nữa mở lại hồ sơ từ danh sách để Trả hồ sơ');
  }
  // cửa sổ “Trả hồ sơ” còn mở từ lần chạy trước: đã bấm “Thực hiện” mà chưa rõ kết quả → hỏi bạn (không bấm lại); chưa bấm → đóng, làm lại từ Quy trình
  async function blTraWin(C, x) {
    const id = String(x.tb);
    const f = blSt(x).fwd;
    if (f && f.k === 'tra' && Date.now() - (f.at || 0) < 30 * 60 * 1000)
      throw ask(
        `đã bấm “Thực hiện” Trả hồ sơ lúc ${fmtTime(f.at)} mà chưa xác nhận – kiểm tra trên VBDLIS: đã trả thì bấm “Đã trả – ✓ Xong”, chưa trả thì bấm “Chưa trả – làm lại”`,
        actBtn('markTra', id, `Đã trả – ✓ Xong TB ${id}`) + ' ' + actBtn('clearFwd', id, `Chưa trả – làm lại TB ${id}`, ' data-k="tra"')
      );
    const c = C.step('Cửa sổ “Trả hồ sơ” đang mở');
    if (S.opts.thuThucThi) return c.skip('đang “Chạy thử” – bạn tự bấm Thực hiện → Đồng ý');
    if (!(await act('closeTop', { win: '^tra ho so' })).some((y) => y && y.ok)) throw new Error('chưa đóng được cửa sổ “Trả hồ sơ” – bạn đóng giúp rồi 🤖 làm tiếp');
    c.ok('chưa bấm “Thực hiện” – đóng (không lưu), làm lại từ Quy trình');
  }
  // TB đã chuyển bước 5 mà tìm không thấy ở danh sách: 2 lần, cách nhau ≥ 10 phút → coi như đã trả (bạn / người khác trả) – như Việt Yên, ghi “suy ra”
  async function blGone5(C, x) {
    const s = blSt(x);
    if (s.dsNo || Date.now() - (+s.trk || 0) < BL5_MS) return;
    if (!s.bl5miss) return setMark(x.tb, 'bl5miss', Date.now());
    if (Date.now() - s.bl5miss < BL5_MS) return;
    markStage(x.tb, 'tra', 'ds');
    setEvt(`✓ TB ${esc(String(x.tb))} – ${esc(whoOf(x))}: đã chuyển bước 5 và không còn ở Danh sách hồ sơ thụ lý (tìm 2 lần) – coi như đã Trả hồ sơ. Sai thì đổi lại ở ô Trạng thái.`);
  }
  // [app] 04.12-2 (bạn 04/12 00:4x: “còn các trường hợp đang ở bước 4 mà tìm mãi không thấy để làm thì tích đã xong cho tôi – tìm tối đa 5 lần”):
  // TB đang ở Bước 4 (lãnh đạo đã trả về / hồ sơ có sẵn ở bước 4, không phải Bước 3 đang ở lãnh đạo) mà tìm ở Danh sách hồ sơ thụ lý không thấy để làm:
  // đếm (dấu b4tim { n, at }), đủ 5 lần → ✓ Xong (xongBy 'tim'). TB có số: mỗi lần tìm không ra là một lần; TB chưa có số (chờ nhận hồ sơ): mỗi lần gõ
  // số / tên tìm là một lần, tìm đủ 5 lần mà chưa nhận được hồ sơ → ✓. Tìm thấy → đếm lại. Bạn đổi lại trạng thái TB đó (dsNo) → không tự ✓ nữa
  const BL_TIM_MAX = 5;
  const blLa4 = (x) => {
    const s = blSt(x);
    if (!s.ld || s.trk || s.tra || s.xong || s.hoan) return false;
    if (s.b3 && s.b3 >= (+s.b4 || 0)) return false;
    return !!s.b4 || !!s.kq || s.ldBy === 'csv' || Object.keys(s).some((k) => /^bl4/.test(k));
  };
  function blXong4(C, x, n) {
    markStage(x.tb, 'xong', 'tim');
    setEvt(
      `✓ TB ${esc(String(x.tb))} – ${esc(whoOf(x))}: đang ở Bước 4 mà tìm ở Danh sách hồ sơ thụ lý ${n} lần không thấy hồ sơ để làm → <b>✓ Xong</b> (bạn dặn 04/12: tìm tối đa ${BL_TIM_MAX} lần). Sai thì đổi lại ở ô Trạng thái.`
    );
    C.step(`TB ${x.tb} ở Bước 4 – tìm ${n} lần không thấy`).ok(`✓ Xong (tìm tối đa ${BL_TIM_MAX} lần)`);
  }
  async function blTim4(C, x) {
    const s = blSt(x);
    if (s.dsNo || !blLa4(x)) return false;
    const n = ((s.b4tim && +s.b4tim.n) || 0) + 1;
    await setMark(x.tb, 'b4tim', { n, at: Date.now() });
    if (n >= BL_TIM_MAX) {
      blXong4(C, x, n);
      return true;
    }
    C.step(`TB ${x.tb} ở Bước 4 mà tìm không thấy`).skip(`lần ${n}/${BL_TIM_MAX} – đủ ${BL_TIM_MAX} lần không thấy thì ✓ Xong`);
    return false;
  }
  // Danh sách hồ sơ thụ lý → mở hồ sơ của TB → làm bước theo Quy trình hiện ra
  async function blGo(C, x, sig) {
    const r = await blOpenDossier(C, x);
    if (r.none) {
      blSeenSet(x);
      if (chainTbId() === String(x.tb)) setChainTb(null);
      if (blNeed5(x) && !r.failed) await blGone5(C, x);
      else if (!r.failed) await blTim4(C, x); // [app] 04.12-2
      return;
    }
    if (blSt(x).bl5miss) await setMark(x.tb, 'bl5miss', null);
    if (blSt(x).b4tim) await setMark(x.tb, 'b4tim', null); // [app] 04.12-2: tìm thấy → đếm lại từ đầu
    blDoiHs(C, x, BL_QT_STEP[r.v] || 0); // (1.22.20)
    if (r.v === 'kq' && blNeed5(x)) {
      // (1.22.18) đã ghi chuyển bước 5 mà hồ sơ vừa mở lại vẫn là Quy trình bước 4: mới chuyển (3 phút) → trang chưa kịp đổi, lần sau mở lại; cũ hơn →
      // theo màn hình: hồ sơ còn ở bước 4 → bỏ dấu chuyển bước 5, làm nốt bước 4
      if (blFresh(x, 'trk')) return blLai4(C, x);
      C.step('Hồ sơ vẫn ở bước 4').ok('tiến độ ghi đã chuyển bước 5 – theo màn hình VBDLIS: làm nốt bước 4');
      const s2 = { ...blSt(x) };
      ['trk', 'trkBy', 'fwd'].forEach((k) => delete s2[k]);
      S.stage[String(x.tb)] = s2;
      saveStage(String(x.tb));
    }
    const n = BL_QT_STEP[r.v] || 0;
    // (1.22.21) tiến độ ghi bước sau mà Quy trình trên trang ở bước trước → theo trang, làm đúng bước đang mở
    if (n && n !== blBuoc(x)) {
      const cu = blBuoc(x);
      if (blTheoTrang(x, n) && n < cu) C.step(`Hồ sơ đang ở bước ${n}`).ok(`tiến độ ghi bước ${cu} – theo trang VBDLIS, làm bước ${n}`);
    }
    if (n) blSyncMin(x, n);
    if (n === 2 || n === 4) setChainTb(x.tb); // (ghi mốc ld bỏ “TB đang làm” – đặt lại: cửa sổ con mở sau đó vẫn biết của TB nào)
    if (r.v === 'tn') return blCall('buoc1', C, x, sig);
    if (r.v === 'cv') return blCall('buoc2', C, x, sig);
    if (r.v === 'kq') return blCall('buoc4', C, x, sig);
    if (r.v === 'tra') return blTra(C, x);
    // hồ sơ đang ở bước không phải việc của chuyên viên (lãnh đạo ký duyệt / trả kết quả) → đóng Quy trình (không lưu gì), làm TB khác.
    // Quy trình lạ (tác vụ tiện ích không biết / dòng không có ô “Đã xử lý”): lần 2 trong 1 ngày → ⏸ TB (không mở – đóng lặp mãi)
    blSeenSet(x);
    if (chainTbId() === String(x.tb)) setChainTb(null);
    let hoan = false;
    if (!n) {
      const names = (r.rows || []).map((q) => q && q.name).filter(Boolean).join(', ').slice(0, 160) || 'không đọc được tên tác vụ';
      const la = +blSt(x).blLa || 0;
      if (la && Date.now() - la < 24 * 3600 * 1000) {
        hoan = true;
        markStage(x.tb, 'hoan', 'auto', { lyDo: `Quy trình của hồ sơ có tác vụ tiện ích không biết (${names}) – bạn xem trên VBDLIS, làm tay hoặc báo người hỗ trợ; xong bỏ tạm hoãn` });
        setEvt(`⏸ TB ${esc(String(x.tb))} – ${esc(whoOf(x))}: Quy trình lạ (${esc(names)}) lần 2 → <b>tạm hoãn</b>, làm TB khác.`, true);
      } else await setMark(x.tb, 'blLa', Date.now());
    }
    C.step(`Quy trình của hồ sơ ${blSoOf(x)}`).skip(
      `${n ? STEP_NAME[n] : 'Quy trình lạ'} – ${n ? 'không phải việc của chuyên viên' : hoan ? 'lần 2 → ⏸ tạm hoãn TB' : 'tiện ích không biết các tác vụ này (lần 2 sẽ tạm hoãn)'}; đóng Quy trình (không lưu gì), làm TB khác`
    );
    const cr = await act('closeTop', { win: '^quy trinh xu ly' });
    if (!(cr || []).some((f) => f && f.ok)) {
      const why = ((cr || []).find((f) => f && f.why) || {}).why || 'không rõ';
      throw new Error(`không đóng được cửa sổ Quy trình xử lý (${why}) – bạn đóng tay, 🤖 làm tiếp`);
    }
  }
  // ----- (01/12) nhận hồ sơ đã có trên VBDLIS ở bước 4: mở Quy trình → Nhập đăng ký → đọc CCCD chủ hộ + thửa → ghép TB → làm tiếp bước 4 -----
  const blCccdOf = (x) =>
    uniq([...(((x && x.chu) || []).map((p) => p && p.soGiayTo)), x && x.nguoiNop && x.nguoiNop.soGiayTo].map((s) => digitsOf(s)).filter((d) => d.length === 12));
  // số TB của thửa (khóa tờ|thửa) theo cột Ghi chú “Số TB từng thửa: a, b, c” (theo thứ tự thửa của TB lúc nạp)
  function blTbNoOf(x, key) {
    const m = /so tb tung thua:\s*([\d,\s]+)/.exec(norm((x && x.ghiChu) || ''));
    const nums = m ? m[1].split(/[,\s]+/).filter(Boolean) : [];
    const ts = (x && x.thua) || [];
    const i = ts.findIndex((t) => t && thuaKey(t) === key);
    return nums.length === ts.length && i >= 0 ? nums[i] : '';
  }
  // (1.22.2 – bạn chọn 01/12 “Bỏ qua, ghi danh sách”) hồ sơ bước 4 🤖 không nhận mà cần bạn xem (thửa trên đơn không có trong dữ liệu, thuộc nhiều
  // TB, sai chủ, chủ có 2 hồ sơ…) → tbBlSkip { số: { at, why, tbs } } (bền, 300 hồ sơ mới nhất) – hiện ở tab Giấy tờ (📎 Đính file)
  const BL_SKIP_KEY = 'tbBlSkip';
  async function blSkipNote(so, why, tbs) {
    try {
      const cur = (await rawStore.get(BL_SKIP_KEY))[BL_SKIP_KEY] || {};
      cur[so] = { at: Date.now(), why: String(why || '').slice(0, 240), tbs: uniq((tbs || []).map(String)).slice(0, 6) };
      S.blSkip = Object.fromEntries(Object.entries(cur).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(0, 300));
      await rawStore.set({ [BL_SKIP_KEY]: S.blSkip });
      renderScanQ();
    } catch (e) {}
  }
  // số file đơn đã ký (khác nhau) của TB trong hàng chờ – 2 trở lên = chủ có 2 hồ sơ trên VBDLIS
  function blDonFileCount(x) {
    const keys = ((x && x.thua) || []).filter((t) => t && t.soTo && t.soThua).map(thuaKey);
    const dons = S.scanQ.filter((it) => it.bl && it.signed && it.kind === 'bldon' && !it.alt && keys.includes(it.pairs[0]));
    return uniq(dons.map((it) => `${it.pairs[0]}#${it.size}`)).length;
  }
  // chữ → “ từ từ từ ” (bỏ dấu, chỉ chữ / số) để tìm tên trọn từ
  const blWords = (s) => ` ${norm(s).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  // tên chủ / người nộp của TB (từ 2 tiếng) dạng blWords (không có khoảng trắng 2 đầu)
  const blNamesOf = (x) =>
    uniq(
      [x && x.nguoiNop && x.nguoiNop.hoTen, ...(((x && x.chu) || []).map((p) => p && p.hoTen))]
        .map((n) => blWords(n || '').trim())
        .filter((n) => n.split(' ').length >= 2)
    );
  // thửa trên cây Thửa đất của cửa sổ Nhập đơn đăng ký: “Thửa đất lịch sử -1795…_ 52 (255) - Diện tích: …” → '255|52' (tờ|thửa);
  // bỏ nút “Không có dữ liệu” / “Loading …”
  const blDonParcels = (nodes) =>
    uniq(
      (nodes || [])
        .map((n) => String((n && n.text) || ''))
        .filter((s) => /thua/.test(norm(s)) && !/khong co du lieu|loading|dang tai/.test(norm(s)))
        .map((s) => {
          const m = /(?:^|[\s_:])(\d+[a-z]?)\s*\(\s*(\d+[a-z]?)\s*\)/i.exec(s);
          return m ? idNorm(m[2]) + '|' + idNorm(m[1]) : '';
        })
        .filter(Boolean)
    );
  // chữ trên cây Thửa đất (không có tên người) để ghi lý do: số dòng + 2 dòng đầu (che số 12 chữ số)
  const blTreeBrief = (nodes) => {
    if (!nodes) return 'không thấy cây';
    if (!nodes.length) return 'trống';
    const two = nodes
      .slice(0, 2)
      .map((n) => `“${String((n && n.text) || '').replace(/(?<!\d)\d{12}(?!\d)/g, '…').slice(0, 70)}”`)
      .join(', ');
    return `${nodes.length} dòng: ${two}${nodes.length > 2 ? ', …' : ''}`;
  };
  // ----- (1.22.4) khung “Thông tin hồ sơ” bên phải Danh sách hồ sơ thụ lý (hồ sơ đang chọn) -----
  // bạn 01/12 (ảnh trang thật): “khi đơn nó cập nhật pháp lý rồi thì bấm vào nhập đăng ký sẽ không có thông tin gì cả nên phải đối chiếu cái ở ngoài”.
  // Khung có: Thông tin người nộp (Người nộp đơn, Địa chỉ, CMND/CCCD, Số điện thoại), Danh sách thửa đất, Giấy tờ đính kèm (N). Đọc theo CHỮ (nhãn →
  // giá trị), không theo mã thẻ của trang
  function blInfoBox() {
    const SKIP = '.modal, [role="dialog"], #' + HOST_ID;
    for (const h of document.querySelectorAll('a, span, div, h3, h4, h5, b, strong, label, li, p, td')) {
      if (h.children.length > 2 || h.closest(SKIP) || !/^danh sach thua dat\b/.test(norm(h.textContent || ''))) continue;
      for (let el = h.parentElement, k = 0; el && k < 10; el = el.parentElement, k++) if (/thong tin nguoi nop/.test(norm(el.textContent || ''))) return el;
    }
    return null;
  }
  // → { so (số ở nhãn Số biên nhận, nếu có), name, cccd, parcels ['tờ|thửa' của Danh sách thửa đất], files ['tờ|thửa' từ tên file …_<mã xã>_<tờ>_<thửa>…],
  //   gtN (số giấy tờ đính kèm), gtHead (dòng tiêu đề “Giấy tờ đính kèm (N)”) } | null
  function blInfoRead() {
    const box = blInfoBox();
    if (!box) return null;
    const lines = String(box.innerText || box.textContent || '')
      .split(/\n+/)
      .map((s) => s.normalize('NFC').replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    // giá trị sau nhãn: cùng dòng (sau nhãn / dấu :) hoặc dòng kế tiếp
    const valOf = (re) => {
      for (let i = 0; i < lines.length; i++) {
        const m = re.exec(norm(lines[i]));
        if (!m || m.index !== 0) continue;
        let v = lines[i].slice(m[0].length).replace(/^[\s:–-]+/, '').trim();
        if (!v && i + 1 < lines.length) v = lines[i + 1];
        return v;
      }
      return '';
    };
    const name = valOf(/^(nguoi nop don|nguoi nop ho so|ho ten nguoi nop|nguoi nop)\b/);
    const idv = valOf(/^(cmnd\s*\/\s*cccd|cccd\s*\/\s*cmnd|cmnd|cccd|so giay to)\b/);
    const cccd = (/(?<!\d)(\d{12}|\d{9})(?!\d)/.exec(idv.replace(/[\s.]/g, '')) || [])[1] || '';
    const a = lines.findIndex((l) => /^danh sach thua dat/.test(norm(l)));
    let b = a < 0 ? -1 : lines.findIndex((l, j) => j > a && /^(giay to dinh kem|thong tin|danh sach)/.test(norm(l)));
    if (b < 0) b = lines.length;
    const nt = a < 0 ? '' : norm(lines.slice(a + 1, b).join(' | '));
    const parcels = [];
    for (const m of nt.matchAll(/(?:^|[\s_:|])(\d+[a-z]?)\s*\(\s*(\d+[a-z]?)\s*\)/g)) parcels.push(idNorm(m[2]) + '|' + idNorm(m[1]));
    for (const m of nt.matchAll(/\bto(?: ban do)?(?: so)?\s*:?\s*(\d+[a-z]?)[^\d|]{0,30}?\bthua(?: dat)?(?: so)?\s*:?\s*(\d+[a-z]?)/g)) parcels.push(idNorm(m[1]) + '|' + idNorm(m[2]));
    for (const m of nt.matchAll(/\bthua(?: dat)?(?: so)?\s*:?\s*(\d+[a-z]?)[^\d|]{0,30}?\bto(?: ban do)?(?: so)?\s*:?\s*(\d+[a-z]?)/g)) parcels.push(idNorm(m[2]) + '|' + idNorm(m[1]));
    const blob = [box.textContent || '', ...[...box.querySelectorAll('a[href], [title], [download]')].map((x) => `${x.getAttribute('href') || ''} ${x.getAttribute('title') || ''} ${x.getAttribute('download') || ''}`)].join(' ');
    const files = [];
    for (const m of blob.matchAll(new RegExp(`${BL_MA_XA}_(\\d+[a-z]?)_(\\d+[a-z]?)`, 'gi'))) files.push(idNorm(m[1]) + '|' + idNorm(m[2]));
    // (1.22.5 – ảnh trang thật 01/12) Giấy tờ đính kèm ghi tên giấy tờ “THÔNG BÁO THỬA 70_255” (bước 4 đã đính) – ĐỦ các thửa của hồ sơ, không cần bấm file
    const tbThua = [];
    for (const m of norm(box.textContent || '').matchAll(/thong bao thua\s*(\d+(?:[a-z](?![a-z]))?)\s*[_\-/.]\s*(\d+(?:[a-z](?![a-z]))?)/g)) tbThua.push(idNorm(m[1]) + '|' + idNorm(m[2]));
    let gtN = 0;
    let gtHead = null;
    for (const el of box.querySelectorAll('a, span, div, h4, h5, b, strong, label, li, p, button')) {
      if (el.children.length > 2) continue;
      const m = /^giay to dinh kem\s*\((\d+)\)/.exec(norm(el.textContent || ''));
      if (!m) continue;
      gtN = +m[1];
      gtHead = el.closest('a, button, [data-toggle], .panel-heading, .box-header, .card-header') || el;
      break;
    }
    const ns = blLabelNumbers();
    return { so: ns.length === 1 ? ns[0] : '', name, cccd, parcels: uniq(parcels), files: uniq(files), tbThua: uniq(tbThua), gtN, gtHead };
  }
  // đọc khung khi đã đứng yên (2 lần giống nhau) và đúng hồ sơ (khung có số thì phải là số này); Giấy tờ đính kèm có giấy tờ mà chưa thấy tên file
  // (mục đang thu gọn) → bấm mở mục đó MỘT lần rồi đọc lại. Không đọc được → null (không làm hỏng lượt nhận hồ sơ)
  async function blInfoGet(C, so) {
    try {
      let prev = '';
      let r = null;
      const t0 = Date.now();
      while (Date.now() - t0 < 8000 * slowK()) {
        C.stopIf();
        r = blInfoRead();
        if (r && r.so && r.so !== so) r = null;
        const sg = r ? JSON.stringify([r.name, r.cccd, r.parcels, r.files, r.tbThua, r.gtN]) : '';
        if (r && sg === prev) break;
        prev = sg;
        await sleep(700);
      }
      if (!r) return null;
      if (r.gtN > 0 && !r.files.length && !r.tbThua.length && r.gtHead && !(S.blInfoOpen || {})[so]) {
        S.blInfoOpen = { ...(S.blInfoOpen || {}), [so]: 1 };
        clickPage(r.gtHead);
        await waitUntil(
          () => {
            const r2 = blInfoRead();
            return !!r2 && r2.files.length > 0;
          },
          6000 * slowK(),
          C.alive
        );
        const r3 = blInfoRead();
        if (r3 && (!r3.so || r3.so === so)) r = r3;
      }
      return r;
    } catch (e) {
      if (/^Đã dừng theo yêu cầu/.test(String((e && e.message) || e))) throw e;
      return null;
    }
  }
  // đơn TRỐNG HẲN (đã cập nhật pháp lý): TB theo khung Thông tin hồ sơ – 1) số tờ / thửa (Danh sách thửa đất, tên file ở Giấy tờ đính kèm) → TB có thửa đó;
  // 2) CCCD người nộp; 3) tên người nộp (bạn chọn 01/12 “Tên chỉ có 1 TB thì nhận”): đúng MỘT người (theo CCCD) trong dữ liệu có tên đó – trùng tên nhiều
  // người thì phải có số tờ / thửa / CCCD. → { x, how } | { why, list, tbs }
  function blPanelPick(info, rowW) {
    if (!info) return { why: 'không đọc được khung “Thông tin hồ sơ” bên phải danh sách (không có / đang hiện hồ sơ khác)' };
    const lab = (k) => k.split('|').join('_');
    const owners = new Map();
    for (const z of S.data) for (const t of z.thua || []) if (t && t.soTo && t.soThua && !owners.has(thuaKey(t))) owners.set(thuaKey(t), z);
    const want = blWords(info.name || '').trim();
    const nameHits = want ? S.data.filter((z) => blNamesOf(z).includes(want)) : S.data.filter((z) => blNamesOf(z).some((n) => rowW.includes(` ${n} `)));
    const nameTb = nameHits.map((z) => String(z.tb));
    const take = (x, how) => {
      const id = String(x.tb);
      if (blSoOf(x)) return { why: `${how} → TB ${id} – TB đó đã nhận hồ sơ ${blSoOf(x)} (hồ sơ trùng?)`, list: 1, tbs: [id] };
      if (blDone(x)) return { why: `${how} → TB ${id} – TB đó đã xong`, list: 1, tbs: [id] };
      if (blSt(x).hoan || S.autoHold.has(id)) return { why: `${how} → TB ${id} – TB đó đang ⏸ tạm hoãn (bỏ tạm hoãn thì 🤖 nhận lại)` };
      const nDon = blDonFileCount(x);
      if (nDon >= 2 && !/tach tu tb/.test(norm(x.ghiChu || '')))
        return { why: `${how} → TB ${id} – chủ có ${nDon} file đơn = ${nDon} hồ sơ, không biết thửa nào của hồ sơ này`, list: 1, tbs: [id] };
      return { x, how };
    };
    // 1) danh sách ĐỦ thửa của hồ sơ: dòng “THÔNG BÁO THỬA <tờ>_<thửa>” ở Giấy tờ đính kèm + Danh sách thửa đất → mọi thửa thuộc MỘT TB, đúng đủ thửa
    //    của TB đó (hồ sơ chỉ có một phần thửa = chủ có nhiều hồ sơ → danh sách, tiện ích không tự tách TB ở đây)
    const full = uniq([...(info.tbThua || []), ...(info.parcels || [])]);
    if (full.length) {
      const miss = full.filter((k) => !owners.has(k));
      if (miss.length) return { why: `${miss.length}/${full.length} thửa ở khung Thông tin hồ sơ không có trong dữ liệu (${miss.slice(0, 4).map(lab).join(', ')})`, list: 1, tbs: nameTb };
      const tbs = uniq(full.map((k) => String(owners.get(k).tb)));
      if (tbs.length > 1) return { why: `các thửa ở khung Thông tin hồ sơ thuộc ${tbs.length} TB (TB ${tbs.slice(0, 5).join(', ')}) – tiện ích không gộp TB`, list: 1, tbs };
      const x0 = owners.get(full[0]);
      const own = ((x0.thua || []).filter((t) => t && t.soTo && t.soThua) || []).map(thuaKey);
      if (own.length !== full.length)
        return {
          why: `hồ sơ có ${full.length}/${own.length} thửa của TB ${x0.tb} (chủ có nhiều hồ sơ?) – tiện ích không tự tách TB theo khung Thông tin hồ sơ`,
          list: 1,
          tbs: [String(x0.tb)],
        };
      return take(x0, `${full.length} thửa (${full.slice(0, 3).map(lab).join(', ')}${full.length > 3 ? '…' : ''}) ở khung Thông tin hồ sơ`);
    }
    // 2) tên file ở Giấy tờ đính kèm (file bước 1 đặt theo thửa đầu – chỉ để nhận ra TB)
    const ps = uniq(info.files || []);
    if (ps.length) {
      const known = ps.filter((k) => owners.has(k));
      if (!known.length) return { why: `số tờ/thửa trong tên file ở khung Thông tin hồ sơ (${ps.slice(0, 4).map(lab).join(', ')}) không có trong dữ liệu`, list: 1, tbs: nameTb };
      const tbs = uniq(known.map((k) => String(owners.get(k).tb)));
      if (tbs.length > 1) return { why: `số tờ/thửa trong tên file ở khung Thông tin hồ sơ thuộc ${tbs.length} TB (TB ${tbs.slice(0, 5).join(', ')})`, list: 1, tbs };
      return take(owners.get(known[0]), `số tờ/thửa ${known.slice(0, 3).map(lab).join(', ')} trong tên file ở khung Thông tin hồ sơ`);
    }
    if (info.cccd && info.cccd.length === 12) {
      const byId = S.data.filter((z) => blCccdOf(z).includes(info.cccd));
      if (!byId.length) return { why: 'CCCD người nộp ở khung Thông tin hồ sơ không khớp TB nào (người trùng tên / hồ sơ đợt khác?)', list: 1, tbs: nameTb };
      const free = byId.filter((z) => !blSoOf(z) && !blDone(z));
      if (free.length > 1) return { why: `CCCD người nộp khớp ${free.length} TB chưa có hồ sơ (TB ${free.map((z) => z.tb).join(', ')})`, list: 1, tbs: free.map((z) => String(z.tb)) };
      return take(free[0] || byId[0], 'CCCD người nộp ở khung Thông tin hồ sơ');
    }
    if (!nameHits.length) return { why: 'tên người nộp ở khung Thông tin hồ sơ không khớp TB nào' };
    const persons = uniq(nameHits.map((z) => blCccdOf(z)[0] || `tb:${z.tb}`));
    if (persons.length > 1)
      return {
        why: `tên người nộp trùng ${persons.length} người trong dữ liệu (TB ${nameTb.slice(0, 5).join(', ')}) – khung Thông tin hồ sơ không có số tờ/thửa / CCCD để phân biệt`,
        list: 1,
        tbs: nameTb,
      };
    const free = nameHits.filter((z) => !blSoOf(z) && !blDone(z));
    if (free.length > 1) return { why: `tên người nộp khớp ${free.length} TB chưa có hồ sơ của cùng một người (TB ${free.map((z) => z.tb).join(', ')})`, list: 1, tbs: nameTb };
    return take(free[0] || nameHits[0], 'tên người nộp ở khung Thông tin hồ sơ (chỉ 1 người có tên này trong dữ liệu)');
  }
  // (1.22.2) đơn CHƯA CÓ THỬA: TB theo CCCD (đúng 12 số) của chủ trên cây Chủ sử dụng – bạn 01/12: “nhiều người trùng tên thì phải đối chiếu thêm số tờ
  // số thửa nữa”: đơn này không có số tờ / số thửa để đối chiếu → KHÔNG nhận theo tên; đơn không có CCCD / CCCD không khớp TB nào → bỏ qua + danh sách.
  // CCCD khớp TB đã có hồ sơ khác → phần TB đã tách còn chờ (nếu có); phải đúng MỘT TB chưa có số. Chủ có ≥ 2 file đơn (2 hồ sơ) → không đoán (trừ
  // phần TB đã tách – thửa còn lại chắc chắn của hồ sơ kia). → { x, how } | { why, list, tbs }
  function blOwnerPick(d) {
    const chuRaw = ((d && d.chu) || [])
      .map((n) => String((n && n.text) || ''))
      .filter((s) => s.trim() && !/khong co du lieu|loading|dang tai/.test(norm(s)))
      .join(' | ');
    if (!chuRaw) return { empty: 1, why: 'cây Chủ sử dụng cũng trống' }; // (1.22.4) đơn trống hẳn – đã cập nhật pháp lý → khung Thông tin hồ sơ
    const cccd = uniq(chuRaw.match(/(?<!\d)\d{12}(?!\d)/g) || []);
    const chuW = blWords(chuRaw);
    const free = (z) => !blSoOf(z) && !blDone(z);
    const sameName = S.data.filter((z) => blNamesOf(z).some((n) => chuW.includes(` ${n} `))).map((z) => String(z.tb));
    if (!cccd.length)
      return { why: 'đơn không có số tờ / số thửa và cây Chủ sử dụng không có CCCD – không đối chiếu được (người trùng tên?), tiện ích không nhận theo tên', list: 1, tbs: sameName };
    const hits = S.data.filter((z) => blCccdOf(z).some((c) => cccd.includes(c)));
    const how = 'CCCD chủ hộ trên đơn';
    const tbs = hits.map((z) => String(z.tb));
    if (!hits.length) return { why: 'CCCD chủ trên đơn không khớp TB nào (người trùng tên / hồ sơ đợt khác?)', list: 1, tbs: sameName };
    const open = hits.filter(free);
    if (!open.length) return { why: `chủ trên đơn là của TB ${tbs.slice(0, 4).join(', ')} – TB đó đã nhận hồ sơ khác / đã xong (hồ sơ trùng?)`, list: 1, tbs };
    if (open.length > 1) return { why: `chủ trên đơn khớp ${open.length} TB chưa có hồ sơ (TB ${open.slice(0, 5).map((z) => z.tb).join(', ')}) – tiện ích không đoán`, list: 1, tbs };
    const x = open[0];
    if (blSt(x).hoan || S.autoHold.has(String(x.tb))) return { why: `chủ trên đơn là của TB ${x.tb} – TB đó đang ⏸ tạm hoãn (bỏ tạm hoãn thì 🤖 nhận lại)` };
    if (!(x.thua || []).some((t) => t && t.soTo && t.soThua)) return { why: `TB ${x.tb} chưa có thửa nào trong dữ liệu`, list: 1, tbs };
    const nDon = blDonFileCount(x);
    if (nDon >= 2 && !/tach tu tb/.test(norm(x.ghiChu || '')))
      return { why: `chủ (TB ${x.tb}) có ${nDon} file đơn = ${nDon} hồ sơ trên VBDLIS – đơn này chưa có thửa, tiện ích không biết thửa nào của hồ sơ này`, list: 1, tbs };
    return { x, how };
  }
  // from: 'list' (dòng Danh sách hồ sơ thụ lý – mặc định) | 'qt' (Quy trình 5 tác vụ đang mở) | 'don' (cửa sổ Nhập đơn đăng ký đang mở) – (1.22.2)
  // bạn 01/12: “giờ bấm cái nhập đơn đăng kí mà ra tên ai thì hãy chuyển sang tb ý và làm luôn”
  async function blAdopt(C, so0, from0) {
    const from = from0 === 'qt' || from0 === 'don' ? from0 : 'list';
    const so = blSoKey(so0);
    C.setTitle(`🤖 Xã Bắc Lũng – nhận hồ sơ ${so || so0} (đã có trên VBDLIS, bước 4)`);
    if (!so) throw new Error(`số hồ sơ “${so0}” không đúng dạng 15 chữ số`);
    if (blTbsOfSo(so).length) return C.step(`Hồ sơ ${so}`).skip('đã thuộc một TB – 🤖 làm như thường');
    if (from === 'list' && !onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý – chưa nhận hồ sơ');
    if (!(await blEnsureModules())) blModsStop('buoc4'); // (1.22.1) thiếu phần bước 4 → không nhận hồ sơ (nhận xong không làm tiếp được)
    const ex = from === 'list' ? exactRows(so) : [];
    if (from === 'list' && ex.length !== 1) return C.step(`Hồ sơ ${so}`).skip('dòng hồ sơ không còn trong danh sách – xét lại sau');
    const rowW = blWords((ex[0] && (ex[0].innerText || ex[0].textContent)) || ''); // chữ của dòng danh sách (người nộp…) – đối chiếu tên chủ
    const closeAll = async () => {
      for (let i = 0; i < 3; i++) {
        const tp = (await C.topNow()) || blDomTop();
        if (!tp || !/^(nhap don dang ky|quy trinh xu ly)\b/.test(modalKey(tp))) break;
        const r = (await act('closeTop', { win: '^(nhap don dang ky|quy trinh xu ly)', any: !!tp.dom })).find((y) => y && y.ok);
        if (!r) break;
        await sleep(1200);
      }
    };
    // list: ghi vào danh sách “Hồ sơ bước 4 🤖 không nhận – cần bạn xem” (tab Giấy tờ) kèm TB trùng tên / CCCD
    const foreign = async (why, soft, list) => {
      blForeignSet(so, why, soft);
      if (list) await blSkipNote(so, why, list.tbs || []);
      C.step(`Hồ sơ ${so}`).skip(`${why} – ${soft ? 'chưa nhận được, 🤖 xét lại sau' : 'không nhận cho TB nào'}${list ? ' (ghi vào danh sách cần bạn xem – tab Giấy tờ)' : ''}; đóng (không lưu gì), xét hồ sơ khác`);
      await closeAll();
    };
    const nameTbs = (w) => S.data.filter((z) => blNamesOf(z).some((n) => w.includes(` ${n} `))).map((z) => String(z.tb));
    // [app] 04.12-18 (bạn 04/12: Tìm nâng cao theo tên ra hồ sơ ở “2. Chuyên viên” mà 🤖 bỏ đi – “ra đây nhưng nó lại bỏ đi”): dòng ở bước 1 / 2 → KHÔNG
    // mở Quy trình (chưa có 5 tác vụ), chỉ chọn dòng → khung “Thông tin hồ sơ” bên phải: thửa / tên file / CCCD / tên người nộp (chỉ 1 người trong dữ liệu)
    // khớp đúng một TB → ghi số cho TB đó, đổi TB về đúng bước trên trang → 🤖 làm tiếp như thường (bước 2: nhập đơn → chuyển lãnh đạo; bước 1: chuyển
    // bước 2 rồi nhập đơn). Không khớp / trùng tên → bỏ qua như hồ sơ bước 4 (ghi danh sách cần bạn xem)
    const r0 = from === 'list' ? ldPageRows().find((r) => !r.dup && blSoKey(r.so) === so) : null;
    const b0 = r0 ? stepNo(r0.stepText) : 0;
    if (b0 === 1 || b0 === 2) {
      const c1 = C.step(`Hồ sơ ${so} đang ở bước ${b0} trên VBDLIS – chọn dòng, đọc khung “Thông tin hồ sơ” xem của TB nào (không mở hồ sơ)`);
      let info0 = null;
      try {
        await blPickRow(C, ex[0], so);
        info0 = await blInfoGet(C, so);
      } catch (e) {
        const m = String((e && e.message) || e);
        if (/^Đã dừng theo yêu cầu/.test(m)) throw e;
        c1.skip(m.slice(0, 120));
        return foreign(`không chọn được dòng hồ sơ bước ${b0} (${m.slice(0, 90)})`, true);
      }
      const pk = blPanelPick(info0, rowW);
      if (!pk.x) {
        c1.skip(pk.why);
        return foreign(`hồ sơ ở bước ${b0} – ${pk.why}`, true, pk.list ? { tbs: pk.tbs || nameTbs(rowW) } : null);
      }
      const x2 = pk.x;
      const cu = blBuoc(x2);
      x2.soBienNhan = so;
      markDirty(x2);
      await setMark(x2.tb, 'sbn', so);
      if (blSt(x2).b4tim) await setMark(x2.tb, 'b4tim', null);
      if (blBuoc(x2) !== b0) blDat(x2, b0, 'suy');
      setChainTb(x2.tb);
      C.setTb(x2);
      c1.ok(`TB ${x2.tb} · ${pk.how} · TB đang ghi Bước ${cu} → theo trang VBDLIS: Bước ${b0}`);
      setEvt(
        `✓ Nhận hồ sơ ${esc(so)} (đang ở bước ${b0} trên VBDLIS) cho TB ${esc(x2.tb)} – ${esc(whoOf(x2))} theo ${esc(pk.how)} – 🤖 làm tiếp từ bước ${b0}${
          b0 === 2 ? ' (nhập đơn → chuyển lãnh đạo)' : ' (chuyển bước 2 → nhập đơn → chuyển lãnh đạo)'
        }.`
      );
      renderTop();
      return;
    }
    // 1. chọn dòng → Xử lý hồ sơ → Quy trình. Trang báo lỗi (vd. “Hồ sơ không thuộc bạn xử lý”) → đóng hộp, ghi “không thuộc”, xét hồ sơ khác (không dừng 🤖)
    let q = { v: '' };
    let info = null; // (1.22.4) khung Thông tin hồ sơ của hồ sơ này (đọc lúc dòng đang chọn)
    if (from !== 'list') {
      info = await blInfoGet(C, so);
      // Quy trình (hoặc cửa sổ đơn mở từ Quy trình) của hồ sơ đang mở: phải là Quy trình 5 tác vụ (bước 4)
      const qm = qtModal();
      q = { v: qm ? qtVariant(qtRows(qm)) : '' };
      if (q.v !== 'kq') return C.step(`Hồ sơ ${so}`).skip('không thấy Quy trình 5 tác vụ (bước 4) của hồ sơ đang mở – 🤖 không nhận');
    } else try {
      await blPickRow(C, ex[0], so);
      info = await blInfoGet(C, so);
      await sleep(600);
      q = await blOpenQt(C, so, 4);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/^Đã dừng theo yêu cầu/.test(m)) throw e;
      try {
        await act('answerDialog', { rules: AUTO_DIALOGS, agreeAll: true });
      } catch (e2) {}
      try {
        stopNeed(); // đã xử lý được (bỏ qua hồ sơ này) – không kêu “cần bạn”
      } catch (e3) {}
      await sleep(600);
      return foreign(`không mở được hồ sơ (${m.slice(0, 90)})`, true);
    }
    if (q.v !== 'kq') return foreign(`Quy trình không phải bước 4 (5 tác vụ)`);
    // 2. Nhập đăng ký (đã tích sẵn ở bước 4 – mở không tích gì) → đọc cây Chủ sử dụng / Thửa đất.
    // (1.22.1 – trang thật 01/12) cây hiện “Không có dữ liệu” vài giây trước khi nạp xong (bản 1.22.0 đọc ngay lúc đó → “đơn không có thửa”); cửa sổ
    // có thể còn dữ liệu của hồ sơ mở trước → chờ tới khi: Mã đơn (đọc được thì) = số hồ sơ, cây Thửa đất có thửa “<thửa> (<tờ>)”, hai lần đọc
    // giống nhau cách nhau ≥ 1,5 giây; tối đa ~30 giây
    const c2 = C.step(from === 'don' ? 'Cửa sổ “Nhập đăng ký” đang mở – đọc chủ hộ và các thửa của hồ sơ' : 'Mở “Nhập đăng ký” – đọc chủ hộ và các thửa của hồ sơ');
    if (from !== 'don') {
      const link = qtTaskLink('NhapDangKy', 'Nhập đăng ký');
      if (!link) throw new Error('không thấy nút “Xử lý tác vụ” của Nhập đăng ký');
      clickPage(link);
    }
    let d = null;
    let parcels = [];
    let last = null;
    let maLast = '';
    let prev = '';
    let prevAt = 0;
    const tRead = Date.now();
    while (Date.now() - tRead < 30000 * slowK()) {
      C.stopIf();
      await sleep(700);
      const r = (await act('donRead')).find((f) => f && f.ok) || null;
      if (!r) continue;
      last = r;
      maLast = blDonSo();
      const ps = r.loading || (maLast && maLast !== so) ? [] : blDonParcels(r.thua);
      if (!ps.length) {
        prev = '';
        continue;
      }
      const sig = JSON.stringify([r.chu, r.thua]);
      if (sig !== prev) {
        prev = sig;
        prevAt = Date.now();
        continue;
      }
      if (Date.now() - prevAt < 1500) continue;
      d = r;
      parcels = ps;
      break;
    }
    if (!d) {
      const o = last ? blOwnerPick(last) : null;
      if (last && o && o.empty && !(maLast && maLast !== so)) {
        // (1.22.4 – bạn 01/12: “khi đơn nó cập nhật pháp lý rồi thì bấm vào nhập đăng ký sẽ không có thông tin gì cả nên phải đối chiếu cái ở ngoài”)
        // cửa sổ Nhập đăng ký TRỐNG HẲN (không chủ, không thửa; Mã đơn có thể cũng trống – hồ sơ đã kiểm đúng số ở Quy trình) = đã cập nhật pháp lý →
        // nhận TB theo khung “Thông tin hồ sơ” bên ngoài; KHÔNG thêm thửa, không mở lại đơn, không bấm “Thực hiện” pháp lý lần 2 (dấu bl4don + bl4pl)
        c2.skip('chờ ~30 giây: cửa sổ Nhập đăng ký trống (không chủ, không thửa) – đơn đã cập nhật pháp lý → đối chiếu khung “Thông tin hồ sơ” bên ngoài');
        const pk = blPanelPick(info, rowW);
        if (!pk.x) return foreign(`đơn trống (đã cập nhật pháp lý?) – ${pk.why}`, true, pk.list ? { tbs: pk.tbs || nameTbs(rowW) } : null);
        const x1 = pk.x;
        const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x1.tb}`);
        x1.soBienNhan = so;
        markDirty(x1);
        await setMark(x1.tb, 'sbn', so);
        const now1 = Date.now();
        await setMark(x1.tb, 'bl4don', now1);
        await setMark(x1.tb, 'bl4pl', now1);
        blSyncMin(x1, 4);
        setChainTb(x1.tb);
        C.setTb(x1);
        c3.ok(`TB ${x1.tb} · ${pk.how} · đơn đã cập nhật pháp lý – bỏ qua Nhập đăng ký và Cập nhật dữ liệu pháp lý, làm tiếp Giấy tờ đính kèm → Lưu kho → Kết ISO`);
        setEvt(
          `✓ Nhận hồ sơ ${esc(so)} (bước 4, đơn đã cập nhật pháp lý) cho TB ${esc(x1.tb)} – ${esc(whoOf(x1))} theo ${esc(pk.how)} – 🤖 làm tiếp Giấy tờ đính kèm → Lưu kho → Kết ISO.`
        );
        renderTop();
        return blCall('buoc4', C, x1, `blkq:${x1.tb}`);
      }
      if (!last || maLast !== so) {
        const why = !last
          ? 'chưa mở được cửa sổ Nhập đơn đăng ký (trang tải chậm)'
          : maLast
            ? `cửa sổ Nhập đăng ký vẫn hiện Mã đơn ${maLast} (trang tải chậm)`
            : `không đọc được Mã đơn của cửa sổ đơn (cây Thửa đất: ${blTreeBrief(last.thua)})`;
        c2.skip(`chờ ~30 giây: ${why}`);
        return foreign(why, true);
      }
      // (1.22.2 – bạn 01/12: “bấm nhập đơn đăng kí mà ra tên ai thì hãy chuyển sang tb ý và làm luôn”, chọn “Thêm thửa rồi làm”) Mã đơn đúng số hồ sơ,
      // cây Thửa đất trống sau ~30 giây → đơn CHƯA CÓ THỬA: nhận TB theo chủ trên đơn; dấu bl4add → bước 4 thêm các thửa của TB vào đơn như bước 2
      // (bỏ qua thửa đã có), Lưu thông tin đăng ký, rồi làm tiếp 5 việc
      const tree = blTreeBrief(last.thua);
      c2.skip(`chờ ~30 giây: đơn chưa có thửa (cây Thửa đất: ${tree})`);
      if (!o.x) return foreign(`đơn chưa có thửa – ${o.why}`, true, o.list ? { tbs: o.tbs || nameTbs(rowW) } : null);
      const x0 = o.x;
      const nT = (x0.thua || []).length;
      const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x0.tb}`);
      x0.soBienNhan = so;
      markDirty(x0);
      await setMark(x0.tb, 'sbn', so);
      await setMark(x0.tb, 'bl4add', { at: Date.now(), n: nT });
      blSyncMin(x0, 4);
      setChainTb(x0.tb);
      C.setTb(x0);
      c3.ok(`TB ${x0.tb} · ${o.how} khớp · đơn chưa có thửa – 🤖 thêm ${nT} thửa của TB vào đơn rồi làm tiếp bước 4`);
      setEvt(`✓ Nhận hồ sơ ${esc(so)} (bước 4, đơn chưa có thửa) cho TB ${esc(x0.tb)} – ${esc(whoOf(x0))} theo ${esc(o.how)} – 🤖 thêm ${nT} thửa rồi làm tiếp bước 4.`);
      renderTop();
      return blCall('buoc4', C, x0, `blkq:${x0.tb}`);
    }
    const ma = blDonSo();
    if (ma && ma !== so) return foreign(`Mã đơn ${ma} khác số hồ sơ ${so}`, true);
    const chuRaw = (d.chu || []).map((n) => String((n && n.text) || '')).join(' | ');
    // CCCD = dãy ĐÚNG 12 chữ số (nút cây có mã 13 chữ số “-1795…_” – bản 1.22.0 lấy nhầm 12 số đầu của mã đó làm CCCD)
    const cccd = uniq(chuRaw.match(/(?<!\d)\d{12}(?!\d)/g) || []);
    const lab = (k) => k.split('|').join('_');
    c2.ok(`${parcels.length} thửa (${parcels.slice(0, 8).map(lab).join(', ')}${parcels.length > 8 ? '…' : ''})`);
    // 3. ghép TB theo THỬA (số tờ + số thửa là mã của mảnh đất – mỗi thửa chỉ thuộc một TB trong dữ liệu): mọi thửa của đơn phải thuộc cùng một TB;
    // đúng chủ = cây Chủ sử dụng có CCCD của TB, hoặc tên chủ / người nộp của TB có trên cây / trên dòng danh sách (đơn có thể ghi chủ hộ là
    // vợ / chồng – CCCD khác)
    const owners = new Map();
    for (const z of S.data) for (const t of z.thua || []) if (t && t.soTo && t.soThua && !owners.has(thuaKey(t))) owners.set(thuaKey(t), z);
    const miss = parcels.filter((k) => !owners.has(k));
    const chuW0 = blWords(chuRaw);
    if (miss.length)
      return foreign(`${miss.length}/${parcels.length} thửa của đơn không có trong dữ liệu (${miss.slice(0, 6).map(lab).join(', ')}${miss.length > 6 ? '…' : ''})`, false, {
        tbs: uniq([...nameTbs(chuW0), ...nameTbs(rowW)]),
      });
    const ownTb = uniq(parcels.map((k) => String(owners.get(k).tb)));
    if (ownTb.length > 1) return foreign(`các thửa của đơn thuộc ${ownTb.length} TB (TB ${ownTb.slice(0, 5).join(', ')}) – tiện ích không gộp TB`, false, { tbs: ownTb });
    let x = owners.get(parcels[0]);
    if (blSoOf(x)) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đã nhận hồ sơ ${blSoOf(x)} (hồ sơ trùng?)`, true);
    if (blDone(x)) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đã xong`);
    if (blSt(x).hoan || S.autoHold.has(String(x.tb))) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đang ⏸ tạm hoãn (bỏ tạm hoãn thì 🤖 nhận lại)`, true);
    const chuW = blWords(chuRaw);
    const names = blNamesOf(x);
    const how = blCccdOf(x).some((c) => cccd.includes(c))
      ? 'CCCD chủ hộ khớp'
      : names.some((n) => chuW.includes(` ${n} `))
        ? 'tên chủ trên đơn khớp'
        : names.some((n) => rowW.includes(` ${n} `))
          ? 'tên trên dòng danh sách khớp'
          : '';
    if (!how) return foreign(`các thửa thuộc TB ${x.tb} nhưng đơn và dòng danh sách không có CCCD / tên chủ của TB đó – tiện ích không nhận`, false, { tbs: [String(x.tb)] });
    const tset = (z) => new Set(((z && z.thua) || []).filter((t) => t && t.soTo && t.soThua).map(thuaKey));
    const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x.tb}`);
    let split = '';
    if (parcels.length < tset(x).size) {
      // chủ có nhiều hồ sơ trên VBDLIS → tách TB: TB giữ số TB gốc = phần có thửa đầu của chủ; phần kia sang TB mới (số TB = Số TB của
      // thửa đầu phần đó theo cột Ghi chú; không có thì <TB gốc>×100 + n), chưa có số biên nhận → chờ hồ sơ của nó
      const own = (x.thua || []).filter((t) => parcels.includes(thuaKey(t)));
      const rest = (x.thua || []).filter((t) => !parcels.includes(thuaKey(t)));
      const firstHere = parcels.includes(thuaKey((x.thua || [])[0] || {}));
      const y = JSON.parse(JSON.stringify(x));
      const moved = firstHere ? rest : own;
      let id = blTbNoOf(x, thuaKey(moved[0]));
      if (!id || S.data.some((z) => String(z.tb) === String(id))) {
        const base = /^\d+$/.test(String(x.tb)) ? Number(x.tb) * 100 : 0;
        let n = 2;
        while (S.data.some((z) => String(z.tb) === (base ? String(base + n) : `${x.tb}-${n}`))) n++;
        id = base ? String(base + n) : `${x.tb}-${n}`;
      }
      y.tb = String(id);
      y.thua = JSON.parse(JSON.stringify(moved));
      delete y.soBienNhan;
      y.ghiChu = [x.ghiChu, `tách từ TB ${x.tb}`].filter(Boolean).join(' · ');
      x.thua = firstHere ? own : rest;
      x.ghiChu = [x.ghiChu, `đã tách TB ${y.tb} (chủ có nhiều hồ sơ trên VBDLIS)`].filter(Boolean).join(' · ');
      S.data.push(y);
      S.data.sort(byTb);
      const s0 = { ...(S.stage[String(x.tb)] || {}) };
      ['blWait', 'hoan', 'fwd', 'tra', 'xong', 'trk', 'sbn'].forEach((k) => delete s0[k]);
      S.stage[y.tb] = s0;
      saveStage(y.tb);
      markDirty(x);
      markDirty(y);
      split = ` – chủ có nhiều hồ sơ: tách TB ${y.tb} (${moved.length} thửa${firstHere ? ', chờ hồ sơ của nó' : ''})`;
      if (!firstHere) x = y;
    }
    x.soBienNhan = so;
    markDirty(x);
    await setMark(x.tb, 'sbn', so);
    blSyncMin(x, 4);
    setChainTb(x.tb);
    C.setTb(x);
    c3.ok(`TB ${x.tb} · ${how}${split}`);
    setEvt(`✓ Nhận hồ sơ ${esc(so)} (đã có trên VBDLIS, bước 4) cho TB ${esc(x.tb)} – ${esc(whoOf(x))}${esc(split)} – 🤖 làm tiếp bước 4.`);
    renderTop();
    // 4. làm tiếp bước 4 (cửa sổ đơn đang mở: đăng ký lần đầu, Lưu thông tin đăng ký, Đóng → pháp lý → giấy tờ → lưu kho → Kết ISO → bước 5)
    return blCall('buoc4', C, x, `blkq:${x.tb}`);
  }
  // bỏ lọc danh sách (ô tìm trống → tìm) / trang sau / về trang 1
  // [app] 04.12-16 (bạn gửi video 08:02 “cái này mới là tìm theo tên”): Danh sách hồ sơ thụ lý → nút phễu “Tìm nâng cao” cạnh ô Số biên nhận → khung
  // “Tìm kiếm nâng cao” (trượt ra bên trái) → mục Thông tin chủ → Họ tên → nút “Tìm kiếm”. Mã trang (tacnghiepdientu, đọc từ bộ nhớ đệm của Chrome):
  // khung .timkiemnangcao-wrapper (mở = lớp open-slidebar), nút phễu #btnDoiLoaiTraCuu, các ô #dvTraCuuHoSoTiepNhanChiTiet input[name=hoTen /
  // giayChungMinh / soTo / soThua…], nút #btnTraCuuHoSoTiepNhanChiTiet. Tìm xong bảng CỨ lọc theo khung (cả khi lật trang) cho tới khi bấm 🔍 của ô tìm
  // nhanh → S.blNc đánh dấu “bảng đang lọc theo khung”, blAdoptPage bỏ lọc như ô tìm có chữ. Không bấm “Khởi tạo” (xóa cả ô Tỉnh bắt buộc → lần sau không tìm được)
  function ncForm() {
    const f = document.getElementById('dvTraCuuHoSoTiepNhanChiTiet');
    return f && !f.closest('#' + HOST_ID) && f.querySelector('input[name="hoTen"]') ? f : null;
  }
  function ncClose() {
    const f = ncForm();
    const w = f && f.closest('.timkiemnangcao-wrapper');
    if (!w || !w.classList.contains('open-slidebar')) return false;
    const x = w.querySelector('.header .close-button, .close-button');
    if (x) clickPage(x);
    else w.classList.remove('open-slidebar');
    return true;
  }
  // điền khung (ô không có trong q → để trống) → bấm Tìm kiếm → chờ bảng vẽ lại. Trả true khi bảng có tải lại
  async function ncSearch(C, q) {
    const f = ncForm();
    if (!f) return false;
    const w = f.closest('.timkiemnangcao-wrapper');
    const fun = document.getElementById('btnDoiLoaiTraCuu');
    if (w && !w.classList.contains('open-slidebar') && fun && shownEl(fun)) {
      clickPage(fun);
      await sleep(600);
    }
    for (const nm of ['soBienNhan', 'soThua', 'soTo', 'hoTen', 'giayChungMinh', 'soDienThoai']) {
      const i = f.querySelector(`input[name="${nm}"]`);
      const v = String(q[nm] || '');
      if (i && String(i.value || '') !== v) typeInto(i, v);
    }
    await sleep(300);
    const box = listBox();
    let moved = false;
    const mo = box ? new MutationObserver(() => (moved = true)) : null;
    if (mo) mo.observe(box, { childList: true, subtree: true });
    try {
      const btn =
        document.getElementById('btnTraCuuHoSoTiepNhanChiTiet') ||
        [...f.querySelectorAll('button, a.btn, input[type="submit"]')].find((b) => /^tim kiem$/.test(norm(b.textContent || b.value || '').trim()));
      const o = f.querySelector(`input[name="${['hoTen', 'giayChungMinh', 'soThua', 'soTo'].find((k) => q[k]) || 'hoTen'}"]`);
      if (btn) clickPage(btn);
      else pressEnter(o);
      S.blNc = Date.now();
      await sleep(400);
      // bấm nút mà bảng không động đậy → Enter trong ô vừa điền (trang: Enter ở khung = bấm Tìm kiếm)
      if (!(await waitUntil(() => moved || listLoading(), 3000, C.alive)) && o) {
        pressEnter(o);
        await waitUntil(() => moved || listLoading(), 4000, C.alive);
      }
      await sleep(300);
      await waitUntil(() => !listBusy(), 15000, C.alive);
    } finally {
      if (mo) mo.disconnect();
    }
    return moved;
  }
  async function blAdoptNav(C, how) {
    // [app] 03.12-17: how = “tim<TB>” → gõ số theo mẫu của TB vào ô tìm (blAdoptPage); không thấy với cả dãy thửa thì thử số của thửa đầu
    const tm = /^tim(.+)$/.exec(String(how || ''));
    if (tm) {
      const x = S.data.find((y) => String(y.tb) === tm[1]);
      const k = x ? blSoKey(blSbnPlan(x)) : '';
      (S.blAdTim || (S.blAdTim = {}))[tm[1]] = Date.now();
      // [app] 04.12-2: đã tìm đủ 5 lần mà chưa nhận được hồ sơ → ✓ Xong (bạn 04/12 “tìm tối đa 5 lần”); chưa đủ → đếm lần này
      if (x && blLa4(x) && !blSt(x).dsNo) {
        const n0 = (blSt(x).b4tim && +blSt(x).b4tim.n) || 0;
        if (n0 >= BL_TIM_MAX) return blXong4(C, x, n0);
        await setMark(x.tb, 'b4tim', { n: n0 + 1, at: Date.now() });
      } else if (x && blChoNhan2(x)) {
        // [app] 04.12-18: TB Bước 2 chưa có số – tìm đủ 5 lần không thấy hồ sơ → ⏸ (không ✓: hồ sơ chưa qua lãnh đạo); bạn đổi trạng thái → đếm lại
        const n0 = (blSt(x).b4tim && +blSt(x).b4tim.n) || 0;
        if (n0 >= BL_TIM_MAX) {
          markStage(x.tb, 'hoan', 'auto', {
            lyDo: `🤖 TB ở Bước 2 mà chưa có số biên nhận – tìm ${n0} lần (số theo mẫu và tên ở khung Tìm nâng cao) không thấy hồ sơ trên VBDLIS: bạn xem / ghi số biên nhận cho TB rồi bỏ tạm hoãn`,
          });
          return C.step(`TB ${x.tb} ở Bước 2 chưa có số – tìm ${n0} lần không thấy hồ sơ`).skip('⏸ tạm hoãn – cần bạn xem');
        }
        await setMark(x.tb, 'b4tim', { n: n0 + 1, at: Date.now() });
      }
      const c0 = C.step(`Tìm hồ sơ ${x && blChoNhan2(x) ? '(TB Bước 2) ' : ''}của TB ${tm[1]} theo số biên nhận ${k ? blSoDisp(k) : '?'}, rồi theo tên (khung Tìm nâng cao) – TB chưa có số trong app${x && blSt(x).b4tim ? ` – lần ${blSt(x).b4tim.n}/${BL_TIM_MAX}` : ''}`);
      if (!k) return c0.skip('TB không có tờ / thửa để ghép số');
      if (!onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý');
      const go = async (chu) => {
        const sb = sbnSearch();
        if (!sb) throw new Error('không thấy ô tìm “Số biên nhận”');
        const before = ldPageRows()
          .map((r) => r.key)
          .join('|');
        typeInto(sb.input, chu);
        S.sweepTyped = sb.input.value;
        await sleep(300);
        if (sb.btn) clickPage(sb.btn);
        else pressEnter(sb.input);
        await sleep(1200);
        await waitUntil(
          () =>
            !listBusy() &&
            ldPageRows()
              .map((r) => r.key)
              .join('|') !== before,
          10000 * slowK(),
          C.alive
        );
        await waitUntil(() => !listBusy(), 10000 * slowK(), C.alive);
      };
      const k1 = k.split('-')[0];
      for (const q of uniq([k, k1])) {
        await go(blSoDisp(q));
        const n = ldPageRows().filter((r) => !r.dup && String(blSoKey(r.so) || '').startsWith(q)).length;
        if (n) return c0.ok(`gõ “${blSoDisp(q)}” – thấy ${n} hồ sơ; 🤖 nhận nếu dòng ghi đúng tên người nộp của TB`);
      }
      // [app] 03.12-19 (bạn 23:55 “bạn thấy quy trình tìm bằng tên chưa”): ô tìm của trang gửi chữ lên máy chủ dưới tên “query” chung (mã trang tacnghiepdientu),
      // không chỉ số biên nhận → gõ thử TÊN người nộp / chủ của TB; ra dòng bước 4 ghi đúng tên thì blAdoptPick nhận như cũ; không ra mới lật trang
      const tens = uniq(
        [x.nguoiNop && x.nguoiNop.hoTen, ...((x.chu || []).map((q) => q && q.hoTen))]
          .map((n) => String(n || '').replace(/\s+/g, ' ').trim())
          .filter((n) => n.split(' ').length >= 2)
      ).slice(0, 2);
      // [app] 04.12-16 (bạn gửi video 08:02 “cái này mới là tìm theo tên”): tìm theo tên ĐÚNG cách của trang – khung “Tìm kiếm nâng cao” (nút phễu cạnh ô
      // Số biên nhận) → Họ tên. [app] 04.12-17 (bạn: “sao tìm tên xong lại tìm gì nữa” → “Chỉ tìm tên”): chỉ Họ tên, bỏ Số giấy tờ (CCCD) và tờ / thửa
      // của 04.12-16. Ra dòng bước 4 ghi đúng tên → blAdoptPick nhận như
      // cũ; ra đúng 1 dòng bước 4 chưa thuộc TB nào → ghi S.blNcHit để blAdoptPick nhận dòng đó (mở ra 🤖 vẫn đối chiếu thửa / CCCD / tên – không khớp thì bỏ).
      // Trang không có khung này → gõ tên vào ô tìm nhanh như 03.12-19
      if (ncForm()) {
        const tries = tens.map((ten) => ({ hoTen: ten, nhan: `Họ tên “${ten}”`, ten }));
        let lam = 0;
        try {
          for (const q of tries) {
            const dong = await ncSearch(C, q);
            lam++;
            const r4 = ldPageRows().filter((r) => !r.dup && blNhanStep(r) && blSoKey(r.so) && !blTbsOfSo(blSoKey(r.so)).length && !blForeignHas(blSoKey(r.so))); // [app] 04.12-18: dòng bước 1 / 2 / 4
            const nt = q.ten ? norm(q.ten) : '';
            const rT = nt ? r4.filter((r) => ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;,:]/g, ' ')} `.includes(` ${nt} `)) : [];
            const bs = (l) => `bước ${uniq(l.map((r) => stepNo(r.stepText))).join(' / ')}`;
            if (rT.length) return c0.ok(`Tìm nâng cao theo ${q.nhan} – thấy ${rT.length} hồ sơ ${bs(rT)} đúng tên; 🤖 nhận (đối chiếu thửa / CCCD / tên trước khi nhận)`);
            if (r4.length === 1) {
              S.blNcHit = { so: blSoKey(r4[0].so), tb: String(x.tb), at: Date.now() };
              return c0.ok(`Tìm nâng cao theo ${q.nhan} – thấy 1 hồ sơ ${bs(r4)} (${r4[0].so}); 🤖 đối chiếu thửa / CCCD / tên rồi mới nhận`);
            }
            if (!dong && lam === 1) return c0.skip(`bấm “Tìm kiếm” ở khung Tìm nâng cao mà danh sách không tải lại – tìm TB khác, tìm hết thì lật trang như cũ`);
          }
        } finally {
          if (ncClose()) await sleep(400);
        }
        return c0.skip(`tìm theo số và Tìm nâng cao theo tên (${tries.map((q) => q.nhan).join('; ') || 'TB không có tên đủ 2 tiếng'}) đều không thấy – tìm TB khác, tìm hết thì lật trang như cũ`);
      }
      for (const ten of tens) {
        await go(ten);
        const nt = norm(ten);
        const n = ldPageRows().filter(
          (r) => !r.dup && blNhanStep(r) && ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;,:]/g, ' ')} `.includes(` ${nt} `)
        ).length;
        if (n) return c0.ok(`gõ tên “${ten}” – thấy ${n} hồ sơ đúng tên; 🤖 nhận (đối chiếu thửa / CCCD / tên trước khi nhận)`);
      }
      return c0.skip('tìm theo số và theo tên đều không thấy – tìm TB khác, tìm hết thì lật trang như cũ');
    }
    const c = C.step(how === 'reset' ? 'Bỏ lọc Danh sách hồ sơ thụ lý (ô tìm trống, thôi lọc theo khung Tìm nâng cao) – xét các hồ sơ bước 4' : how === 'next' ? 'Sang trang sau của danh sách' : 'Về trang 1 của danh sách');
    if (!onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý');
    const before = ldPageRows()
      .map((r) => r.key)
      .join('|');
    if (how === 'reset' || how === 'first') S.blQuaTu = Date.now(); // [app] 04.12-15: bắt đầu một lượt lật hết danh sách từ trang 1
    else if (how === 'next' && !S.blQuaTu && String((ldPager() || {}).cur || '') === '1') S.blQuaTu = Date.now();
    if (how === 'reset') {
      const sb = sbnSearch();
      if (!sb) throw new Error('không thấy ô tìm “Số biên nhận”');
      if (ncClose()) await sleep(400); // [app] 04.12-16
      typeInto(sb.input, '');
      S.sweepTyped = '';
      await sleep(300);
      if (sb.btn) clickPage(sb.btn);
      else pressEnter(sb.input);
      S.blNc = 0; // [app] 04.12-16: 🔍 của ô tìm nhanh = trang thôi lọc theo khung Tìm kiếm nâng cao
    } else {
      const pg = ldPager();
      const el = pg && (how === 'next' ? pg.next : pg.first);
      if (!el) return c.skip(`không có ${how === 'next' ? 'trang sau' : 'trang 1'}`);
      clickPage(el.tagName === 'LI' ? el.querySelector('a, button') || el : el);
      if (how === 'first') S.blPgLast = Date.now();
    }
    await sleep(1200);
    await waitUntil(
      () =>
        !listBusy() &&
        ldPageRows()
          .map((r) => r.key)
          .join('|') !== before,
      15000 * slowK(),
      C.alive
    );
    c.ok(`${ldPageRows().length} hồ sơ ở trang này`);
  }
  // sang Tiếp nhận hồ sơ (toRecv) / Danh sách hồ sơ thụ lý
  async function blNav(C, toRecv) {
    const c = C.step(toRecv ? 'Sang màn hình Tiếp nhận hồ sơ' : 'Sang Danh sách hồ sơ thụ lý (Xử lý công việc)');
    const top = (await C.topNow()) || blDomTop();
    if (top) throw new Error(`đang mở ${top.name || 'một cửa sổ'} – tiện ích không rời trang`);
    try {
      await blNavGo(C, c, toRecv);
    } catch (e) {
      const k = toRecv ? 1 : 2;
      const f = S.blNavFail && S.blNavFail.k === k && Date.now() - S.blNavFail.at < 15 * 60 * 1000 ? S.blNavFail : { k, n: 0 };
      S.blNavFail = { k, n: f.n + 1, at: Date.now() };
      throw e;
    }
    S.blNavFail = null;
  }
  async function blNavGo(C, c, toRecv) {
    if (toRecv) {
      if (btnLuuHoSo() && !btnXuLyHoSo()) return c.ok('đang ở màn hình Tiếp nhận hồ sơ');
      const nav = linkVeTiepNhan() || navTiepNhan();
      if (!nav) throw new Error('không thấy mục “Tiếp nhận hồ sơ” ở thanh bên trái – bạn mở màn hình Tiếp nhận hồ sơ, 🤖 làm tiếp');
      await C.goAndWait(nav, 'Tiếp nhận hồ sơ', () => !!btnLuuHoSo() && !btnXuLyHoSo());
    } else {
      if (onListPage()) return c.ok('đang ở Danh sách hồ sơ thụ lý');
      const nav = navXuLyCongViec() || listUrlLink();
      if (!nav) throw new Error('không thấy mục “Xử lý công việc” ở thanh bên trái – bạn mở Danh sách hồ sơ thụ lý, 🤖 làm tiếp');
      await C.goAndWait(nav, 'Xử lý công việc', () => onListPage() && !qtModal(), listUrlLink());
    }
    c.ok();
  }
  // ở Danh sách hồ sơ thụ lý (hoặc màn hình hồ sơ của đúng số): tìm số → chọn đúng 1 dòng → Xử lý hồ sơ → chờ Quy trình đứng yên.
  // Trả { step, rows, v, m } | { none: true } (không thấy hồ sơ trong danh sách của bạn)
  async function blOpenDossier(C, x) {
    const so = blSoOf(x);
    if (!so) throw new Error(`TB ${x.tb} chưa có số biên nhận (VBDLIS cấp khi Lưu hồ sơ ở bước 1) – không tìm được hồ sơ`);
    let step = 0;
    if (!onListPage()) {
      if (!btnXuLyHoSo() || (await blDossierSo()) !== so) throw new Error(`không ở Danh sách hồ sơ thụ lý (hoặc màn hình hồ sơ ${so}) – chưa tìm được hồ sơ`);
      C.step(`Hồ sơ ${so}`).ok('đang mở đúng hồ sơ');
    } else {
      const c = C.step(`Tìm hồ sơ ${so} – TB ${x.tb}`);
      let row = null;
      const ex = listBusy() ? [] : exactRows(so);
      // dòng đang hiện chỉ dùng khi cột Bước XL đúng bước cần làm (danh sách có thể chưa vẽ lại sau Thực thi) – không thì tìm lại (tải lại dòng)
      const want = blNeed5(x) ? [5] : blNeed4(x) ? [4] : [1, 2];
      if (ex.length === 1 && want.includes(stepNo(rowStepText(ex[0])))) row = ex[0];
      else {
        let r = null;
        const gos = blSoGo(x);
        for (const go of gos.length ? gos : ['']) {
          if (r) c.wait(`không thấy – thử cách viết “${go}”…`);
          r = await searchList({ tb: x.tb, soBienNhan: so, go }, C.alive);
          if (r.err || r.dup || r.row || !r.none) break; // thấy / trùng / lần tìm hỏng → thôi; chỉ khi danh sách TRỐNG mới thử cách viết khác
        }
        if (r.err) throw new Error(r.err);
        if (r.dup) throw ask(`danh sách có ${r.dup} hồ sơ cùng số ${so} – tiện ích không chọn`, '');
        if (!r.row) {
          c.skip(r.none ? 'chưa thấy hồ sơ trong danh sách của bạn (chưa chuyển tới / đang ở bước khác)' : 'danh sách chưa ra kết quả – lần sau tìm lại');
          return { none: true, failed: !!r.failed };
        }
        row = r.row;
      }
      step = stepNo(rowStepText(row));
      c.ok(step ? `Bước XL: ${rowStepText(row)}` : 'thấy hồ sơ');
      await blPickRow(C, row, so);
      await sleep(1200);
    }
    // (1.22.17 – trang thật 03/12, TB 8580) trang báo “Vui lòng chọn hồ sơ cần xử lý” (danh sách vừa vẽ lại) → bấm lại dòng rồi bấm lại, tới 3 lần
    for (let lan = 1; ; lan++)
      try {
        return await blOpenQt(C, so, step);
      } catch (e) {
        if (!e || !e.chonHoSo || lan >= 3) throw e;
        C.stopIf();
        await sleep(1500);
        const rs = exactRows(so);
        if (rs.length !== 1) throw e;
        await blPickRow(C, rs[0], so, true);
        await sleep(1200);
      }
  }
  // bấm vào dòng hồ sơ CHẬM, CHẮC (như Việt Yên): ô chữ → ô đầu → cả dòng, chờ dòng được chọn / khung Thông tin hồ sơ hiện đúng số
  async function blPickRow(C, row0, so, lai) {
    const c = C.step(`Bấm vào hồ sơ ${so}`);
    let row = row0;
    try {
      row.scrollIntoView({ block: 'center' });
    } catch (e) {}
    await sleep(700);
    const panel = () => {
      const n = blLabelNumbers();
      return n.length === 1 ? n[0] : n.length ? '?' : '';
    };
    const p0 = panel();
    if (lai && rowSelected(row)) {
      clickRowCell(row, 'plain');
      await sleep(1000);
      if (!row.isConnected) row = exactRows(so)[0] || row;
    }
    if (rowSelected(row) && (!p0 || p0 === so)) {
      S.listPick = { so, at: Date.now() };
      return c.ok('dòng đã được chọn sẵn');
    }
    let hit = false;
    for (const how of ['plain', 'first', 'row']) {
      clickRowCell(row, how);
      hit = await waitUntil(
        () => {
          if (!row.isConnected) row = exactRows(so)[0] || row;
          return rowSelected(row) || (panel() === so && p0 !== so);
        },
        how === 'plain' ? 3500 : 2500,
        C.alive
      );
      if (hit) break;
    }
    // khung “Thông tin hồ sơ” nạp chậm hơn dấu chọn dòng: chờ tối đa 3 giây cho khung hiện đúng số; khung còn số CŨ (trước cú bấm) không coi là nhầm
    // (blOpenQt còn kiểm số của Quy trình vừa mở)
    if (hit && panel() !== so) await waitUntil(() => panel() === so, 3000, C.alive);
    const pan = panel();
    if (pan && pan !== '?' && pan !== so && pan !== p0) throw new Error(`đã bấm vào hồ sơ ${so} mà khung “Thông tin hồ sơ” hiện hồ sơ ${pan} – tiện ích không bấm “Xử lý hồ sơ”`);
    const n = listDataRows().length;
    if (!hit && n > 1) throw new Error(`danh sách có ${n} hồ sơ, đã bấm vào hồ sơ ${so} mà chưa thấy dòng đó được chọn – tiện ích không bấm “Xử lý hồ sơ”`);
    S.listPick = { so, at: Date.now() };
    c.ok(hit ? 'dòng đã được chọn' : 'đã bấm (danh sách chỉ có hồ sơ này)');
  }
  // “Xử lý hồ sơ” → chờ Quy trình xử lý (hộp / thông báo lỗi → dừng) → Quy trình phải là của đúng số → đọc khi đứng yên
  async function blOpenQt(C, so, step) {
    const t0m = await C.topNow();
    if (t0m && (realModals().length || (t0m.frame && t0m.frame !== location.href)))
      throw new Error(`đang mở ${t0m.name || 'một cửa sổ'} trên trang – tiện ích không bấm “Xử lý hồ sơ”`);
    const d0 = await C.dlgNow([], true);
    if (d0) throw ask(`trang đang hiện hộp “${(d0.text || d0.title || '').slice(0, 120)}” – bạn trả lời hộp đó trước, 🤖 làm tiếp`, '');
    const c = C.step('Bấm “Xử lý hồ sơ”');
    const b = btnXuLyHoSo();
    if (!b) throw new Error('không thấy nút “Xử lý hồ sơ”');
    const tq = Date.now();
    clickPage(b);
    let got = false;
    for (let i = 0; i < 60 && !got; i++) {
      C.stopIf();
      await sleep(400);
      const m = qtModal();
      if (m && qtRows(m).length) got = true;
      else {
        const d = await C.dlgNow([], true);
        if (d) {
          needYou('Trang báo – bạn xem', 'bad');
          throw ask(`bấm “Xử lý hồ sơ”, trang báo: “${(d.text || d.title || '').slice(0, 200)}” – tiện ích dừng`, '');
        }
        const bad = toastsSince(tq).find(toastBad);
        if (bad) {
          const e = new Error(`bấm “Xử lý hồ sơ”, trang báo “${bad.raw.slice(0, 150)}”`);
          e.chonHoSo = /chon ho so|chua chon/.test(norm(bad.text || bad.raw || ''));
          throw e;
        }
      }
    }
    if (!got) throw new Error('bấm “Xử lý hồ sơ” rồi mà chưa thấy cửa sổ “Quy trình xử lý”');
    const so2 = await blDossierSo();
    if (so2 && so2 !== so) throw new Error(`Quy trình vừa mở là của hồ sơ ${so2}, không phải ${so} – tiện ích dừng, không làm gì trên Quy trình này`);
    const q = await qtSettled(C.alive);
    if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi)');
    let oid = '';
    try {
      const tp = await C.topNow();
      if (tp && /^quy trinh xu ly\b/.test(modalKey(tp))) oid = tp.oid || '';
    } catch (e) {}
    S.blOpened = { so, at: Date.now(), m: q.m, oid };
    c.ok(q.rows.map((r) => r.name).join(', '));
    return { step: step || BL_QT_STEP[q.v] || 0, rows: q.rows, v: q.v, m: q.m };
  }
  // hồ sơ đang mở phải là của TB x (số biên nhận) – không đọc được / khác → không chuyển (tránh chuyển nhầm hồ sơ)
  // prev: số chính lượt này vừa kiểm đúng trước khi bấm “Chuyển tiếp” (cửa sổ chọn người do lượt này mở) – trang không hiện số thì dùng số đó;
  // đọc được số KHÁC vẫn dừng. Trả số đã kiểm
  async function blCheckSo(x, prev) {
    const want = blSoOf(x);
    if (!want) throw ask(`TB ${x.tb} chưa có số biên nhận (chưa đọc lại sau Lưu hồ sơ) – tiện ích không chuyển tiếp`, '');
    const so = await blSoHere();
    if (!so && prev && prev === want) return want;
    if (!so) throw ask('không đọc được Số biên nhận của hồ sơ đang mở – tiện ích không chuyển tiếp (tránh chuyển nhầm hồ sơ)', '');
    if (so !== want) throw ask(`hồ sơ đang mở là ${so}, không phải hồ sơ của TB ${x.tb} (${want}) – tiện ích không chuyển tiếp`, '');
    return so;
  }
  // Chuyển tiếp của Bắc Lũng (một tài khoản chuyên viên): 2 → chính tài khoản chuyên viên (sau bước 1), 3 → lãnh đạo (sau bước 2),
  // 5 → “Trả kết quả” (sau bước 4): bảng chọn người có đúng 1 tài khoản thì chọn tài khoản đó (như video), khác → dừng hỏi bạn
  const BL_FWD = {
    2: { re: /^2\b.*chuyen vien/, k: 'cv', who: 'bước 2 (chính tài khoản chuyên viên)', name: '2. Chuyên viên', acc: () => S.opts.blCV },
    3: { re: /^3\b.*lanh dao/, k: 'ld', who: 'lãnh đạo', name: '3. Lãnh đạo UBND xã', acc: () => S.opts.blLD },
    5: { re: /^5\b.*tra ket qua/, k: 'trk', who: 'bước 5 – Trả kết quả', name: '5. Trả kết quả', acc: null }, // người nhận: xem blForward
  };
  // [app] “Chạy có xác nhận” (xac-nhan.js): hỏi bạn trước nút quan trọng. “Dừng TB này” → ⏸ tạm hoãn TB (chưa bấm gì, chưa ghi dấu), đóng cửa sổ của
  // TB (không lưu), làm TB khác
  async function blXacNhan(C, x, nut) {
    const id = String(x.tb);
    if (!window.__vtXacNhan) return; // app mở từ trước bản có chốt này (bản mới thiếu xac-nhan.js thì không chạy)
    if ((await window.__vtXacNhan({ tb: id, nut, ktra: C.stopIf, luc: () => USER.at })) !== 'dung') return;
    markStage(id, 'hoan', 'auto', { lyDo: `bạn bấm “Dừng TB này” trước nút “${nut}” (chưa bấm nút đó)` });
    try {
      await stageChain;
    } catch (e) {}
    S.cvLeave = { tb: id, at: Date.now(), now: 1 };
    const e = new Error(`bạn bấm “Dừng TB này” – chưa bấm “${nut}”; ⏸ tạm hoãn TB ${id}, làm TB khác`);
    e.hoanSkip = true;
    throw e;
  }
  // [app] 03/12 (lượt chạy thật đầu tiên): hỏi VBDLIS thửa đã tồn tại chưa trước khi Lưu hồ sơ. null = trang không có lệnh này (trang giả lập cũ)
  async function blKiemThua(thua) {
    const r = await send({ type: 'vbdlis-kiemthua', xaId: +BL_MA_XA, thua: thua.map((t) => ({ soThua: String(t.soThua).trim(), soTo: String(t.soTo).trim() })) });
    if (!r || !r.ok || !r.result) return { ds: thua.map(() => 'khongRo'), why: (r && r.error) || 'không hỏi được trang' };
    return r.result.none ? null : r.result;
  }
  // [app] 03/12: ⏸ tạm hoãn TB ngay, lý do ghi ở Tiến độ. Không thử lại 3 lần, không đếm vào “TB liên tiếp vướng” (không phải lỗi của trang)
  // roi: còn cửa sổ của TB này đang mở → 🤖 đóng (không lưu) rồi làm TB khác
  async function blHoan(x, lyDo, loi, roi) {
    const id = String(x.tb);
    markStage(id, 'hoan', 'auto', { lyDo, loi });
    try {
      await stageChain;
    } catch (e) {}
    if (roi) S.cvLeave = { tb: id, at: Date.now(), now: 1 };
    if (VT.run) VT.run.hoanNhe = 1;
    const e = new Error(`${lyDo} – ⏸ tạm hoãn TB ${id}, làm TB khác`);
    e.hoanSkip = true;
    throw e;
  }
  // (Quy trình đang mở) “Chuyển tiếp” – không tích gì thêm → cửa sổ chọn người (mở sẵn cũng được) → đúng bước “(Tiếp theo)” → đúng Tên tài khoản →
  // ghi dấu đang chuyển → Thực thi → “Thực thi lệnh thành công” → mốc cv / ld / trk (1.22.18: ✓ Xong khi Trả hồ sơ xong)
  // [app] 04.12-2: đóng cửa sổ chọn người (nếu còn) rồi Quy trình xử lý – không lưu gì; hộp hỏi đang hiện → trả lời như đã dạy (đồng ý hết) trước
  async function blDongChuyen(C, vi) {
    const c = C.step('Đóng cửa sổ chọn người + Quy trình (tự kiểm lần sau)');
    try {
      for (let n = 0; n < 3 && pageDialog(); n++) {
        await act('answerDialog', { rules: [], learned: [], agreeAll: true });
        await sleep(700);
      }
      if (chooserModal()) await act('closeTop', { win: '^chon nguoi xu ly' });
      await sleep(800);
      if (!chooserModal()) await act('closeTop', { win: '^quy trinh xu ly' });
      await sleep(800);
      c.ok(`${vi} – lát nữa 🤖 mở lại hồ sơ xem đã chuyển chưa`);
    } catch (e) {
      c.bad(`chưa đóng được cửa sổ (${String((e && e.message) || e).slice(0, 100)})`);
    }
  }
  async function blForward(C, x, opt) {
    const n = +((opt && opt.step) || 0);
    const F = BL_FWD[n];
    if (!F) throw new Error(`bước chuyển tiếp “${n}” không có trong quy trình Xã Bắc Lũng (chỉ 2, 3, 5)`);
    const id = String(x.tb);
    let acc = F.acc ? String(F.acc() || '').replace(/\s+/g, '') : '';
    if (F.acc && !acc) throw new Error(`chưa đặt tài khoản ${F.who} của Xã Bắc Lũng – điền ở tab Biên nhận (mục “Tài khoản Xã Bắc Lũng”) rồi tắt rồi bật lại 🤖`);
    const me = blWho();
    if (me !== 'cv')
      throw new Error(`tài khoản đang đăng nhập ${me ? `là ${BL_WHO_TEXT[me]}` : 'không nhận ra'} – bước chuyển “${F.name}” do chuyên viên làm; tiện ích không chuyển tiếp`);
    const s0 = blSt(x);
    // [app] 04.12-2 (trang thật 04/12 00:30, TB 3259: bấm “Thực thi”, trang hiện hộp “Thông báo” trống, 60 giây cửa sổ chọn người chưa đóng → ⏸ chờ bạn;
    // bạn: “phải nghĩ cách fix các trường hợp tôi chưa bảo”): lần bấm trước 🤖 đã đóng cửa sổ để tự kiểm (fwd.tk). Hồ sơ mở lại mà Quy trình vẫn ở bước
    // cũ (mới tới được đây) = lần trước chưa chuyển → bỏ dấu, chuyển lại; cửa sổ chọn người còn mở → đóng, mở lại hồ sơ cho chắc
    // (cả dấu của bản cũ: lần bấm báo lỗi (bad), hoặc đã bấm hơn 2 phút mà trang tải lại chưa kịp xác nhận)
    if (s0.fwd && s0.fwd.k === F.k && (s0.fwd.tk || s0.fwd.bad || Date.now() - (s0.fwd.at || 0) > 2 * 60 * 1000) && AUTO() && !S.opts.thuThucThi) {
      if (chooserModal()) {
        await blDongChuyen(C, 'cửa sổ chọn người của lần bấm trước còn mở');
        blSeenSet(x);
        throw new Error(`lần bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)} chưa rõ – 🤖 đã đóng cửa sổ, lát nữa mở lại hồ sơ xem đã chuyển chưa`);
      }
      if (Date.now() - (s0.fwd.at || 0) < 60 * 1000) {
        blSeenSet(x);
        throw new Error(`vừa bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)} – chờ 1 phút rồi mở lại hồ sơ xem đã chuyển chưa`);
      }
      await setMark(id, 'fwd', null);
      C.step(`Lần bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)}`).ok(`mở lại hồ sơ thấy Quy trình vẫn ở bước cũ = chưa chuyển ${F.who} – chuyển lại`);
    } else if (s0.fwd && s0.fwd.k === F.k && Date.now() - (s0.fwd.at || 0) < 30 * 60 * 1000)
      throw ask(
        `đã bấm “Thực thi” chuyển ${F.who} lúc ${fmtTime(s0.fwd.at)} mà chưa xác nhận được – kiểm tra trên VBDLIS; chưa chuyển thì bấm nút dưới để tiện ích làm lại`,
        actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`)
      );
    if (s0[F.k])
      throw ask(
        `TB ${id} đã ghi nhận chuyển ${F.who} lúc ${fmtTime(s0[F.k])} mà hồ sơ vẫn ở bước cũ – bạn kiểm tra trên VBDLIS; chưa chuyển thì bấm nút dưới để tiện ích làm lại`,
        actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`)
      );
    let m = chooserModal();
    const adopt = !!m;
    let checked = ''; // số kiểm đúng trước khi bấm “Chuyển tiếp” (lượt này)
    if (!m) {
      const q = await qtSettled(C.alive);
      if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi) – chưa bấm “Chuyển tiếp”');
      const tp = await C.topNow();
      if (!tp || !/^quy trinh xu ly\b/.test(modalKey(tp))) throw new Error(`cửa sổ trên cùng là ${tp ? tp.name : 'màn hình chính'}, không phải Quy trình xử lý – chưa bấm “Chuyển tiếp”`);
      checked = await blCheckSo(x);
      const fb = [...q.m.querySelectorAll('button, a')].find((b) => shownEl(b) && btnText(b) === 'chuyen tiep');
      if (!fb) throw new Error('không thấy nút “Chuyển tiếp” của cửa sổ Quy trình xử lý');
      if (Date.now() - USER.at < 2000) throw ask('bạn vừa bấm / gõ trên trang – tiện ích không bấm “Chuyển tiếp”; bạn ngưng tay là 🤖 làm tiếp', '');
      const c0 = C.step('Bấm “Chuyển tiếp”');
      C.stopIf();
      const t0 = Date.now();
      clickPage(fb);
      for (let i = 0; i < 60 && !m; i++) {
        C.stopIf();
        await sleep(400);
        m = chooserModal();
        if (m) break;
        if (toastsSince(t0).some(toastOk)) {
          needYou('Đã chuyển tiếp – bạn kiểm tra', 'bad');
          throw ask('bấm “Chuyển tiếp” xong trang báo thành công luôn, KHÔNG hiện cửa sổ chọn người – tiện ích không kiểm được người nhận, bạn kiểm tra trên VBDLIS', '');
        }
        const bad = toastsSince(t0).find(toastBad);
        if (bad) throw ask(`bấm “Chuyển tiếp”, trang báo “${bad.raw.slice(0, 150)}” – tiện ích dừng`, '');
        const d = await C.dlgNow(FWD_DIALOGS);
        if (d && !d.answered) {
          needYou('Trang báo – bạn xem', 'bad');
          throw ask(`bấm “Chuyển tiếp”, trang báo: “${d.text.slice(0, 200)}” – tiện ích dừng`, '');
        }
      }
      if (!m) throw new Error('bấm “Chuyển tiếp” rồi mà chưa thấy cửa sổ “Chọn người xử lý tác vụ tiếp theo”');
      c0.ok();
    }
    const c = C.step(`Chọn người nhận – ${F.who}`);
    const info0 = await chooserSettled(m, C.alive);
    if (!info0) throw new Error(chooserNotReady());
    const st = norm(info0.step);
    if (!F.re.test(st) || !/\(tiep theo\)/.test(st) || /tra ve|\(truoc\)/.test(st))
      throw ask(`ô bước nhận đang là “${info0.step || '(trống)'}”, không phải “${F.name} (Tiếp theo)” – tiện ích không chuyển`, '');
    await blCheckSo(x, adopt ? '' : checked);
    if (!F.acc) {
      // bước 5 (1.22.1 – bạn 01/12, trang thật: “chỗ chuyển tiếp khi kết iso nó lại không chọn chọn chuyên viên”): bảng có nhiều tài khoản → chọn
      // tài khoản CHUYÊN VIÊN Bắc Lũng (ô Chuyên viên ở tab Biên nhận – người làm bước 1, 2, 4); bảng không có tài khoản đó mà chỉ có 1 dòng → chọn
      // dòng đó (như video); còn lại → bạn chọn
      const rs = uniq((info0.rows || []).map((r) => String(r.acc || '').replace(/\s+/g, '')).filter(Boolean));
      const cv = String(S.opts.blCV || '').replace(/\s+/g, '');
      const mine = cv ? rs.filter((a) => accNorm(a) === accNorm(cv)) : [];
      if (mine.length === 1) acc = mine[0];
      else if (rs.length === 1) acc = rs[0];
      else
        throw ask(
          `bảng chọn người bước “${F.name}” có ${rs.length} tài khoản mà không có tài khoản chuyên viên “${cv || '(chưa đặt ở tab Biên nhận)'}” – tiện ích không đoán; bạn chọn người nhận rồi bấm “Thực thi”`,
          ''
        );
    }
    if (adopt) {
      // cửa sổ mở sẵn mà BẠN đã chọn người khác (sau lần chạy cuối của 🤖) → không đổi người
      const mk0 = markedRows(info0.rows);
      if (mk0.length === 1 && accNorm(mk0[0].acc) !== accNorm(acc) && USER.at > (S.runEndAt || 0))
        throw ask(`trong cửa sổ đang chọn “${mk0[0].acc}”, khác tài khoản ${F.who} (“${acc}”) – tiện ích không đổi người, không bấm Thực thi`, '');
    }
    const p = await pickAccount(m, acc, C.alive);
    if (!p.ok) {
      if (p.diag) C.log('•', 'muted', esc(`Để báo lỗi (gửi người hỗ trợ): ${p.diag}`));
      needYou('Chọn người nhận – bạn xem', 'bad');
      throw ask(`${p.why} – bạn tự chọn đúng người (${acc}) rồi bấm “Thực thi”`, '');
    }
    c.ok(`${p.row.acc}${p.row.unit ? ' – ' + p.row.unit : ''} · bước “${p.step}”${info0.reloads ? ` · bảng trống – đã bấm “Tải lại danh sách tài khoản” ${info0.reloads} lần` : ''}`);
    const go = [...m.querySelectorAll('button, a')].find((b) => shownEl(b) && (b.id === 'btnExecuteCommand' || btnText(b) === 'thuc thi'));
    if (!go) throw new Error('không thấy nút “Thực thi”');
    if (!AUTO() || S.opts.thuThucThi) {
      // 🤖 tắt / “Chạy thử”: chọn sẵn đúng người, tô vàng Thực thi – bạn tự bấm
      ringFor(go, 60000);
      C.step('Nút “Thực thi”').ok(`đã chọn đúng người, tô vàng – bạn kiểm tra rồi tự bấm${S.opts.thuThucThi ? ' (đang bật “Chạy thử”)' : ''}`);
      if (AUTO()) setHold(id, { kind: 'tt', k: F.k, btn: '^thuc thi$', st });
      C.tail(`<div class="hint">Đã chọn sẵn <b>${esc(p.row.acc)}</b> (bước “${esc(p.step)}”). Bạn kiểm tra rồi tự bấm <b>Thực thi</b>.</div>`, 'Bấm “Thực thi”');
      return { ok: false, tt: true };
    }
    await blXacNhan(C, x, `Thực thi – chuyển ${F.who} (${p.row.acc})`); // [app]
    const cx = C.step(`Bấm “Thực thi” – chuyển ${F.who} (${p.row.acc})`);
    await setFwd(id, F.k); // ghi dấu TRƯỚC khi bấm (trang có thể tải lại ngay)
    C.stopIf();
    const t0 = Date.now();
    const why = chooserFinalClick(m, acc, st); // kiểm tra lần cuối + bấm, không có await ở giữa
    if (why) {
      await setMark(id, 'fwd', null);
      needYou('Chưa bấm Thực thi – bạn xem', 'bad');
      throw ask(`không bấm “Thực thi”: ${why} – bạn xem lại, 🤖 làm tiếp khi xong`, '');
    }
    let r = await C.waitThucThi(m, t0);
    // [app] 04.12-2: trang còn “Đang xử lý…” → chờ thêm tới 3 phút
    for (const tW = Date.now(); !r.ok && r.kind === 'slow' && pageWorking() && Date.now() - tW < 180000; ) r = await C.waitThucThi(m, Date.now() - 50000 * slowK());
    if (!r.ok && r.kind !== 'user' && AUTO() && !S.opts.thuThucThi) {
      // [app] 04.12-2: không ⏸ chờ bạn – ghi dấu tự kiểm (tk), đóng cửa sổ chọn người + Quy trình (không lưu gì thêm), làm TB khác; lần sau mở lại hồ sơ:
      // Quy trình đã sang bước mới → đã chuyển (ghi theo trang); vẫn bước cũ → chuyển lại (đầu hàm này)
      await setMark(id, 'fwd', { ...(blSt(x).fwd || { k: F.k, at: t0 }), bad: r.kind || 'err', tk: 1 });
      await blDongChuyen(C, `đã bấm “Thực thi” nhưng ${r.why}`);
      blSeenSet(x);
      if (chainTbId() === id) setChainTb(null);
      throw new Error(`đã bấm “Thực thi” nhưng ${r.why} – 🤖 đã đóng cửa sổ, lát nữa mở lại hồ sơ: đã sang bước mới thì ghi đã chuyển, chưa thì chuyển lại`);
    }
    if (!r.ok) {
      await setMark(id, 'fwd', { ...(blSt(x).fwd || { k: F.k, at: t0 }), bad: r.kind || 'err' });
      needYou('Chuyển tiếp chưa xong – bạn xem', 'bad');
      throw ask(`đã bấm “Thực thi” nhưng ${r.why} – bạn xem lại trang (chưa chuyển thì bấm nút dưới)`, actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`));
    }
    markStage(id, F.k, r.sure ? 'auto' : 'suy');
    // (1.22.18) như Việt Yên: chuyển bước 5 cho chính tài khoản chuyên viên → 🤖 mở lại hồ sơ, Trả hồ sơ rồi mới ✓ Xong. Chuyển cho người KHÁC (bảng chỉ có
    // người đó) → bước 5 là việc của người đó, TB này ✓ Xong như trước
    const mine5 = n === 5 && accNorm(acc) === accNorm(S.opts.blCV);
    if (n === 5 && !mine5) markStage(id, 'tra', r.sure ? 'auto' : 'suy');
    if (mine5 && S.blSeen) delete S.blSeen[id];
    if (chainTbId() === id) setChainTb(null);
    cx.ok(r.sure ? `trang báo “${r.say.slice(0, 80)}”` : 'cửa sổ chọn người đã đóng, không có câu báo lỗi');
    setEvt(`✓ TB ${esc(id)} – ${esc(whoOf(x))}: đã chuyển ${esc(F.who)}${n === 5 ? (mine5 ? ' – 🤖 mở lại hồ sơ để <b>Trả hồ sơ</b>' : ` (${esc(acc)} trả hồ sơ) – <b>✓ Xong</b>`) : n === 3 ? ' – <b>③ Bước 3 – Chờ lãnh đạo</b>' : ''}.`);
    return { ok: true, sure: !!r.sure };
  }
  // file bạn tự chọn cho dòng đó (tab Giấy tờ → Chọn file…, man – bản mới nhất) trước hết; rồi bản chính; bản sao (alt) chỉ khi không có bản chính
  const blMain = (list) => {
    const man = list.filter((it) => it.man);
    if (man.length) return man.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 1);
    const main = list.filter((it) => !it.alt);
    return main.length ? main : list;
  };
  // file TB ĐÃ KÝ của thửa t (bước 1 – thửa đầu; bạn chọn 01/12: “TB đã ký thửa đầu”); nhiều file khác nhau cùng thửa → báo
  function blFileTB(x, t) {
    if (!t || !t.soTo || !t.soThua) return null;
    const key = thuaKey(t);
    const c = blMain(S.scanQ.filter((it) => it.bl && it.kind === 'bltb' && it.signed && it.pairs[0] === key));
    if (!c.length) return null;
    if (new Set(c.map((it) => it.size)).size > 1) throw new Error(`hàng chờ có ${c.length} file TB đã ký KHÁC NHAU của thửa ${t.soTo}_${t.soThua} – bỏ bớt file sai ở tab Giấy tờ`);
    return c.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  }
  // file ĐÃ KÝ SỐ của TB (bước 4) → { don, gt, tb: { 'tờ_thửa': mục }, missing: [...], dir: '' }.
  // ĐƠN ĐĂNG KÝ và GIẤY TỜ cùng dùng file đơn của hồ sơ (video: hai bản giống nhau) – file đơn đặt theo thửa đầu (nhận cả thửa khác của TB nếu chỉ có 1)
  function blFilesSigned(x) {
    const out = { don: null, gt: null, tb: {}, missing: [], dir: '' };
    const ts = ((x && x.thua) || []).filter((t) => t && t.soTo && t.soThua);
    if (!ts.length) {
      out.missing.push('TB chưa có thửa nào (số tờ, số thửa) trong dữ liệu');
      return out;
    }
    const lab = (t) => `${t.soTo}_${t.soThua}`;
    const keys = ts.map(thuaKey);
    const q = S.scanQ.filter((it) => it.bl && it.signed);
    const one = (list, what) => {
      const l = blMain(list);
      if (!l.length) {
        out.missing.push(what);
        return null;
      }
      if (new Set(l.map((it) => it.size)).size > 1) {
        out.missing.push(`có ${l.length} file khác nhau: ${what}`);
        return null;
      }
      return l.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    };
    // [app] 02/12 TB có file KH….DDK / .TBXN (đính như Việt Yên): một DDK + một TBXN cho cả TB
    if (x.kieuFile === 'vy') {
      const cua = (k) => q.filter((it) => it.kind === k && it.tb === String(x.tb));
      out.don = one(cua('bldon'), 'file Đơn đăng ký (KH 2959.07498.….DDK.pdf)');
      out.tbxn = one(cua('bltbxn'), 'file Thông báo xác nhận (KH 2959.07498.….TBXN.pdf)');
      return out;
    }
    const dons = q.filter((it) => it.kind === 'bldon' && keys.includes(it.pairs[0]));
    const d0 = dons.filter((it) => it.pairs[0] === keys[0]);
    const dk = uniq(dons.map((it) => it.pairs[0]));
    const donWhat = `file đơn đã ký số của TB (CHUACOGIAY_${BL_MA_XA}_${lab(ts[0])}-don_signed.pdf)`;
    if (!d0.length && dk.length > 1) out.missing.push(`có ${dk.length} file đơn đặt theo các thửa khác nhau của TB (${dk.map((k2) => k2.replace('|', '_')).join(', ')}) – để lại đúng một file`);
    else out.don = one(d0.length ? d0 : dons, donWhat);
    // (1.22.24) có file -GT_signed của TB → GIẤY TỜ dùng file đó. [app] x.coGt (thay dấu blGt): TB đã từng có file GT mà giờ thiếu → chờ file, KHÔNG thay bằng đơn
    const gts = q.filter((it) => it.kind === 'blgt' && keys.includes(it.pairs[0]));
    const gtWhat = `file giấy tờ (CCCD) đã ký số của TB (CHUACOGIAY_${BL_MA_XA}_${lab(ts[0])}-GT_signed.pdf)`;
    if (gts.length) out.gt = one(gts, gtWhat);
    else if (x.coGt) out.missing.push(gtWhat);
    else out.gt = out.don;
    for (const t of ts) {
      const it = one(q.filter((y) => y.kind === 'bltb' && y.pairs[0] === thuaKey(t)), `file TB đã ký số của thửa ${lab(t)} (CHUACOGIAY_${BL_MA_XA}_${lab(t)}-TB_signed.pdf)`);
      if (it) out.tb[lab(t)] = it;
    }
    return out;
  }
  // mục hàng chờ → File để tải lên (null: nội dung đã mất)
  // [app] byte của file nằm trên đĩa của app → File rỗng giữ chỗ (đúng tên), nhớ mã file của app; uploadScanRow đưa file thật bằng vt-tai-len
  const VT_FILE = new WeakMap();
  const vtFileId = (f) => (f && typeof f === 'object' && VT_FILE.get(f)) || '';
  const blBlob = (item) => {
    if (!item || !item.id) return null;
    const f = new File([], item.name || 'file.pdf', { type: item.type || 'application/pdf' });
    VT_FILE.set(f, item.id);
    return f;
  };
  const blUnqueue = (items) => unqueueScan([].concat(items || []).map((i) => (i && i.id) || i).filter((i) => typeof i === 'string'));

  // ----- Kit K truyền cho 3 tệp bl-buoc*.js: các hàm panel.js (cùng tên) + K.bl (riêng Bắc Lũng) -----
  let blK = null;
  // ----- Kit K truyền cho 3 tệp bl-buoc*.js: các hàm panel.js (cùng tên) + K.bl (riêng Bắc Lũng) -----
  // [app] chỉ giữ các hàm 3 tệp bl-buoc*.js dùng (K.xxx – đếm 02/12) – bỏ phần Việt Yên / bảng điền (runScan, runTask2, tplChainExtras…).
  // K.PL_HOAN không có (như tiện ích – bl-buoc4.js tự có bản dự phòng)
  function blKit() {
    if (blK) return blK;
    blK = {
      S, act, send, sleep, slowK, waitUntil, pageWorking, pageDialog, readField, fillSec, mustFill, typeInto, setNative, clickPage,
      qtModal, qtRows, qtKindOf, qtSettled, qtTaskCheck, qtTaskLink, tickTask, chooserModal,
      toastsSince, toastOk, toastBad, markStage, setMark, log0, setEvt, needYou, stopNeed, markDirty, digitsOf, norm, esc, uploadScanRow, plNone,
      btnXuLyHoSo, btnLuuHoSo, AUTO_DIALOGS, LHS_DIALOGS, ISO_DIALOGS, LK3_DIALOGS,
      bl: {
        C: BL_C,
        who: blWho,
        soKey: blSoKey,
        soDisp: blSoDisp, // (1.22.8)
        sbnPlan: blSbnPlan, // (1.22.8) số biên nhận theo mẫu KH 2959.07498.<tờ>.<thửa>-…
        sbnUsed: SBN_USED, // hộp “Số biên nhận … đã được sử dụng cho hồ sơ khác”
        soOf: blSoOf,
        soHere: blSoHere, // (1.22.27) số của hồ sơ đang mở, đọc chắc (như trước khi Chuyển tiếp)
        tbOfSo: blTbOfSo,
        readSo: blReadSo,
        captureSo: blCaptureSo,
        thon: blThonTen, // (1.22.18) đúng chữ của danh mục trang
        canThon: blCanThon, // (1.22.18) danh mục Tổ dân phố của trang có thôn của TB chưa
        taiThon: blTaiThon, // (1.22.24)
        openDossier: blOpenDossier,
        forward: blForward,
        xacNhan: blXacNhan, // [app] “Chạy có xác nhận”
        kiemThua: blKiemThua, // [app] 03/12: hỏi trang thửa đã tồn tại chưa
        hoan: blHoan, // [app] 03/12: ⏸ ngay với lý do, không tính là lỗi
        wait: (msg) => {
          const e = new Error(String(msg || 'thiếu file'));
          e.blWait = true;
          return e;
        },
        scanRows, // [app] 02/12: dòng của bảng Hồ sơ quét (TB kieuFile 'vy')
        fileTB: blFileTB,
        filesSigned: blFilesSigned,
        blob: blBlob,
        unqueue: blUnqueue,
        requeue: blRequeue, // [app] 04.12-6
      },
    };
    return blK;
  }
  // =====================================================================================================================================
  // [app] BỘ CHẠY = runAll của panel.js (3214–7780), CHỈ phần Xã Bắc Lũng, không bảng điền. Chép nguyên văn: autoDlg, waitDialogs, setTb, topNow,
  // ngữ cảnh qtCtx, dlgNow, alive, tickQt, waitThucThi, goAndWait, cvGoBack; ngữ cảnh blCtx và khối catch / finally giữ như tiện ích, bỏ phần
  // Việt Yên / vai trò Lãnh đạo / mẫu tab Trường / giao diện (ghi [app] từng chỗ). Nhật ký từng bước → vt-nhat-ky.
  // =====================================================================================================================================
  // [app] (02/12 – bạn: “nếu gặp lỗi nếu có thể chạy tiếp thì chạy nếu mà kẹt ở đó chỗ đó 3 lần thì tạm hoãn chạy tb khác”)
  const VT_KET = 3;
  const VT_KET_KEY = 'vbdlis-app-ket';
  function vtKet(id, cho) {
    let o = {};
    try {
      o = JSON.parse(sessionStorage.getItem(VT_KET_KEY) || '{}') || {};
    } catch (e) {}
    const t = o[id] || {};
    const cu = t[cho];
    const n = cu && Date.now() - cu.at < 60 * 60 * 1000 ? cu.n + 1 : 1;
    if (n >= VT_KET) delete o[id];
    else o[id] = { ...t, [cho]: { n, at: Date.now() } };
    try {
      sessionStorage.setItem(VT_KET_KEY, JSON.stringify(o));
    } catch (e) {}
    return n;
  }
  async function runAll(fromAuto) {
    let tb = null; // [app] Bắc Lũng: blRun tự xem màn hình – TB đặt bằng C.setTb (tiện ích: con trỏ tiếp nhận / TB đang chọn)
    const tplSig = false; // [app] không có mẫu tab Trường
    if (S.running || S.busy) return;
    S.running = true;
    S.stopReq = false;
    S.viewWant = null; // lần chạy mới: lần “chạy theo” đang hoãn (lần trước) không còn đúng
    if (!fromAuto) S.cvLeave = null; // bạn bấm ▶ → 🤖 không tự đóng cửa sổ / rời trang vì lần tạm hoãn trước
    S.armed = null; // lần chạy trước bỏ dở → không còn chờ tự ghi nhận cho TB đó
    stopNeed();
    setEvt('');
    updateRunBtn();
    const log = [];
    // [app] dòng nhật ký các hàm chép nguyên văn đẩy vào log (hộp đã trả lời, “Để báo lỗi”…) → app; dòng bước (step) tự gửi ở step()
    log.push = function (...a) {
      for (const e of a) if (e && e.text === undefined) vtLog(e.icon === '✗' ? 'loi' : e.icon === '⏸' || e.icon === '⚠' ? 'canh' : 'tin', `${e.icon || ''} ${e.html || ''}`);
      return Array.prototype.push.apply(this, a);
    };
    VT.run = { sig: String(fromAuto || ''), tb: '', at: Date.now(), log, failMsg: '' }; // [app]
    let title = '🤖 Xã Bắc Lũng';
    let tail = '';
    let tailOk = '';
    let tailNeed = ''; // câu nháy tên tab khi xong (mặc định: tới lượt bạn bấm Lưu; '-' = không báo)
    let actHtml = ''; // nút xác nhận khi tiện ích dừng để hỏi bạn
    let failMsg = '';
    let dlgAtFail = false; // lúc lỗi có hộp hỏi / báo THẬT đang mở (không tính cửa sổ Lưu kho / Hồ sơ quét) – dấu “đã dừng” loại hộp
    let noFail = false; // lỗi không phải của màn hình này (hộp hỏi / bạn vừa thao tác – vai trò Lãnh đạo): không chặn chữ ký màn hình
    let noRetry = false; // lỗi chờ BẠN quyết (đã bấm nút quyết định, hộp hỏi sau cú bấm…): 🤖 không tự chạy lại TB đó
    const recvAtStart = S.recv; // con trỏ tiếp nhận lúc bắt đầu chạy
    let stage3 = false; // lần chạy làm hồ sơ cũ (chặng cuối / tìm ở danh sách / cửa sổ bạn mở) → KHÔNG đổi con trỏ tiếp nhận (TB ở trên vẫn chạy theo)
    // 🤖 làm tiếp TB đã mở từ Danh sách hồ sơ thụ lý (không phải con trỏ tiếp nhận), vd. sau khi trang tải lại → không đổi con trỏ
    if (fromAuto && chainTbId() && sigTb(fromAuto) === chainTbId() && chainTbId() !== String(S.recv)) stage3 = true;
    let tbKnown = false; // đã biết chắc lần chạy này làm TB nào (dừng thì chỉ tạm giữ TB đó)
    const prog0 = S.progN || 0; // số bước đã ghi lúc bắt đầu – lần chạy 🤖 ghi thêm được bước mà TB không bị tạm hoãn → bộ ngắt 5 TB đếm lại
    const show = () => {
      if (tb) S.runTb = String(tb.tb); // (27/11) TB lần chạy đang làm – bạn tắt 🤖 thì nhớ TB này để bật lại làm tiếp
      if (tb && VT.run) VT.run.tb = String(tb.tb); // [app] (tiện ích: vẽ nhật ký lần chạy lên bảng điền)
    };
    const step = (text) => {
      const l = { icon: '⏳', cls: 'muted', html: esc(text), text: String(text || '') };
      log.push(l);
      vtLog('buoc', `⏳ ${l.text}`); // [app]
      show();
      const t0s = Date.now();
      const set = (icon, cls, extra) => {
        l.icon = icon;
        l.cls = cls;
        // (26/11) bước mất từ 1 giây trở lên → ghi số giây (bạn thấy ngay bước nào chậm)
        const sec = (Date.now() - t0s) / 1000;
        const dur = icon !== '⏸' && sec >= 1 ? ` (${sec.toFixed(1).replace('.', ',')} giây)` : '';
        l.html = esc(text) + (extra ? ` – ${esc(extra)}` : '') + dur;
        vtLog(icon === '✗' ? 'loi' : icon === '⏸' ? 'canh' : 'buoc', `${icon} ${l.text}${extra ? ` – ${extra}` : ''}${dur}`); // [app]
        show();
      };
      return { l, ok: (m) => set('✓', 'ok', m), bad: (m) => set('✗', 'bad', m), skip: (m) => set('•', 'muted', m), wait: (m) => set('⏸', 'warn', m) };
    };
    const stopIf = () => {
      if (window.__vtDk && window.__vtDk.dung) S.stopReq = true; // [app] app bấm ■ Dừng (tiện ích: bảng bị ẩn / đóng → dừng)
      if (S.stopReq) throw new Error('Đã dừng theo yêu cầu');
    };
  // ---- chép nguyên văn panel.js 3296–3329 ----
    // “Tự động hết”: hộp hỏi đã biết (Cập nhật địa chỉ tài sản, Giấy tờ tùy thân đã tồn tại) → tiện ích bấm “Đồng ý”.
    // Trả về 'answered' | 'unknown' (hộp lạ – để bạn trả lời) | null (không có hộp / đang tắt Tự động hết)
    const autoDlg = async () => {
      if (!AUTO()) return null;
      // (27/11 – bạn: “nếu gặp popup hỏi … có chữ đồng ý hãy đồng ý hết cho tôi rồi làm tiếp”) hộp chưa có luật / chưa dạy mà có đúng một nút
      // “Đồng ý” → bấm (filler: agreeAll – không bấm hộp xác thực / đăng nhập, hộp hỏi xóa / hủy / thu hồi)
      const rs = await act('answerDialog', { rules: AUTO_DIALOGS, agreeAll: true });
      const hit = rs.find((x) => x.ok);
      if (hit) {
        log.push({ icon: '•', cls: 'muted', html: esc(`Trang hỏi “${hit.title}” – tiện ích bấm “${hit.btn}” (${hit.learned ? 'theo hộp bạn đã dạy ở tab Trường' : hit.agree ? 'đồng ý hết' : 'Tự động hết'})${hit.agree && hit.text ? ` – hộp ghi: ${String(hit.text).replace(/\s+/g, ' ').trim().slice(0, 160)}` : ''}`) });
        show();
        await sleep(900);
        if ((hit.learned || hit.agree) && hit.err) throw taughtErr(hit); // hộp LỖI: đã bấm, bước này chưa xong (24/11)
        return 'answered';
      }
      return rs.some((x) => x.open) ? 'unknown' : null;
    };
    // trang hỏi thêm (vd. “Cập nhật địa chỉ tài sản: Đồng ý / Không”) → chờ BẠN trả lời (Tự động hết: hộp đã biết thì tiện ích bấm)
    const waitDialogs = async (c) => {
      const t0 = Date.now();
      let shown = false;
      for (;;) {
        stopIf();
        const d = (await act('dialogState')).find((x) => x.open);
        if (!d) {
          if (shown) stopNeed();
          return shown;
        }
        if (AUTO() && (await autoDlg()) === 'answered') continue;
        if (!shown) {
          c.wait(`trang đang hỏi “${d.titles[0]}” – bạn tự trả lời (thường là bấm “Đồng ý”), tiện ích chờ rồi làm tiếp`);
          needYou('Trang đang hỏi – bạn trả lời');
          shown = true;
        }
        if (Date.now() - Math.max(t0, USER.at) > 60000) throw new Error('trang đang hỏi mà không ai trả lời – 🤖 không đứng chờ'); // [app] trước: 20 phút
  // ---- chép nguyên văn panel.js 3331–3337 ----
        await sleep(800);
      }
    };
    let qt = (tb && tb.quyTrinh) || DEFAULT_QUY_TRINH;
    let thua = (tb && tb.thua) || [];
    const allMode = S.opts.thuaTN === 'tatca';
    let cur = null;
  // ---- chép nguyên văn panel.js 3357–3371 ----
    // đổi sang TB khớp hồ sơ đang mở (chỉ trước khi ghi gì lên trang)
    const setTb = (x) => {
      tb = x;
      qt = tb.quyTrinh || DEFAULT_QUY_TRINH;
      thua = tb.thua || [];
      // hồ sơ cũ (chặng 3, tìm ở danh sách…): không đổi con trỏ tiếp nhận – trang tải lại giữa chừng thì vẫn đúng TB tiếp nhận;
      // (25/11) TB ở trên vẫn chạy theo TB đang làm
      if (!stage3) {
        setPtr(tb.tb);
        saveUi();
        render();
      } else viewTb(tb);
      title = `🤖 TB ${tb.tb} – ${(tb.nguoiNop && tb.nguoiNop.hoTen) || ''}`;
      show();
    };
  // ---- chép nguyên văn panel.js 3512–3512 ----
    const topNow = async () => (await act('modalState')).find((x) => x.open) || null;
  // ---- chép nguyên văn panel.js 3534–3555 ----
    // ngữ cảnh cho các bước Quy trình xử lý (runQuyTrinh / runScan)
    const qtCtx = {
      step: (t) => (cur = step(t)),
      stopIf,
      setTitle: (t) => {
        title = t;
        show();
      },
      setTail: (h, need) => {
        tailOk = h;
        tailNeed = need || '-';
      },
      curTb: () => tb,
      known: () => stage3 || tbKnown, // đã biết chắc hồ sơ đang mở là TB nào (đơn của tác vụ phải cùng TB)
      setTb: (x) => {
        const t = title;
        tbKnown = true;
        setTb(x);
        title = `${t.replace(/ – TB .*$/, '')} – TB ${x.tb}`;
        show();
      },
    };
  // ---- chép nguyên văn panel.js 4189–4207 ----
    // noLearn: chỉ trả lời theo rules (không bấm hộp bạn đã dạy ở tab Trường) – dùng ở chỗ phải ĐỌC hộp để biết trang báo gì
    const dlgNow = async (rules, noLearn) => {
      // noLearn: chỗ phải ĐỌC hộp trước (vd. số biên nhận đã dùng) → không “đồng ý hết” ở lần gọi này
      const rs = await act('answerDialog', { rules: AUTO() ? rules || AUTO_DIALOGS : [], ...(noLearn ? { learned: [] } : { agreeAll: AUTO() }) });
      const hit = rs.find((x) => x.ok);
      if (hit) {
        log.push({ icon: '•', cls: 'muted', html: esc(`Trang hỏi “${hit.title}” – tiện ích bấm “${hit.btn}” (${hit.learned ? 'theo hộp bạn đã dạy ở tab Trường' : hit.agree ? 'đồng ý hết' : 'Tự động hết'})${hit.agree && hit.text ? ` – hộp ghi: ${String(hit.text).replace(/\s+/g, ' ').trim().slice(0, 160)}` : ''}`) });
        show();
        await sleep(900);
        if ((hit.learned || hit.agree) && hit.err) throw taughtErr(hit); // hộp LỖI: đã bấm, bước này chưa xong (24/11)
        return { answered: true, learned: !!hit.learned, title: hit.title, text: hit.text || hit.title || '' };
      }
      const o = rs.find((x) => x.open);
      return o ? { answered: false, title: o.title || '', text: o.text || o.title || '' } : null;
    };
    const alive = () => {
      stopIf();
      return true;
    };
  // ---- chép nguyên văn panel.js 4362–4387 ----
    // tích “Đã xử lý” của một tác vụ (đọc lại sau khi tích; trang hỏi xác nhận đã biết → Đồng ý; hộp lạ / lỗi → dừng)
    const tickQt = async (r0) => {
      // đọc lại dòng ngay trước khi tích (bảng có thể vừa vẽ lại)
      const m0 = qtModal();
      const r = m0 ? qtRows(m0).find((y) => y.key === r0.key) : null;
      if (!r || !r.chk) throw new Error(`không thấy lại dòng “${r0.name}” trong cửa sổ Quy trình xử lý`);
      if (r.chk.checked) return 'đã tích sẵn';
      if (r.chk.disabled) throw new Error(`ô “Đã xử lý” của “${r.name}” đang bị khóa`);
      const t0 = Date.now();
      stopIf();
      r.chk.click(); // ô tích: bấm thường
      for (let i = 0; i < 25; i++) {
        await sleep(300);
        stopIf();
        const d = await dlgNow(FWD_DIALOGS);
        if (d && !d.answered) {
          needYou('Trang báo – bạn xem', 'bad');
          throw ask(`tích “Đã xử lý” – ${r.name}: trang báo “${d.text.slice(0, 200)}” – tiện ích dừng`, '');
        }
        const bad = toastsSince(t0).find(toastBad);
        if (bad) throw ask(`tích “Đã xử lý” – ${r.name}: trang báo “${bad.raw.slice(0, 150)}” – tiện ích dừng`, '');
        const now = qtRows(qtModal()).find((y) => y.key === r.key);
        if (now && now.chk && now.chk.checked) return 'đã tích';
      }
      throw new Error(`chưa tích được “Đã xử lý” – ${r.name}`);
    };
  // ---- chép nguyên văn panel.js 4758–4780 ----
    // sau khi bấm Thực thi: cửa sổ chọn người đóng, không có báo lỗi → xong. sure: có câu báo thành công (toast) – không có thì
    // kiểm lại ở bước sau (mở lại Quy trình xem đã sang bước mới chưa)
    const waitThucThi = async (m, t0) => {
      let closedAt = 0;
      for (;;) {
        stopIf();
        const ts = toastsSince(t0);
        const bad = ts.find(toastBad);
        if (bad) return { ok: false, kind: 'err', why: `trang báo “${bad.raw.slice(0, 150)}”` };
        const d = await dlgNow(FWD_DIALOGS);
        if (d && !d.answered) return { ok: false, kind: 'dlg', why: `trang hỏi / báo “${d.text.slice(0, 150)}”` };
        const good = ts.find(toastOk);
        if (!(m.isConnected && shownEl(m))) {
          if (!closedAt) closedAt = Date.now();
          if (good) return { ok: true, sure: true, say: good.raw };
          // cửa sổ đóng mà chưa có câu báo, lúc đó bạn có bấm / gõ trên trang → không biết ai đóng → không coi là đã chuyển
          if (USER.at > t0) return { ok: false, kind: 'user', why: 'cửa sổ chọn người đóng lúc bạn đang bấm / gõ trên trang (chưa thấy câu báo thành công)' };
          if (Date.now() - closedAt > 2000) return { ok: true, sure: false, say: '' };
        }
        if (Date.now() - t0 > 60000 * slowK()) return { ok: false, kind: 'slow', why: '60 giây cửa sổ chọn người chưa đóng' };
        await sleep(300);
      }
    };
  // ---- chép nguyên văn panel.js 5824–5838 ----
    // đi trang bằng đường link rồi CHỜ trang chuyển (≤ 15 giây: trang bắt đầu tải lại / đổi địa chỉ / đã thấy màn hình cần tới).
    // Không chuyển → thử địa chỉ đã nhớ (alt) → vẫn không → dừng, kêu, kèm dòng “Để báo lỗi” (bạn tự bấm mục đó, 🤖 làm tiếp)
    const goAndWait = async (el, what, done, alt) => {
      const tries = [el, alt && alt !== el ? alt : null].filter(Boolean);
      let how = '';
      for (const x of tries) {
        const href0 = location.href;
        const t0 = Date.now();
        how = goLink(x);
        if (await waitUntil(() => (S.leaving || 0) >= t0 || location.href !== href0 || (!!done && done()), 15000, alive)) return how;
      }
      log.push({ icon: '•', cls: 'muted', html: esc(`Để báo lỗi (gửi người hỗ trợ): ${navDiag(el, how)}`) });
      needYou(`Bấm “${what}” mà trang không chuyển`, 'bad');
      throw new Error(`đã bấm “${what}” mà trang không chuyển (15 giây) – bạn tự bấm “${what}”, 🤖 làm tiếp; chụp dòng “Để báo lỗi” gửi người hỗ trợ`);
    };
  // ---- chép nguyên văn panel.js 5840–5926 ----
    // 🤖 chạy liên tục (bạn yêu cầu 24/11): TB vừa tạm hoãn vì vướng → đóng LẦN LƯỢT các cửa sổ của chuỗi còn mở (Hủy bỏ / Đóng / × – không lưu;
    // cửa sổ lạ, hộp hỏi / thông báo chưa dạy → dừng chờ bạn), rồi về Danh sách hồ sơ thụ lý (đang ở màn hình Tiếp nhận mà còn TB chưa tiếp nhận:
    // về Tiếp nhận hồ sơ trống) – 🤖 làm TB khác
    const cvGoBack = async () => {
      const lv = S.cvLeave || {};
      title = `🤖 Chạy liên tục – rời TB ${lv.tb || ''} (${lv.done ? 'không còn việc ở đây' : 'đã tạm hoãn'}), làm TB khác`;
      cur = step('Đóng cửa sổ của TB vừa tạm hoãn (không lưu)');
      // (soát 24/11) hồ sơ đang mở phải là của TB vừa tạm hoãn (đọc được số) – không thì không đóng gì
      try {
        const own = await openDossierTbs();
        if (own.length === 1 && String(own[0].tb) !== String(lv.tb)) {
          S.cvLeave = null;
          cur.skip(`hồ sơ đang mở là của TB ${own[0].tb}, không phải TB ${lv.tb} – không đóng gì`);
          tailNeed = '-';
          return;
        }
      } catch (e) {}
      // (24/11) trang còn “Đang xử lý…” (vd. sau Thực hiện Trả hồ sơ) → chưa đóng gì, 20 giây sau 🤖 xét lại
      if (pageWorking() && (lv.pw || 0) < 3) {
        S.cvLeave = { ...lv, at: Date.now(), now: 0, pw: (lv.pw || 0) + 1 };
        cur.skip('trang đang “Đang xử lý…” – 20 giây sau 🤖 đóng tiếp');
        tailNeed = '-';
        return;
      }
      const shut = [];
      for (let i = 0; i < 10; i++) {
        stopIf();
        if (pageDialog() || realDlgOpen(await act('dialogState'))) {
          // hộp đã biết / bạn đã dạy → bấm theo mẫu rồi đóng tiếp; hộp chưa dạy → chờ bạn (bạn trả lời xong 🤖 đóng tiếp)
          const a = (await act('answerDialog', { rules: AUTO_DIALOGS })).find((x) => x.ok);
          if (a) {
            await sleep(900);
            continue;
          }
          S.cvLeave = { ...lv, at: Date.now(), now: 1, box: 1 }; // box: bộ theo dõi đếm lại từ lúc hộp đóng (bạn trả lời hộp không tính là “bạn đang làm”)
          needYou('Trang đang hỏi – bạn xem', 'bad');
          throw ask('trang đang hiện hộp hỏi / thông báo chưa dạy – tiện ích chưa đóng tiếp; bạn trả lời hộp đó (hoặc dạy hộp này ở tab Trường), 🤖 đóng tiếp', '');
        }
        let tp = await topNow();
        if (!tp && shut.length) {
          // cửa sổ dưới (Quy trình…) có thể mở lại chậm sau khi đóng cửa sổ tác vụ
          await waitUntil(() => !!qtModal() || !!pageDialog(), 6000, alive);
          tp = await topNow();
        }
        if (!tp && isBL()) tp = blDomTop(); // (01/12) Bắc Lũng: cửa sổ chỉ có nút (Lưu kho…) – bộ điền không đếm
        if (!tp) break;
        const key = modalKey(tp);
        if (!(isBL() ? BL_LEAVE_WIN : CV_LEAVE_WIN).some((re) => re.test(key))) {
          S.cvLeave = null;
          throw ask(`đang mở ${tp.name} – tiện ích không tự đóng cửa sổ này; bạn đóng rồi 🤖 làm tiếp`, '');
        }
        if (Date.now() - USER.at < 2000) {
          // bạn vừa bấm / gõ trên trang → không đóng (bạn đang làm)
          S.cvLeave = null;
          cur.skip('bạn đang thao tác trên trang – tiện ích không đóng cửa sổ');
          tailNeed = '-';
          return;
        }
        const r = (await act('closeTop', { win: '^' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any: !!tp.dom })).find((y) => y.ok);
        if (!r) {
          S.cvLeave = null;
          throw ask(`không đóng được ${tp.name} – bạn đóng giúp rồi 🤖 làm tiếp`, '');
        }
        shut.push(tp.name);
        await sleep(1200);
      }
      cur.ok(shut.length ? `đã đóng ${shut.join(', ')}` : 'không còn cửa sổ mở');
      tailNeed = '-';
      S.cvLeave = null;
      if (onListPage()) return; // ở danh sách → 🤖 tìm tiếp TB khác
      const recv = !!btnLuuHoSo() && !btnXuLyHoSo() && S.opts.tuSangTB !== false && !!nextTodo(true);
      // màn hình Tiếp nhận: thanh trái có thể không có đường link thật → về danh sách (từ đó 🤖 sang Tiếp nhận); không có gì thì tải lại trang
      const nav = recv ? navTiepNhan() || navXuLyCongViec() || listUrlLink() : navXuLyCongViec() || listUrlLink();
      if (!nav) {
        if (btnLuuHoSo() && !btnXuLyHoSo()) {
          cur = step('Tải lại màn hình Tiếp nhận hồ sơ (trống) – TB sau');
          cur.ok();
          setTimeout(() => location.reload(), 1200);
          return;
        }
        throw new Error('không thấy mục “Xử lý công việc” ở thanh bên trái – bạn mở Danh sách hồ sơ thụ lý, 🤖 làm tiếp');
      }
      cur = step('Về Danh sách hồ sơ thụ lý / Tiếp nhận – TB khác');
      await goAndWait(nav, 'Xử lý công việc', () => onListPage() && !qtModal(), listUrlLink());
      cur.ok();
      tailNeed = '-';
    };
// @them 1.22.22 runTra, runIso, dossierTb
    // hồ sơ đang mở là của TB nào: Số biên nhận (ô / nhãn “Số biên nhận”) ↔ số biên nhận trong dữ liệu – phải đúng MỘT TB
    // (không chuyển nhầm hồ sơ). sure: vừa Lưu hồ sơ của chính TB này trong lần chạy này (trang chưa hiện số thì vẫn là TB đó)
    const dossierTb = async (sure) => {
      const so = await dossierSo();
      noteQtSo(so, true);
      const m = tbOfSo(so);
      let x = m.list.length === 1 ? m.list[0] : null;
      if (!x && !so && sure && tb) x = tb;
      if (!x && !so) {
        log.push({ icon: '•', cls: 'muted', html: esc(`Để báo lỗi (gửi người hỗ trợ): ${listDiag()}`) });
        show();
      }
      if (!x)
        throw ask(
          so
            ? `Số biên nhận của hồ sơ đang mở là ${so} – ${m.list.length ? 'khớp nhiều TB (' + m.list.map((y) => y.tb).join(', ') + ')' : 'không khớp TB nào trong dữ liệu'} – tiện ích không xử lý hồ sơ này`
            : 'không đọc được Số biên nhận của hồ sơ đang mở – tiện ích không xử lý (tránh chuyển nhầm hồ sơ)',
          ''
        );
      // màn hình hồ sơ có ô “Người nộp hồ sơ” → phải đúng người nộp của TB đó
      let nn = null;
      try {
        nn = await readField('Người nộp hồ sơ');
      } catch (e) {}
      const want = x.nguoiNop && x.nguoiNop.hoTen;
      if (nn && want && normVal(nn) !== normVal(want) && toneFold(nn) !== toneFold(want))
        throw ask(`hồ sơ đang mở có người nộp “${nn}”, khác TB ${x.tb} (“${want}”) – tiện ích không xử lý`, '');
      tbKnown = true; // (soát 24/11) chỉ khi đã kiểm xong người nộp – lỗi trước đó không tạm hoãn nhầm TB đang chọn
      return { x, so: so || x.soBienNhan || '' };
    };
    // đã bấm nút chuyển / trả (k) trong 30 phút mà chưa xác nhận
    const pending = (s, k) => !!(s && s.fwd && s.fwd.k === k && Date.now() - s.fwd.at < 30 * 60 * 1000);
    const redoBtn = (k) => actBtn('clearFwd', tb.tb, `Chưa chuyển – làm lại TB ${tb.tb}`, k ? ` data-k="${k}"` : '');
    // Trả hồ sơ: “Chưa trả – làm lại” (bỏ dấu đang Trả hồ sơ), “Đã trả – ✓ Xong” (bạn xem trên VBDLIS đã trả)
    const redoTra = () => actBtn('clearFwd', tb.tb, `Chưa trả – làm lại TB ${tb.tb}`, ' data-k="tra"');
    const traBtns = () => actBtn('markTra', tb.tb, `Đã trả – ✓ Xong TB ${tb.tb}`) + ' ' + redoTra();
    // Kết ISO (bạn bật “Tự Kết ISO”, 23/11): Quy trình chỉ còn thiếu “Kết ISO” → Xử lý tác vụ → cửa sổ “Kết ISO” → Thực hiện → Đồng ý (1 lần)
    // → trang tích “Đã xử lý” (chưa tích thì tiện ích tích) → đọc lại Quy trình: trả về Quy trình mới; null = dừng chờ bạn (Chạy thử / chưa tích được).
    // Hộp hỏi lạ / trang báo lỗi / bạn đang thao tác → dừng, kêu ting. Đã bấm Thực hiện mà chưa xác nhận (trang tải lại…) → không bấm lại.
    const runIso = async (q) => {
      cur = step('Hồ sơ của Quy trình (Kết ISO)');
      const { x, so } = await dossierTb(false);
      stage3 = true;
      if (x !== tb) setTb(x);
      title = `TB ${tb.tb} – Kết ISO`;
      const s = S.stage[String(tb.tb)] || {};
      if (s.hoan) throw ask(`TB ${tb.tb} đang tạm hoãn – tiện ích không Kết ISO`, actBtn('unHoan', tb.tb, `Bỏ tạm hoãn, chạy TB ${tb.tb}`));
      cur.ok(`${so} – TB ${tb.tb}`);
      const iso = q.rows.find((r) => qtKindOf(r) === 'iso');
      if (!iso || !iso.chk) throw new Error('không thấy tác vụ “Kết ISO” trong Quy trình');
      if (iso.chk.checked) return q;
      if (pending(s, 'iso'))
        throw ask(`đã bấm “Thực hiện” Kết ISO lúc ${fmtTime(s.fwd.at)} mà “Kết ISO” chưa tích “Đã xử lý” – kiểm tra trên VBDLIS; chưa Kết ISO thì bấm nút dưới`, redoBtn());
      if (S.opts.thuThucThi) {
        if (iso.link) ringFor(iso.link, 60000);
        step('Kết ISO').ok('Chạy thử: đã tô vàng – bạn tự bấm Xử lý tác vụ → Thực hiện → Đồng ý');
        if (AUTO()) setHold(tb.tb, { kind: 'tt', k: 'iso', btn: '^(thuc hien|dong y)$' }); // 🤖 chờ bạn (không tự làm tiếp / tạm hoãn)
        tailNeed = '-';
        return null;
      }
      cur = step('Mở “Kết ISO” (Xử lý tác vụ)');
      if (!iso.link) throw new Error('không thấy “Xử lý tác vụ” của Kết ISO');
      S.isoClickAt = Date.now(); // cửa sổ Kết ISO sắp mở là của chuỗi (bộ theo dõi không chạy mẫu trên lần mở này)
      clickPage(iso.link);
      let im = null;
      for (let i = 0; i < 50 && !im; i++) {
        stopIf();
        await sleep(400);
        im = isoModal();
      }
      if (im) S.isoClickAt = 0;
      if (!im) {
        log.push({ icon: '•', cls: 'muted', html: esc(`Để báo lỗi (gửi người hỗ trợ): cửa sổ: ${modalDiag()}; khối có nút Thực hiện: ${traDiag()}`) });
        needYou('Chưa thấy cửa sổ Kết ISO – bạn xem', 'bad');
        throw new Error('bấm “Xử lý tác vụ” rồi mà chưa nhận ra cửa sổ “Kết ISO” – bạn tự Kết ISO (Thực hiện → Đồng ý), 🤖 làm tiếp; chụp dòng “Để báo lỗi” gửi người hỗ trợ');
      }
      cur.ok();
      // 🤖 (bạn chọn 23/11): ô / nút bạn tích thêm trong mẫu cửa sổ Kết ISO (tab Trường) – làm trước “Thực hiện”
      {
        const ex = await tplChainExtras({ base: '', decide: ['thuc hien'], fields: true, step });
        if (ex) throw ask(`${ex} – tiện ích không bấm “Thực hiện” Kết ISO; bạn xem rồi tắt rồi bật lại 🤖`, '');
      }
      await blXacNhan({ stopIf }, tb, 'Thực hiện – Kết ISO'); // [app]
      cur = step('Bấm “Thực hiện”, “Đồng ý” (Kết ISO)');
      const go = [...im.querySelectorAll('button, a, input[type="button"], input[type="submit"]')].find((b) => shownEl(b) && btnText(b) === 'thuc hien');
      if (!go) throw new Error('không thấy nút “Thực hiện” của cửa sổ Kết ISO');
      await setFwd(tb.tb, 'iso'); // ghi dấu trước khi bấm
      stopIf();
      // kiểm tra ngay trước khi bấm: đúng cửa sổ “Kết ISO”, không có hộp hỏi, bạn không vừa thao tác
      if (isoModal() !== im || pageDialog() || Date.now() - USER.at < 2000) {
        await setMark(tb.tb, 'fwd', null);
        throw ask('cửa sổ Kết ISO vừa đổi / bạn đang thao tác – tắt rồi bật lại 🤖', '');
      }
      const t0 = Date.now();
      clickPage(go);
      let good = null;
      let closedAt = 0;
      let confirmed = 0;
      let lk3 = 0; // đã bấm Đồng ý hộp cảnh báo “liên kết 3 khối” (24/11)
      let taught = null; // hộp bạn dạy đã được bấm sau Thực hiện (không phải câu báo thành công)
      for (;;) {
        stopIf();
        const ts = toastsSince(t0);
        const bad = ts.find(toastBad);
        if (bad) {
          needYou('Kết ISO chưa xong – bạn xem', 'bad');
          throw ask(`bấm “Thực hiện” Kết ISO, trang báo “${bad.raw.slice(0, 150)}”`, redoBtn());
        }
        const dd = await dlgNow(ISO_DONE_DIALOGS, true);
        if (dd && dd.answered) good = good || { raw: dd.title || 'Kết ISO thành công' };
        else if (dd) {
          // cảnh báo “hồ sơ chưa đáp ứng liên kết 3 khối liên kết không gian … tiếp tục thực hiện kết ISO?” → Đồng ý, làm tiếp (1 lần) – trước hộp
          // xác nhận (hộp này cũng có chữ “bạn có thật sự muốn … thực hiện kết ISO”)
          if (!lk3) {
            const a = await dlgNow(LK3_DIALOGS, true);
            if (a && a.answered) {
              lk3 = 1;
              continue;
            }
          }
          const canAsk = !confirmed && Date.now() - t0 < 15000 * slowK();
          const d = await dlgNow(canAsk ? ISO_DIALOGS : [], !canAsk);
          if (d && d.answered) confirmed++;
          else if (d) {
            // hộp bạn đã dạy ở tab Trường → bấm theo mẫu (hộp LỖI đã dạy: bước này chưa xong – TB tạm hoãn)
            const tl = canAsk ? null : await dlgNow([]);
            if (tl && tl.answered) {
              // (soát 24/11) hộp bạn dạy không phải câu báo thành công – trừ khi chữ hộp ghi rõ “thành công”; không thì bước này chưa chắc xong
              const tt = norm(`${tl.title || ''} ${tl.text || ''}`);
              if (/thanh cong/.test(tt) && !/(khong|chua) thanh cong/.test(tt)) good = good || { raw: tl.title || tl.text || 'thành công' };
              else taught = taught || tl;
              continue;
            }
            needYou('Trang hỏi – bạn xem', 'bad');
            throw ask(`trang hỏi / báo “${(d.text || d.title || '').slice(0, 150)}” – tiện ích dừng`, redoBtn());
          }
        }
        good = good || ts.find(toastOk) || null;
        if (!(im.isConnected && shownEl(im))) {
          if (!closedAt) closedAt = Date.now();
          if (good) break;
          if (USER.at > t0) {
            needYou('Kết ISO – bạn kiểm tra', 'bad');
            throw ask('cửa sổ Kết ISO đóng lúc bạn đang bấm / gõ trên trang (chưa thấy câu báo thành công) – bạn kiểm tra trên VBDLIS', redoBtn());
          }
          if (Date.now() - closedAt > 2000) break;
        }
        if (Date.now() - t0 > 60000 * slowK()) throw new Error('60 giây cửa sổ Kết ISO chưa đóng – xem lại trang');
        await sleep(300);
      }
      if (!good && taught) throw new Error(`trang báo “${String(taught.title || taught.text || '').slice(0, 60)}” sau khi bấm Thực hiện Kết ISO – đã bấm theo hộp bạn dạy, chưa thấy báo thành công`);
      cur.ok(good ? `trang báo “${good.raw.slice(0, 80)}”` : `cửa sổ Kết ISO đã đóng sau khi bấm ${confirmed ? 'Đồng ý' : 'Thực hiện'}, không có câu báo lỗi`);
      // trang mở lại Quy trình và tự tích “Đã xử lý” của Kết ISO; chưa tích thì tiện ích tích
      cur = step('Tích “Đã xử lý” – Kết ISO');
      const tk = await tickTask(iso.code || 'KetISO', alive);
      if (!/da tich|duoc tich/.test(norm(tk))) {
        cur.skip(tk);
        needYou('Kết ISO – bạn xem', 'bad');
        tailOk = '<div class="hint">Kết ISO đã bấm xong. Bạn tích “Đã xử lý” của Kết ISO (Quy trình xử lý) rồi tắt rồi bật lại 🤖 – tiện ích không Kết ISO lại.</div>';
        tailNeed = '-';
        return null;
      }
      cur.ok(tk);
      await setMark(tb.tb, 'fwd', null);
      const q2 = await qtSettled(alive);
      if (!q2 || q2.v !== q.v) throw ask('Kết ISO xong mà Quy trình xử lý chưa hiện lại đúng – bạn xem trên VBDLIS, rồi tắt rồi bật lại 🤖', '');
      return q2;
    };
    // Quy trình “Kết ISO” + “Trả hồ sơ” (ảnh 9): Xử lý tác vụ (Trả hồ sơ) → cửa sổ “Trả hồ sơ” (ảnh 10) → Thực hiện → Đồng ý (bạn yêu cầu)
    const runTra = async (q) => {
      cur = step('Hồ sơ của Quy trình (Trả hồ sơ)');
      const { x, so } = await dossierTb(false);
      stage3 = true;
      if (x !== tb) setTb(x);
      title = `TB ${tb.tb} – Trả hồ sơ`;
      const s = S.stage[String(tb.tb)] || {};
      if (s.hoan) throw ask(`TB ${tb.tb} đang tạm hoãn – tiện ích không trả hồ sơ`, actBtn('unHoan', tb.tb, `Bỏ tạm hoãn, chạy TB ${tb.tb}`));
      if (!s.trk) markStage(tb.tb, 'trk', 'suy'); // Quy trình “Trả hồ sơ” hiện ra = đã sang bước Trả kết quả
      cur.ok(`${so} – TB ${tb.tb}`);
      let iso = q.rows.find((r) => qtKindOf(r) === 'iso') || { chk: { checked: true } }; // (1.22.18) Bắc Lũng: Quy trình bước 5 có thể chỉ có “Trả hồ sơ”
      let tra = q.rows.find((r) => qtKindOf(r) === 'tra');
      if (!iso.chk.checked && (isoAuto() || (isBL() && AUTO())) && !s.tra && !tra.chk.checked) {
        const q3 = await runIso(q);
        if (!q3) return;
        q = q3;
        iso = q.rows.find((r) => qtKindOf(r) === 'iso');
        tra = q.rows.find((r) => qtKindOf(r) === 'tra');
      }
      if (!iso.chk.checked) {
        // (24/11) 🤖, “Tự Kết ISO” tắt: Kết ISO là việc của bạn → đóng Quy trình, làm TB khác (10 phút sau mở lại hồ sơ này) – không tạm hoãn
        if (!isoAuto() && (await qtLeave(tb, 'Kết ISO'))) return;
        throw ask('“Kết ISO” chưa tích “Đã xử lý” – tiện ích không Trả hồ sơ' + (AUTO() && !isoAuto() ? ' (muốn 🤖 tự Kết ISO: tích ô “Tự Kết ISO” ở tab Biên nhận)' : ''), '');
      }
      if (s.tra || tra.chk.checked) {
        if (!s.tra) markStage(tb.tb, 'tra', 'qt');
        step('Trả hồ sơ').skip('đã trả hồ sơ');
        tailNeed = '-';
        return;
      }
      if (pending(s, 'tra'))
        throw ask(`đã bấm “Thực hiện” Trả hồ sơ lúc ${fmtTime(s.fwd.at)} mà chưa xác nhận – kiểm tra trên VBDLIS: đã trả thì bấm “Đã trả – ✓ Xong”, chưa trả thì bấm “Chưa trả – làm lại”`, traBtns());
      if (!AUTO() || S.opts.thuThucThi) {
        if (tra.link) {
          ringFor(tra.link, 60000);
        }
        step('Trả hồ sơ').ok('đã tô vàng – bạn tự bấm Xử lý tác vụ → Thực hiện → Đồng ý');
        if (AUTO()) setHold(tb.tb, { kind: 'tt', k: 'tra', btn: '^(thuc hien|dong y)$' });
        tailNeed = '-';
        return;
      }
      cur = step('Mở “Trả hồ sơ” (Xử lý tác vụ)');
      if (!tra.link) throw new Error('không thấy “Xử lý tác vụ” của Trả hồ sơ');
      clickPage(tra.link);
      let tm = null;
      for (let i = 0; i < 50 && !tm; i++) {
        stopIf();
        await sleep(400);
        tm = traModal();
      }
      if (!tm) {
        log.push({ icon: '•', cls: 'muted', html: esc(`Để báo lỗi (gửi người hỗ trợ): cửa sổ: ${modalDiag()}; khối có nút Thực hiện: ${traDiag()}`) });
        needYou('Chưa thấy cửa sổ Trả hồ sơ – bạn xem', 'bad');
        throw ask(
          'bấm “Xử lý tác vụ” rồi mà chưa nhận ra cửa sổ “Trả hồ sơ” – bạn tự bấm Thực hiện → Đồng ý; trang trả xong thì bấm “Đã trả – ✓ Xong” (tiện ích không chắc tự ghi được); chụp dòng “Để báo lỗi” gửi người hỗ trợ',
          actBtn('markTra', tb.tb, `Đã trả – ✓ Xong TB ${tb.tb}`)
        );
      }
      cur.ok();
      // 🤖 (bạn chọn 23/11): ô / nút bạn tích thêm trong mẫu cửa sổ Trả hồ sơ (tab Trường) – làm trước “Thực hiện”
      {
        const ex = await tplChainExtras({ base: '', decide: ['thuc hien'], fields: true, step });
        if (ex) throw ask(`${ex} – tiện ích không bấm “Thực hiện” Trả hồ sơ; bạn xem rồi tắt rồi bật lại 🤖`, '');
      }
      await blXacNhan({ stopIf }, tb, 'Thực hiện – Trả hồ sơ'); // [app]
      cur = step('Bấm “Thực hiện”, “Đồng ý” (Trả hồ sơ)');
      const go = [...tm.querySelectorAll('button, a, input[type="button"], input[type="submit"]')].find((b) => shownEl(b) && btnText(b) === 'thuc hien');
      if (!go) throw new Error('không thấy nút “Thực hiện” của cửa sổ Trả hồ sơ');
      stopIf();
      await setFwd(tb.tb, 'tra'); // ghi dấu trước khi bấm
      try {
        stopIf();
      } catch (e) {
        await setMark(tb.tb, 'fwd', null); // bạn bấm ■ Dừng lúc đang ghi dấu → chưa bấm Thực hiện, bỏ dấu
        throw e;
      }
      // kiểm tra ngay trước khi bấm (không await ở giữa): đúng cửa sổ “Trả hồ sơ”, không có hộp hỏi, bạn không vừa thao tác
      if (traModal() !== tm || pageDialog() || Date.now() - USER.at < 2000) {
        await setMark(tb.tb, 'fwd', null);
        throw ask('cửa sổ Trả hồ sơ vừa đổi / bạn đang thao tác – tắt rồi bật lại 🤖', '');
      }
      const t0 = Date.now();
      clickPage(go);
      let good = null;
      let closedAt = 0;
      let confirmed = 0; // hộp “Bạn có chắc chắn muốn trả hồ sơ này?” – chỉ trả lời 1 lần
      let traLk3 = 0; // đã bấm Đồng ý hộp cảnh báo “liên kết 3 khối” (24/11)
      let taught = null; // hộp bạn dạy đã được bấm sau Thực hiện (không phải câu báo thành công)
      let lastBusy = 0; // lúc gần nhất trang còn “Đang xử lý…”
      for (;;) {
        stopIf();
        const ts = toastsSince(t0);
        const bad = ts.find(toastBad);
        if (bad) {
          needYou('Trả hồ sơ chưa xong – bạn xem', 'bad');
          // trang báo lỗi → ghi dấu lỗi vào dấu “đang Trả hồ sơ” (không bao giờ suy ra đã trả từ dấu này)
          await setMark(tb.tb, 'fwd', { ...((S.stage[String(tb.tb)] || {}).fwd || { k: 'tra', at: t0 }), bad: 'err' });
          throw ask(`bấm “Thực hiện” Trả hồ sơ, trang báo “${bad.raw.slice(0, 150)}”`, redoTra());
        }
        // hộp báo thành công → Đóng; hộp hỏi trả hồ sơ → Đồng ý (1 lần, ngay sau khi bấm Thực hiện); hộp khác → dừng chờ bạn
        const dd = await dlgNow(TRA_DONE_DIALOGS, true);
        if (dd && dd.answered) good = good || { raw: dd.title || 'Trả hồ sơ thành công' };
        else if (dd) {
          // cảnh báo “chưa đáp ứng liên kết 3 khối … tiếp tục thực hiện …?” → Đồng ý, làm tiếp (1 lần, bạn yêu cầu 24/11)
          if (!traLk3) {
            const a = await dlgNow(LK3_DIALOGS, true);
            if (a && a.answered) {
              traLk3 = 1;
              continue;
            }
          }
          const canAsk = !confirmed && Date.now() - t0 < 15000 * slowK();
          const d = await dlgNow(canAsk ? TRA_DIALOGS : [], !canAsk);
          if (d && d.answered) confirmed++;
          else if (d) {
            // hộp bạn đã dạy ở tab Trường → bấm theo mẫu (hộp LỖI đã dạy: bước này chưa xong – TB tạm hoãn)
            const tl = canAsk ? null : await dlgNow([]);
            if (tl && tl.answered) {
              // (soát 24/11) hộp bạn dạy không phải câu báo thành công – trừ khi chữ hộp ghi rõ “thành công”; không thì bước này chưa chắc xong
              const tt = norm(`${tl.title || ''} ${tl.text || ''}`);
              if (/thanh cong/.test(tt) && !/(khong|chua) thanh cong/.test(tt)) good = good || { raw: tl.title || tl.text || 'thành công' };
              else if (TAUGHT_BAD.test(tt)) taught = taught || tl; // hộp báo lỗi / chưa được… → chưa trả
              continue;
            }
            needYou('Trang hỏi – bạn xem', 'bad');
            if (ERR_TOAST.test(norm(`${d.title || ''} ${d.text || ''}`)))
              await setMark(tb.tb, 'fwd', { ...((S.stage[String(tb.tb)] || {}).fwd || { k: 'tra', at: t0 }), bad: 'err' });
            throw ask(`trang hỏi / báo “${(d.text || d.title || '').slice(0, 150)}” – tiện ích dừng`, traBtns());
          }
        }
        good = good || toastsSince(t0).find(toastOk) || null; // đọc lại sau khi xem hộp (câu báo đến lúc đang chờ)
        // trang còn “Đang xử lý…” (trang thật 23/11: Trả hồ sơ có lúc xử lý lâu) → chờ trang xử lý xong mới kết luận
        const busy = pageWorking();
        if (busy) lastBusy = Date.now();
        if (!(tm.isConnected && shownEl(tm))) {
          if (!closedAt) closedAt = Date.now();
          if (good) break;
          // BẠN đóng cửa sổ (Đóng / Hủy / × / Esc / bấm ra nền) sau khi tiện ích bấm Thực hiện → không coi là đã trả, hỏi bạn
          // (bấm / gõ chỗ khác trên trang lúc chờ “Đang xử lý…” thì không tính)
          if ((S.traCloseAt || 0) > t0) {
            needYou('Trả hồ sơ – bạn kiểm tra', 'bad');
            throw ask(
              'cửa sổ Trả hồ sơ đóng sau khi bạn bấm đóng / hủy (chưa thấy câu báo thành công) – bạn kiểm tra trên VBDLIS: đã trả thì bấm “Đã trả – ✓ Xong”, chưa trả thì bấm “Chưa trả – làm lại”',
              traBtns()
            );
          }
          if (!busy && Date.now() - closedAt > 2000 && Date.now() - lastBusy > 2000) break;
        }
        // trang báo trả thành công (cửa sổ chưa đóng) và hết “Đang xử lý…” 2 giây → đã trả
        if (good && !busy && Date.now() - lastBusy > 2000) break;
        // chờ tối đa 60 giây; trang (vừa) còn “Đang xử lý…” thì tới 5 phút. Quá → bạn kiểm tra: nút “Đã trả – ✓ Xong” / làm lại
        const lim = (lastBusy ? 5 * 60000 : 60000) * slowK();
        if (Date.now() - t0 > lim) {
          needYou('Trả hồ sơ – bạn kiểm tra', 'bad');
          throw ask(
            `${Math.round(lim / 60000)} phút sau khi bấm “Thực hiện”${confirmed ? ', “Đồng ý”' : ''} Trả hồ sơ mà ${busy ? 'trang vẫn “Đang xử lý…”' : 'cửa sổ Trả hồ sơ chưa đóng'} – bạn kiểm tra trên VBDLIS: đã trả thì bấm “Đã trả – ✓ Xong”, chưa trả thì bấm nút làm lại`,
            traBtns()
          );
        }
        await sleep(300);
      }
      // bấm Thực hiện (và Đồng ý) xong, cửa sổ đóng mà trang không báo lỗi → coi như đã trả (bạn yêu cầu 23/11:
      // “khi bấm thực hiện thì TB ý phải là trạng thái đã xong”)
      if (!good && taught) throw new Error(`trang báo “${String(taught.title || taught.text || '').slice(0, 60)}” sau khi bấm Thực hiện Trả hồ sơ – đã bấm theo hộp bạn dạy, chưa thấy báo thành công`);
      if (!good) good = { raw: confirmed ? 'cửa sổ Trả hồ sơ đã đóng sau khi bấm Đồng ý, không có câu báo lỗi' : 'cửa sổ Trả hồ sơ đã đóng sau khi bấm Thực hiện, không có câu báo lỗi' };
      if (good) markStage(tb.tb, 'tra', 'auto'); // ghi mốc Trả hồ sơ + ✓ Xong
      cur.ok(good ? `trang báo “${good.raw.slice(0, 80)}”` : 'cửa sổ Trả hồ sơ đã đóng (chưa thấy câu báo thành công – bạn kiểm tra)');
      if (good) step(`TB ${tb.tb}`).ok('✓ Xong');
      setEvt(
        `✓ TB ${esc(tb.tb)} – ${esc(whoOf(tb))}: ${good ? 'đã <b>Trả hồ sơ</b> – <b>✓ Xong</b>' : 'đã bấm Trả hồ sơ – bạn kiểm tra trên VBDLIS'}.`,
        !good
      );
      tailOk = `<div class="hint">${good ? `✓ TB ${esc(tb.tb)} xong (đã Trả hồ sơ).` : 'Xong bước Trả hồ sơ của hồ sơ này.'}</div>`;
      tailNeed = '-';
    };
// @het
    // (01/12) Xã Bắc Lũng: ngữ cảnh C cho bộ máy riêng (blRun + 3 tệp bl-buoc*.js) – các closure của lần chạy này (nhật ký, dừng, hộp hỏi, chờ
    // Thực thi…). setTb(x[, { ptr }]) đặt TB của lần chạy (catch / finally ⏸ tạm hoãn / tạm giữ đúng TB đó); ptr: TB tiếp nhận (con trỏ tiếp nhận theo)
    let blPtr = false;
    const blCtx = {
      ...qtCtx,
      setTb: (x, o) => {
        if (o && o.ptr) blPtr = true;
        stage3 = !blPtr;
        tbKnown = true;
        setTb(x);
        title = `🤖 Xã Bắc Lũng – TB ${x.tb} – ${whoOf(x)}`;
        show();
      },
      show,
      alive,
      autoDlg,
      waitDialogs,
      dlgNow,
      topNow,
      waitThucThi,
      cvGoBack,
      goAndWait,
      tickQt,
      runTra: (q) => runTra(q), // (1.22.18) bước 5 Bắc Lũng: đúng phần Trả hồ sơ của Việt Yên
      // [app] thuaTonTai / closeDonBack (Việt Yên) không chép – bộ máy Bắc Lũng không dùng
      tail: (html, need) => {
        tailOk = html || '';
        tailNeed = need || '-';
      },
      log: (icon, cls, html) => {
        log.push({ icon, cls, html });
        show();
      },
      cur: () => cur,
    };
    try {
      // (01/12) Xã Bắc Lũng (vai trò Chuyên viên): bộ máy riêng theo tài khoản đang đăng nhập – rẽ TRƯỚC mọi nhánh Việt Yên (catch / finally như cũ)
      if (isBL() && !isLd()) {
        await blRun(fromAuto, blCtx);
        return;
      }
      throw new Error('app chỉ chạy Xã Bắc Lũng, vai trò Chuyên viên'); // [app]
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.hoanSkip) {
        // TB vừa được tạm hoãn vì trang báo lỗi không làm tiếp được (bạn yêu cầu 24/11) → không phải lỗi của lần chạy: không tạm giữ, không kêu,
        // 🤖 làm TB khác
        if (cur && (cur.l.icon === '⏳' || cur.l.icon === '⏸')) cur.wait(m);
        else log.push({ icon: '⏸', cls: 'warn', html: esc(m) });
        tailNeed = '-';
      } else {
        // 🤖 chạy liên tục (bạn yêu cầu 24/11): lần chạy do 🤖 tự bắt đầu vướng ở MỘT TB đã biết chắc – không phải popup / hộp hỏi chưa dạy đang
        // hiện, không phải lỗi chung, không phải do bạn → ⏸ tạm hoãn TB đó (lý do chung), không kêu; 20 giây sau 🤖 đóng cửa sổ của TB đó, làm TB khác
        let ns = false;
        try {
          dlgAtFail = !!pageDialog() || realDlgOpen(await act('dialogState')); // cửa sổ Lưu kho / Hồ sơ quét (chỉ có nút) không phải hộp hỏi
        } catch (e2) {
          dlgAtFail = true;
        }
        // (24/11) lỗi KÈM NÚT hỏi bạn (vd. đã bấm Thực thi / Thực hiện / Hoàn tất mà trang tải lại, chưa xác nhận được) cũng tạm hoãn TB đó, làm TB
        // khác (bạn: “không được có thời gian chờ chết”) – nút vẫn hiện ở dòng báo, dấu “đang chuyển / đã bấm” giữ nguyên (🤖 không bấm lại)
        if (fromAuto && AUTO() && !isLd() && !tplSig && tb && tbKnown && !S.stopReq) {
          const mn = norm(m);
          ns = !NS_USER.test(mn) && !NS_GLOBAL.test(mn) && !dlgAtFail;
          // [app] lỗi thường: chạy lại ngay ở đó; cùng chỗ đủ 3 lần mới ⏸. Lỗi “đã bấm mà chưa rõ kết quả” (kèm nút hỏi bạn / noRetry), captcha hết hạn chờ → ⏸ ngay như cũ, không làm lại
          if (ns && !(e && (e.actHtml || e.noRetry || e.captcha)) && !(S.stage[String(tb.tb)] || {}).hoan) {
            const n = vtKet(String(tb.tb), nsReason(cur));
            if (n < VT_KET) {
              ns = false;
              S.vtThu = n;
            }
          }
        }
        if (cur && (cur.l.icon === '⏳' || cur.l.icon === '⏸')) cur.bad(m);
        else log.push({ icon: '✗', cls: 'bad', html: esc(m) });
        if (ns) {
          // TB đã tạm hoãn từ trước (vd. lỗi pháp lý / chưa ký số đã ghi lý do riêng) → giữ lý do đó, không đếm thêm
          if (!(S.stage[String(tb.tb)] || {}).hoan) {
            markStage(tb.tb, 'hoan', 'auto', {
              lyDo: e && e.actHtml ? nsReason(cur).replace(/ – xem dòng báo.*$/, ' – cần bạn xác nhận (đã bấm mà chưa rõ kết quả): chọn TB này, bật 🤖 để hiện nút trả lời') : nsReason(cur),
              loi: loiOf(m), // (1.22.2) câu lỗi thật – xem lại ở Tiến độ sau khi dòng báo đã trôi
              ...(e && (e.actHtml || e.hoi) ? { ask: 1 } : {}), // [app] e.hoi: việc cần bạn xem – app không tự thử lại
            });
            if (!(e && e.actHtml) && !/VBDLIS không cho Kết ISO|Xóa tập tin không thành công|không xóa lần nữa|thay bản đã ký một lần/.test(String(m || ''))) S.nsRun = (S.nsRun || 0) + 1; // lỗi hỏi bạn xác nhận (kèm nút) / [app] 04.12-10 VBDLIS chặn có câu rõ: không đếm vào bộ ngắt 5 TB
          }
          if (e && e.actHtml) actHtml = e.actHtml; // nút xác nhận vẫn hiện ở dòng báo
          if (fromAuto) {
            S.autoFail.add(fromAuto);
            S.autoFailAt = { ...(S.autoFailAt || {}), [fromAuto]: Date.now() };
          }
          safeRemove('tbGoList');
          if (S.nsRun >= NS_MAX) {
            // nhiều TB liền nhau đều vướng → có thể trang VBDLIS đổi / mạng lỗi: tắt 🤖 (khỏi tạm hoãn cả loạt TB), kêu bạn
            S.cvLeave = null;
            S.opts = { ...S.opts, tuDong: false };
            safeSet({ tbOpts: S.opts });
            failMsg = `${NS_MAX} TB liên tiếp bị tạm hoãn vì vướng (TB ${tb.tb} là TB thứ ${S.nsRun}) – có thể trang VBDLIS đổi / mạng lỗi: tiện ích TẮT 🤖. Bạn xem các TB ⏸ ở bảng Tiến độ rồi bật lại 🤖`;
            log.push({ icon: '✗', cls: 'bad', html: esc(failMsg) });
            S.nsRun = 0;
          } else {
            S.cvLeave = { tb: String(tb.tb), at: Date.now() };
            log.push({
              icon: '⏸',
              cls: 'warn',
              html: esc(`🤖 chạy liên tục: đã tạm hoãn TB ${tb.tb} – 20 giây sau (bạn không thao tác) 🤖 đóng cửa sổ của TB này (không lưu), làm TB khác`),
            });
            setEvt(`⏸ TB ${esc(tb.tb)} – ${esc(whoOf(tb))}: 🤖 vướng ở một bước → đã <b>tạm hoãn</b>, làm TB khác (lý do ở bảng Tiến độ).`, true);
            tailNeed = '-';
          }
        } else {
          if (e && e.actHtml) actHtml = e.actHtml; // tiện ích dừng để hỏi bạn → hiện nút xác nhận
          if (e && e.noFail) noFail = true;
          if (e && e.noRetry) noRetry = true;
          failMsg = m;
        }
      }
    } finally {
      S.running = false;
      S.listRun = false;
      S.stk = null;
      S.ldStk = null;
      if (fromAuto && !failMsg && (S.progN || 0) > prog0 && !(tb && (S.stage[String(tb.tb)] || {}).hoan)) S.nsRun = 0;
      if (fromAuto && failMsg && !tplSig && !noFail && isAlive()) {
        S.autoFail.add(fromAuto);
        S.autoFailAt = { ...(S.autoFailAt || {}), [fromAuto]: Date.now() };
      }
      if (failMsg) safeRemove('tbGoList'); // lần chạy dừng / lỗi → trang tải lại sau đó không tự tìm tiếp TB đó
      // dừng vì lỗi / hỏi bạn → bộ theo dõi không tự chạy lại TB này (ở mọi màn hình) cho tới khi bạn bấm ▶ / bật lại 🤖.
      // Chỉ tạm giữ TB đã biết chắc (lỗi trước khi nhận ra hồ sơ thì không giữ nhầm TB đang chọn)
      // (24/11) dấu “đã dừng” kèm loại lỗi: bạn bấm ■ Dừng / lỗi chung (tài khoản, dữ liệu…) → 🤖 không tự chạy lại; lỗi khác → 🤖 tự chạy lại sau
      // HOLD_RETRY_MS khi bạn không thao tác, tối đa RESUME_MAX lần rồi ⏸ tạm hoãn TB (holdRetry)
      if (failMsg && (!isAlive() || failMsg === DEAD_MSG)) noFail = true; // tiện ích vừa tải lại – không phải lỗi của TB
      if (failMsg && tb && tbKnown && !tplSig && !noFail) {
        const fm = norm(failMsg);
        setHold(tb.tb, {
          kind: 'err',
          stop: (NS_STOP.test(fm) || noRetry) && !NS_CAPTCHA.test(fm) ? 1 : 0, // bạn bấm ■ Dừng / Chạy thử / bạn chọn người khác / chờ bạn quyết → 🤖 không tự chạy lại
          cap: NS_CAPTCHA.test(fm) ? 1 : 0, // trang cần bạn xác nhận “không phải người máy” → bạn xác nhận xong là 🤖 chạy lại
          hard: NS_HARD.test(fm) ? 1 : 0, // lỗi chung không tự hết
          user: NS_USER.test(fm) && !NS_STOP.test(fm) ? 1 : 0, // bạn vừa bấm / gõ trên trang → bạn ngưng 20 giây là 🤖 chạy lại
          dlg: dlgAtFail ? 1 : 0, // có hộp hỏi chưa dạy → hộp đóng (bạn trả lời) là 🤖 chạy lại
          nav: /ma trang khong chuyen/.test(fm) ? 1 : 0, // trang chậm, đi trang chưa được – không phải lỗi của TB
          glob: NS_GLOBAL.test(fm) && !NS_HARD.test(fm) ? 1 : 0, // lỗi chung (không cài được phần đưa file, không thấy ô tìm…) – không phải lỗi của TB
          why: nsReason(cur),
          loi: loiOf(failMsg),
        });
      }
      S.runEndAt = Date.now();
      // chặng cuối (hồ sơ lãnh đạo trả về – TB cũ): trả lại con trỏ tiếp nhận như trước (không làm lệch “TB chưa làm tiếp theo”);
      // (25/11) TB ở trên giữ TB vừa làm
      if (stage3 && recvAtStart != null && String(S.recv) !== String(recvAtStart) && S.data.some((x) => String(x.tb) === String(recvAtStart))) {
        S.recv = String(recvAtStart);
        S.curBy = String(S.cur) === S.recv ? '' : 'auto';
        saveUi();
      }
      if (!tplSig) stopNeed();
      // [app] tiện ích: vẽ nhật ký + câu gợi ý cuối lần chạy, kêu “ting” / thông báo khi dừng. App: kết quả lần chạy cho tick() (kq, thongDiep)
      if (VT.run) {
        VT.run.failMsg = failMsg;
        VT.run.thu = S.vtThu || 0; // vướng lần mấy ở chỗ này (🤖 còn tự chạy lại) – không tính vào cầu dao
        VT.run.tb = tb ? String(tb.tb) : VT.run.tb;
        VT.run.title = title;
        VT.run.tail = vtText(tailOk);
        VT.run.actHtml = vtText(actHtml);
        VT.run.endAt = Date.now();
      }
      if (failMsg && !/^Đã dừng theo yêu cầu/.test(failMsg)) vtLog('loi', `✗ ${title}: ${failMsg}${S.vtThu ? ` – lần ${S.vtThu}/${VT_KET}, 🤖 tự chạy lại ở đó` : ''}`);
      if (failMsg && S.vtThu) S.vtCho = { at: Date.now(), tn: !!btnLuuHoSo() };
      S.vtThu = 0;
      void tail;
      void tailNeed;
    }
  }

  // [app] autoScreen của panel.js (15321) – phần chung + Xã Bắc Lũng: hộp hỏi THẬT đang mở → hộp đã dạy (app: không có) / “đồng ý hết” khi bạn
  // ngưng 1,5 giây (null = chờ); không có hộp → blScreen (chữ ký màn hình Bắc Lũng)
  // ---- chép nguyên văn panel.js 15321–15343 ----
  async function autoScreen() {
    const top = (await act('modalState')).find((x) => x.open);
    const dlg = (await act('dialogState')).find((x) => realDlgIdx(x).length > 0); // cửa sổ Lưu kho / Hồ sơ quét không phải hộp (soát 24/11)
    if (dlg) {
      // hộp hỏi bạn đã dạy (lấy hộp ở tab Trường, tích nút trả lời) → 🤖 trả lời bằng mẫu đó, mỗi lần hộp hiện một lần – cả hộp báo LỖI bạn đã dạy
      // (bạn yêu cầu 24/11: “các lỗi tôi đã dạy thì hãy làm đúng quy trình”); hộp chưa dạy → chờ bạn (giữ nguyên)
      const i = realDlgIdx(dlg).find((j) => {
        const kk = (dlg.keys || [])[j];
        return S.tpl[kk] && (S.tpl[kk].btns || []).some((b) => b.on);
      });
      if (i === undefined) {
        // (27/11 – bạn: “gặp popup hỏi … có chữ đồng ý hãy đồng ý hết cho tôi rồi làm tiếp”) hộp chưa dạy có đúng một nút “Đồng ý” → bấm, làm tiếp
        // (không bấm: hộp xác thực / đăng nhập, hộp hỏi xóa / hủy / thu hồi – filler). Bạn vừa bấm / gõ trên trang (1,5 giây) → chờ
        if (Date.now() - USER.at > 1500) {
          const ag = (await act('answerDialog', { rules: [], learned: [], agreeAll: true })).find((x) => x.ok);
          if (ag) {
            log0(`🤖 trang hỏi “${ag.title}” – bấm “${ag.btn}” (đồng ý hết)`);
            setStatus(`🤖 Trang hỏi “${String(ag.title || '').slice(0, 60)}” – tiện ích bấm “${ag.btn}” (đồng ý hết), làm tiếp.${ag.text ? ` Hộp ghi: ${String(ag.text).replace(/\s+/g, ' ').trim().slice(0, 160)}` : ''}`);
            return '';
          }
        }
        return null;
      }
      return null; // [app] (tiện ích: tplSigOf – chạy mẫu hộp đã dạy ở tab Trường; app không có mẫu)
    }
    // (01/12) Xã Bắc Lũng (vai trò Chuyên viên): bộ theo dõi riêng theo tài khoản đang đăng nhập – sau khối hộp hỏi (hộp đã dạy / “đồng ý hết”
    // vẫn chạy), trước vai trò Lãnh đạo
    return blScreen(top); // [app]
  }
  // [app] autoResume (15901) – phần Xã Bắc Lũng (blResume)
  async function autoResume(sig) {
    if (!AUTO() || isLd() || S.sweepPause || S.cvLeave || S.running || S.busy) {
      S.stk = null;
      return;
    }
    if (S.userStopAt) {
      // bạn đã bấm ■ Dừng – 🤖 không tự làm tiếp tới khi bạn bấm ▶ / tắt – bật lại 🤖
      if (S.holdNote !== 'ustop') {
        S.holdNote = 'ustop';
        setStatus('🤖 Bạn đã tắt 🤖 – 🤖 không tự làm tiếp màn hình đang dừng; tắt rồi bật lại 🤖 để làm tiếp.', true);
      }
      S.stk = null;
      return;
    }
    return blResume(sig); // (01/12) Xã Bắc Lũng: tự làm tiếp theo chữ ký Bắc Lũng (không dùng mốc Việt Yên)
  }
  // - màn hình “trống” phải 2 nhịp liền mới coi là đã rời màn hình (cửa sổ đang mờ dần / bảng đang tải không làm chạy lại)
  // - màn hình đã chạy mà DỪNG (lỗi / chờ bạn) thì không tự chạy lại nữa – bạn bấm ▶ hoặc bật lại Tự động
  // - màn hình tiếp nhận mới: đợi thêm 1 nhịp cho trang tải xong
  let autoBlank = 0;
  let autoBlankAt = 0;
  // [app] autoTick (15716) – MỘT nhịp của bộ theo dõi 🤖, app gọi (tick). Thay vì chạy runAll không chờ, chờ lần chạy xong rồi trả kết quả:
  // { kq: 'nghi' | 'cho' (chữ ký phải thấy 2 nhịp) | 'cho-ban' | 'chay', sig, thongDiep }
  async function autoTick() {
    if (Date.now() - (S.listUrlAt || 0) > 10000) {
      S.listUrlAt = Date.now();
      try {
        if (onListPage()) noteListUrl();
      } catch (e) {}
    }
    if (!AUTO()) return { kq: 'nghi', thongDiep: S.opts.tuDong === false ? '🤖 đang tắt' : 'chưa batDau' }; // [app]
    if (S.running || S.busy || autoTicking) return { kq: 'nghi', thongDiep: 'đang chạy' };
    if (S.autoCool && Date.now() < S.autoCool) return { kq: 'nghi', thongDiep: 'chờ trang tải lại' };
    autoTicking = true;
    try {
      // dấu tạm giữ “chờ bạn bấm Thực thi / Thực hiện” (Chạy thử): xét ở MỌI màn hình (cả trang danh sách, nơi trang quay về sau khi bạn bấm)
      // – chỉ khi CHÍNH BẠN đã bấm đúng nút của bước đó sau lúc giữ (không lấy câu báo của TB khác) → thả, 🤖 làm tiếp
      for (const [hid, hh] of [...S.autoHold]) {
        if (hh.kind === 'tt' && USER.btnAt > hh.at && holdFree(hid, hh)) {
          dropHold(hid);
          S.autoSig = '';
          S.autoCool = Date.now() + 2000;
          return { kq: 'nghi', thongDiep: `TB ${hid}: bạn đã tự bấm – thả tạm giữ` };
        }
      }
      await holdRetry(); // TB “đã dừng” (lần chạy lỗi) → 🤖 tự chạy lại sau ít giây (bạn yêu cầu 24/11: không phải bấm ▶)
      const sig = await autoScreen();
      VT.sig = sig == null ? '(hộp hỏi)' : sig;
      if (sig === null) {
        S.stk = null; // đang có hộp hỏi chưa dạy / bạn đang tích mẫu → chờ (hộp đóng rồi mới đếm lại)
        return { kq: 'cho-ban', thongDiep: 'trang đang hiện hộp hỏi chưa có luật trả lời – bạn xem rồi trả lời' };
      }
      if (!sig) {
        if (!autoBlank++) autoBlankAt = Date.now();
        if (autoBlank >= 2 && Date.now() - autoBlankAt >= 1500) S.autoSig = ''; // trống đủ 1,5 giây mới coi là đã rời màn hình
        S.autoPend = '';
        await autoResume('');
        return { kq: 'nghi', thongDiep: S.blWhy || '' };
      }
      autoBlank = 0;
      // bạn vừa bấm / gõ trên trang (3 giây) → chờ bạn xong rồi mới tự chạy, giữ nguyên màn hình
      if (Date.now() - USER.at < 3000 && !sig.startsWith('sweep:')) return { kq: 'nghi', sig, thongDiep: 'bạn vừa thao tác trên trang' };
      // TB đang tạm giữ (lần chạy trước dừng chờ bạn) → không tự chạy; bạn đã tự làm bước đó (Chạy thử) → thả, chạy tiếp
      const htb = sigTb(sig);
      const h = htb ? S.autoHold.get(htb) : null;
      if (h) {
        if (holdFree(htb, h)) {
          dropHold(htb);
          S.autoSig = '';
          S.autoCool = Date.now() + 2000;
          return { kq: 'nghi', sig };
        } else {
          const note = `${htb}|${h.at}`;
          if (S.holdNote !== note) {
            S.holdNote = note;
            setStatus(
              h.kind === 'err' && !h.stop && !h.hard
                ? `🤖 TB ${htb}: lần chạy trước dừng – bạn không thao tác thì 🤖 tự chạy lại sau ít giây (hoặc tắt rồi bật lại 🤖).`
                : `🤖 Tự động hết đang chờ bạn ở TB ${htb} (lần chạy trước dừng) – xem bảng điền; làm xong tắt rồi bật lại 🤖.`,
              true
            );
          }
          await autoResume(sig);
          return { kq: 'nghi', sig, tb: htb, thongDiep: `TB ${htb} đang tạm giữ (lần chạy trước dừng${h.loi ? ': ' + h.loi : ''})` };
        }
      }
      if (sig === S.autoSig || S.autoFail.has(sig) || S.running || S.busy) {
        if (!S.running && !S.busy) await autoResume(sig); // màn hình đã chạy mà vẫn đứng đó → 🤖 tự làm tiếp
        return { kq: 'nghi', sig, thongDiep: S.autoFail.has(sig) ? 'màn hình này vừa chạy lỗi – chờ 🤖 tự chạy lại' : 'màn hình này đã chạy' };
      }
      // màn hình tiếp nhận mới / đi trang: phải thấy 2 nhịp liền mới chạy
      if (/^bl(tn|nav\d):/.test(sig) && (S.autoPend !== sig || Date.now() - (S.autoPendAt || 0) < 900)) {
        if (S.autoPend !== sig) S.autoPendAt = Date.now();
        S.autoPend = sig; // thấy lại sau ≥ 0,9 giây (trang tải xong) mới chạy
        return { kq: 'cho', sig };
      }
      S.autoPend = '';
      S.autoSig = sig;
      if (pageWorking() && !pageDialog()) {
        // (26/11) trang đang “Đang xử lý…” → chưa chạy, nhịp sau xét lại (chạy ngay khi trang xử lý xong)
        S.autoSig = '';
        return { kq: 'nghi', sig, thongDiep: 'trang đang “Đang xử lý…”' };
      }
      setStatus('🤖 Tự động hết: bắt đầu chạy…');
      S.stk = null;
      autoTicking = false; // [app] (tiện ích: runAll chạy riêng, không chờ) – lần chạy không chặn nhịp sau
      await runAll(sig);
      return { kq: 'chay', sig };
    } finally {
      autoTicking = false;
    }
  }

  // =====================================================================================================================================
  // [app] API cho app: window.__vtBL – batDau / tick / trangThai / batTuDong (xem phần đầu tệp)
  // =====================================================================================================================================
  // khởi động như panel.js (18442–18628), chỉ phần bộ máy Bắc Lũng cần: tạm giữ của tab (sessionStorage – còn sau F5), TB đang làm, ■ Dừng
  function vtBoot() {
    S.unitLoaded = true;
    S.tabId = null; // [app] một tab của luồng: AUTO() không hỏi số tab (S.tabId === null → đúng tab)
    try {
      const su = sessionStorage.getItem(UNIT_SS);
      if (su && su !== UNIT) [HOLD_KEY, 'vbdlis-dien-nhanh-chain'].forEach((k) => sessionStorage.removeItem(k));
      sessionStorage.setItem(UNIT_SS, UNIT);
    } catch (e) {}
    // tạm giữ của tab này (trang vừa tải lại). Đang chờ bạn bấm Thực thi / Thực hiện (Chạy thử): không biết bạn đã bấm chưa →
    // ghi “đang chuyển (chưa rõ)” để bước sau kiểm lại trên Quy trình, KHÔNG tự bấm lại; dừng trước Lưu thông tin đăng ký → giữ như dừng lỗi
    try {
      const hs = JSON.parse(sessionStorage.getItem(HOLD_KEY) || '[]');
      if (Array.isArray(hs))
        hs.forEach((e) => {
          if (!Array.isArray(e) || !e[1]) return;
          const id = String(e[0]);
          const h = e[1];
          if (h.kind === 'tt') {
            const st = S.stage[id] || {};
            if (h.k && !st[h.k] && !st.fwd) setMark(id, 'fwd', { k: h.k, at: Date.now(), tt: true }); // trang tải lại ngay sau khi bạn bấm → mốc là lúc này
            return;
          }
          S.autoHold.set(id, h.kind === 'don' ? { ...h, kind: 'err', stop: 1 } : h);
        });
      saveHold();
    } catch (e) {}
    try {
      S.userStopAt = +sessionStorage.getItem('vbdlis-dien-nhanh-ustop') || 0;
      const c = JSON.parse(sessionStorage.getItem('vbdlis-dien-nhanh-chain') || 'null');
      S.chainTb = c && c.tb ? c : null;
    } catch (e) {}
    S.sweepPause = false;
    S.initDone = true;
  }
  // như bấm bật 🤖 ở tiện ích (panel.js 8961–8996, phần Bắc Lũng): bỏ tạm giữ, lỗi chữ ký, đếm tự làm tiếp, dấu ■ Dừng
  function batTuDong() {
    S.opts = { ...S.opts, tuDong: true, autoAckBL: true };
    VT_MEM.tbOpts = vtClone(S.opts);
    S.autoSig = '';
    S.autoFail.clear();
    S.resumeN = {};
    S.stk = null;
    userStopSet(false);
    dropHold();
    S.cvLeave = null;
    S.blSeen = {}; // (01/12) Bắc Lũng: tìm lại ngay các hồ sơ đã tìm mà chưa thấy
    S.nsRun = 0;
    S.autoOnAt = Date.now();
    log0('🤖 Tự động hết: BẬT – bộ máy Bắc Lũng chạy màn hình đang mở.');
    return { ok: true };
  }
  // ■ Dừng (__vtDk.dung) như nút ■ Dừng của tiện ích; hết dừng = bật lại 🤖
  function vtDk() {
    const dk = window.__vtDk || {};
    if (dk.dung && !VT.dungTruoc) {
      if (S.running) S.stopReq = true;
      userStopSet(true);
      log0('■ App dừng – bộ máy dừng ở chỗ kiểm tra kế tiếp, không tự làm tiếp');
    } else if (!dk.dung && (VT.dungTruoc || (!VT.nap && S.userStopAt))) batTuDong();
    VT.dungTruoc = !!dk.dung;
  }
  // dữ liệu + dấu của app → S.data / S.stage. Lần đầu ở trang: lấy hết. Các lần sau: TB app gửi y như bản trong trang, hoặc y như bản bộ máy
  // đã gửi app (app chưa kịp lưu bản mới hơn) → giữ bản trong trang; khác → app đổi (bạn sửa / bỏ ⏸ ở app) → lấy bản của app
  function vtNhanDuLieu(data, dau, lan1) {
    const inData = (Array.isArray(data) ? data : []).filter((x) => x && x.tb != null && String(x.tb) !== '').map((x) => fixGiayTo(vtClone(x)));
    dau = dau && typeof dau === 'object' ? dau : {};
    if (lan1) {
      S.data = inData.sort(byTb);
      S.stage = {};
      for (const [id, v] of Object.entries(dau)) if (v && typeof v === 'object' && Object.keys(v).length) S.stage[String(id)] = vtClone(v);
      for (const id of Object.keys(S.stage)) VT.dauApp[id] = vtJson(S.stage[id]);
      for (const x of S.data) VT.dataApp[String(x.tb)] = vtJson(x);
    } else {
      const cur = new Map(S.data.map((x) => [String(x.tb), x]));
      const next = [];
      for (const x of inData) {
        const id = String(x.tb);
        const c = cur.get(id);
        const jx = vtJson(x);
        // giữ bản trong trang: giống hệt / là bản bộ máy đã gửi app / là bản app đã gửi lần trước (app chưa kịp lưu thay đổi mới)
        next.push(c && (vtJson(c) === jx || (vtSent.data[id] || []).includes(jx) || VT.dataApp[id] === jx) ? c : x);
        VT.dataApp[id] = jx;
      }
      for (const [id, c] of cur) if (S.running && String(S.runTb) === id && !next.some((x) => String(x.tb) === id)) next.push(c); // đang chạy TB này
      S.data = next.sort(byTb);
      const ids = new Set(S.data.map((x) => String(x.tb)));
      for (const [id0, v] of Object.entries(dau)) {
        const id = String(id0);
        const jv = vtJson(v && typeof v === 'object' && Object.keys(v).length ? v : null);
        const jc = vtJson(S.stage[id] || null);
        if (jv === jc || (vtSent.dau[id] || []).includes(jv) || VT.dauApp[id] === jv) {
          VT.dauApp[id] = jv;
          continue;
        }
        if (jv === 'null') delete S.stage[id];
        else S.stage[id] = vtClone(v);
        VT.dauApp[id] = jv;
        if (S.autoHold.has(id) && !(S.stage[id] || {}).hoan) dropHold(id); // app bỏ ⏸ / về ○ → thôi tạm giữ
      }
      // TB app không còn gửi dấu (app xóa hết dấu) mà dấu trong trang vẫn là bản app gửi lần trước → xóa
      for (const id of Object.keys(VT.dauApp))
        if (ids.has(id) && !(id in dau) && vtJson(S.stage[id] || null) === VT.dauApp[id]) {
          delete S.stage[id];
          delete VT.dauApp[id];
        }
    }
    VT_MEM[VT_K_STAGE] = vtClone(S.stage);
    VT_MEM[VT_K_DATA] = vtClone(S.data);
    // (01/12) Bắc Lũng: TB ghi “Bước 4 – đã có trên VBDLIS” → ◐ ngay (đã chuyển lãnh đạo): 🤖 KHÔNG tiếp nhận lại, nhận hồ sơ ở bước 4 (panel.js 7997–8006).
    // [app] dấu ld (do app ghi) mà thiếu tn / cv → bổ sung như markStage(ld,'csv') – thiếu thì blRecvOk coi TB là chưa tiếp nhận (tiếp nhận trùng)
    for (const x of S.data) {
      const id = String(x.tb);
      const s = S.stage[id] || {};
      if (x.buoc4 && !s.tn && !s.ld && !s.sbn && !s.tnClick) markStage(x.tb, 'ld', 'csv');
      // (1.22.16) “Bước 2 – đã tiếp nhận (nhập đơn)” → mốc đã chuyển chuyên viên do file: không tiếp nhận lại, tìm hồ sơ theo Số biên nhận, làm từ nhập đơn
      else if (x.buoc2 && !s.cv && !s.ld && !s.trk && !s.tra && !s.xong && !s.hoan) markStage(x.tb, 'cv', 'csv');
      else if (s.ld && (!s.tn || !s.cv)) {
        const s2 = { ...s };
        if (!s2.tn) {
          s2.tn = s.ld;
          s2.tnBy = s.ldBy || 'csv';
        }
        if (!s2.cv) {
          s2.cv = s.ld;
          s2.cvBy = 'suy';
        }
        S.stage[id] = s2;
        saveStage(id);
      }
    }
  }
  // mô tả file của app → hàng chờ file của tiện ích (S.scanQ, mục Bắc Lũng bl: 1)
  function vtNhanFile(file) {
    if (file && typeof file === 'object') VT_MEM.fileRaw = file; // [app] 04.12-6 – blRequeue đưa lại file của một TB
    const bo = VT_MEM.vtFileBo || {};
    const q = [];
    const seen = new Set();
    for (const [tb, list] of Object.entries(file && typeof file === 'object' ? file : {}))
      for (const f of Array.isArray(list) ? list : []) {
        if (!f || f.id == null || seen.has(String(f.id))) continue;
        const id = String(f.id);
        const at = +f.luc || 0;
        if (bo[id] && !(at > bo[id])) continue; // bộ máy đã bỏ file này (đính xong / trang báo chưa ký số) – file mới hơn thì nhận lại
        const kind = f.kind === 'don' ? 'bldon' : f.kind === 'tb' ? 'bltb' : f.kind === 'tbxn' ? 'bltbxn' : f.kind === 'gt' ? 'blgt' : ''; // 'gt': …-GT_signed.pdf; 'tbxn': KH….TBXN.pdf (TB kieuFile 'vy')
        if (!kind || f.to == null || f.thua == null || String(f.to) === '' || String(f.thua) === '') continue;
        seen.add(id);
        q.push({ id, name: String(f.ten || ''), size: +f.size || 0, type: 'application/pdf', kind, pairs: [idNorm(f.to) + '|' + idNorm(f.thua)], at, bl: 1, signed: !!f.signed, alt: !!f.banSao, tb: String(tb) });
      }
    S.scanQ = q;
    VT_MEM.scanQ = vtClone(q);
  }
  async function batDau(cfg) {
    try {
      cfg = cfg || {};
      const ch = cfg.cauHinh || {};
      const lan1 = !VT.nap;
      if (lan1) {
        // kênh nối app phải có TRƯỚC khi bộ máy chạy (không lưu được dấu ghi trước cú bấm = nguy cơ bấm lại / tiếp nhận trùng sau F5)
        const ping = await vtGui('vt-luu-doc', { khoa: 'tbRecv@bl' });
        if (!ping || ping.ok === false) return { ok: false, why: `chưa nối được app (vt-luu-doc: ${(ping && (ping.why || ping.error)) || 'không trả lời'}) – bộ máy chưa chạy` };
        vtBoot();
      }
      const o = { ...S.opts };
      if (lan1) Object.assign(o, { tuDong: true, autoAckBL: true, donVi: 'bl', amBao: false, thongBao: false });
      if (typeof ch.blCV === 'string') o.blCV = ch.blCV.replace(/\s+/g, '');
      if (typeof ch.blLD === 'string') o.blLD = ch.blLD.replace(/\s+/g, '');
      if (typeof ch.tocDo === 'number' && ch.tocDo > 0) {
        SPEEDS.app = ch.tocDo;
        o.tocDo = 'app';
      } else if (typeof ch.tocDo === 'string' && SPEEDS[ch.tocDo]) o.tocDo = ch.tocDo;
      S.opts = o;
      VT_MEM.tbOpts = vtClone(o);
      vtNhanDuLieu(cfg.data, cfg.dau, lan1);
      if (lan1) {
        // con trỏ tiếp nhận, danh sách hồ sơ bước 4 không nhận, file đã bỏ – đọc từ app (vt-luu-doc) một lần mỗi trang
        const r = await rawStore.get(['tbRecv@bl', 'tbBlSkip', 'vtFileBo']);
        S.recv = r['tbRecv@bl'] != null ? String(r['tbRecv@bl']) : S.data.length ? String(S.data[0].tb) : null;
        S.cur = S.recv;
        S.curBy = '';
        S.blSkip = r.tbBlSkip || {};
      }
      if (S.recv != null && !S.data.some((x) => String(x.tb) === String(S.recv)) && S.data.length) S.recv = String(S.data[0].tb);
      vtNhanFile(cfg.file);
      vtDk();
      VT.nap = true;
      return { ok: true, ver: VT_VER, soTb: S.data.length, soFile: S.scanQ.length, tuDong: AUTO() };
    } catch (e) {
      return { ok: false, why: String((e && e.message) || e) };
    }
  }
  // trang đăng nhập (hết phiên): báo người dùng một lần (app không gõ mật khẩu), hết thì vt-het-cho
  function vtDangNhap() {
    let pw = false;
    try {
      pw = [...document.querySelectorAll('input[type="password"]')].some((el) => shownEl(el));
    } catch (e) {}
    if (pw && !blWho()) {
      if (!VT.choDN) {
        VT.choDN = true;
        vtGui('vt-cho-ban', { tb: '', thongDiep: 'Trang đăng nhập VBDLIS (hết phiên?) – bạn đăng nhập lại tài khoản chuyên viên; app không gõ mật khẩu', loai: 'dang-nhap' });
      }
      return { kq: 'cho-ban', thongDiep: 'trang đăng nhập – chờ bạn đăng nhập' };
    }
    if (VT.choDN) {
      VT.choDN = false;
      vtGui('vt-het-cho', { tb: '' });
    }
    return null;
  }
  const vtLastStep = (run) => {
    const l = ((run && run.log) || []).filter((y) => y && y.text !== undefined);
    const z = l[l.length - 1];
    return z ? vtText(`${z.icon} ${z.html}`) : '';
  };
  async function tick() {
    if (!VT.nap) return { kq: 'loi', thongDiep: 'chưa gọi __vtBL.batDau' };
    let tb = '';
    try {
      vtDk();
      const dk = window.__vtDk || {};
      if (dk.dung) return { kq: 'nghi', thongDiep: 'app đã dừng (■)' };
      if (dk.tamDung) return { kq: 'nghi', thongDiep: 'app tạm dừng' };
      const dn = vtDangNhap();
      if (dn) return dn;
      let r = null;
      // chữ ký đi trang / màn hình Tiếp nhận mới phải thấy 2 nhịp cách ≥ 0,9 giây (như tiện ích) – chờ ngay trong lần gọi này
      for (let i = 0; i < 4; i++) {
        r = await autoTick();
        if (!r || r.kq !== 'cho') break;
        await new Promise((ok) => setTimeout(ok, 1000));
      }
      r = r || { kq: 'nghi' };
      const tat = S.opts.tuDong === false ? { tatTuDong: true } : {};
      if (r.kq === 'cho') return { kq: 'nghi', sig: r.sig, thongDiep: 'chờ màn hình đứng yên', ...tat };
      if (r.kq !== 'chay') return { sig: r.sig || '', tb: r.tb || sigTb(r.sig || '') || '', kq: r.kq, thongDiep: r.thongDiep || '', ...tat };
      const run = VT.run || {};
      tb = String(run.tb || sigTb(r.sig) || '');
      const s = tb ? S.stage[tb] || {} : {};
      const t0 = run.at || 0;
      const out = { sig: r.sig, tb, kq: 'lam', thongDiep: '' };
      if (s.blWait && (s.blWait.at || 0) >= t0) {
        out.kq = 'cho-file';
        out.thongDiep = s.blWait.why || 'thiếu file';
      } else if (run.failMsg) {
        out.kq = 'loi';
        out.thongDiep = run.failMsg;
        if (run.thu) out.thu = run.thu;
      } else if (s.hoan && (s.hoan.at || 0) >= t0) {
        out.kq = run.hoanNhe ? 'lam' : 'loi'; // [app] 03/12: ⏸ vì thửa đã tồn tại không phải lỗi → không đếm vào cầu dao của app
        out.thongDiep = `⏸ tạm hoãn TB ${tb}: ${s.hoan.lyDo || ''}${s.hoan.loi ? ` – ${s.hoan.loi}` : ''}`;
      } else out.thongDiep = run.tail || vtLastStep(run);
      if (S.opts.tuDong === false) out.tatTuDong = true;
      if (VT.loiGhi) {
        out.loiGhi = VT.loiGhi; // app không lưu được dấu / dữ liệu (vt-dau / vt-du-lieu / vt-luu-ghi trả lỗi) – báo một lần
        VT.loiGhi = '';
      }
      return out;
    } catch (e) {
      return { kq: 'loi', tb: tb || vtTbNow(), thongDiep: String((e && e.message) || e) };
    }
  }
  // tình trạng từng TB (chữ) – cho bảng điều khiển của app
  const VT_B4 = { bl4don: 'Nhập đăng ký', bl4pl: 'pháp lý', bl4gt: 'giấy tờ', bl4lk: 'lưu kho', bl4iso: 'Kết ISO' };
  function vtBuoc(x) {
    const s = blSt(x);
    const so = blSoOf(x);
    if (s.hoan) return `⏸ Tạm hoãn – ${s.hoan.lyDo || ''}${s.hoan.loi ? ` (${s.hoan.loi})` : ''}`;
    if (s.xong || s.tra) return '✓ Xong – đã chuyển bước 5 (Trả kết quả)';
    if (s.blWait) return `Chờ file – ${s.blWait.why || ''}`;
    if (s.trk) return '✓ Đã chuyển bước 5';
    const b4 = Object.keys(VT_B4).filter((k) => s[k]);
    if (b4.length || s.bl4P || s.bl4add) return `Bước 4 – đã xong: ${b4.map((k) => VT_B4[k]).join(', ') || '(chưa việc nào)'}${s.bl4P ? ` · đang: ${s.bl4P.k}` : ''}`;
    if (s.ld) return so ? '◐ Đã chuyển lãnh đạo – chờ trả về bước 4' : '◐ Bước 4 – hồ sơ đã có trên VBDLIS (chưa nhận số)';
    if (s.don || s.htClick) return 'Bước 2 – đã nhập đơn, chưa chuyển lãnh đạo';
    if (s.cv) return 'Bước 2 – Nhập đăng ký';
    if (so || s.tn) return `Bước 1 – đã lưu hồ sơ${so ? ' ' + blSoDisp(so) : ''}`;
    if (s.tnClick) return 'Bước 1 – đã bấm Lưu hồ sơ, chưa đọc được số';
    return '○ Chưa tiếp nhận';
  }
  function trangThai() {
    const run = VT.run;
    return {
      ver: VT_VER,
      nap: VT.nap,
      tuDong: AUTO(),
      dangChay: !!S.running,
      sig: VT.sig || S.autoSig || '',
      tbDangLam: String((S.running && S.runTb) || chainTbId() || ''),
      ghiChu: S.blWhy || '',
      loiGhi: VT.loiGhi || '',
      tbs: S.data.map((x) => {
        const id = String(x.tb);
        const h = S.autoHold.get(id);
        return { tb: id, so: blSoDisp(blSoOf(x)), trangThai: STAGE_TEXT[showStage(x)] || '', buoc: vtBuoc(x), giu: h ? vtClone(h) : null, dau: vtClone(S.stage[id] || {}) };
      }),
      lanChay: run ? { sig: run.sig, tb: run.tb, at: run.at, endAt: run.endAt || 0, failMsg: run.failMsg || '' } : null,
      nhatKy: run ? run.log.slice(-40).map((l) => vtText(`${l.icon || ''} ${l.html || ''}`)) : [],
    };
  }
  // [app] nhịp tim cho phần chống đứng của app (lib/quy-trinh/chong-dung.js): gọi được cả lúc tick đang chạy
  function nhip() {
    const run = VT.run;
    const d = pageDialog();
    return { cho: S.running ? (S.vtCho = null) : S.vtCho || null, hoi: d ? (/người máy|captcha|xác thực|đăng nhập/i.test(d.text) ? 'xác thực / đăng nhập' : (d.title || 'hộp hỏi của trang').slice(0, 60)) : '', cua: shownModals().length > 0, chay: !!S.running, tb: String((S.running && S.runTb) || ''), dong: run ? run.log.length : 0, nguoi: USER.at, cap: [...S.autoHold.values()].some((h) => h.cap), giu: [...S.autoHold.keys()].map(String) };
  }
  window.__vtBL = { ver: VT_VER, batDau, tick, trangThai, batTuDong, nhip };
})();

