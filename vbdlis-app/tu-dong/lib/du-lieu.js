'use strict';
// Nạp + kiểm dữ liệu TB Xã Bắc Lũng – theo đặc tả spec-du-lieu.md (bộ luật P01…P45, thêm P46 04.12-48; P09, P10 giữ nghĩa như app mẫu):
//  - file dữ liệu: CSV (UTF-16 / UTF-8 / windows-1258; Tab ; ,) hoặc XLSX cùng cột (TB, Dòng, Tiến độ, Họ tên, … = du-lieu.csv của skill);
//  - gom TB: ô TB trống = TB hàng trên; Dòng n / c / t (Người nộp / Chủ / Thửa); chuẩn hoá CCCD, năm sinh, giới tính, diện tích…;
//  - thư mục file ký số: CHUACOGIAY_07498_<tờ>_<thửa>-TB_signed.pdf / …-don_signed.pdf (skill) hoặc tên gốc TBT <tờ>_<thửa>.pdf,
//    DDK.pdf, DDK <tờ>_<thửa>.pdf → ghép theo thửa (mỗi tờ|thửa thuộc đúng một TB); đã ký = PDF có chữ ký số (tên chỉ để cảnh báo);
//  - mức: loi-cung (chặn bước ghi ở `chan`) / chuan-hoa (app tự sửa) / canh-bao (vẫn chạy).
const fs = require('node:fs');
const path = require('node:path');
const { tuTienDo, dauTuFile } = require('./buoc');
const { docBangTinh, docCsv } = require('./bang-tinh');
const { P: DUONG, docJson, ghiJson } = require('./duong-dan');
const CMND_THAY = '033205007296'; // số dùng thay cho chủ chỉ có CMND – không suy năm sinh / giới tính từ số này

const BL = {
  MA_XA: '07498',
  PHUONG: 'Xã Bắc Lũng (xã Yên Sơn - huyện Lục Nam cũ)',
  QUY_TRINH: 'XA_KH2959',
  GIAY_TO: 'Đơn đăng ký+GT',
  THOI_HAN: '50 năm kể từ ngày cấp Giấy chứng nhận',
  NGUON_GOC: 'Nhà nước giao đất không thu tiền sử dụng đất',
  SBN_TIEN_TO: 'KH 2959.07498.',
};

// số biên nhận Xã Bắc Lũng (như BL_SO_SRC của bộ máy, tiện ích 1.22.16): 15 chữ số VBDLIS cấp · KH 2959.07498.<tờ>.<thửa>-… · số cũ người khác gõ tay
// “KH.2959.<tờ>.<thửa>”, “KH2959.<tờ>.<thửa>”; (04/12) cả số gõ sai trên chính VBDLIS: “KH259.07498.…”, “KH2959.077498.…”,
// “KH2929.<tờ>.<thửa>”; mã xã khác (07777…) không nhận
const SO_BL = /(?<!\d)7498\d[\s.-]?20\d{2}[\s.-]?\d{6}(?!\d)|kh[\s.]*2\d{2,3}\.(?:0*7+498\.?\d|\d{1,3}\.\d)[\d.-]*/i;
const SO_KH_BL = /^kh\s*2959\.07498\.\d/i; // số kiểu Việt Yên của Bắc Lũng – bảng điền tìm hồ sơ theo số này
const daCoHoSo = (t) => /^buoc[2-5]$/.test(t.tienDo); // cột Tiến độ ghi hồ sơ đã có trên VBDLIS

const boDau = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const fold = (s) => boDau(s).toLowerCase().replace(/\s+/g, ' ').trim();
const xlNorm = (s) => boDau(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const xlText = (s) => String(s == null ? '' : s).replace(/^="(.*)"$/s, '$1').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const xlNum = (s) => { const t = xlText(s); return /^\d+\.0+$/.test(t) ? t.replace(/\.0+$/, '') : t; };
const idNorm = (s) => String(s || '').replace(/^0+(?=\d)/, '');
const cuoi4 = (s) => (String(s || '').length >= 4 ? '…' + String(s).slice(-4) : '');

const COT = [
  ['tb', 'TB', ['so tb', 'tb so', 'so thong bao']],
  ['dong', 'Dòng', ['loai dong']],
  ['tienDo', 'Tiến độ', []],
  ['hoTen', 'Họ tên', ['ho va ten', 'ten']],
  ['namSinh', 'Năm sinh', []],
  ['gioiTinh', 'Giới tính', []],
  ['loaiGiayTo', 'Loại giấy tờ', []],
  ['soGiayTo', 'Số giấy tờ', ['so cccd', 'cccd', 'so dinh danh']],
  ['noiCap', 'Nơi cấp', []],
  ['soTo', 'Số tờ', ['to', 'to ban do', 'so to ban do']],
  ['soThua', 'Số thửa', ['thua', 'thua so']],
  ['dienTich', 'Diện tích', ['dien tich m2']],
  ['dienTichPL', 'Diện tích PL', []],
  ['mdsd', 'MĐSD', ['muc dich', 'muc dich su dung', 'loai dat', 'mdsd cap giay']],
  ['nguonGoc', 'Nguồn gốc', ['nguon goc dat']],
  ['thoiHan', 'Thời hạn', ['thoi han sd']],
  ['diaChi', 'Địa chỉ', ['dia chi thua']],
  ['soBienNhan', 'Số biên nhận', ['so bn']],
  // 04.12-47: ngày ghi trên thông báo TBXN (Việt Yên: file TBXN là ảnh quét, app không đọc được chữ) – cho cột Ngày thông báo của file Xuất Excel
  ['ngayThongBao', 'Ngày thông báo', ['ngay tb', 'ngay tbxn', 'ngay thong bao xac nhan']],
  ['diaChiTaiSan', 'Địa chỉ tài sản', []],
  ['giayTo', 'Giấy tờ', []],
  ['ghiChu', 'Ghi chú', []],
  ['phuongXa', 'Phường/Xã', []],
  ['quyTrinh', 'Quy trình', []],
  ['dieuKienCapGiay', 'Điều kiện cấp giấy', []],
  ['dangKyLanDau', 'Đăng ký lần đầu', []],
  ['loaiDoiTuong', 'Loại đối tượng', []],
  ['danToc', 'Dân tộc', []],
  ['quocTich', 'Quốc tịch', []],
  ['canXem', 'Cần xem', []],
];
const TEN_COT = new Map();
for (const [k, nhan, khac] of COT) for (const t of [xlNorm(nhan), ...khac]) TEN_COT.set(t, k);
const O_TB = ['soBienNhan', 'ngayThongBao', 'diaChiTaiSan', 'giayTo', 'ghiChu', 'phuongXa', 'quyTrinh', 'dieuKienCapGiay', 'dangKyLanDau', 'tienDo', 'nguonGoc', 'thoiHan'];

// ---------------- đọc file dữ liệu ----------------
function giaiMaVanBan(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.subarray(2).toString('utf16le');
  if (buf[0] === 0xfe && buf[1] === 0xff) { const b = Buffer.from(buf.subarray(2, 2 + ((buf.length - 2) & ~1))); b.swap16(); return b.toString('utf16le'); }
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.subarray(3).toString('utf8');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch {}
  try { return new TextDecoder('windows-1258').decode(buf); } catch {}
  return buf.toString('latin1');
}

function timTieuDe(dong) {
  for (let i = 0; i < Math.min(15, dong.length); i++) {
    const ks = new Set(dong[i].map((c) => TEN_COT.get(xlNorm(xlText(c)))));
    if (ks.has('tb') && ks.has('dong')) return i;
  }
  return -1;
}

function docDong(file) {
  const ten = path.basename(file);
  if (/\.json$/i.test(file)) throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: là file JSON – dùng file du-lieu.csv`);
  let buf;
  try { buf = fs.readFileSync(file); } catch (e) {
    throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: ${/EBUSY|EPERM/.test(e.code) ? 'file đang mở trong Excel – đóng file' : e.message}`);
  }
  if (buf[0] === 0xd0 && buf[1] === 0xcf) throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: là file Excel cũ (.xls) – lưu thành .xlsx hoặc CSV UTF-8`);
  if (buf[0] === 0x50 && buf[1] === 0x4b) {
    let trang;
    try { trang = docBangTinh(file, buf); } catch (e) {
      throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: ${/xlsb/.test(e.message) ? e.message : `file hỏng hoặc chép dở (${e.message}) – mở bằng Excel rồi lưu lại`}`);
    }
    const co = trang.filter((t) => !t.an && timTieuDe(t.dong) >= 0);
    if (co.length > 1) throw new Error(`P01 – file “${ten}” có ${co.length} trang tính cùng có cột TB + Dòng (${co.map((t) => '“' + t.ten + '”').join(', ')}) – để lại một trang, xóa hoặc ẩn trang cũ`);
    const t = co[0] || trang.find((x) => !x.an) || trang[0];
    return { dong: (t && t.dong) || [], trang: co[0] ? co[0].ten : '' };
  }
  const chu = giaiMaVanBan(buf);
  let dong = docCsv(chu);
  if (timTieuDe(dong) < 0) for (const s of ['\t', ';', ',']) { const d = docCsv(chu, s); if (timTieuDe(d) >= 0) { dong = d; break; } }
  return { dong, trang: '' };
}

// ---------------- chuẩn hoá ô ----------------
function xlId(s, loai) {
  let t = xlText(s);
  if (!t) return { v: '' };
  if (/^\d+(\.\d+)?e\+?\d+$/i.test(t)) return { v: t, soMu: true };
  t = /^\d+\.0+$/.test(t) ? t.replace(/\.0+$/, '') : t.replace(/[\s.-]/g, ''); // 001.090.012.000 là dấu chấm ngăn nhóm, không phải .000
  if (/^\d{11}$/.test(t) && (!loai || /can cuoc/.test(xlNorm(loai)))) return { v: '0' + t, them0: true };
  return { v: t };
}

function cccdInfo(so) {
  if (!/^\d{12}$/.test(so) || so === CMND_THAY) return null;
  const d = +so[3];
  if (d > 3) return null;
  return { namSinh: String((d < 2 ? 1900 : 2000) + parseInt(so.slice(4, 6), 10)), gioiTinh: d % 2 === 0 ? 'Nam' : 'Nữ' };
}

