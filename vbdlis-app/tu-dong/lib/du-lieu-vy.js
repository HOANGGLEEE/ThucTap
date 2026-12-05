'use strict';
// Nạp + kiểm dữ liệu TB Phường Việt Yên: cùng file du-lieu.csv / .xlsx như tiện ích (TB, Dòng, Họ tên, …); tự điền ô trống như
// bảng điền (autoFill của panel.js); file quét KH 2959.07777.<tờ>.<thửa>-….DDK.pdf / .TBXN.pdf lấy từ ĐÚNG thư mục bạn chọn
// (thư mục con “TB <số>” phải khớp số biên nhận của TB đó). Mức: loi-cung (không chạy TB) / canh-bao (vẫn chạy) / chuan-hoa (app tự điền).
const fs = require('node:fs');
const D = require('./du-lieu');
const { datBuoc } = require('./buoc');

const { fold, xlText, xlNum, xlId, idNorm, cccdInfo, normArea, CMND_THAY, docTb, quetThuMuc, xemPdf, luuNhoPdf } = D;

const VY = {
  PHUONG: 'Phường Việt Yên (Phường Bích Động - Thị xã Việt Yên cũ)',
  QUY_TRINH: 'XA_KH2959',
  SBN_TIEN_TO: 'KH 2959.07777.',
  THOI_HAN: '50 năm',
  NGUON_GOC: 'Công nhận QSDĐ như giao đất không thu tiền sử dụng đất',
  DAT_O_THOI_HAN: 'Lâu dài',
  DAT_O_NGUON_GOC: 'Công nhận QSDĐ như giao đất có thu tiền sử dụng đất',
};
const LOAI_TAT = {
  cc: 'Căn cước', 'can cuoc': 'Căn cước', cccd: 'Căn cước công dân', 'can cuoc cong dan': 'Căn cước công dân', cmnd: 'Chứng minh nhân dân', 'chung minh nhan dan': 'Chứng minh nhân dân',
};
const NOI_CAP = { 'can cuoc cong dan': 'Cục Cảnh sát Quản lý hành chính về TTXH', 'can cuoc': 'Bộ Công an' };
const so = (s) => String(s || '').replace(/\D/g, '');
const laDatO = (m) => /^(ONT|ODT)\b/i.test(String(m || '').trim()) || /^dat o\b/.test(fold(m));

// “KH 2959.07777.254.10-254.11” → ['254|10', '254|11']
function khPairs(s) {
  const m = /kh\s*2959\.07777\.([\d.\-]+)/i.exec(String(s || ''));
  if (!m) return [];
  const id = (v) => (/^\d+$/.test(v) ? String(parseInt(v, 10)) : v);
  return [...new Set(m[1].replace(/[.\-]+$/, '').split('-').map((p) => p.split('.').filter(Boolean)).filter((p) => p.length === 2).map(([to, th]) => id(to) + '|' + id(th)))];
}
// loại file theo tên: DDK → đơn, TBXN → thông báo xác nhận
function loaiQuet(ten) {
  const n = ' ' + fold(ten).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (/ ddk | don dang ky /.test(n)) return 'don';
  if (/ tbxn | thong bao xac nhan /.test(n)) return 'tbxn';
  return '';
}
const capThua = (t) => {
  const k = khPairs(t.soBienNhan);
  return k.length ? k : [...new Set((t.thua || []).filter((x) => x.soTo && x.soThua).map((x) => idNorm(x.soTo) + '|' + idNorm(x.soThua)))];
};

