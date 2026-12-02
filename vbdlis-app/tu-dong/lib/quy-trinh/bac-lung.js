'use strict';
// Quy trình Xã Bắc Lũng – điều phối của app. Bộ máy chạy TRONG TRANG (khung trên cùng, thế giới riêng): tu-dong/trang/bl-buoc1/2/4.js
// (bản sao các bước đã chạy trên trang thật) + bo-may-bl.js (bộ máy Bắc Lũng tách khỏi panel.js, không giao diện) – qua window.__vtBL:
//   batDau({ cauHinh, data, dau, file }) → nạp cấu hình + TB của luồng + dấu tiến độ + mô tả file (file thật để trên đĩa)
//   tick() → làm việc của màn hình đang mở → { sig, tb, kq: 'lam'|'nghi'|'cho-file'|'cho-ban'|'loi', thongDiep }
// Bộ máy hỏi app qua kênh nối (lib/bo-dien.js): vt-dau, vt-du-lieu, vt-tai-len, vt-cho-ban, vt-het-cho, vt-nhat-ky, vt-luu-doc/ghi.
// Mỗi luồng giữ một nhóm TB (NHOM TB đang làm); TB xong / tạm hoãn thì nhận thêm từ hàng chờ chung. TB chờ lãnh đạo ở lại nhóm
// (bộ máy tự tìm lại khoảng 3 phút / lần) – luồng chạy tới khi bạn dừng hoặc mọi TB xong.
// Bộ máy luôn nhận MỌI TB của file (đối chiếu người trùng tên, thửa của TB khác); TB không giao cho luồng này mang dấu ⏸ giả (che) nên
// bộ máy không đụng tới, và app bỏ mọi dấu / dữ liệu bộ máy gửi về cho TB đó.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { BoDien } = require('../bo-dien');
const { P } = require('../duong-dan');

const TRANG_GIA_LAP = 'mock-bac-lung.html?noext=1';
const THU_MUC_TRANG = path.join(__dirname, '..', '..', 'trang');
const TEP_BO_MAY = ['bl-buoc1.js', 'bl-buoc2.js', 'bl-buoc4.js', 'bo-may-bl.js'];
const NHOM = 5;
const DUNG_NHOM = new Set(['xong', 'kiem-tay', 'bo-qua']); // TB không còn việc ở luồng này

const coBoMay = () => TEP_BO_MAY.every((f) => fs.existsSync(path.join(THU_MUC_TRANG, f)));
const maBoMay = () => TEP_BO_MAY.map((f) => fs.readFileSync(path.join(THU_MUC_TRANG, f), 'utf8')).join('\n;\n');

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
  if (t.tienDo === 'buoc4' && !t.lamTuDau) x.buoc4 = 1;
  if (t.tienDo === 'lamTuDau') x.lamTuDau = 1;
  return x;
}

// dấu ban đầu: TB “◐ Bước 4 – hồ sơ đã có trên VBDLIS” = mốc ld do file (như khi tiện ích nạp CSV)
const dauBanDau = (t) => (t.tienDo === 'buoc4' && !t.lamTuDau ? { ld: Date.now(), ldBy: 'csv' } : {});
const rong = (d) => !d || !Object.keys(d).some((k) => k !== 'giao'); // chưa có dấu nào (khóa giao = lần giao TB cho luồng)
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
    const to = f.vai === 'don' ? (t1 ? t1.soTo : f.to) : f.to;
    const thua = f.vai === 'don' ? (t1 ? t1.soThua : f.thua) : f.thua;
    const laDon = f.vai === 'don' || f.vai === 'donKhac';
    const tenChuan = `CHUACOGIAY_07498_${to}_${thua}-${laDon ? 'don' : 'TB'}_signed.pdf`;
    banDo.set(id, { path: f.path, tenChuan });
    return { id, ten: tenChuan, kind: laDon ? 'don' : 'tb', to: String(to), thua: String(thua), signed: 1, banSao: !!f.banSao, size: f.size, luc: t.fileLuc || 0 };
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
function trangThaiTuDau(d) {
  if (rong(d)) return { trangThai: 'chua', buoc: '' };
  if (d.xong) return { trangThai: 'xong', buoc: '✓ đã chuyển Trả kết quả' };
  if (d.hoan) return { trangThai: 'kiem-tay', buoc: '⏸ tạm hoãn', vanDe: [d.hoan.lyDo, d.hoan.loi].filter(Boolean).join(' – ') };
  if (d.blWait) return { trangThai: 'cho-file', buoc: '📎 chờ file', vanDe: d.blWait.why || '' };
  if (d.ld) {
    const n4 = ['bl4don', 'bl4pl', 'bl4gt', 'bl4lk', 'bl4iso'].filter((k) => d[k]).length;
    return { trangThai: n4 ? 'dang' : 'cho-ld', buoc: n4 ? `Bước 4: ${n4}/5 tác vụ` : '● chờ lãnh đạo / bước 4' };
  }
  if (d.cv || d.don) return { trangThai: 'dang', buoc: 'Bước 2: nhập đơn' };
  if (d.tn || d.sbn || d.tnClick) return { trangThai: 'dang', buoc: 'Bước 1: đã tiếp nhận' };
  return { trangThai: 'dang', buoc: '' };
}

