'use strict';
// Quy trình Xã Bắc Lũng – điều phối của app. Bộ máy chạy TRONG TRANG (khung trên cùng, thế giới riêng): tu-dong/trang/bl-buoc1/2/4.js
// (bản sao các bước đã chạy trên trang thật) + bo-may-bl.js (bộ máy Bắc Lũng tách khỏi panel.js, không giao diện) – qua window.__vtBL:
//   batDau({ cauHinh, data, dau, file }) → nạp cấu hình + TB của luồng + dấu tiến độ + mô tả file (file thật để trên đĩa)
//   tick() → làm việc của màn hình đang mở → { sig, tb, kq: 'lam'|'nghi'|'cho-file'|'cho-ban'|'loi', thongDiep }
// Bộ máy hỏi app qua kênh nối (lib/bo-dien.js): vt-dau, vt-du-lieu, vt-tai-len, vt-cho-ban, vt-het-cho, vt-xac-nhan, vt-nhat-ky, vt-luu-doc/ghi.
// Mỗi luồng giữ một nhóm TB (NHOM TB đang làm); TB xong / tạm hoãn thì nhận thêm từ hàng chờ chung. TB chờ lãnh đạo ở lại nhóm
// (bộ máy tự tìm lại khoảng 3 phút / lần) – luồng chạy tới khi bạn dừng hoặc mọi TB xong.
// Bộ máy luôn nhận MỌI TB của file (đối chiếu người trùng tên, thửa của TB khác); TB không giao cho luồng này mang dấu ⏸ giả (che) nên
// bộ máy không đụng tới, và app bỏ mọi dấu / dữ liệu bộ máy gửi về cho TB đó.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { BoDien } = require('../bo-dien');
const { P } = require('../duong-dan');
const { rong, buocTu, dauTuFile } = require('../buoc');
const { ChongDung, taiLaiTrang, canTaiLai, CHO, KET, LA_NGUOI, TI_LE } = require('./chong-dung');

const TRANG_GIA_LAP = 'mock-bac-lung.html?noext=1';
const THU_MUC_TRANG = path.join(__dirname, '..', '..', 'trang');
const TEP_BO_MAY = ['xac-nhan.js', 'bl-buoc1.js', 'bl-buoc2.js', 'bl-buoc4.js', 'bo-may-bl.js'];
const NHOM = 5;
const DUNG_NHOM = new Set(['xong', 'kiem-tay', 'bo-qua']); // TB không còn việc ở luồng này

const coBoMay = () => TEP_BO_MAY.every((f) => fs.existsSync(path.join(THU_MUC_TRANG, f)));
let _maBoMay = ''; // đọc một lần lúc mở app: sửa mã giữa chừng không làm bản đang chạy lẫn hai bản
const maBoMay = () => _maBoMay || (_maBoMay = TEP_BO_MAY.map((f) => fs.readFileSync(path.join(THU_MUC_TRANG, f), 'utf8')).join('\n;\n'));