// cột Tiến độ của file do tiện ích xuất → dấu ban đầu (chỉ dùng khi app chưa có dấu nào của TB đó)
function dauTuTienDo(s, now = Date.now()) {
  const t = String(s || '').trim();
  const n = fold(t);
  if (!n) return null;
  if (/^✓|^✔/.test(t) || /^xong\b/.test(n)) return { xong: now, xongBy: 'csv' };
  if (/^⏸/.test(t) || /^tam hoan/.test(n)) return { hoan: { at: now, lyDo: 'tạm hoãn từ tiện ích', loi: '' } };
  if (/^◐/.test(t) || /^da nhap nhung chua xong/.test(n)) return { tn: now, tnBy: 'csv', don: now, donBy: 'csv', ld: now, ldBy: 'csv' };
  const b = +((/\bbuoc ([1-5])\b/.exec(n) || [])[1] || 0); // “Bước 3” ghi tay: đúng bước đó
  if (b) return b > 1 ? datBuoc({}, b, true, 'csv') : null;
  if (/da nhap don/.test(n)) return { tn: now, tnBy: 'csv', don: now, donBy: 'csv' };
  if (/da tiep nhan/.test(n)) return { tn: now, tnBy: 'csv' };
  return null;
}

async function nap({ file, thuMucFile, sua = new Map() }) {
  if (!file) return { tb: [], kiemTra: [], tongHop: { loiCung: 0, chuanHoa: 0, canhBao: 0 } };
  if (!fs.existsSync(file)) throw new Error('P01 – không thấy file dữ liệu: ' + file);
  const kiemTra = [];
  const kt = (ma, muc, tb, viTri, noiDung) => kiemTra.push({ ma, muc, so: tb || '', viTri: viTri || '', noiDung, chan: muc === 'loi-cung' ? ['b1', 'b2', 'b4'] : [] });
  const dem = { P35: 0, P36: 0, P43mau: 0, P43doan: 0 };
  const { tbMap, trang } = docTb(file, kt, dem);
  const ds0 = [...tbMap.values()];

  // P02 – file của Xã Bắc Lũng
  const khac = ds0.filter((t) => /07498/.test(String(t.o.soBienNhan || '')) || /bac lung/.test(fold(t.o.phuongXa)) || [t.o.diaChiTaiSan, ...t.thua.map((x) => x.diaChi)].some((d) => /xa bac lung/.test(fold(d))));
  if (khac.length) throw new Error(`P02 – đây là dữ liệu Xã Bắc Lũng (TB ${khac.slice(0, 5).map((t) => t.so).join(', ')}) – đổi ô Xã/Phường sang Xã Bắc Lũng rồi mở file này`);

  const ds = [];
  const dien = { P38: [], P39: [], P40: [], P41: [] };
  for (const tb of ds0) {
    const o = tb.o;
    const s = tb.so;
    const t = {
      so: s,
      hang: tb.hang,
      tienDo: '',
      dauFile: dauTuTienDo(o.tienDo),
      soBienNhan: (o.soBienNhan || '').replace(/\s+/g, ' ').trim(),
      ...(o.ngayThongBao ? { ngayThongBao: o.ngayThongBao } : {}), // 04.12-47: cột Ngày thông báo (nếu có) – cho file Xuất Excel
      diaChiTaiSan: o.diaChiTaiSan || '',
      giayTo: (o.giayTo || '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean),
      ghiChu: o.ghiChu || '',
      phuongXa: o.phuongXa || '',
      quyTrinh: o.quyTrinh || '',
      ...(o.dieuKienCapGiay ? { dieuKienCapGiay: o.dieuKienCapGiay } : {}),
      ...(o.dangKyLanDau ? { dangKyLanDau: o.dangKyLanDau } : {}),
      nguoiNop: tb.nguoiNop,
      chu: tb.chu,
      thua: tb.thua,
      file: [],
    };
    if (tb.nhom > 1) kt('P04', 'loi-cung', s, 'hàng ' + tb.hang[0] + '–' + tb.hang[tb.hang.length - 1], `P04 – số TB ${s} ghi ở nhiều nhóm hàng tách rời – mỗi TB một nhóm hàng liền nhau; sửa số TB`);
    for (const l of tb.loiDong) kt('P03', 'loi-cung', s, l.split(':')[0], `P03 – ${l} – không hiểu (ghi Người nộp / Chủ / Thửa hoặc n / c / t)`);
    for (const k of tb.khacNhau) if (k !== 'tienDo') dien.P40.push(`${s} (ô ${(D.COT.find((x) => x[0] === k) || [])[1] || k} ghi khác nhau – lấy hàng đầu)`);
    // chủ
    const tuDien = [];
    for (const [i, c] of t.chu.entries()) {
      const ten = `TB ${s} chủ ${i + 1}`;
      const id = xlId(c.soGiayTo, c.loaiGiayTo);
      c.soGiayTo = id.v;
      if (id.soMu) kt('P17', 'loi-cung', s, c.viTri, `P17 – ${ten}: số giấy tờ bị Excel đổi thành số mũ – định dạng cột Số giấy tờ là Văn bản (Text) rồi gõ lại`);
      if (id.them0) kt('P37', 'chuan-hoa', s, c.viTri, `P37 – ${ten}: số giấy tờ thiếu số 0 đầu (Excel bỏ mất) – đã thêm`);
      const lk = fold(c.loaiGiayTo);
      if (LOAI_TAT[lk]) c.loaiGiayTo = LOAI_TAT[lk];
      const d = so(c.soGiayTo);
      if (!c.loaiGiayTo && (d.length === 12 || d.length === 9)) { c.loaiGiayTo = d.length === 12 ? 'Căn cước công dân' : 'Chứng minh nhân dân'; tuDien.push('loại giấy tờ'); }
      const nc = NOI_CAP[fold(c.loaiGiayTo)];
      if (!c.noiCap && nc) { c.noiCap = nc; tuDien.push('nơi cấp'); }
      const info = c.soGiayTo === CMND_THAY ? null : cccdInfo(c.soGiayTo);
      if (c.namSinh) {
        const gon = xlNum(c.namSinh);
        const y = (/(\d{4})\s*$/.exec(gon) || [])[1];
        if (y && +y >= 1900 && +y <= new Date().getFullYear() && (gon === y || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{4}$/.test(gon))) c.namSinh = y;
        else kt('P18', 'loi-cung', s, c.viTri, `P18 – ${ten}: năm sinh không hợp lệ – ghi 4 chữ số`);
      } else if (info) { c.namSinh = info.namSinh; tuDien.push('năm sinh'); }
      const g = fold(c.gioiTinh);
      if (g) c.gioiTinh = /^nam/.test(g) ? 'Nam' : /^nu/.test(g) ? 'Nữ' : c.gioiTinh;
      else if (info) { c.gioiTinh = info.gioiTinh; tuDien.push('giới tính'); }
      if (info && c.namSinh && info.namSinh !== c.namSinh) kt('P19', 'canh-bao', s, c.viTri, `P19 – ${ten}: số CCCD ứng năm sinh ${info.namSinh}, dữ liệu ghi ${c.namSinh}`);
      if (info && /^(Nam|Nữ)$/.test(c.gioiTinh) && info.gioiTinh !== c.gioiTinh) kt('P19', 'canh-bao', s, c.viTri, `P19 – ${ten}: số CCCD ứng giới tính ${info.gioiTinh}, dữ liệu ghi ${c.gioiTinh}`);
      if (!c.diaChi) {
        const a = (t.nguoiNop && t.nguoiNop.diaChi) || (i > 0 && t.chu[i - 1].diaChi) || '';
        if (a) { c.diaChi = a; tuDien.push('địa chỉ chủ = người nộp'); }
      }
      if (!c.hoTen) kt('P16', 'loi-cung', s, c.viTri, `P16 – ${ten}: thiếu họ tên`);
      const thieu = [];
      if (!d) thieu.push('số giấy tờ');
      else if (d.length !== 12 && d.length !== 9) kt('P17', 'canh-bao', s, c.viTri, `P17 – ${ten}: số giấy tờ có ${d.length} chữ số`);
      if (!c.gioiTinh) thieu.push('giới tính');
      if (!c.namSinh) thieu.push('năm sinh');
      if (!c.diaChi) thieu.push('địa chỉ');
      if (thieu.length) kt('P18', 'canh-bao', s, c.viTri, `P18 – ${ten}: thiếu ${thieu.join(', ')} – nếu phải nhập mới chủ này thì TB sẽ tạm hoãn`);
    }
    // người nộp
    if (!t.nguoiNop && t.chu[0]) {
      t.nguoiNop = { hoTen: t.chu[0].hoTen, soGiayTo: t.chu[0].soGiayTo, diaChi: t.chu[0].diaChi };
      dien.P39.push(`${s} (không có hàng Người nộp – lấy chủ 1)`);
    }
    const n = t.nguoiNop;
    if (n) {
      const id = xlId(n.soGiayTo, '');
      n.soGiayTo = id.v;
      if (id.them0) kt('P37', 'chuan-hoa', s, n.viTri, `P37 – TB ${s} người nộp: số giấy tờ thiếu số 0 đầu (Excel bỏ mất) – đã thêm`);
      if (!n.diaChi && t.chu[0] && t.chu[0].diaChi) { n.diaChi = t.chu[0].diaChi; tuDien.push('địa chỉ người nộp = chủ 1'); }
      if (!n.soGiayTo && n.hoTen) {
        const p = t.chu.find((q) => q.soGiayTo && fold(q.hoTen) === fold(n.hoTen));
        if (p) { n.soGiayTo = p.soGiayTo; tuDien.push('số giấy tờ người nộp (theo chủ cùng tên)'); }
      }
    }
    if (!n || !n.hoTen) kt('P16', 'loi-cung', s, '', `P16 – TB ${s}: thiếu họ tên người nộp`);
    if (!t.chu.length) kt('P16', 'loi-cung', s, '', `P16 – TB ${s} chưa có chủ nào (hàng Dòng = Chủ)`);
    if (!t.thua.length) kt('P06', 'loi-cung', s, '', `P06 – TB ${s} chưa có thửa nào (hàng Dòng = Thửa)`);
    // thửa
    if (!t.diaChiTaiSan) { const x = t.thua.find((q) => q.diaChi); if (x) { t.diaChiTaiSan = x.diaChi; tuDien.push('địa chỉ tài sản = địa chỉ thửa'); } }
    const gap = new Set();
    let phay = 0;
    for (const [i, th] of t.thua.entries()) {
      const ten = `TB ${s} thửa ${i + 1} (${th.soThua || '?'}/${th.soTo || '?'})`;
      if (!th.soTo || !th.soThua) kt('P07', 'loi-cung', s, th.viTri, `P07 – ${ten}: thiếu số tờ / số thửa`);
      const k = idNorm(th.soTo) + '|' + idNorm(th.soThua);
      if (th.soTo && th.soThua && gap.has(k)) kt('P24', 'loi-cung', s, th.viTri, `P24 – ${ten} ghi 2 lần`);
      gap.add(k);
      for (const o1 of ['dienTich', 'dienTichPL']) {
        if (o1 === 'dienTichPL' && !xlText(th[o1])) { th[o1] = ''; continue; }
        const a = normArea(th[o1]);
        th[o1] = a.v;
        if (a.doiPhay) phay++;
        if (a.loi) kt('P25', 'loi-cung', s, th.viTri, `P25 – ${ten}${o1 === 'dienTichPL' ? ' (diện tích PL)' : ''}: ${a.loi}`);
      }
      if (th.mdsd && /^[a-z]+([ +,/;&]+[a-z]+)*$/i.test(th.mdsd)) th.mdsd = th.mdsd.toUpperCase();
      // ONT / ONT+CLN → ODT (quy ước đất ở ở phường)
      if (/^(ONT|ONT\s*[+,/;&]\s*CLN|CLN\s*[+,/;&]\s*ONT)$/i.test(th.mdsd)) { const cu = th.mdsd; th.mdsd = 'ODT'; kt('P36', 'chuan-hoa', s, th.viTri, `P36 – ${ten}: MĐSD ${cu} → ODT (đất ở)`); }
      if (!th.diaChi && t.diaChiTaiSan) { th.diaChi = t.diaChiTaiSan; tuDien.push('địa chỉ thửa = địa chỉ tài sản'); }
      if (!th.diaChi && !(n && n.diaChi)) kt('P28', 'loi-cung', s, th.viTri, `P28 – ${ten}: thiếu địa chỉ`);
      if (!th.mdsd) { kt('P26', 'canh-bao', s, th.viTri, `P26 – ${ten}: thiếu mục đích sử dụng`); continue; }
      const o2 = laDatO(th.mdsd);
      const gon = (x) => fold(x).replace(/\s+/g, '');
      if (!th.thoiHan || (o2 && gon(th.thoiHan) === gon(VY.THOI_HAN))) { th.thoiHan = o2 ? VY.DAT_O_THOI_HAN : VY.THOI_HAN; tuDien.push('thời hạn'); }
      if (!th.nguonGoc || (o2 && fold(th.nguonGoc) === fold(VY.NGUON_GOC))) { th.nguonGoc = o2 ? VY.DAT_O_NGUON_GOC : VY.NGUON_GOC; tuDien.push('nguồn gốc'); }
    }
    if (phay) kt('P36', 'chuan-hoa', s, '', `P36 – TB ${s}: đổi ${phay} diện tích từ dấu phẩy sang dấu chấm (56,5 → 56.5)`);
    // số biên nhận
    const theoThua = t.thua.length && t.thua.every((x) => x.soTo && x.soThua) ? VY.SBN_TIEN_TO + t.thua.map((x) => `${x.soTo}.${x.soThua}`).join('-') : '';
    if (!t.soBienNhan && theoThua) { t.soBienNhan = theoThua; dien.P41.push(s); }
    else if (t.soBienNhan && theoThua) {
      const a = khPairs(t.soBienNhan);
      const b = khPairs(theoThua);
      if (!a.length) kt('P31', 'canh-bao', s, '', `P31 – TB ${s}: Số biên nhận không theo mẫu KH 2959.07777.<tờ>.<thửa>-…`);
      else if (a.length !== b.length || a.some((x) => !b.includes(x))) kt('P31', 'canh-bao', s, '', `P31 – TB ${s}: Số biên nhận trong file không khớp danh sách thửa (${a.length} thửa trong số, ${b.length} thửa trong dữ liệu)`);
    }
    if (tuDien.length) dien.P38.push(`${s} (${[...new Set(tuDien)].join(', ')})`);
    ds.push(t);
  }
  for (const t of ds) { const x = sua.get(t.so); if (x) Object.assign(t, structuredClone(x)); }
  ds.sort((a, b) => (parseInt(a.so, 10) || 0) - (parseInt(b.so, 10) || 0) || String(a.so).localeCompare(String(b.so)));

  // giữa các TB: cùng số biên nhận → lỗi cứng; trùng thửa → cảnh báo
  const gom = (ham) => { const m = new Map(); for (const t of ds) for (const k of new Set(ham(t))) { if (!m.has(k)) m.set(k, []); m.get(k).push(t.so); } return m; };
  for (const [, sos] of gom((t) => (t.soBienNhan ? [t.soBienNhan.replace(/\s/g, '').toUpperCase()] : []))) if (sos.length > 1) for (const s of sos) kt('P24', 'loi-cung', s, '', `P24 – TB ${sos.join(' và TB ')} cùng số biên nhận – mỗi hồ sơ một số; sửa dữ liệu`);
  for (const [k, sos] of gom((t) => t.thua.filter((x) => x.soTo && x.soThua).map((x) => idNorm(x.soTo) + '|' + idNorm(x.soThua)))) if (sos.length > 1) kt('P24', 'canh-bao', sos.join(', '), '', `P24 – thửa ${k.split('|').reverse().join('/')} có ở TB ${sos.join(' và TB ')} – kiểm lại`);

  // ---------------- file quét ----------------
  let thieuThuMuc = '';
  if (!thuMucFile) thieuThuMuc = 'chưa chọn thư mục file quét (TB … có DDK.pdf, TBXN.pdf)';
  else if (!fs.existsSync(thuMucFile)) thieuThuMuc = 'không thấy thư mục file quét (đã chuyển / đổi tên / chưa cắm ổ?)';
  if (thieuThuMuc) kt('P15', 'canh-bao', '', thuMucFile || '', 'P15 – ' + thieuThuMuc + ' – app vẫn tiếp nhận, nhập đơn; tới Lưu kho hồ sơ quét thì chờ file');
  else { await ghepFile(ds, thuMucFile, kt); luuNhoPdf(); }

  const liet = (a) => `${a.slice(0, 12).join('; ')}${a.length > 12 ? '…' : ''}`;
  if (dem.P35) kt('P35', 'chuan-hoa', '', '', `P35 – đã chuẩn hoá ${dem.P35} ô số: bỏ =“…”, .0, khoảng trắng, số 0 đầu`);
  if (dien.P38.length) kt('P38', 'chuan-hoa', '', '', `P38 – tự điền ô trống ở ${dien.P38.length} TB: ${liet(dien.P38)}`);
  if (dien.P39.length) kt('P39', 'chuan-hoa', '', '', `P39 – ${liet(dien.P39)}`);
  if (dien.P40.length) kt('P40', 'chuan-hoa', '', '', `P40 – ${liet(dien.P40)}`);
  if (dien.P41.length) kt('P41', 'chuan-hoa', '', '', `P41 – ${dien.P41.length} TB chưa có Số biên nhận: ghép theo danh sách thửa (KH 2959.07777.<tờ>.<thửa>-…)`);
  if (dem.P43mau || dem.P43doan) kt('P43', 'chuan-hoa', '', '', `P43 – bỏ ${dem.P43mau} hàng mẫu (TB “VD”); đoán kiểu hàng cho ${dem.P43doan} hàng có cột Dòng trống`);

  const theoTb = new Map();
  for (const k of kiemTra) for (const s of String(k.so).split(/,\s*/).filter(Boolean)) { if (!theoTb.has(s)) theoTb.set(s, []); theoTb.get(s).push(k); }
  for (const t of ds) {
    const ks = theoTb.get(t.so) || [];
    t.maKiemTra = [...new Set(ks.filter((k) => k.muc !== 'chuan-hoa').map((k) => k.ma))];
    const cung = ks.find((k) => k.muc === 'loi-cung');
    t.loiCung = cung ? cung.noiDung : '';
    t.choFile = thieuThuMuc || ks.filter((k) => ['P08', 'P11', 'P13', 'P14'].includes(k.ma)).map((k) => k.noiDung).join(' · ');
    t.chanBuoc = cung ? ['b1', 'b2', 'b4'] : [];
  }
  const thuTu = { 'loi-cung': 0, 'canh-bao': 1, 'chuan-hoa': 2 };
  kiemTra.sort((a, b) => thuTu[a.muc] - thuTu[b.muc] || (parseInt(a.so, 10) || 0) - (parseInt(b.so, 10) || 0) || a.ma.localeCompare(b.ma));
  const n = (m) => kiemTra.filter((k) => k.muc === m).length;
  return { tb: ds, trang, kiemTra, tongHop: { loiCung: n('loi-cung'), chuanHoa: n('chuan-hoa'), canhBao: n('canh-bao') } };
}

// file quét → TB: theo thư mục “TB <số>” (số biên nhận trong tên phải khớp TB), không có thì theo số biên nhận trong tên file
async function ghepFile(ds, goc, kt) {
  const bySo = new Map(ds.map((t) => [t.so, t]));
  const cap = new Map(ds.map((t) => [t.so, capThua(t)]));
  const khongMau = [];
  const khongThuoc = [];
  for (const f of quetThuMuc(goc)) {
    const kind = loaiQuet(f.ten);
    if (!kind) { khongMau.push(f.ten); continue; }
    if (/07498/.test(f.ten)) { khongThuoc.push(f.ten); continue; }
    const tm = f.thuMuc.split(/[\\/]/).map((d) => /^\s*tb\s*0*(\d+)\b/i.exec(d)).filter(Boolean).pop();
    let pairs = khPairs(f.ten);
    let t = tm ? bySo.get(tm[1]) : null;
    const viTri = (tm ? `TB ${tm[1]}/` : '') + f.ten;
    if (t) {
      const muon = cap.get(t.so);
      if (!pairs.length) pairs = muon;
      else if (!pairs.every((p) => muon.includes(p))) { kt('P14', 'canh-bao', t.so, f.path, `P14 – TB ${t.so}: số biên nhận trong tên file “${f.ten}” không khớp TB này – không dùng file đó`); continue; }
    } else if (pairs.length) {
      const hop = ds.filter((x) => pairs.every((p) => cap.get(x.so).includes(p)));
      t = hop.find((x) => cap.get(x.so).length === pairs.length) || (hop.length === 1 ? hop[0] : null);
    }
    if (!t || !pairs.length) { khongThuoc.push(viTri); continue; }
    if (f.size === 0 || f.size > 80 * 1024 * 1024) { kt('P13', 'canh-bao', t.so, f.path, `P13 – TB ${t.so}: file “${f.ten}” ${f.size ? `quá lớn (${Math.round(f.size / 1048576)} MB, tối đa 80 MB)` : 'trống (0 byte)'} – không dùng`); continue; }
    t.file.push({ kind, pairs, path: f.path, ten: f.ten, size: f.size, luc: Math.round(f.st.mtimeMs), st: f.st });
  }
  const chuaKy = [];
  for (const t of ds) {
    const muon = cap.get(t.so);
    const con = [];
    for (const f of t.file) {
      const x = await xemPdf(f.path, f.st);
      if (!x.pdf) { kt('P13', 'canh-bao', t.so, f.path, `P13 – TB ${t.so}: file “${f.ten}” hỏng hoặc không phải PDF – không dùng`); continue; }
      if (!x.ky) chuaKy.push(`TB ${t.so} ${f.kind === 'don' ? 'DDK' : 'TBXN'}`);
      const { st, ...o } = f;
      con.push(o);
    }
    t.file = con;
    for (const [kind, ten, ma] of [['don', 'Đơn đăng ký (DDK.pdf)', 'P08'], ['tbxn', 'Thông báo xác nhận (TBXN.pdf)', 'P11']]) {
      const ds1 = con.filter((f) => f.kind === kind);
      const du = ds1.filter((f) => f.pairs.length === muon.length);
      if (!ds1.length || !muon.every((p) => ds1.some((f) => f.pairs.includes(p)))) kt(ma, 'canh-bao', t.so, '', `${ma} – TB ${t.so}: thiếu file ${ten} – tới Lưu kho hồ sơ quét thì chờ file`);
      else if (new Set(du.map((f) => f.size)).size > 1) kt('P14', 'canh-bao', t.so, du.map((f) => f.ten).join(' | '), `P14 – TB ${t.so}: có ${du.length} file ${kind === 'don' ? 'DDK' : 'TBXN'} khác nhau – để lại đúng một file`);
    }
  }
  if (khongMau.length) kt('P15', 'canh-bao', '', goc, `P15 – ${khongMau.length} file không có chữ DDK / TBXN trong tên – bỏ qua (vd. “${khongMau[0]}”)`);
  if (khongThuoc.length) kt('P15', 'canh-bao', '', goc, `P15 – ${khongThuoc.length} file không thuộc TB nào đã nạp – bỏ qua (vd. “${khongThuoc[0]}”)`);
  if (chuaKy.length) kt('P12', 'canh-bao', '', goc, `P12 – ${chuaKy.length} file chưa thấy chữ ký số – VBDLIS có thể từ chối: ${chuaKy.slice(0, 12).join(', ')}${chuaKy.length > 12 ? '…' : ''}`);
}

module.exports = { nap, VY, khPairs, loaiQuet, dauTuTienDo };