function normArea(s) {
  const t = xlText(s).replace(/\s/g, '').replace(/m(²|2)$/i, '');
  if (!t) return { v: '', loi: 'chưa có diện tích' };
  if (/^\d+$/.test(t)) return +t > 0 ? { v: t } : { v: t, loi: `diện tích “${t}” không phải số dương` };
  if (/^\d+\.\d+$/.test(t)) return /^\d{1,3}\.\d{3}$/.test(t) ? { v: t, loi: `diện tích “${t}” – không rõ dấu chấm là hàng nghìn hay thập phân, sửa lại (vd 1225 hoặc 1.2)` } : { v: t };
  if (/^\d+,\d+$/.test(t)) return /^\d{1,3},\d{3}$/.test(t) ? { v: t, loi: `diện tích “${t}” – không rõ dấu phẩy là hàng nghìn hay thập phân` } : { v: t.replace(',', '.'), doiPhay: true };
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(t)) return { v: t.replace(/\./g, '').replace(',', '.'), doiPhay: true };
  if (/^\d{1,3}(,\d{3})+\.\d+$/.test(t)) return { v: t.replace(/,/g, '') };
  if (/^\d{1,3}(\.\d{3}){2,}$/.test(t)) return { v: t, loi: `diện tích “${t}” – không rõ dấu chấm là hàng nghìn hay thập phân` };
  return { v: t, loi: `diện tích “${t}” không phải số dương` };
}

function loaiDong(v, hang) {
  const n = xlNorm(v);
  if (!n) {
    if (hang.soTo || hang.soThua || hang.dienTich || hang.mdsd) return 'thua';
    if (hang.hoTen || hang.soGiayTo || hang.namSinh) return 'chu';
    return 'tb';
  }
  if (/^nguoi nop/.test(n) || /^(nop|nn|n)$/.test(n)) return 'nop';
  if (/^(tb|ho so|chung)$/.test(n)) return 'tb';
  if (/^chu\s*\d*\b/.test(n) && !/^chung/.test(n) || /^c\s*\d*$/.test(n)) return 'chu';
  if (/^thua\s*\d*\b/.test(n) || /^t\s*\d*$/.test(n)) return 'thua';
  return null;
}

const thon = (dc) => {
  for (const p of String(dc || '').split(',')) { const s = p.trim(); if (/^thon\s+\S/.test(fold(s))) return s; }
  return '';
};
// [app] 04.12-48 (trang thật 05/12 17:51, TB 12232b: địa chỉ “Trung Lan, xã Bắc Lũng, Bắc Ninh” – thiếu chữ “Thôn”, bảng điền / bộ máy Bắc Lũng
// không lấy được thôn → “dữ liệu chưa đủ cho bước nhập đơn”, ⏸): địa chỉ Bắc Lũng mà đoạn đầu chỉ là tên riêng (chữ, 1–4 tiếng) ngay trước
// “xã Bắc Lũng” ở địa chỉ người nộp / chủ (nơi ở) → thêm “Thôn ” như các TB khác (“Thôn Trung Lan, xã Bắc Lũng”); địa chỉ thửa không đụng
// (thường là tên xứ đồng: “Cửa Nghè, xã Bắc Lũng”). Tên thôn vẫn được đối chiếu danh mục Tổ dân phố của trang
// (không có trong danh mục thì 🤖 dừng báo rõ, không chọn bừa). Đoạn đầu là số nhà / xóm / tổ / khu / đơn vị hành chính thì để nguyên.
const DV_DAU = /^(xa|phuong|thi tran|thi xa|huyen|quan|tinh|thanh pho|tp)\b/;
const THON_DAU = /^(thon|xom|tdp|to dan pho|to|khu pho|khu|ban|lang|ap|doi|cum|so|ngo|ngach|duong|pho)\b/;
function themThonBl(dc) {
  const s = String(dc == null ? '' : dc);
  const i = s.indexOf(',');
  if (i < 0 || !/^xa bac lung\b/.test(fold(s.slice(i + 1)))) return s;
  const a = s.slice(0, i).normalize('NFC').replace(/\s+/g, ' ').trim();
  const fa = fold(a);
  if (!fa || !/^[a-z ]+$/.test(fa) || fa.split(' ').length > 4 || DV_DAU.test(fa) || THON_DAU.test(fa)) return s;
  return 'Thôn ' + a + s.slice(i);
}

// ---------------- file ký số ----------------
const normTen = (s) => boDau(s).toLowerCase().replace(/\s+/g, ' ').trim();
const RE_CHUA = /^chua\s*co\s*giay[\s_-]*(\d{4,6})[\s_-]+(\d+)[\s_-]+(\d+)(?:[\s_.-]*(tb|don|gt))?((?:[\s_-]*signed)*)[\s_-]*(\(\s*\d+\s*\))?$/;

// (02/12 – “Làm y Việt Yên”, chỉ phần đính file) “KH 2959.07498.41.101-41.102.DDK.pdf / .TBXN.pdf” → { kh: true, loai: 'ddk' | 'tbxn', pairs: ['41|101', …] }
function nhanDangKh(n) {
  const m = /kh\s*2959\.07498\.([\d.-]+)/.exec(n);
  if (!m) return null;
  const tu = ' ' + n.replace(/[^a-z0-9]+/g, ' ') + ' ';
  const loai = / ddk | don dang ky /.test(tu) ? 'ddk' : / tbxn | thong bao xac nhan /.test(tu) ? 'tbxn' : '';
  const pairs = [...new Set(m[1].replace(/[.-]+$/, '').split('-').map((p) => p.split('.').filter(Boolean)).filter((p) => p.length === 2).map(([to, th]) => idNorm(to) + '|' + idNorm(th)))];
  return loai && pairs.length ? { kh: true, loai, pairs } : null;
}
function nhanDangFile(ten) {
  const n = normTen(ten.replace(/\.pdf$/i, ''));
  const kh = nhanDangKh(n);
  if (kh) return kh;
  let m = RE_CHUA.exec(n);
  if (m) {
    const soSigned = (m[5].match(/signed/g) || []).length;
    const loai = m[4] || (soSigned ? 'don' : '');
    if (!loai) return null;
    return { loai, maXa: m[1], to: idNorm(m[2]), thua: idNorm(m[3]), tenKy: soSigned > 0, banSao: soSigned >= 2 || !!m[6] };
  }
  if ((m = /^tbt\s*(\d+)[\s_-]+(\d+)(\s*\(\s*\d+\s*\))?$/.exec(n))) return { loai: 'tb', to: idNorm(m[1]), thua: idNorm(m[2]), tho: true, banSao: !!m[3] };
  if ((m = /^ddk\s*(\d+)[\s_-]+(\d+)(\s*\(\s*\d+\s*\))?$/.exec(n))) return { loai: 'don', to: idNorm(m[1]), thua: idNorm(m[2]), tho: true, banSao: !!m[3] };
  if (/^ddk(\s*\(\s*\d+\s*\))?$/.test(n)) return { loai: 'don', thuMuc: true, tho: true, banSao: /\(/.test(n) };
  if (/^giay to\b/.test(n)) return { loai: 'gt', tho: true };
  return null;
}

// PDF: có mở đầu %PDF-, có chữ ký số (/ByteRange + /Sig | adbe.pkcs7 | ETSI.CAdES) – đọc đầu + cuối file lớn; nhớ theo cỡ + giờ sửa
// (chữ ký thường nằm ngay đầu file: đọc 256 KB đầu → 1 MB cuối → cả file). Nhớ trên đĩa: mở lại app không đọc lại
const TEP_NHO = path.join(DUONG.TU_DONG, 'pdf-ky.json');
const boNhoPdf = new Map(Object.entries(docJson(TEP_NHO, {}) || {}));
let nhoDoi = false;
function luuNhoPdf() {
  if (!nhoDoi) return;
  nhoDoi = false;
  try { ghiJson(TEP_NHO, Object.fromEntries([...boNhoPdf].slice(-20000))); } catch {}
}
async function xemPdf(file, st) {
  const k = file + '|' + st.size + '|' + st.mtimeMs;
  if (boNhoPdf.has(k)) return boNhoPdf.get(k);
  const kq = { pdf: false, ky: false };
  try {
    const fd = await fs.promises.open(file, 'r');
    try {
      const doc = async (vt, n) => { const b = Buffer.alloc(Math.max(0, n)); const { bytesRead } = await fd.read(b, 0, b.length, Math.max(0, vt)); return b.subarray(0, bytesRead).toString('latin1'); };
      const coKy = (txt) => (/\/ByteRange\s*\[/.test(txt) && /\/(Sig|DocTimeStamp)\b/.test(txt)) || /adbe\.pkcs7|ETSI\.CAdES/.test(txt);
      const dau = await doc(0, Math.min(st.size, 256 * 1024));
      kq.pdf = dau.startsWith('%PDF-');
      kq.ky = kq.pdf && coKy(dau);
      if (kq.pdf && !kq.ky && st.size > dau.length) {
        kq.ky = coKy(await doc(st.size - 1024 * 1024, Math.min(st.size, 1024 * 1024)));
        if (!kq.ky && st.size <= 80 * 1024 * 1024) kq.ky = coKy(await doc(0, st.size));
      }
    } finally { await fd.close(); }
  } catch { return kq; } // file đang bị giữ – không nhớ, lần sau đọc lại
  nhoDoi = true;
  boNhoPdf.set(k, kq);
  return kq;
}

function quetThuMuc(goc) {
  const out = [];
  const di = (d, sau) => {
    if (sau > 6) return;
    let ds;
    try { ds = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of ds) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) di(p, sau + 1);
      else if (/\.pdf$/i.test(e.name)) {
        let st;
        try { st = fs.statSync(p); } catch { continue; }
        out.push({ path: p, ten: e.name, thuMuc: d, size: st.size, st });
      }
    }
  };
  di(goc, 0);
  return out;
}

