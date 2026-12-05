// VBDLIS Tự Động – BỘ MÁY XÃ BẮC LŨNG CHẠY TRONG TRANG (không giao diện). Tách từ tiện ích “VBDLIS Điền Nhanh” 1.22.8 – panel.js
// (bộ máy Bắc Lũng panel.js 16232–18440 + mọi hàm chung nó cần). Các khai báo của panel.js được chép NGUYÊN VĂN, giữ thứ tự gốc;
// chỗ nào phải đổi cho app đều ghi “// [app]”. Không có bảng điền, không có tab Trường, không dùng chrome.* ngoài chrome.runtime.sendMessage.
// Tệp này do trang/tao-bo-may/tao-bo-may.js TẠO RA (panel.js 1.22.8 + phần viết tay trang/tao-bo-may/phan/) – đừng sửa tay tệp này:
// sửa phần viết tay (hoặc logic ở tiện ích) rồi tạo lại; kiểm: node tao-bo-may/kiem.js bo-may-bl.js (trùng khai báo, tên chưa khai báo).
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
  const VT_VER = 'bl-1.22.17-app.1'; // [app]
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