// ---------------- kênh nối: bộ máy hỏi app ----------------
function taoXuLy(ctx, bd, banDo) {
  return async (m) => {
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
        ctx.batChoBan(m.thongDiep || 'trang cần bạn xem', m.tb ? String(m.tb) : '');
        return { ok: true };
      case 'vt-het-cho':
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

// trang còn bộ máy của lần mở app trước (app bị tắt ngang): lần chạy dở ở đó chờ câu trả lời của app đã mất, không bao giờ xong
// → tải lại trang cho sạch; bộ máy đọc lại màn hình + dấu tiến độ rồi làm tiếp
async function donBoMayCu(trang) {
  const contextId = await trang._ctxRieng(trang.mainFrameId);
  const r = await trang.send('Runtime.evaluate', { expression: "window.__vtPhien || (window.__vtBL ? 'cu' : '')", contextId, returnByValue: true });
  const p = r.result && r.result.value;
  if (p && p !== PHIEN) await trang.taiLai();
}

const HET_TRANG = /mất kết nối trình duyệt|Session with given id not found|Target closed/i;

async function chayLuong(ctx) {
  if (!coBoMay()) throw new Error('chưa có bộ máy Bắc Lũng (tu-dong/trang/bo-may-bl.js) – bản app này chưa chạy được quy trình');
  const trang = ctx.trang;
  const bd = new BoDien(trang, { tocDo: 1 });
  trang.thuVienKhungChinh = maBoMay();
  const banDo = new Map();
  bd.xuLyKhac = taoXuLy(ctx, bd, banDo);
  // dấu tiến độ cũ → trạng thái trên bảng (vd. TB ◐ bước 4 từ file); khóa giao mới ở mỗi lần giao → bộ máy biết đây là bản mới của app,
  // không giữ bản che / bản cũ còn trong trang
  const nhan = (t) => {
    const cu = ctx.dau(t.so);
    const d = { ...(rong(cu) ? dauBanDau(t) : cu), giao: Date.now() };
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
      if (ctx.dung() || ctx.dungAnToan()) break; // dừng an toàn: lần chạy vừa rồi đã xong trọn
      if (trang.dong) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở Chrome các luồng” rồi Chạy lại');
      for (const t of ctx.nhom()) if (DUNG_NHOM.has(ctx.tt(t.so).trangThai)) { ctx.boKhoiNhom(t.so); tamHoan.add(t.so); }
      const conViec = ctx.nhom().filter((t) => !['cho-ld', 'cho-file'].includes(ctx.tt(t.so).trangThai)).length;
      if (conViec < NHOM && ctx.con()) ctx.nhanThem(NHOM - conViec).forEach(nhan);
      // hết việc khác: TB bộ máy tự ⏸ trong lượt này (vướng một bước, không phải việc cần bạn) → thử lại mỗi TB một lần
      if (!ctx.con() && ctx.nhom().every((t) => ['cho-ld', 'cho-file'].includes(ctx.tt(t.so).trangThai))) {
        for (const so of tamHoan) {
          const t = ctx.tatCa().find((x) => x.so === so);
          const { hoan, ...d } = ctx.dau(so) || {};
          if (!t || daThuLai.has(so) || ctx.tt(so).trangThai !== 'kiem-tay' || ctx.tt(so).vanDe === 'đổi tay' || !hoan || hoan.ask || d.tnClick || !/^🤖 (vướng|đứng|dừng)/u.test(hoan.lyDo || '')) continue;
          daThuLai.add(so);
          tamHoan.delete(so);
          ctx.luuDau(so, d);
          ctx.capNhatTb(so, { trangThai: 'chua', vanDe: '' });
          ctx.nhanLai(so);
          nhan(t);
          ctx.log('Hết việc khác – thử lại TB đã tạm hoãn (một lần)', so);
        }
      }
      if (!ctx.nhom().length) break;
      const tatCa = ctx.tatCa();
      const nhom = ctx.nhom();
      const cfg = {
        cauHinh: { blCV: ctx.caiDat.blCV || '', blLD: ctx.caiDat.blLD || '', tocDo: 1 },
        data: tatCa.map((t) => (ctx.cuaToi(t.so) ? { ...sangX(t), giao: (ctx.dau(t.so) || {}).giao || 0 } : sangX(t))),
        dau: Object.fromEntries(tatCa.map((t) => {
          const d = rong(ctx.dau(t.so)) ? dauBanDau(t) : ctx.dau(t.so);
          return [t.so, ctx.cuaToi(t.so) ? { ...d, giao: (ctx.dau(t.so) || {}).giao || 0 } : cheDau({ ...d, ...(d.ld ? { ld: d.ldBy === 'csv' ? 1 : d.ld } : {}) })];
        })),
        file: Object.fromEntries(nhom.map((t) => [t.so, moTaFile(t, banDo)])),
      };
      let kq;
      try {
        const b = await trang.chay((c, dk, p) => { window.__vtPhien = p; window.__vtDk = dk; return window.__vtBL.batDau(c); }, [cfg, ctx.dk(), PHIEN], { thoiGian: 60000 });
        if (!b || !b.ok) {
          if (++loiNap >= 10) throw new Error('bộ máy không khởi động được: ' + ((b && b.why) || 'không trả lời'));
          await ctx.ngu(1000);
          continue;
        }
        loiNap = 0;
        if (batLai) { await trang.chay(() => window.__vtBL.batTuDong()); batLai = false; }
        kq = await trang.chay(() => window.__vtBL.tick(), [], { thoiGian: 60 * 60 * 1000 });
      } catch (e) {
        const m = (e && e.message) || String(e);
        if (trang.dong || HET_TRANG.test(m)) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở Chrome các luồng” rồi Chạy lại');
        if (/bộ máy không khởi động|nạp bộ máy quy trình lỗi|nạp thư viện trang lỗi/.test(m)) throw e;
        // trang chuyển / tải lại giữa chừng → thế giới riêng mất, lần sau nạp lại bộ máy rồi làm tiếp
        kq = { kq: 'mat-trang', thongDiep: m };
        await ctx.ngu(1500);
      }
      if (!kq) kq = { kq: 'nghi' };
      const so = kq.tb && ctx.cuaToi(String(kq.tb)) ? String(kq.tb) : '';
      if (kq.loiGhi) ctx.baoLoi('Không lưu được tiến độ: ' + kq.loiGhi, so);
      if (kq.tatTuDong) {
        // bộ ngắt của bộ máy (5 TB liên tiếp vướng / thiếu phần chạy) → dừng mọi luồng, chờ bạn xem rồi bấm Tiếp tục
        ctx.tamDungTatCa(kq.thongDiep || 'bộ máy đã tự tắt vì nhiều TB liên tiếp vướng');
        batLai = true;
        continue;
      }
      if (kq.kq === 'loi') {
        if (!/Đã dừng theo yêu cầu/.test(kq.thongDiep || '')) ctx.loi(kq.thongDiep || 'lỗi', so);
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
    if (!trang.dong) await trang.chay(() => { window.__vtDk = { dung: true, tamDung: false }; return 1; }, [], { thoiGian: 3000 }).catch(() => {});
    bd.dong();
  }
}

module.exports = { TRANG_GIA_LAP, kiemPhien, chayLuong, sangX, trangThaiTuDau, moTaFile };