// đọc file dữ liệu → Map số TB → { hang, nguoiNop, chu, thua, o… } (chưa chuẩn hoá; dùng chung hai đơn vị)
function docTb(file, kt, dem) {
  const { dong, trang } = docDong(file);
  const ten = path.basename(file);
  const iDau = timTieuDe(dong);
  if (iDau < 0) {
    if (dong.slice(0, 10).some((r) => r.some((c) => /trang thai/.test(xlNorm(c))))) throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: đây là file tiến độ`);
    throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: không thấy hàng tiêu đề có cột “TB” và “Dòng” – dùng file du-lieu.csv do skill tạo`);
  }
  const cot = dong[iDau].map((c) => TEN_COT.get(xlNorm(xlText(c))) || null);

  const tbMap = new Map();
  let tbTruoc = '';
  let mau = false;
  let tbDongTruoc = ''; // TB của hàng có dữ liệu ngay trước – phát hiện nhóm hàng tách rời (P04)
  for (let i = iDau + 1; i < dong.length; i++) {
    const r = dong[i];
    const h = {};
    cot.forEach((k, j) => {
      if (!k || k === 'canXem' || h[k] != null) return;
      const goc = String(r[j] == null ? '' : r[j]);
      const v = xlText(goc);
      if (v !== goc.trim()) dem.P35++;
      if (v) h[k] = v;
    });
    if (!Object.keys(h).length) continue;
    const viTri = 'hàng ' + (r.hang || i + 1);
    let so = h.tb ? xlNum(h.tb).replace(/^tb\s*/i, '') : '';
    if (so) {
      mau = /^(vd|mau|vi du)$/.test(xlNorm(so));
      if (/^\d+$/.test(so) && so !== idNorm(so)) { so = idNorm(so); dem.P35++; }
      tbTruoc = so;
    } else so = tbTruoc;
    if (mau) { dem.P43mau++; continue; }
    if (!so) { kt('P03', 'loi-cung', '', viTri, `P03 – ${viTri}: thiếu số TB – bỏ hàng`); continue; }
    if (!tbMap.has(so)) tbMap.set(so, { so, hang: [], nhom: 0, nguoiNop: null, chu: [], thua: [], o: {}, khacNhau: new Set(), loiDong: [] });
    const tb = tbMap.get(so);
    if (tbDongTruoc !== so) tb.nhom++;
    tbDongTruoc = so;
    tb.hang.push(r.hang || i + 1);
    if (!xlText(h.dong)) dem.P43doan++;
    const loai = loaiDong(h.dong, h);
    if (!loai) { tb.loiDong.push(`${viTri}: cột Dòng ghi “${h.dong}”`); continue; }
    // [app] 04.12-48: P46 – chỉ địa chỉ người nộp / chủ (nơi ở); địa chỉ thửa thường là tên xứ đồng (“Cửa Nghè, xã Bắc Lũng”) – để nguyên
    if ((loai === 'nop' || loai === 'chu') && h.diaChi) {
      const m = themThonBl(h.diaChi);
      if (m !== h.diaChi) { h.diaChi = m; (dem.P46 || (dem.P46 = new Set())).add(so); }
    }
    for (const k of O_TB) {
      if (!h[k] || (k === 'nguonGoc' || k === 'thoiHan')) continue;
      if (tb.o[k] == null) tb.o[k] = h[k];
      else if (tb.o[k] !== h[k]) tb.khacNhau.add(k);
    }
    if (loai === 'nop') tb.nguoiNop = { hoTen: h.hoTen || '', soGiayTo: h.soGiayTo || '', diaChi: h.diaChi || '', viTri };
    else if (loai === 'chu') tb.chu.push({ hoTen: h.hoTen || '', namSinh: h.namSinh || '', gioiTinh: h.gioiTinh || '', loaiGiayTo: h.loaiGiayTo || '', soGiayTo: h.soGiayTo || '', noiCap: h.noiCap || '', diaChi: h.diaChi || '', ...(h.loaiDoiTuong ? { loaiDoiTuong: h.loaiDoiTuong } : {}), ...(h.danToc ? { danToc: h.danToc } : {}), ...(h.quocTich ? { quocTich: h.quocTich } : {}), viTri });
    else if (loai === 'thua') {
      let soTo = xlNum(h.soTo);
      let soThua = xlNum(h.soThua);
      if (/^\d+$/.test(soTo) && soTo !== idNorm(soTo)) { soTo = idNorm(soTo); dem.P35++; }
      if (/^\d+$/.test(soThua) && soThua !== idNorm(soThua)) { soThua = idNorm(soThua); dem.P35++; }
      tb.thua.push({ soTo, soThua, dienTich: h.dienTich || '', dienTichPL: h.dienTichPL || '', mdsd: h.mdsd || '', nguonGoc: h.nguonGoc || '', thoiHan: h.thoiHan || '', diaChi: h.diaChi || '', viTri });
    }
  }
  if (!tbMap.size) throw new Error(`P01 – không đọc được file dữ liệu “${ten}”: không có hàng dữ liệu TB nào`);
  if (dem.P46 && dem.P46.size) {
    const ds = [...dem.P46];
    kt('P46', 'chuan-hoa', '', '', `P46 – thêm chữ “Thôn” trước tên thôn ở địa chỉ thiếu chữ này (vd. “Trung Lan, xã Bắc Lũng” → “Thôn Trung Lan, xã Bắc Lũng”) – ${ds.length} TB: ${ds.slice(0, 12).join(', ')}${ds.length > 12 ? '…' : ''}`);
  }
  return { tbMap, trang };
}