// ---------------- kiểm phiên ----------------
async function kiemPhien(trang, { cheDo, caiDat = {} }) {
  const r = await trang.chay((cv, ld) => {
    const norm = (s) => String(s || '').normalize('NFC').replace(/[​-‍﻿]/g, '').replace(/\s+/g, '').toLowerCase();
    const la = [];
    for (const el of document.querySelectorAll('header *, nav *, .navbar *, .main-header *, .page-header *, .top-menu *, .user-info *, .dropdown-user *')) {
      if (el.children.length || el.closest('.modal, [role=dialog], table, .dropdown-menu')) continue;
      const t = (el.textContent || '').trim();
      if (t && t.length < 60 && el.getClientRects().length) la.push(t);
    }
    const toks = new Set(la.flatMap((t) => [norm(t), ...t.split(/[\s,;:()[\]|]+/).map(norm)]).filter(Boolean));
    const ten = la.find((t) => /^bgi\.[\w.]+$/i.test(t)) || '';
    return {
      url: location.href,
      ai: cv && toks.has(norm(cv)) ? 'cv' : ld && toks.has(norm(ld)) ? 'ld' : '',
      ten,
      dangNhapForm: !!document.querySelector('input[type=password]'),
    };
  }, [caiDat.blCV || '', caiDat.blLD || '']);
  if (/authen\.mplis\.gov\.vn|\/account\/login/i.test(r.url) || r.dangNhapForm) return { dangNhap: false, ghiChu: 'đang ở trang đăng nhập – bạn đăng nhập trong cửa sổ này' };
  if (cheDo === 'thu' && !/gia-lap\//.test(r.url)) return { dangNhap: false, ghiChu: 'chưa mở trang giả lập' };
  if (cheDo !== 'thu' && !/bgi\.mplis\.gov\.vn/i.test(r.url)) return { dangNhap: false, ghiChu: 'chưa mở trang VBDLIS' };
  const taiKhoan = r.ai === 'cv' ? caiDat.blCV : r.ai === 'ld' ? caiDat.blLD : r.ten;
  // luồng làm việc của chuyên viên: tài khoản lãnh đạo thì không chạy
  if (r.ai === 'ld') return { dangNhap: false, taiKhoan, ghiChu: 'đang đăng nhập tài khoản LÃNH ĐẠO – đổi sang tài khoản chuyên viên' };
  let ghiChu = '';
  if (!caiDat.blCV) ghiChu = 'chưa đặt tài khoản chuyên viên trong Cài đặt';
  else if (!r.ai) ghiChu = 'không thấy tên tài khoản chuyên viên trên trang';
  return { dangNhap: true, taiKhoan, ghiChu };
}

// ---------------- dữ liệu cho bộ máy ----------------
function sangX(t) {
  const bo = ({ viTri, ...o }) => o;
  const x = {
    tb: t.so,
    soBienNhan: t.soBienNhan || '',
    diaChiTaiSan: t.diaChiTaiSan || '',
    giayTo: t.giayTo || [],
    ghiChu: t.ghiChu || '',
    phuongXa: t.phuongXa || '',
    quyTrinh: t.quyTrinh || '',
    nguoiNop: t.nguoiNop ? bo(t.nguoiNop) : { hoTen: '' },
    chu: (t.chu || []).map(bo),
    thua: (t.thua || []).map(bo),
  };
  for (const k of ['dieuKienCapGiay', 'dangKyLanDau']) if (t[k]) x[k] = t[k];
  if (t.kieuFile) x.kieuFile = t.kieuFile; // 'vy': đính file như Việt Yên (KH 2959.07498.….DDK / .TBXN.pdf)
  if (/^buoc[345]$/.test(t.tienDo) && !t.lamTuDau) x.buoc4 = 1; // hồ sơ đã có trên VBDLIS, qua bước 2
  if (t.tienDo === 'buoc2' && !t.lamTuDau) x.buoc2 = 1;
  if (t.tienDo === 'lamTuDau') x.lamTuDau = 1;
  if (t.coGt) x.coGt = 1; // TB có (đã từng có) file giấy tờ riêng: thiếu thì chờ file, không thay bằng đơn
  return x;
}

// dấu ban đầu theo cột Tiến độ (như khi tiện ích nạp CSV): “Bước 2” = mốc tn, cv do file; “◐ Bước 4 – hồ sơ đã có trên VBDLIS” = tới mốc ld, b4…
const dauBanDau = (t) => (t.lamTuDau ? {} : dauTuFile(t.tienDo, false));
// dấu chỉ do một lần nạp file trước ghi (chưa bước nào làm thật), file mới ghi khác → theo file mới
const tuFile = (d) => Object.keys(d).every((k) => ['giao', 'tn', 'tnBy', 'cv', 'cvBy', 'ld', 'ldBy', 'trk', 'trkBy', 'b3', 'b4'].includes(k))
  && ['tn', 'cv', 'ld', 'trk'].every((k) => !d[k] || /^(csv|suy)$/.test(d[k + 'By'] || ''));
const khacFile = (t, d) => (/^buoc[2-5]$/.test(t.tienDo) ? t.tienDo !== 'buoc' + buocTu(d, t) : /^(xong|hoan)$/.test(t.tienDo) || (t.tienDo === 'lamTuDau' && !t.soBienNhan));
const dauCua = (t, d) => (rong(d) || (khacFile(t, d) && tuFile(d)) ? dauBanDau(t) : d);
const LY_DO_CHE = 'TB không giao cho luồng này';
// dấu gửi bộ máy cho TB của luồng khác / TB không chạy: thêm ⏸ giả (giữ dấu ✓ xong, số biên nhận để đối chiếu)
function cheDau(d) {
  const { blWait, ...o } = d || {};
  return o.xong || o.hoan ? o : { ...o, hoan: { at: 1, lyDo: LY_DO_CHE } };
}

// mô tả file cho bộ máy (byte để trên đĩa – app đặt vào trang khi bộ máy cần)
function moTaFile(t, banDo) {
  const t1 = (t.thua || [])[0];
  return (t.file || []).concat(t.donKhac || []).map((f) => {
    const id = crypto.createHash('sha1').update(f.path + '|' + f.size).digest('hex').slice(0, 16);
    // file KH 2959.07498.….DDK / .TBXN.pdf: một file cho cả TB, tải lên giữ nguyên tên
    if (f.vai === 'ddk' || f.vai === 'tbxn') {
      banDo.set(id, { path: f.path, tenChuan: f.ten });
      return { id, ten: f.ten, kind: f.vai === 'ddk' ? 'don' : 'tbxn', to: String(f.to), thua: String(f.thua), signed: 1, banSao: false, size: f.size, luc: t.fileLuc || 0 };
    }
    // đơn được chọn = đơn của thửa đầu; đơn thứ hai (donKhac) giữ tờ / thửa của nó – bộ máy biết chủ có 2 hồ sơ, không đoán
    const dau = (f.vai === 'don' || f.vai === 'gt') && t1; // đơn, giấy tờ: theo thửa đầu
    const to = dau ? t1.soTo : f.to;
    const thua = dau ? t1.soThua : f.thua;
    const laDon = f.vai === 'don' || f.vai === 'donKhac';
    const tenChuan = `CHUACOGIAY_07498_${to}_${thua}-${laDon ? 'don' : f.vai === 'gt' ? 'GT' : 'TB'}_signed.pdf`;
    banDo.set(id, { path: f.path, tenChuan });
    return { id, ten: tenChuan, kind: laDon ? 'don' : f.vai === 'gt' ? 'gt' : 'tb', to: String(to), thua: String(thua), signed: 1, banSao: !!f.banSao, size: f.size, luc: t.fileLuc || 0 };
  });
}

// file tên gốc (TBT…, DDK…) → chép (giữ nguyên byte, chữ ký không đổi) sang tên chuẩn trước khi tải lên
function fileTaiLen(muc) {
  if (path.basename(muc.path) === muc.tenChuan) return muc.path;
  const thuMuc = path.join(P.TU_DONG, 'tai-len', crypto.createHash('sha1').update(muc.path).digest('hex').slice(0, 10));
  fs.mkdirSync(thuMuc, { recursive: true });
  const dich = path.join(thuMuc, muc.tenChuan);
  const st = fs.statSync(muc.path);
  if (!fs.existsSync(dich) || fs.statSync(dich).size !== st.size || fs.statSync(dich).mtimeMs < st.mtimeMs) fs.copyFileSync(muc.path, dich);
  return dich;
}

// dấu tiến độ (như tbStage@bl của tiện ích) → trạng thái trên bảng điều khiển
// bước 4 làm mãi không được vì lỗi của chính hồ sơ → đã Kết ISO “Không giải quyết” (trang/bl-buoc4.js): giữ lỗi trên bảng và trong file xuất
const kgChu = (d) => (d && d.bl4KG && (d.bl4iso || d.trk || d.xong) ? `ĐÃ KẾT ISO “KHÔNG GIẢI QUYẾT” – ${d.bl4KG.loi || ''}` : '');
// (1.22.28) bước 2 mọi thửa “đã tồn tại” → đơn trống đã chuyển lãnh đạo, bước 4 sẽ Kết ISO “Không giải quyết”
const trChu = (d) => (d && d.bl2tr && d.ld && !d.bl4iso && !d.xong ? `cả ${d.bl2tr.n} thửa đã tồn tại – đơn trống, đã chuyển lãnh đạo; về bước 4 sẽ Kết ISO “Không giải quyết”` : '');
function trangThaiTuDau(d) {
  const s = _trangThai(d);
  const chu = kgChu(d) || trChu(d);
  return chu ? { ...s, vanDe: [chu, s.vanDe].filter(Boolean).join(' · ') } : s;
}
// TB bản cũ đã ⏸ ở bước 2 chỉ vì MỌI thửa “đã tồn tại” (hồ sơ đã có, đơn chưa lưu) → nay tích hết, chuyển lãnh đạo: bỏ ⏸. Chỉ đúng câu đó, ⏸ khác giữ nguyên
function hoanTrung(t, d) {
  const b = (d && d.bl2bo) || {};
  const thua = t.thua || [];
  return (
    !!d && !!d.hoan && !d.hoan.ask && !!d.cv && !d.ld && !d.trk && !d.tra && !d.xong && !d.don && !d.htClick && !d.bl2lt &&
    [d.hoan.loi, d.hoan.lyDo].some((s) => /^cả \d+ thửa của TB/.test(String(s || ''))) &&
    thua.length > 0 && thua.every((x) => b[`${String(x.soTo).trim()}_${String(x.soThua).trim()}`])
  );
}
function _trangThai(d) {
  if (rong(d)) return { trangThai: 'chua', buoc: '' };
  if (d.xong) return { trangThai: 'xong', buoc: { csv: '✓ theo cột Tiến độ', tay: '✓ đánh dấu tay', tim: '✓ ở Bước 4 mà tìm 5 lần không thấy hồ sơ' }[d.xongBy] || (d.traBy === 'ds' ? '✓ không còn trong danh sách' : '✓ đã trả hồ sơ') };
  if (d.hoan) return { trangThai: 'kiem-tay', buoc: '⏸ tạm hoãn', vanDe: [d.hoan.lyDo, d.hoan.loi].filter(Boolean).join(' – ') };
  if (d.blWait) return { trangThai: 'cho-file', buoc: '📎 chờ file', vanDe: d.blWait.why || '' };
  // 'cho-ld' = không có việc phải làm trước: luồng nhận thêm TB bước 1, 2; bộ máy tự tìm TB bước 5, 4, 3 ở danh sách (lib/buoc.js cho biết đang bước mấy)
  if (d.trk || d.tra) return { trangThai: 'cho-ld', buoc: d.bl5miss ? 'chưa thấy ở danh sách, 10 phút tìm lại một lần' : 'còn Trả hồ sơ' };
  if (d.ld || d.kd || d.kq) {
    const n4 = ['bl4don', 'bl4pl', 'bl4gt', 'bl4lk', 'bl4iso'].filter((k) => d[k]).length;
    return { trangThai: n4 ? 'dang' : 'cho-ld', buoc: n4 ? `xong ${n4}/5 tác vụ` : buocTu(d) === 4 ? 'lãnh đạo đã trả về, còn 5 tác vụ' : 'hồ sơ đang ở lãnh đạo' };
  }
  if (d.don) return { trangThai: 'dang', buoc: 'đã nhập đơn, còn chuyển lãnh đạo' };
  if (d.cv) return { trangThai: 'dang', buoc: 'còn nhập đơn' };
  if (d.tn || d.sbn || d.tnClick) return { trangThai: 'dang', buoc: 'đã tiếp nhận, còn chuyển chuyên viên' };
  return { trangThai: 'dang', buoc: '' };
}

// ---------------- kênh nối: bộ máy hỏi app ----------------
function taoXuLy(ctx, bd, banDo, tr) {
  return async (m) => {
    if (m.type !== 'vt-xac-nhan') tr.tin = Date.now(); // trang còn nhúc nhích
    switch (m.type) {
      case 'vbdlis-config':
        return { ok: true, config: { bacLung: { cv: ctx.caiDat.blCV || '', ld: ctx.caiDat.blLD || '' } } };
      case 'vbdlis-notify':
        ctx.canh(`${m.title || 'Cần bạn'}: ${m.text || ''}`);
        return { ok: true };
      case 'vbdlis-arm-file':
        return { ok: false, error: 'app gắn file bằng vt-tai-len' };
      case 'vt-dau': {
        const so = String(m.tb);
        if (!ctx.cuaToi(so)) return { ok: true }; // TB của luồng khác (dấu đã che) – không ghi
        // trả ok chỉ khi dấu đã nằm trên đĩa: bộ máy ghi dấu TRƯỚC cú bấm không làm lại được
        ctx.luuDau(so, m.dau || {});
        if (tr.coTien) tr.coTien();
        const s = trangThaiTuDau(m.dau);
        const cu = ctx.tt(so).trangThai;
        const gt = { trangThai: s.trangThai, buoc: s.buoc, vanDe: s.vanDe || '' };
        // TB chưa xong mà đang được luồng làm → giữ “đang làm”
        if (s.trangThai === 'chua' && cu === 'dang') delete gt.trangThai;
        ctx.capNhatTb(so, gt);
        if (s.trangThai === 'cho-ld' || s.trangThai === 'xong') ctx.xongTb(so, s.trangThai);
        return { ok: true };
      }
      case 'vt-du-lieu':
        if (m.moi) ctx.themTb(String(m.tb), m.sua || {});
        else if (ctx.cuaToi(String(m.tb))) ctx.suaDuLieu(String(m.tb), m.sua || {});
        return { ok: true };
      case 'vt-tai-len': {
        const muc = banDo.get(String(m.fileId));
        if (!muc) return { ok: false, why: 'app không có file ' + m.fileId };
        if (!fs.existsSync(muc.path)) return { ok: false, why: 'file đã bị xoá / chuyển: ' + path.basename(muc.path) };
        return bd.taiLen(String(m.chon), [fileTaiLen(muc)]);
      }
      case 'vt-cho-ban':
        tr.can = { cau: String(m.thongDiep || 'trang cần bạn xem'), loai: m.loai || '', tb: m.tb ? String(m.tb) : '' };
        ctx.batChoBan(m.thongDiep || 'trang cần bạn xem', m.tb ? String(m.tb) : '');
        return { ok: true };
      case 'vt-xac-nhan':
        return ctx.xacNhan(m);
      case 'vt-het-cho':
        tr.can = null;
        ctx.hetChoBan(m.tb ? String(m.tb) : '');
        return { ok: true };
      case 'vt-nhat-ky': {
        const so = m.tb ? String(m.tb) : '';
        if (m.muc === 'buoc') ctx.buoc(m.noiDung, so);
        else if (m.muc === 'loi') ctx.baoLoi(m.noiDung, so);
        else if (m.muc === 'canh' && /(đã bấm|đang tải lên|chờ trang|tiện ích bấm)/.test(m.noiDung) && !/không (thấy|lưu|tải)|quá lâu|lỗi/i.test(m.noiDung)) ctx.log(String(m.noiDung).replace(/^⏸/, '⏳'), so); // chờ trang lưu là bình thường
        else if (m.muc === 'canh') ctx.canh(m.noiDung, so);
        else ctx.log(m.noiDung, so);
        return { ok: true };
      }
      case 'vt-luu-doc':
        return { ok: true, giaTri: ctx.luuDoc(String(m.khoa)) };
      case 'vt-luu-ghi':
        ctx.luuGhi(String(m.khoa), m.giaTri);
        return { ok: true };
      default:
        return { ok: false, error: 'lệnh lạ: ' + m.type };
    }
  };
}

// ---------------- vòng chạy của một luồng ----------------
const PHIEN = crypto.randomBytes(8).toString('hex'); // mỗi lần mở app một mã
const phienCua = (trang) => `${PHIEN} ${trang.sessionId}`; // mỗi lần nối vào tab một mã

// trang còn bộ máy của lần mở app trước (app bị tắt ngang) hoặc của kết nối đã rớt (03/12 17:22: máy ngủ 20 giây, nối lại vào đúng tab cũ rồi đứng im):
// lần chạy dở ở đó chờ câu trả lời của kết nối đã mất, không bao giờ xong
// → tải lại trang cho sạch; bộ máy đọc lại màn hình + dấu tiến độ rồi làm tiếp
async function donBoMayCu(trang) {
  const contextId = await trang._ctxRieng(trang.mainFrameId);
  const r = await trang.send('Runtime.evaluate', { expression: "window.__vtPhien || (window.__vtBL ? 'cu' : '')", contextId, returnByValue: true });
  const p = r.result && r.result.value;
  if (!p) return;
  // ■ Dừng rồi Chạy lại ngay: lần chạy trước còn đang dừng dở thì chờ nó xong; quá 10 giây vẫn dở = nó kẹt hẳn
  const dangDo = () => trang.send('Runtime.evaluate', { expression: '!!(window.__vtBL && window.__vtBL.nhip && window.__vtBL.nhip().chay)', contextId, returnByValue: true }, 5000).then((x) => !!(x.result && x.result.value));
  let cu = p !== phienCua(trang);
  for (let i = 0; !cu && (await dangDo()); i++) {
    if (i >= 20) cu = true;
    else await new Promise((ok) => setTimeout(ok, 500));
  }
  if (cu) await trang.taiLai();
}

// [app] 04.12-28 (trang thật 04/12 12:14–12:28, L3: đổi sang cách cũ lúc trang đang ở màn hình “Cập nhật hồ sơ” của Tiếp nhận → tải lại vẫn ở đó, bộ máy cũ
// không đọc được tài khoản → đứng chờ, 5 phút tải lại một lần mãi): màn hình đó không phải chỗ bộ máy cũ bắt đầu → mở Danh sách hồ sơ thụ lý
const DS_THU_LY = 'https://bgi.mplis.gov.vn/dc/Home/XuLyCongViec';
const LA_CAP_NHAT_HS = (u) => /^https:\/\/bgi\.mplis\.gov\.vn\/dc\/TiepNhanHoSo\/CapNhatHoSo/i.test(String(u || ''));
const HET_TRANG = /mất kết nối trình duyệt|Session with given id not found|Target closed/i;

// Một luồng Bắc Lũng có hai loại TB: 'vy' – có file KH….DDK / .TBXN, làm giống hệt Việt Yên (bảng điền) · 'cu' – cách cũ (bộ máy Bắc Lũng).
// Làm hết việc của loại này rồi sang loại kia; cả hai chỉ còn chờ lãnh đạo thì thay nhau xem. Đợt một loại: như trước, không đổi qua lại.
async function chayLuong(ctx) {
  const { chayBang } = require('./bang-dien'); // bang-dien.js cũng cần tệp này
  let truoc = '';
  let ngan = 0;
  while (!ctx.dung() && !ctx.dungAnToan()) {
    const kieu = ctx.chonKieu(truoc);
    if (!kieu) break;
    ctx.datKieu(kieu);
    const thu = kieu === 'vy' ? ctx.urlVy : ctx.urlCu; // chế độ Chạy thử: mỗi cách một trang giả lập
    if (thu) { ctx.url = thu; if ((await ctx.trang.chay(() => location.href)) !== thu) await ctx.trang.dieuHuong(thu); else if (truoc && truoc !== kieu) await ctx.trang.taiLai(); }
    else if (kieu === 'cu' && LA_CAP_NHAT_HS(await ctx.trang.chay(() => location.href).catch(() => ''))) await ctx.trang.dieuHuong(DS_THU_LY).catch(() => {}); // [app] 04.12-28
    else if (truoc && truoc !== kieu) await ctx.trang.taiLai(); // bỏ hẳn bảng / bộ máy của loại trước khỏi trang
    const t0 = Date.now();
    if (kieu === 'vy') await chayBang(ctx, { donVi: 'vy', vaiTro: 'cv', nhuVy: true });
    else await chayCu(ctx);
    ngan = Date.now() - t0 < 3000 ? ngan + 1 : 0;
    if (ngan >= 4) break; // vào rồi ra ngay: không còn gì làm được
    truoc = kieu;
  }
}

async function chayCu(ctx) {
  if (!coBoMay()) throw new Error('chưa có bộ máy Bắc Lũng (tu-dong/trang/bo-may-bl.js) – bản app này chưa chạy được quy trình');
  const trang = ctx.trang;
  const bd = new BoDien(trang, { tocDo: 1 });
  trang.thuVienKhungChinh = maBoMay();
  const banDo = new Map();
  // tr: tình trạng chờ của lần chạy – phần chống đứng xem (trang chờ người mà không ai trả lời → app tự tải lại, làm tiếp từ dấu tiến độ)
  const tr = { can: null, hoi: '', tin: Date.now(), lam: 0, loiTb: '', viec: false, huy: null };
  bd.xuLyKhac = taoXuLy(ctx, bd, banDo, tr);
  // dấu tiến độ cũ → trạng thái trên bảng (vd. TB ◐ bước 4 từ file); khóa giao mới ở mỗi lần giao → bộ máy biết đây là bản mới của app,
  // không giữ bản che / bản cũ còn trong trang
  const nhan = (t) => {
    const cu = ctx.dau(t.so);
    const d = { ...dauCua(t, cu), giao: Date.now() };
    ctx.luuDau(t.so, d);
    const s = trangThaiTuDau(d);
    if (s.trangThai !== 'chua') ctx.capNhatTb(t.so, { trangThai: s.trangThai, buoc: s.buoc, vanDe: s.vanDe || '' });
  };
  // ‖ Tạm dừng / ■ Dừng ngay phải tới bộ máy NGAY trong lúc lần chạy đang dở (tick chưa trả về)
  let dkCuoi = '';
  const guiDk = async () => {
    const k = JSON.stringify(ctx.dk());
    if (k === dkCuoi) return;
    try {
      await trang.chay((dk) => { window.__vtDk = dk; return 1; }, [ctx.dk()], { thoiGian: 5000 });
      dkCuoi = k;
    } catch {}
  };
  const nhip = setInterval(guiDk, 400);
  const cd = new ChongDung();
  tr.coTien = () => cd.coTien();
  let treoTu = 0;
  let dangXet = false;
  // chạy cả lúc tick còn chờ trong trang; không nạp gì vào trang (chỉ đọc bộ máy đã có)
  const docNhip = async () => {
    const id = trang.isoCtx.get(trang.mainFrameId);
    const co = id && trang.daNapThuVien.has(id);
    const r = await trang.send('Runtime.evaluate', { expression: `({ u: location.href, ...(${co ? 'window.__vtBL && window.__vtBL.nhip ? window.__vtBL.nhip() : {}' : '{}'}) })`, ...(co ? { contextId: id } : {}), returnByValue: true }, 5000);
    return (r.result && r.result.value) || {};
  };
  const canh = async () => {
    if (dangXet || trang.dong || ctx.dung() || ctx.dk().tamDung) return;
    dangXet = true;
    try {
      let n = null;
      try { n = await docNhip(); treoTu = 0; } catch { if (!treoTu) treoTu = Date.now(); }
      if (n && /authen\.mplis\.gov\.vn|\/account\/login/i.test(n.u || '') && ctx.dangNhapLai) ctx.dangNhapLai(); // [app] 06.12-11: tự đăng nhập lại
      let x = { khoa: '' };
      let cau = '';
      const can = tr.can;
      if (!n) {
        if (Date.now() - treoTu > 10000) { x = { khoa: 'treo', cho: CHO.treo }; cau = 'trang không trả lời'; }
      } else if (/^chrome-error:/.test(n.u || '')) { x = { khoa: 'mang', cho: CHO.mang }; cau = 'mất mạng / VBDLIS không mở được'; }
      // việc phải có bạn: câu hỏi “Chạy có xác nhận”, captcha, đăng nhập → chờ bạn như cũ
      else if (ctx.dangHoi() || n.cap || (can && (/^(xac-thuc|dang-nhap)$/.test(can.loai) || LA_NGUOI.test(can.cau))) || /đăng nhập/.test(tr.hoi) || LA_NGUOI.test(n.hoi || '')) x = { khoa: '' };
      else if (can) {
        x = { khoa: `can ${can.cau} ${can.tb}${n.chay ? ` ${n.dong} ${tr.tin}` : ''}`, cho: n.chay ? CHO.trong : CHO.dung, so: can.tb && (n.chay || tr.loiTb === can.tb) ? can.tb : '' };
        cau = can.cau;
      } else if (n.chay) { x = { khoa: `chay ${n.tb} ${n.dong} ${tr.tin}`, cho: CHO.lau, so: n.tb }; cau = 'một bước không nhúc nhích'; }
      else if (tr.hoi) { x = { khoa: 'hoi', so: tr.loiTb }; cau = tr.hoi; }
      else if (n.hoi) { x = { khoa: 'hoi ' + n.hoi }; cau = `trang đang hỏi “${n.hoi}”`; } // hộp lạ hiện lúc bộ máy đang rảnh
      // n.cua: mọi TB đang chờ lãnh đạo / chờ tìm ở danh sách mà còn cửa sổ của TB không thuộc lượt này → bộ máy không tìm được hồ sơ kế tiếp
      else if (tr.viec || n.cua) { x = { khoa: 'nghi ' + tr.lam, dem: 'nghi', cho: tr.lam || cd.daNghi() ? CHO.nghi : CHO.dau }; cau = 'còn TB mà trang đứng yên'; }
      if (n && !ctx.dangHoi() && canTaiLai(n)) {
        ctx.log('Vướng ở một bước – tải lại trang rồi làm lại', n.tb || '');
        batLai = true;
        const huy = tr.huy;
        if (!(await taiLaiTrang(trang, ctx.url)) && huy) huy('trang treo – đã mở lại tab VBDLIS');
        else if (huy) setTimeout(() => { if (huy === tr.huy) huy('trang đã tải lại'); }, 10000).unref();
        return;
      }
      const viec = cd.xet({ ...x, so: x.so && ctx.cuaToi(x.so) ? x.so : '', nguoi: (n && n.nguoi) || 0 });
      if (!viec) return;
      const lyDo = `🤖 đứng ở TB này 3 lần: ${cau}`;
      if (viec === 'hoan' && ctx.hoanTb(x.so, lyDo)) ctx.canh(`Không ai trả lời (${cau}) – ⏸ tạm hoãn TB này, tải lại trang, làm TB khác`, x.so);
      else ctx.canh(`Không ai trả lời (${cau}) – app tự tải lại trang rồi làm tiếp`, x.so || '');
      tr.can = null;
      tr.hoi = '';
      ctx.hetChoBan(x.so || '');
      batLai = true; // bỏ các tạm giữ “chờ bạn” của trang
      // [app] 04.12-28: đứng yên ở màn hình “Cập nhật hồ sơ” của Tiếp nhận → mở Danh sách hồ sơ thụ lý (tải lại vẫn ở đó)
      const veDs = /^nghi/.test(x.khoa) && LA_CAP_NHAT_HS(n && n.u);
      const song = veDs ? await trang.dieuHuong(DS_THU_LY).then(() => true, () => false) : await taiLaiTrang(trang, ctx.url, x.khoa === 'treo');
      if (viec === 'hoan') ctx.hoanTb(x.so, lyDo); // trang vừa ghi đè dấu trước lúc tải lại
      const huy = tr.huy;
      if (!song) { if (huy) huy('trang treo – đã mở lại tab VBDLIS'); }
      else setTimeout(() => { if (huy && huy === tr.huy) huy('trang đã tải lại'); }, 10000).unref();
    } finally { dangXet = false; }
  };
  const nhipCanh = setInterval(() => canh().catch(() => {}), 2000);
  const khiDong = () => { if (tr.huy) tr.huy('cửa sổ / tab đã đóng'); };
  trang.on('dong', khiDong);
  let nghi = 0;
  let loiNap = 0;
  let batLai = true; // bấm ▶ Chạy = bật lại 🤖 trong trang (bỏ tạm giữ, dấu dừng của lượt trước)
  let ghiChuCu = '';
  const tamHoan = new Set(); // TB đã rời nhóm trong lượt này
  const daThuLai = new Set();
  try {
    await donBoMayCu(trang);
    await bd._damBaoKenh(); // kênh nối phải có trước khi bộ máy chạy
    ctx.nhanDau().forEach(nhan);
    while (!ctx.dung()) {
      await ctx.diemDung();
      if (ctx.doiCho) await ctx.doiCho(); // [app] 04.12-15: bộ máy đang nghỉ giữa hai lượt → đổi trạng thái bạn bấm lúc luồng đang làm TB đó
      if (ctx.dung() || ctx.dungAnToan()) break; // dừng an toàn: lần chạy vừa rồi đã xong trọn
      if (trang.dong) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở tất cả” rồi Chạy lại');
      for (const t of ctx.nhom()) if (DUNG_NHOM.has(ctx.tt(t.so).trangThai)) { ctx.boKhoiNhom(t.so); tamHoan.add(t.so); }
      const conViec = ctx.nhom().filter((t) => !['cho-ld', 'cho-file'].includes(ctx.tt(t.so).trangThai)).length;
      if (conViec < NHOM && ctx.con()) ctx.nhanThem(NHOM - conViec).forEach(nhan);
      // hết việc khác: TB bộ máy tự ⏸ trong lượt này (vướng một bước, không phải việc cần bạn) → thử lại mỗi TB một lần
      if (!ctx.con() && ctx.nhom().every((t) => ['cho-ld', 'cho-file'].includes(ctx.tt(t.so).trangThai))) {
        let thuLai = false;
        for (const so of tamHoan) {
          const t = ctx.tatCa().find((x) => x.so === so);
          const { hoan, ...d } = ctx.dau(so) || {};
          // [app] 04.12-2: ⏸ “đã bấm Thực thi mà chưa rõ” (fwd.bad) không còn phải chờ bạn – bộ máy tự mở lại hồ sơ kiểm
          if (!t || daThuLai.has(so) || ctx.tt(so).trangThai !== 'kiem-tay' || ctx.tt(so).vanDe === 'đổi tay' || !hoan || (hoan.ask && !(d.fwd && d.fwd.bad)) || d.tnClick || !/^🤖 (vướng|đứng|dừng)/u.test(hoan.lyDo || '')) continue;
          // [app] 04.12-7: ⏸ vì VBDLIS chặn (không cho xóa tệp chưa ký số / không cho Kết ISO khi chưa Lưu kho) – thử lại cũng vậy, cần bạn sửa trên VBDLIS
          if (/VBDLIS không cho Kết ISO|Xóa tập tin không thành công|tiện ích không xóa lần nữa/u.test(`${hoan.lyDo || ''} ${hoan.loi || ''}`)) continue; // câu chi tiết nằm ở hoan.loi
          // còn TB chờ lãnh đạo: 10 phút sau mới thử (03/12 17:49 VBDLIS trục trặc 5 phút, thử lại ngay chỉ phí mất lần thử này)
          if (ctx.nhom().length && Date.now() - (hoan.at || 0) < 10 * 60000 * TI_LE) continue;
          daThuLai.add(so);
          tamHoan.delete(so);
          thuLai = true;
          ctx.luuDau(so, d);
          ctx.capNhatTb(so, { trangThai: 'chua', vanDe: '' });
          ctx.nhanLai(so);
          nhan(t);
          ctx.log('Hết việc khác – thử lại TB đã tạm hoãn (một lần)', so);
        }
        // trang còn cửa sổ dở của lần vướng → bộ máy coi là màn hình cũ, đứng im 4 phút: tải lại cho sạch rồi làm lại
        if (thuLai) { batLai = true; await taiLaiTrang(trang, ctx.url); continue; }
      }
      if (!ctx.nhom().length) break;
      if (ctx.nenDoi && ctx.nenDoi()) return 'doi';
      tr.viec = ctx.nhom().some((t) => !['cho-ld', 'cho-file'].includes(ctx.tt(t.so).trangThai));
      const tatCa = ctx.tatCa();
      const nhom = ctx.nhom();
      const cfg = {
        cauHinh: { blCV: ctx.caiDat.blCV || '', blLD: ctx.caiDat.blLD || '', tocDo: 1 },
        data: tatCa.map((t) => (ctx.cuaToi(t.so) ? { ...sangX(t), giao: (ctx.dau(t.so) || {}).giao || 0 } : sangX(t))),
        dau: Object.fromEntries(tatCa.map((t) => {
          const d = dauCua(t, ctx.dau(t.so));
          return [t.so, ctx.cuaToi(t.so) ? { ...d, giao: (ctx.dau(t.so) || {}).giao || 0 } : cheDau({ ...d, ...(d.ld ? { ld: d.ldBy === 'csv' ? 1 : d.ld } : {}) })];
        })),
        file: Object.fromEntries(nhom.map((t) => [t.so, moTaFile(t, banDo)])),
      };
      let kq;
      try {
        const b = await trang.chay((c, dk, p) => { window.__vtPhien = p; window.__vtDk = dk; return window.__vtBL.batDau(c); }, [cfg, ctx.dk(), phienCua(trang)], { thoiGian: 60000 });
        if (!b || !b.ok) {
          if (++loiNap >= 10) throw new Error('bộ máy không khởi động được: ' + ((b && b.why) || 'không trả lời'));
          await ctx.ngu(1000);
          continue;
        }
        loiNap = 0;
        if (batLai) { await trang.chay(() => window.__vtBL.batTuDong()); batLai = false; }
        // “Chạy có xác nhận”: có khi chờ bạn rất lâu. Trang tải lại / tab đóng mà lời hứa không trả về → tr.huy
        kq = await Promise.race([
          trang.chay(() => window.__vtBL.tick(), [], { thoiGian: 24 * 3600 * 1000 }),
          new Promise((_, hong) => { tr.huy = (m) => hong(new Error(m)); }),
        ]).finally(() => { tr.huy = null; });
      } catch (e) {
        const m = (e && e.message) || String(e);
        if (trang.dong || HET_TRANG.test(m)) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở tất cả” rồi Chạy lại');
        if (/bộ máy không khởi động|nạp bộ máy quy trình lỗi|nạp thư viện trang lỗi/.test(m)) throw e;
        // trang chuyển / tải lại giữa chừng → thế giới riêng mất, lần sau nạp lại bộ máy rồi làm tiếp
        kq = { kq: 'mat-trang', thongDiep: m };
        await ctx.ngu(1500);
      }
      if (!kq) kq = { kq: 'nghi' };
      tr.hoi = kq.kq === 'cho-ban' ? String(kq.thongDiep || 'trang đang hỏi') : '';
      if (kq.kq === 'lam' || kq.kq === 'loi') tr.lam = Date.now();
      if (kq.kq === 'loi') tr.loiTb = String(kq.tb || '');
      else if (kq.kq === 'lam') tr.loiTb = '';
      const so = kq.tb && ctx.cuaToi(String(kq.tb)) ? String(kq.tb) : '';
      if (kq.loiGhi) ctx.baoLoi('Không lưu được tiến độ: ' + kq.loiGhi, so);
      if (kq.tatTuDong) {
        // bộ ngắt của bộ máy (5 TB liên tiếp vướng / thiếu phần chạy) → mọi luồng nghỉ ít phút rồi tự chạy tiếp
        ctx.tamDungTatCa(kq.thongDiep || 'bộ máy đã tự tắt vì nhiều TB liên tiếp vướng');
        batLai = true;
        continue;
      }
      if (kq.kq === 'loi') {
        if (kq.thu) ctx.canh(`${kq.thongDiep} – vướng lần ${kq.thu}/${KET}, tự chạy lại ở đó (đủ ${KET} lần thì ⏸, làm TB khác)`, so);
        else if (!/Đã dừng theo yêu cầu/.test(kq.thongDiep || '')) ctx.loi(kq.thongDiep || 'lỗi', so);
      } else if (kq.kq === 'lam') ctx.tot();
      if (kq.kq === 'lam' || kq.kq === 'loi') ctx.hetChoBan('');
      const gc = kq.kq === 'nghi' || kq.kq === 'cho-file' ? String(kq.thongDiep || '') : '';
      if (kq.kq !== 'cho-ban' && gc !== ghiChuCu) ctx.ghiChu((ghiChuCu = gc));
      if (kq.kq === 'nghi' || kq.kq === 'mat-trang') {
        nghi++;
        await ctx.ngu(nghi > 30 ? 3000 : 1000);
      } else {
        nghi = 0;
        await ctx.ngu(kq.kq === 'cho-ban' ? 1000 : 150);
      }
    }
  } finally {
    clearInterval(nhip);
    clearInterval(nhipCanh);
    trang.off('dong', khiDong);
    if (!trang.dong) await trang.chay(() => { window.__vtDk = { dung: true, tamDung: false }; return 1; }, [], { thoiGian: 3000 }).catch(() => {});
    bd.dong();
  }
}

module.exports = { TRANG_GIA_LAP, kiemPhien, chayLuong, sangX, trangThaiTuDau, hoanTrung, dauCua, moTaFile, maBoMay };