// ---------------- nạp + kiểm ----------------
// sua: Map số TB → ô app đã ghi lúc chạy (số biên nhận, thửa sau khi tách); tbMoi: TB bộ máy đã tách thêm
// kieuDaLam: Map số TB → 'vy' | 'cu' (TB đã bắt đầu làm theo cách nào thì giữ cách đó). coGt: TB đã từng có file giấy tờ (CCCD) riêng
async function nap({ file, thuMucFile, sua = new Map(), tbMoi = [], kieuDaLam = new Map(), coGt = new Set() }) {
  if (!file) return { tb: [], kiemTra: [], tongHop: { loiCung: 0, chuanHoa: 0, canhBao: 0 } };
  if (!fs.existsSync(file)) throw new Error('P01 – không thấy file dữ liệu: ' + file);
  const kiemTra = [];
  // chan: các bước bị chặn khi mức loi-cung ('b1' tiếp nhận, 'b2' nhập đơn, 'b4' hoàn tất)
  const kt = (ma, muc, so, viTri, noiDung, chan = ['b1', 'b2', 'b4']) => kiemTra.push({ ma, muc, so: so || '', viTri: viTri || '', noiDung, chan: muc === 'loi-cung' ? chan : [] });
  const dem = { P35: 0, P36: 0, P43mau: 0, P43doan: 0 };

  const { tbMap, trang } = docTb(file, kt, dem);

  // P02 – sai đơn vị (cả file)
  const ds0 = [...tbMap.values()];
  const khacXa = ds0.filter((t) => t.o.phuongXa && !/bac lung/.test(fold(t.o.phuongXa)));
  const coBL = ds0.some((t) => /bac lung/.test(fold(t.o.phuongXa || '')));
  const khacSo = ds0.filter((t) => /(^|[^a-z])kh[\s.]*\d/.test(fold(t.o.soBienNhan)) && !SO_BL.test(fold(t.o.soBienNhan)));
  const dcDat = ds0.flatMap((t) => [t.o.diaChiTaiSan, ...t.thua.map((x) => x.diaChi)]).map(fold).filter(Boolean);
  const vietYen = !coBL && dcDat.some((d) => /viet yen/.test(d)) && !dcDat.some((d) => /bac lung/.test(d));
  if (khacXa.length || khacSo.length || vietYen) {
    const cot2 = khacXa.length ? 'cột Phường/Xã' : khacSo.length ? 'cột Số biên nhận' : 'địa chỉ đất';
    const sos = (khacXa.length ? khacXa : khacSo.length ? khacSo : ds0).slice(0, 5).map((t) => t.so).join(', ');
    throw new Error(`P02 – đây không phải dữ liệu Xã Bắc Lũng (${cot2} của đơn vị khác – TB ${sos}) – không nạp`);
  }

  // dựng + chuẩn hoá + kiểm từng TB
  const ds = [];
  const tuDien = { P38: [], P39: [], P40: [], P41: [] };
  for (const tb of tbMap.values()) {
    const o = tb.o;
    const so = tb.so;
    const t = {
      so,
      hang: tb.hang,
      tienDo: '',
      soBienNhan: o.soBienNhan || '',
      diaChiTaiSan: o.diaChiTaiSan || '',
      giayTo: (o.giayTo || '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean),
      ghiChu: o.ghiChu || '',
      phuongXa: o.phuongXa || '',
      quyTrinh: o.quyTrinh || '',
      nguoiNop: tb.nguoiNop,
      chu: tb.chu,
      thua: tb.thua,
      file: [],
      ...(o.ngayThongBao ? { ngayThongBao: o.ngayThongBao } : {}),
      ...(o.dieuKienCapGiay ? { dieuKienCapGiay: o.dieuKienCapGiay } : {}),
      ...(o.dangKyLanDau ? { dangKyLanDau: o.dangKyLanDau } : {}),
    };
    if (tb.nhom > 1) kt('P04', 'loi-cung', so, 'hàng ' + tb.hang[0] + '–' + tb.hang[tb.hang.length - 1], `P04 – số TB ${so} ghi ở nhiều nhóm hàng tách rời – mỗi TB một nhóm hàng liền nhau; sửa số TB`);
    for (const l of tb.loiDong) kt('P03', 'loi-cung', so, l.split(':')[0], `P03 – ${l} – không hiểu (ghi Người nộp / Chủ / Thửa hoặc n / c / t); TB ${so} chưa chạy tới khi sửa`);
    for (const k of tb.khacNhau) tuDien.P40.push(`${so} (ô ${(COT.find((x) => x[0] === k) || [])[1] || k} ghi khác nhau – lấy hàng đầu)`);
    if (!/^\d+$/.test(so)) kt('P05', 'canh-bao', so, '', `P05 – TB ${so}: số TB không phải số – kiểm lại (Bắc Lũng: số TB = Số TB của thửa đầu)`);

    // tiến độ
    const td = fold(o.tienDo);
    if (td) {
      t.tienDo = tuTienDo(o.tienDo, fold); // Bước 1…5, ✓ Xong, ⏸, “làm từ bước 1”
      if (!t.tienDo) kt('P32', 'canh-bao', so, '', `P32 – TB ${so}: cột Tiến độ “${o.tienDo}” không hiểu – bỏ qua (app tự xem trên VBDLIS)`);
    }

    // chủ
    for (const [i, c] of t.chu.entries()) {
      const id = xlId(c.soGiayTo, c.loaiGiayTo);
      c.soGiayTo = id.v;
      if (id.soMu && i === 0) kt('P17', 'loi-cung', so, c.viTri, `P17 – TB ${so}: số CCCD chủ hộ bị Excel đổi thành số mũ – định dạng cột Số giấy tờ là Văn bản (Text) rồi gõ lại`, ['b2']);
      if (id.them0) kt('P37', 'chuan-hoa', so, c.viTri, `P37 – TB ${so} chủ ${i + 1}: số giấy tờ thiếu số 0 đầu (Excel bỏ mất) – đã thêm`);
      const nap0 = [];
      let nsSai = '';
      const lt = fold(c.loaiGiayTo);
      if (lt === 'cc') c.loaiGiayTo = 'Căn cước';
      else if (lt === 'cccd') c.loaiGiayTo = 'Căn cước công dân';
      else if (lt === 'cmnd') c.loaiGiayTo = 'Chứng minh nhân dân';
      else if (!lt && /^\d{12}$/.test(c.soGiayTo)) { c.loaiGiayTo = 'Căn cước công dân'; nap0.push('loại giấy tờ'); }
      else if (!lt && /^\d{9}$/.test(c.soGiayTo)) { c.loaiGiayTo = 'Chứng minh nhân dân'; nap0.push('loại giấy tờ'); }
      const info = cccdInfo(c.soGiayTo);
      if (c.namSinh) {
        const y = (/(\d{4})\s*$/.exec(xlNum(c.namSinh)) || [])[1];
        // ô dính số CCCD / số ngày của Excel → không lấy 4 số cuối làm năm sinh
        const gon = xlNum(c.namSinh);
        if (y && +y >= 1900 && +y <= new Date().getFullYear() && (gon === y || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(gon))) c.namSinh = y;
        else nsSai = c.namSinh;
      } else if (info) { c.namSinh = info.namSinh; nap0.push('năm sinh'); }
      const gt = fold(c.gioiTinh);
      if (gt) c.gioiTinh = /^nam/.test(gt) ? 'Nam' : /^nu/.test(gt) ? 'Nữ' : c.gioiTinh;
      else if (info) { c.gioiTinh = info.gioiTinh; nap0.push('giới tính'); }
      if (nsSai) kt('P18', i ? 'canh-bao' : 'loi-cung', so, c.viTri, `P18 – TB ${so} chủ ${i + 1}: năm sinh “${/\d{9,}/.test(nsSai) ? 'dãy số dài' : nsSai}” không hợp lệ – kiểm lại, ghi 4 chữ số`, ['b2']);
      if (info && c.namSinh && !nsSai && info.namSinh !== c.namSinh) kt('P19', 'canh-bao', so, c.viTri, `P19 – TB ${so} chủ ${i + 1}: số CCCD ứng năm sinh ${info.namSinh}, dữ liệu ghi ${c.namSinh}`);
      if (info && /^(Nam|Nữ)$/.test(c.gioiTinh) && info.gioiTinh !== c.gioiTinh) kt('P19', 'canh-bao', so, c.viTri, `P19 – TB ${so} chủ ${i + 1}: số CCCD ứng giới tính ${info.gioiTinh}, dữ liệu ghi ${c.gioiTinh}`);
      if (!c.diaChi && t.nguoiNop && t.nguoiNop.diaChi) { c.diaChi = t.nguoiNop.diaChi; nap0.push('địa chỉ = người nộp'); }
      if (nap0.length) tuDien.P38.push(`${so} (${nap0.join(', ')})`);
    }
    // người nộp
    if (!t.nguoiNop && t.chu[0]) {
      t.nguoiNop = { hoTen: t.chu[0].hoTen, soGiayTo: t.chu[0].soGiayTo, diaChi: t.chu[0].diaChi, viTri: t.chu[0].viTri };
      tuDien.P39.push(`${so} (không có hàng Người nộp – lấy chủ 1)`);
    }
    if (t.nguoiNop) {
      const idN = xlId(t.nguoiNop.soGiayTo, '');
      t.nguoiNop.soGiayTo = idN.v;
      if (idN.them0) kt('P37', 'chuan-hoa', so, t.nguoiNop.viTri, `P37 – TB ${so} người nộp: số giấy tờ thiếu số 0 đầu (Excel bỏ mất) – đã thêm`);
      if (!t.nguoiNop.diaChi && t.chu[0]) t.nguoiNop.diaChi = t.chu[0].diaChi;
      if (!t.nguoiNop.soGiayTo) {
        const c = t.chu.find((x) => fold(x.hoTen) === fold(t.nguoiNop.hoTen));
        if (c && c.soGiayTo) { t.nguoiNop.soGiayTo = c.soGiayTo; tuDien.P39.push(`${so} (số giấy tờ người nộp theo chủ cùng tên)`); }
      }
    }
    // thửa
    const daGap = new Set();
    let doiPhay = 0;
    for (const [i, th] of t.thua.entries()) {
      const tenThua = `${th.soTo || '?'}_${th.soThua || '?'}`;
      if (!th.soTo || !th.soThua) kt('P07', 'loi-cung', so, th.viTri, `P07 – TB ${so} thửa ${i + 1}: thiếu số tờ / số thửa`);
      else if (!/^\d+$/.test(th.soTo) || !/^\d+$/.test(th.soThua)) kt('P07', 'loi-cung', so, th.viTri, `P07 – TB ${so} thửa ${i + 1}: số tờ “${th.soTo}” / số thửa “${th.soThua}” không phải số – không khớp được file và số biên nhận`);
      const k = idNorm(th.soTo) + '|' + idNorm(th.soThua);
      if (daGap.has(k)) kt('P24', 'loi-cung', so, th.viTri, `P24 – TB ${so}: thửa ${tenThua} ghi 2 lần`);
      daGap.add(k);
      const a = normArea(th.dienTich);
      th.dienTich = a.v;
      if (a.doiPhay) doiPhay++;
      if (a.loi) kt('P25', 'loi-cung', so, th.viTri, `P25 – TB ${so} thửa ${tenThua}: ${a.loi}`, ['b2']);
      if (th.mdsd) th.mdsd = th.mdsd.toUpperCase();
      if (!/^[A-Z]/.test(th.mdsd || '')) kt('P26', 'loi-cung', so, th.viTri, `P26 – TB ${so} thửa ${tenThua}: thiếu mục đích sử dụng (MĐSD)`, ['b2']);
      else if (!/^LUC\b/.test(th.mdsd)) kt('P27', 'canh-bao', so, th.viTri, `P27 – TB ${so} thửa ${tenThua}: MĐSD “${th.mdsd}” – quy trình Bắc Lũng mới chọn sẵn LUC; Thời hạn / Nguồn gốc vẫn gõ theo đất nông nghiệp`);
      th.goc = { thoiHan: th.thoiHan || '', nguonGoc: th.nguonGoc || '', dienTichPL: xlText(th.dienTichPL) }; // ô ghi trong file (TB làm như Việt Yên dùng đúng ô này)
      const khongDung = [];
      if (th.thoiHan && fold(th.thoiHan) !== fold(BL.THOI_HAN)) khongDung.push('Thời hạn');
      if (th.nguonGoc && fold(th.nguonGoc) !== fold(BL.NGUON_GOC)) khongDung.push('Nguồn gốc');
      if (xlText(th.dienTichPL)) khongDung.push('Diện tích PL');
      if (khongDung.length) kt('P30', 'canh-bao', so, th.viTri, `P30 – TB ${so} thửa ${tenThua}: ô ${khongDung.join(', ')} trong file khác mặc định Bắc Lũng – app không dùng ô này`);
      th.thoiHan = BL.THOI_HAN;
      th.nguonGoc = BL.NGUON_GOC;
      th.dienTichPL = '';
      if (!th.diaChi && t.diaChiTaiSan) th.diaChi = t.diaChiTaiSan;
    }
    if (doiPhay) kt('P36', 'chuan-hoa', so, '', `P36 – TB ${so}: đổi ${doiPhay} diện tích từ dấu phẩy sang dấu chấm (56,5 → 56.5)`);
    if (!t.diaChiTaiSan) t.diaChiTaiSan = (t.thua.find((x) => x.diaChi) || {}).diaChi || '';
    const datHang = [];
    if (!t.phuongXa) datHang.push('Phường/Xã');
    if (!t.quyTrinh) datHang.push('Quy trình');
    if (!t.giayTo.length) datHang.push('Giấy tờ');
    if (datHang.length) tuDien.P40.push(`${so} (${datHang.join(', ')})`);
    const lech = [];
    if (t.phuongXa && fold(t.phuongXa) !== fold(BL.PHUONG)) lech.push('Phường/Xã');
    if (t.quyTrinh && fold(t.quyTrinh) !== fold(BL.QUY_TRINH)) lech.push('Quy trình');
    if (t.giayTo.length && t.giayTo.map(fold).join(';') !== fold(BL.GIAY_TO)) lech.push('Giấy tờ');
    if (lech.length) kt('P30', 'canh-bao', so, '', `P30 – TB ${so}: ô ${lech.join(', ')} khác mặc định Xã Bắc Lũng – kiểm lại`);
    t.phuongXa = t.phuongXa || BL.PHUONG;
    t.quyTrinh = t.quyTrinh || BL.QUY_TRINH;
    if (!t.giayTo.length) t.giayTo = [BL.GIAY_TO];

    // người nộp, chủ hộ
    if (!t.nguoiNop || !t.nguoiNop.hoTen) kt('P16', 'loi-cung', so, '', `P16 – TB ${so}: thiếu họ tên người nộp`, ['b1']);
    if (!t.thua.length) kt('P06', 'loi-cung', so, '', `P06 – TB ${so} chưa có thửa nào – không chạy được (thêm hàng Dòng = Thửa)`);
    const c1 = t.chu[0];
    if (!c1) kt('P16', 'loi-cung', so, '', `P16 – TB ${so} chưa có chủ nào (hàng Dòng = Chủ)`, ['b2']);
    else {
      if (!c1.hoTen) kt('P16', 'loi-cung', so, c1.viTri, `P16 – TB ${so}: thiếu họ tên chủ hộ`, ['b2']);
      if (!/^\d{12}$/.test(c1.soGiayTo) && !/e\+?\d/i.test(c1.soGiayTo)) kt('P17', 'loi-cung', so, c1.viTri, `P17 – TB ${so}: số CCCD chủ hộ ${c1.soGiayTo ? 'có ' + c1.soGiayTo.length + ' chữ số' : 'trống'} – cần 12 chữ số`, ['b2']);
      const thieu = [];
      if (!c1.namSinh) thieu.push('năm sinh (4 chữ số)');
      if (!/^(Nam|Nữ)$/.test(c1.gioiTinh)) thieu.push('giới tính (Nam / Nữ)');
      if (thieu.length) kt('P18', 'loi-cung', so, c1.viTri, `P18 – TB ${so}: chủ hộ chưa có ${thieu.join(' / ')} và số CCCD không suy ra được – điền vào file`, ['b2']);
      if (t.nguoiNop && t.nguoiNop.hoTen && (fold(t.nguoiNop.hoTen) !== fold(c1.hoTen) || (t.nguoiNop.soGiayTo && c1.soGiayTo && t.nguoiNop.soGiayTo !== c1.soGiayTo)))
        kt('P23', 'canh-bao', so, '', `P23 – TB ${so}: người nộp khác chủ hộ (${fold(t.nguoiNop.hoTen) !== fold(c1.hoTen) ? 'họ tên' : 'số CCCD'}) – bước 1 gõ người nộp, bước 2 nhập chủ hộ; kiểm lại`);
    }
    if (t.chu.length > 1) kt('P22', 'canh-bao', so, '', `P22 – TB ${so} có ${t.chu.length} chủ – Bắc Lũng chỉ nhập chủ hộ (chủ 1); chủ khác bỏ qua`);
    // thôn
    const cacThon = [...new Set(t.thua.map((x) => fold(thon(x.diaChi))).filter(Boolean))];
    const thonDau = thon(t.thua.map((x) => x.diaChi).find((d) => thon(d))) || thon(c1 && c1.diaChi) || thon(t.nguoiNop && t.nguoiNop.diaChi);
    if (!thonDau) kt('P28', 'loi-cung', so, '', `P28 – TB ${so}: không lấy được thôn (Tổ dân phố) – địa chỉ thửa phải có đoạn “Thôn …” trước dấu phẩy`, ['b2']);
    else if (cacThon.length > 1 || t.thua.some((x) => !thon(x.diaChi))) kt('P29', 'canh-bao', so, '', `P29 – TB ${so}: các thửa ở ${Math.max(cacThon.length, 1)} thôn${cacThon.length > 1 ? '' : ' (có thửa không ghi thôn)'} – chọn Tổ dân phố “${thonDau}” cho chủ hộ và mọi thửa; kiểm lại`);
    // ghi chú số TB từng thửa
    const m = /so tb tung thua\s*:?\s*([\d\s,;]+)/.exec(fold(t.ghiChu));
    t.soTbTungThua = m ? m[1].split(/[\s,;]+/).filter(Boolean) : [];
    if (t.soTbTungThua.length && t.soTbTungThua.length !== t.thua.length) kt('P05', 'canh-bao', so, '', `P05 – TB ${so}: Ghi chú có ${t.soTbTungThua.length} Số TB từng thửa mà TB có ${t.thua.length} thửa – bước 4 không tách được TB khi chủ có nhiều hồ sơ`);
    else if (t.soTbTungThua.length && idNorm(t.soTbTungThua[0]) !== idNorm(so)) kt('P05', 'canh-bao', so, '', `P05 – TB ${so}: Số TB thửa đầu trong Ghi chú là ${t.soTbTungThua[0]} – khác số TB`);
    // số biên nhận
    t.sbnTheoMau = t.thua.length && t.thua.every((x) => /^\d+$/.test(x.soTo) && /^\d+$/.test(x.soThua)) ? BL.SBN_TIEN_TO + t.thua.map((x) => `${x.soTo}.${x.soThua}`).join('-') : '';
    if (t.soBienNhan) {
      const sb = t.soBienNhan.replace(/\s+/g, ' ').trim();
      if (daCoHoSo(t) && SO_BL.test(sb)) { /* số của hồ sơ đã có, đọc từ VBDLIS – bộ máy tìm theo đúng số này */ }
      else if (/^kh\s*2959\.07498\./i.test(sb)) { if (t.sbnTheoMau && sb.replace(/\s/g, '').toUpperCase() !== t.sbnTheoMau.replace(/\s/g, '').toUpperCase()) kt('P31', 'canh-bao', so, '', `P31 – TB ${so}: Số biên nhận trong file khác số theo mẫu ${t.sbnTheoMau} – kiểm lại danh sách / thứ tự thửa (có số KH trong file = coi như đã tiếp nhận, bỏ bước 1)`); }
      else if (SO_BL.test(sb)) kt('P31', 'canh-bao', so, '', `P31 – TB ${so} đã có số biên nhận VBDLIS – không tiếp nhận lại (bỏ bước 1)`);
      else kt('P31', 'canh-bao', so, '', `P31 – TB ${so}: Số biên nhận “${sb}” không theo mẫu nào`);
    } else if (!daCoHoSo(t) && t.sbnTheoMau) tuDien.P41.push(so);
    if (/^buoc[25]$/.test(t.tienDo) && !SO_BL.test(t.soBienNhan || '')) kt('P31', 'loi-cung', so, '', `P31 – TB ${so}: Tiến độ ghi “Bước ${t.tienDo.slice(4)}” mà ${t.soBienNhan ? 'Số biên nhận không theo mẫu nào' : 'chưa có Số biên nhận'} – app không tìm được hồ sơ; ghi đúng số trên VBDLIS vào cột Số biên nhận`);
    ds.push(t);
  }
  for (const m of tbMoi) if (!ds.some((t) => t.so === m.so))
    ds.push({ hang: [], tienDo: '', soBienNhan: '', diaChiTaiSan: '', giayTo: [], ghiChu: '', phuongXa: '', quyTrinh: '', nguoiNop: null, chu: [], thua: [], soTbTungThua: [], ...structuredClone(m), file: [] });
  for (const t of ds) {
    const s = sua.get(t.so);
    if (s) Object.assign(t, structuredClone(s));
    if (s || tbMoi.some((m) => m.so === t.so)) t.sbnTheoMau = t.thua.length ? BL.SBN_TIEN_TO + t.thua.map((x) => `${x.soTo}.${x.soThua}`).join('-') : '';
  }
  ds.sort((a, b) => (parseInt(a.so, 10) || 0) - (parseInt(b.so, 10) || 0) || String(a.so).localeCompare(String(b.so)));

  // giữa các TB: thửa trùng (P24), số biên nhận theo mẫu trùng, trùng tên / CCCD (P20), chủ nhiều TB (P21)
  const chuThua = new Map();
  for (const t of ds) for (const th of t.thua) {
    const k = idNorm(th.soTo) + '|' + idNorm(th.soThua);
    if (!chuThua.has(k)) chuThua.set(k, new Set());
    chuThua.get(k).add(t.so);
  }
  for (const [k, sos] of chuThua) if (sos.size > 1) {
    const [to, thua] = k.split('|');
    for (const s of sos) kt('P24', 'loi-cung', s, '', `P24 – thửa ${to}_${thua} có ở TB ${[...sos].join(' và TB ')} – mỗi thửa chỉ thuộc một TB; sửa dữ liệu`);
  }
  // một “Số TB từng thửa” ghi ở nhiều TB (TB app tự tách giữ ghi chú của TB gốc – bỏ qua)
  const theoSoTb = new Map();
  for (const t of ds) if (!/tach/.test(fold(t.ghiChu))) for (const s of new Set(t.soTbTungThua)) { if (!theoSoTb.has(s)) theoSoTb.set(s, []); theoSoTb.get(s).push(t.so); }
  for (const [s, sos] of theoSoTb) if (sos.length > 1) kt('P05', 'canh-bao', sos.join(', '), '', `P05 – Số TB ${s} (Ghi chú “Số TB từng thửa”) có ở TB ${sos.join(', ')} – kiểm lại`);
  const theoSbn = new Map();
  for (const t of ds) if (t.sbnTheoMau) { const k = t.sbnTheoMau.replace(/\s/g, ''); if (!theoSbn.has(k)) theoSbn.set(k, []); theoSbn.get(k).push(t.so); }
  for (const [, sos] of theoSbn) if (sos.length > 1) for (const s of sos) kt('P24', 'loi-cung', s, '', `P24 – TB ${sos.join(' và TB ')} cùng số biên nhận theo mẫu (cùng bộ thửa)`, ['b1']);
  const theoTen = new Map();
  const theoCccd = new Map();
  for (const t of ds) {
    const c = t.chu[0];
    if (!c) continue;
    const tn = fold(c.hoTen);
    if (tn) { if (!theoTen.has(tn)) theoTen.set(tn, []); theoTen.get(tn).push(t); }
    if (/^\d{12}$/.test(c.soGiayTo)) { if (!theoCccd.has(c.soGiayTo)) theoCccd.set(c.soGiayTo, []); theoCccd.get(c.soGiayTo).push(t); }
  }
  for (const [, ts] of theoTen) {
    const cc = new Set(ts.map((t) => t.chu[0].soGiayTo));
    if (cc.size > 1) kt('P20', 'canh-bao', ts.map((t) => t.so).join(', '), '', `P20 – TB ${ts.map((t) => t.so).join(', ')} cùng họ tên, khác số CCCD – người trùng tên: đối chiếu số tờ / số thửa`);
  }
  for (const [cccd, ts] of theoCccd) {
    const tens = new Set(ts.map((t) => fold(t.chu[0].hoTen)));
    if (tens.size > 1) kt('P20', 'canh-bao', ts.map((t) => t.so).join(', '), '', `P20 – TB ${ts.map((t) => t.so).join(', ')} cùng số CCCD (${cuoi4(cccd)}) mà họ tên khác – kiểm lại`);
    else if (ts.length > 1) kt('P21', 'canh-bao', ts.map((t) => t.so).join(', '), '', `P21 – chủ ${cuoi4(cccd)} có ${ts.length} TB (${ts.map((t) => t.so).join(', ')}) – mỗi TB một đơn: file đơn phải đặt theo thửa đầu của từng TB`);
  }

  // ---------------- file ký số ----------------
  let thieuThuMuc = '';
  if (thuMucFile) {
    if (!fs.existsSync(thuMucFile)) {
      thieuThuMuc = 'không thấy thư mục file ký số (đã chuyển / đổi tên / chưa cắm ổ?)';
      kt('P15', 'canh-bao', '', thuMucFile, 'P15 – ' + thieuThuMuc + ' – mọi TB chờ file; chọn lại thư mục');
    } else { await ghepFile(ds, thuMucFile, chuThua, kt, coGt); luuNhoPdf(); }
  } else thieuThuMuc = 'chưa chọn thư mục file ký số';
  // TB có file KH….DDK / .TBXN: làm giống hệt Việt Yên cả 5 bước (03/12). Hồ sơ đã mang số kiểu khác, hay đã làm dở theo cách cũ → giữ cách cũ
  // (chưa có thư mục file: TB mới mà file dữ liệu đã ghi số KH 2959.07498.… là đợt làm từ TBXN + DDK → cũng theo Việt Yên, tới Lưu kho thì chờ file)
  for (const t of ds) {
    const soKh = SO_KH_BL.test(String(t.soBienNhan || '').trim());
    const vy = t.kieuFile === 'vy' ? soKh || (!t.soBienNhan && !daCoHoSo(t)) : !!thieuThuMuc && soKh && !daCoHoSo(t);
    t.kieuLam = kieuDaLam.get(t.so) || (vy ? 'vy' : 'cu');
  }
  nhuVietYen(ds.filter((t) => t.kieuLam === 'vy'), kiemTra, kt);
  for (const t of ds) for (const th of t.thua) delete th.goc;
  if (!thuMucFile) kt('P15', 'canh-bao', '', '', 'P15 – chưa chọn thư mục file ký số (ĐĐK / TBXN) – TB thiếu file sẽ chờ file');

  // chuẩn hoá gộp (một dòng cho mỗi mã)
  if (dem.P35) kt('P35', 'chuan-hoa', '', '', `P35 – đã chuẩn hoá ${dem.P35} ô số: bỏ =“…”, .0, khoảng trắng, số 0 đầu ở số TB / số tờ / số thửa`);
  if (tuDien.P38.length) kt('P38', 'chuan-hoa', '', '', `P38 – tự điền ở ${tuDien.P38.length} TB (năm sinh + giới tính theo số CCCD / loại giấy tờ / địa chỉ chủ = người nộp): ${tuDien.P38.slice(0, 12).join('; ')}${tuDien.P38.length > 12 ? '…' : ''}`);
  if (tuDien.P39.length) kt('P39', 'chuan-hoa', '', '', `P39 – ${tuDien.P39.join('; ')}`);
  if (tuDien.P40.length) kt('P40', 'chuan-hoa', '', '', `P40 – tự điền hằng Xã Bắc Lũng / lấy hàng đầu ở ${tuDien.P40.length} TB: ${tuDien.P40.slice(0, 12).join('; ')}${tuDien.P40.length > 12 ? '…' : ''}`);
  if (tuDien.P41.length) kt('P41', 'chuan-hoa', '', '', `P41 – ${tuDien.P41.length} TB chưa có số biên nhận: bước 1 sẽ gõ số theo mẫu KH 2959.07498.<tờ>.<thửa>-…`);
  if (dem.P43mau || dem.P43doan) kt('P43', 'chuan-hoa', '', '', `P43 – bỏ ${dem.P43mau} hàng mẫu (TB “VD”); đoán kiểu hàng cho ${dem.P43doan} hàng có cột Dòng trống`);

  // tổng hợp theo TB: lỗi cứng chặn các bước TB còn phải làm (TB ◐ bước 4 → chỉ xét bước 4)
  const theoTb = new Map();
  for (const k of kiemTra) for (const s of String(k.so).split(/,\s*/).filter(Boolean)) { if (!theoTb.has(s)) theoTb.set(s, []); theoTb.get(s).push(k); }
  for (const t of ds) {
    const ks = theoTb.get(t.so) || [];
    const conLam = { buoc5: [], xong: [], hoan: [], buoc3: ['b4'], buoc4: ['b4'], buoc2: ['b2', 'b4'] }[t.tienDo] || ['b1', 'b2', 'b4'];
    t.maKiemTra = [...new Set(ks.filter((k) => k.muc !== 'chuan-hoa').map((k) => k.ma))];
    // thiếu / lỗi file (P08 P11 P13 P14) không chặn cả TB: bộ máy làm các bước khác, tới bước cần file thì TB “chờ file”
    const laFile = (k) => ['P08', 'P11', 'P13', 'P14'].includes(k.ma);
    const cung = ks.find((k) => k.muc === 'loi-cung' && !laFile(k) && k.chan.some((b) => conLam.includes(b)));
    t.loiCung = cung ? cung.noiDung : '';
    const thieuFile = ks.filter((k) => k.muc === 'loi-cung' && laFile(k) && k.chan.some((b) => conLam.includes(b)));
    t.choFile = thieuThuMuc || thieuFile.map((k) => k.noiDung).join(' · ');
    t.chanBuoc = [...new Set(ks.filter((k) => k.muc === 'loi-cung').flatMap((k) => k.chan))];
  }
  const thuTu = { 'loi-cung': 0, 'canh-bao': 1, 'chuan-hoa': 2 };
  kiemTra.sort((a, b) => thuTu[a.muc] - thuTu[b.muc] || (parseInt(a.so, 10) || 0) - (parseInt(b.so, 10) || 0) || a.ma.localeCompare(b.ma));
  return {
    tb: ds,
    trang,
    kiemTra,
    tongHop: {
      loiCung: kiemTra.filter((k) => k.muc === 'loi-cung').length,
      chuanHoa: kiemTra.filter((k) => k.muc === 'chuan-hoa').length,
      canhBao: kiemTra.filter((k) => k.muc === 'canh-bao').length,
    },
  };
}

async function ghepFile(ds, goc, chuThua, kt, coGt = new Set()) {
  const files = quetThuMuc(goc);
  const theoThua = new Map();
  for (const [k, sos] of chuThua) if (sos.size === 1) theoThua.set(k, [...sos][0]);
  const tbBySo = new Map(ds.map((t) => [t.so, t]));
  const ddkThuMuc = [];
  const khongMau = [];
  const khongThuoc = [];
  const theoTbThuMuc = new Map(); // thư mục → các TB có TBT trong đó
  const ten = new Map(files.map((f) => [f, nhanDangFile(f.ten)]));
  // tên gốc “DDK <tờ>_<thửa>.pdf” mà thửa đó không có trong dữ liệu, cũng không có TBT cùng thư mục → tên DDK của thư mục này đặt sai
  // (đã gặp ở đợt thật: hai đơn của một chủ bị lệch) → không tự ghép đơn nào của thư mục đó
  const tbtThuMuc = new Map();
  for (const [f, nd] of ten) if (nd && nd.loai === 'tb') { if (!tbtThuMuc.has(f.thuMuc)) tbtThuMuc.set(f.thuMuc, new Set()); tbtThuMuc.get(f.thuMuc).add(nd.to + '|' + nd.thua); }
  const thuMucNghi = new Map(); // thư mục → tên file đơn lạ
  for (const [f, nd] of ten) if (nd && nd.loai === 'don' && nd.tho && !nd.thuMuc && !nd.banSao) {
    const k = nd.to + '|' + nd.thua;
    if (!chuThua.has(k) && tbtThuMuc.has(f.thuMuc) && !tbtThuMuc.get(f.thuMuc).has(k)) thuMucNghi.set(f.thuMuc, f.ten);
  }
  // file KH 2959.07498.<tờ>.<thửa>-….DDK / .TBXN: theo bộ thửa trong tên; file nằm trong thư mục “TB <số>” của TB khác thì không dùng (như Việt Yên)
  const fileKh = new Map(ds.map((t) => [t.so, []]));
  for (const t of ds) t.kieuFile = '';
  const coKh = [...ten.values()].some((nd) => nd && nd.kh);
  const nhanKh = (f, nd) => {
    const sos = [...new Set(nd.pairs.map((k) => theoThua.get(k) || ''))];
    const coTb = sos.filter(Boolean);
    if (!coTb.length) { khongThuoc.push(nd.pairs[0].replace('|', '_')); return; }
    if (sos.length > 1) { for (const s of coTb) kt('P14', 'canh-bao', s, f.path, `P14 – TB ${s}: tên file “${f.ten}” có cả thửa không thuộc TB này – không dùng file đó`); return; }
    const tm = f.thuMuc.split(/[\\/]/).map((d) => /^\s*tb\s*0*(\d+)\b/i.exec(d)).filter(Boolean).pop();
    const khac = tm && tm[1] !== coTb[0] ? tbBySo.get(tm[1]) : null;
    if (khac && !/tach/.test(fold(tbBySo.get(coTb[0]).ghiChu))) { kt('P14', 'canh-bao', `${khac.so}, ${coTb[0]}`, f.path, `P14 – file “${f.ten}” nằm trong thư mục TB ${khac.so} mà thửa trong tên là của TB ${coTb[0]} – không dùng file đó`); return; }
    fileKh.get(coTb[0]).push({ loai: nd.loai, pairs: nd.pairs, path: f.path, ten: f.ten, size: f.size, st: f.st });
  };
  for (const f of files) {
    const nd = ten.get(f);
    if (nd && nd.loai === 'don' && nd.tho && thuMucNghi.has(f.thuMuc)) continue;
    if (!nd) { khongMau.push(f.ten); continue; }
    if (nd.maXa && idNorm(nd.maXa) !== idNorm(BL.MA_XA)) { kt('P15', 'canh-bao', '', f.ten, `P15 – file “${f.ten}”: mã xã ${nd.maXa} không phải Xã Bắc Lũng (07498) – bỏ qua`); continue; }
    if (nd.kh) { nhanKh(f, nd); continue; }
    const rec = { loai: nd.loai, path: f.path, ten: f.ten, size: f.size, st: f.st, to: nd.to || '', thua: nd.thua || '', banSao: !!nd.banSao, tho: !!nd.tho, tenKy: !!nd.tenKy, thuMuc: f.thuMuc };
    if (nd.thuMuc) { ddkThuMuc.push(rec); continue; }
    if (nd.loai === 'gt' && nd.tho) continue; // “GIAY TO….pdf” không có tờ / thửa: chưa thấy file thật – dòng GIẤY TỜ dùng lại file đơn (P10)
    const so = theoThua.get(nd.to + '|' + nd.thua);
    if (!so) { khongThuoc.push(`${nd.to}_${nd.thua}`); continue; }
    tbBySo.get(so).file.push(rec);
    if (nd.loai === 'tb') { if (!theoTbThuMuc.has(f.thuMuc)) theoTbThuMuc.set(f.thuMuc, new Set()); theoTbThuMuc.get(f.thuMuc).add(so); }
  }
  for (const [d, f] of thuMucNghi) {
    const sos = [...(theoTbThuMuc.get(d) || [])];
    kt('P15', 'canh-bao', sos.join(', '), path.join(d, f), `P15 – thư mục “${path.basename(d)}”: file “${f}” không ứng với thửa nào của các TB trong thư mục – kiểm lại đơn này`);
    for (const s of sos) {
      if (tbBySo.get(s).file.some((x) => x.loai === 'don' && !x.tho)) continue;
      tbBySo.get(s).donNghi = true;
      kt('P14', 'loi-cung', s, d, `P14 – TB ${s}, thư mục “${path.basename(d)}”: tên file DDK không khớp thửa đầu của các TB – xem lại từng đơn, đặt tên DDK <tờ>_<thửa đầu>.pdf (hoặc dùng thư mục dinh-file do skill tạo)`, ['b4']);
    }
  }
  if (khongMau.length) kt('P15', 'canh-bao', '', goc, `P15 – ${khongMau.length} file không theo mẫu tên nào – bỏ qua (vd. “${khongMau[0]}”)`);
  if (khongThuoc.length) kt('P15', 'canh-bao', '', goc, `P15 – ${khongThuoc.length} file không thuộc TB nào đã nạp (thửa ${[...new Set(khongThuoc)].slice(0, 8).join(', ')}${khongThuoc.length > 8 ? '…' : ''}) – bỏ qua`);
  for (const d of ddkThuMuc) {
    const sos = theoTbThuMuc.get(d.thuMuc) || new Set();
    if (sos.size === 1) tbBySo.get([...sos][0]).file.push({ ...d, to: '', thua: '' });
    else if (sos.size > 1) for (const s of sos) kt('P14', 'loi-cung', s, d.path, `P14 – thư mục “${path.basename(d.thuMuc)}”: một file DDK.pdf cho ${sos.size} TB (${[...sos].join(', ')}) – đặt tên DDK <tờ>_<thửa>.pdf theo thửa đầu của từng đơn`, ['b4']);
    else kt('P15', 'canh-bao', '', d.path, `P15 – thư mục “${path.basename(d.thuMuc)}”: DDK.pdf không ghép được với TB nào`);
  }
  let tenTbKhongKy = 0;
  let tenDonKhongKy = 0;
  let boBanSao = 0;
  let dungLaiDon = 0;
  const chuaKy = [];
  let tbKh = 0;
  const haiKieu = [];
  for (const t of ds) {
    // TB có file KH….DDK / .TBXN (hoặc chưa có file nào mà thư mục là kiểu KH) → đính file như Việt Yên; TB chỉ có file CHUACOGIAY / TBT / DDK → cách cũ
    if (fileKh.get(t.so).length || (coKh && !t.file.length)) {
      if (t.file.length) haiKieu.push(t.so);
      t.kieuFile = 'vy';
      t.donKhac = [];
      t.file = await chonKh(t, fileKh.get(t.so), kt, chuaKy);
      tbKh++;
      continue;
    }
    const chon = [];
    const chuaTiepNhan = !daCoHoSo(t) && !t.soBienNhan;
    for (const [i, th] of t.thua.entries()) {
      const k = idNorm(th.soTo) + '|' + idNorm(th.soThua);
      const ung = t.file.filter((x) => x.loai === 'tb' && x.to + '|' + x.thua === k);
      const chinh = ung.filter((x) => !x.banSao);
      if (chinh.length && ung.length > chinh.length) boBanSao += ung.length - chinh.length;
      const dung = chinh.length ? chinh : ung;
      const tenThua = `${th.soTo}_${th.soThua}`;
      const chan = i === 0 && chuaTiepNhan ? ['b1', 'b4'] : ['b4'];
      if (!dung.length) {
        kt('P11', 'loi-cung', t.so, '', `P11 – TB ${t.so}: thiếu file Thông báo thửa đã ký của thửa ${tenThua} (TBT ${tenThua}.pdf / CHUACOGIAY_07498_${tenThua}-TB_signed.pdf)${chan.includes('b1') ? ' – bước 1 (tiếp nhận) chưa làm được' : ''}`, chan);
        continue;
      }
      if (new Set(dung.map((x) => x.size)).size > 1) { kt('P14', 'loi-cung', t.so, dung.map((x) => x.ten).join(' | '), `P14 – TB ${t.so}: có ${dung.length} file khác nhau cho dòng THÔNG BÁO THỬA ${tenThua} – để lại đúng một file`, chan); continue; }
      const f = dung[0];
      if (await kiemFile(t.so, f, `THÔNG BÁO THỬA ${tenThua}`, chan, kt)) {
        if (!f.tenKy) tenTbKhongKy++;
        chon.push({ ...f, vai: 'thongBao', thuaKey: k });
      }
    }
    const donTatCa = t.file.filter((x) => x.loai === 'don');
    const donChuan = donTatCa.filter((x) => !x.tho); // có file đơn tên chuẩn thì không dùng DDK tên gốc
    const dons = donChuan.length ? donChuan : donTatCa;
    const t1 = t.thua[0];
    const k1 = t1 ? idNorm(t1.soTo) + '|' + idNorm(t1.soThua) : '';
    let don = dons.filter((x) => x.to + '|' + x.thua === k1 && !x.banSao);
    if (!don.length) {
      const khac = [...new Set(dons.filter((x) => x.to && !x.banSao).map((x) => x.to + '|' + x.thua))];
      if (khac.length === 1) {
        don = dons.filter((x) => x.to + '|' + x.thua === khac[0] && !x.banSao);
        kt('P15', 'canh-bao', t.so, don[0].ten, `P15 – TB ${t.so}: file đơn đặt theo thửa ${khac[0].replace('|', '_')} (không phải thửa đầu) – vẫn dùng vì là đơn duy nhất; kiểm lại`);
      } else if (khac.length > 1) kt('P14', 'loi-cung', t.so, '', `P14 – TB ${t.so}: có ${khac.length} file đơn đặt theo các thửa khác nhau (${khac.map((x) => x.replace('|', '_')).join(', ')}) – để lại đúng một file`, ['b4']);
    }
    if (!don.length) don = dons.filter((x) => !x.to && !x.banSao);
    if (!don.length) don = dons.filter((x) => x.banSao);
    if (!don.length) {
      if (!t.donNghi && (!dons.length || !dons.some((x) => x.to && !x.banSao))) kt('P08', 'loi-cung', t.so, '', `P08 – TB ${t.so}: không có file Đơn đăng ký (DDK…pdf / CHUACOGIAY_07498_<tờ>_<thửa>-don_signed.pdf theo thửa đầu ${t1 ? t1.soTo + '_' + t1.soThua : ''}) – Hoàn tất (bước 4) chưa làm được`, ['b4']);
    } else if (new Set(don.map((x) => x.size)).size > 1) kt('P14', 'loi-cung', t.so, don.map((x) => x.ten).join(' | '), `P14 – TB ${t.so}: có ${don.length} file khác nhau cho dòng ĐƠN ĐĂNG KÝ – để lại đúng một file`, ['b4']);
    else if (await kiemFile(t.so, don[0], 'ĐƠN ĐĂNG KÝ', ['b4'], kt)) {
      if (!don[0].tenKy) tenDonKhongKy++;
      chon.push({ ...don[0], vai: 'don' });
    }
    // đơn khác của cùng chủ (đặt theo thửa khác) = chủ có nhiều hồ sơ – báo cho bộ máy để không đoán
    const dc = chon.find((x) => x.vai === 'don');
    t.donKhac = dc ? dons.filter((x) => x.to && !x.banSao && x.to + '|' + x.thua !== k1 && x.path !== dc.path && dc.to + '|' + dc.thua === k1).map(({ st, ...x }) => ({ ...x, vai: 'donKhac' })) : [];
    // (tiện ích 1.22.24 – bạn 03/12: “CCCD, sửa tiện ích”) giấy tờ (CCCD) là file riêng …-GT_signed.pdf đặt theo thửa đầu → dòng GIẤY TỜ; không có thì dùng lại đơn.
    // TB đã từng có file GT mà giờ thiếu → chờ file, không thay bằng đơn (đơn không có thẻ CCCD)
    const gts = t.file.filter((x) => x.loai === 'gt');
    const g0 = gts.filter((x) => x.to + '|' + x.thua === k1);
    const gk = [...new Set(gts.map((x) => x.to + '|' + x.thua))];
    const g1 = g0.length ? g0 : gts;
    const gc = g1.some((x) => !x.banSao) ? g1.filter((x) => !x.banSao) : g1;
    const tenGt = t1 ? `CHUACOGIAY_07498_${t1.soTo}_${t1.soThua}-GT_signed.pdf` : '…-GT_signed.pdf';
    if (!gts.length) {
      if (coGt.has(t.so)) kt('P08', 'loi-cung', t.so, '', `P08 – TB ${t.so}: trước đây có file giấy tờ (CCCD) riêng, giờ không thấy (${tenGt}) – bỏ lại file vào thư mục rồi Nạp lại`, ['b4']);
      else if (dc) dungLaiDon++;
    } else if ((!g0.length && gk.length > 1) || new Set(gc.map((x) => x.size)).size > 1) kt('P14', 'loi-cung', t.so, gts.map((x) => x.ten).join(' | '), `P14 – TB ${t.so}: có ${gts.length} file giấy tờ (GT) khác nhau – để lại đúng một file ${tenGt}`, ['b4']);
    else if (await kiemFile(t.so, gc[0], 'GIẤY TỜ', ['b4'], kt)) chon.push({ ...gc[0], vai: 'gt' });
    t.coGt = !!gts.length || coGt.has(t.so);
    t.file = chon.map(({ st, ...x }) => x);
  }
  if (dungLaiDon) kt('P10', 'canh-bao', '', goc, `P10 – không có file Giấy tờ riêng (…-GT_signed.pdf) – dòng GIẤY TỜ dùng lại file Đơn đăng ký (như tiện ích) ở ${dungLaiDon} TB`);
  if (tenDonKhongKy) kt('P09', 'canh-bao', '', goc, `P09 – file Đơn đăng ký chưa phải bản ký số (_signed) – kiểm lại (${tenDonKhongKy} file; trong file có chữ ký số, app vẫn dùng)`);
  if (tenTbKhongKy) kt('P12', 'canh-bao', '', goc, `P12 – ${tenTbKhongKy} file Thông báo thửa tên chưa có _signed – trong file có chữ ký số, app vẫn dùng`);
  if (tbKh) kt('P42', 'chuan-hoa', '', goc, `P42 – ${tbKh} TB có file KH 2959.07498.….DDK / .TBXN.pdf: làm giống hệt Việt Yên cả 5 bước (mọi chủ Cá nhân, Lưu kho DDK + TBXN, Trả hồ sơ mới ✓); TB chỉ có file CHUACOGIAY / TBT giữ cách cũ`);
  if (haiKieu.length) kt('P15', 'canh-bao', haiKieu.join(', '), goc, `P15 – TB ${haiKieu.slice(0, 12).join(', ')}${haiKieu.length > 12 ? '…' : ''} có cả file KH….DDK / .TBXN và file kiểu cũ (CHUACOGIAY / TBT) – app dùng file KH…`);
  if (chuaKy.length) kt('P12', 'canh-bao', '', goc, `P12 – ${chuaKy.length} file chưa thấy chữ ký số – VBDLIS có thể từ chối: ${chuaKy.slice(0, 12).join(', ')}${chuaKy.length > 12 ? '…' : ''}`);
  if (boBanSao) kt('P42', 'chuan-hoa', '', goc, `P42 – bỏ ${boBanSao} bản sao (đã có bản chính)`);
}

// TB làm giống hệt Việt Yên: mọi chủ dạng Cá nhân, Thời hạn / Nguồn gốc / Diện tích PL đúng như file, không cần thôn (Tổ dân phố), không cần “chủ hộ”
// → bỏ các dòng kiểm chỉ của cách Bắc Lũng cũ, kiểm thêm như file Việt Yên
const NOI_CAP = { 'can cuoc cong dan': 'Cục Cảnh sát Quản lý hành chính về TTXH', 'can cuoc': 'Bộ Công an' };
function nhuVietYen(ds, kiemTra, kt) {
  const vy = new Map(ds.map((t) => [t.so, t]));
  for (let i = kiemTra.length - 1; i >= 0; i--) {
    const k = kiemTra[i];
    const sos = String(k.so).split(/,\s*/).filter(Boolean);
    if (!sos.length || !sos.every((s) => vy.has(s))) continue;
    k.noiDung = k.noiDung.replace(/ \(có số KH trong file = coi như đã tiếp nhận, bỏ bước 1\)/, ''); // cách Việt Yên: số trong file là số sẽ gõ ở bước 1
    if (/^P(18|21|22|23|27|29)$/.test(k.ma) || (k.ma === 'P28' && /Tổ dân phố/.test(k.noiDung)) || (k.ma === 'P30' && /app không dùng ô này/.test(k.noiDung)) || (k.ma === 'P17' && /cần 12 chữ số/.test(k.noiDung)) || (k.ma === 'P31' && /không tiếp nhận lại/.test(k.noiDung))) kiemTra.splice(i, 1);
  }
  for (const t of ds) {
    const s = t.so;
    if (!t.soBienNhan) t.soBienNhan = t.sbnTheoMau;
    // hồ sơ đã có trên VBDLIS (cột Tiến độ) → dấu ban đầu như file của Việt Yên
    t.dauFile = dauTuFile(t.tienDo, true);
    for (const [i, c] of t.chu.entries()) {
      const ten = `TB ${s} chủ ${i + 1}`;
      const d = String(c.soGiayTo || '').replace(/\D/g, '');
      if (!c.noiCap && NOI_CAP[fold(c.loaiGiayTo)]) c.noiCap = NOI_CAP[fold(c.loaiGiayTo)];
      if (!c.diaChi && i) c.diaChi = t.chu[i - 1].diaChi || '';
      if (i && !c.hoTen) kt('P16', 'loi-cung', s, c.viTri, `P16 – ${ten}: thiếu họ tên`, ['b2']);
      const thieu = [];
      if (!d) thieu.push('số giấy tờ');
      else if (d.length !== 12 && d.length !== 9) kt('P17', 'canh-bao', s, c.viTri, `P17 – ${ten}: số giấy tờ có ${d.length} chữ số`);
      if (!/^(Nam|Nữ)$/.test(c.gioiTinh || '')) thieu.push('giới tính');
      if (!c.namSinh) thieu.push('năm sinh');
      else if (!/^\d{4}$/.test(c.namSinh)) kt('P18', 'loi-cung', s, c.viTri, `P18 – ${ten}: năm sinh không hợp lệ – ghi 4 chữ số`, ['b2']);
      if (!c.diaChi) thieu.push('địa chỉ');
      if (thieu.length) kt('P18', 'canh-bao', s, c.viTri, `P18 – ${ten}: thiếu ${thieu.join(', ')} – nếu phải nhập mới chủ này thì TB sẽ tạm hoãn`);
    }
    for (const th of t.thua) {
      const ten = `TB ${s} thửa ${th.soTo || '?'}_${th.soThua || '?'}`;
      if (th.goc) {
        th.thoiHan = th.goc.thoiHan || BL.THOI_HAN;
        th.nguonGoc = th.goc.nguonGoc || BL.NGUON_GOC;
        const a = th.goc.dienTichPL ? normArea(th.goc.dienTichPL) : { v: '' };
        th.dienTichPL = a.v;
        if (a.loi) kt('P25', 'loi-cung', s, th.viTri, `P25 – ${ten} (diện tích PL): ${a.loi}`, ['b2']);
      }
      if (!th.diaChi && !(t.nguoiNop && t.nguoiNop.diaChi)) kt('P28', 'loi-cung', s, th.viTri, `P28 – ${ten}: thiếu địa chỉ`, ['b2']);
      if (/^(ONT|ODT)\b/i.test(th.mdsd || '') && /^50 nam/.test(fold(th.thoiHan))) kt('P27', 'canh-bao', s, th.viTri, `P27 – ${ten}: đất ở (${th.mdsd}) mà Thời hạn trong file là “${th.thoiHan}” – app điền đúng như file; kiểm lại theo TBXN`);
    }
  }
}

// chọn 1 file DDK + 1 file TBXN của TB (như Việt Yên): tên đủ bộ thửa của TB; tên dài bị chia thì các phần phải cùng một bản quét (cùng dung lượng)
// và gộp lại đủ bộ. Chưa thấy chữ ký số thì chỉ cảnh báo (P12) – trang không nhận thì TB chờ bản đã ký
async function chonKh(t, ds, kt, chuaKy) {
  const muon = [...new Set(t.thua.map((x) => idNorm(x.soTo) + '|' + idNorm(x.soThua)))];
  const chon = [];
  for (const [loai, ten, ma] of [['ddk', 'Đơn đăng ký (….DDK.pdf)', 'P08'], ['tbxn', 'Thông báo xác nhận (….TBXN.pdf)', 'P11']]) {
    const ung = ds.filter((f) => f.loai === loai);
    let nhom = ung.filter((f) => f.pairs.length === muon.length);
    if (!nhom.length) {
      const theoCo = new Map();
      for (const f of ung) { if (!theoCo.has(f.size)) theoCo.set(f.size, []); theoCo.get(f.size).push(f); }
      nhom = [...theoCo.values()].filter((g) => new Set(g.flatMap((f) => f.pairs)).size === muon.length).flat();
    }
    if (!nhom.length) {
      const vi = ung.length ? `tên file mới có ${new Set(ung.flatMap((f) => f.pairs)).size} / ${muon.length} thửa của TB` : 'chưa có file';
      kt(ma, 'loi-cung', t.so, '', `${ma} – TB ${t.so}: thiếu file ${ten} – ${vi}; bước 1–3 vẫn làm, tới Lưu kho (bước 4) thì chờ file`, ['b4']);
      continue;
    }
    if (new Set(nhom.map((f) => f.size)).size > 1) { kt('P14', 'loi-cung', t.so, nhom.map((f) => f.ten).join(' | '), `P14 – TB ${t.so}: có ${nhom.length} file ${loai.toUpperCase()} khác nhau – để lại đúng một file`, ['b4']); continue; }
    const { st, ...f } = nhom.filter((x) => x.pairs.includes(muon[0])).sort((a, b) => b.st.mtimeMs - a.st.mtimeMs)[0] || nhom[0];
    if (!(await kiemFile(t.so, { ...f, st }, ten, ['b4'], kt, false))) continue;
    if (!(await xemPdf(f.path, st)).ky) chuaKy.push(`TB ${t.so} ${loai.toUpperCase()}`);
    const [to, thua] = muon[0].split('|');
    chon.push({ ...f, to, thua, vai: loai, kind: loai === 'ddk' ? 'don' : 'tbxn', pairs: muon, luc: Math.round(st.mtimeMs) }); // kind, pairs, luc: hàng chờ của bảng điền (như Việt Yên)
  }
  return chon;
}

// file được chọn cho một dòng: phải là PDF, có chữ ký số (canKy), ≤ 80 MB, đường dẫn ≤ 260 ký tự
async function kiemFile(so, f, dong, chan, kt, canKy = true) {
  const loi = [];
  if (f.size === 0) loi.push('không mở được (0 byte)');
  else if (f.size > 80 * 1024 * 1024) loi.push(`quá lớn (${Math.round(f.size / 1048576)} MB, tối đa 80 MB)`);
  if (f.path.length > 260 || /~\d\.pdf$/i.test(f.ten)) loi.push('đường dẫn quá dài (> 260 ký tự) – chuyển thư mục lên gần ổ đĩa');
  if (!loi.length) {
    const x = await xemPdf(f.path, f.st);
    if (!x.pdf) loi.push('không mở được (hỏng hoặc không phải PDF)');
    else if (canKy && !x.ky) loi.push('chưa có chữ ký số – VBDLIS sẽ từ chối khi Cập nhật');
  }
  if (loi.length) { kt('P13', 'loi-cung', so, f.ten, `P13 – file “${f.ten}” (TB ${so}, dòng ${dong}): ${loi.join('; ')}`, chan); return false; }
  return true;
}

module.exports = { nap, BL, SO_KH_BL, COT, CMND_THAY, boDau, fold, xlNorm, xlText, xlNum, xlId, idNorm, cuoi4, nhanDangFile, cccdInfo, normArea, thon, docTb, quetThuMuc, xemPdf, luuNhoPdf };
