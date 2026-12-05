'use strict';
// Quy trình Phường Việt Yên: chạy nguyên bảng điền của tiện ích (quy-trinh/bang-dien.js) trong cửa sổ của từng luồng.
const { chayBang, kiemPhienChung, CHUA_KY } = require('./bang-dien');

const TRANG_GIA_LAP = 'mock-vbdlis.html?nopanel=1';
const kiemPhien = (trang, { cheDo, cv, ld, vaiTro }) => kiemPhienChung(trang, { cheDo, cv, ld, vaiTro });
const chayLuong = (ctx) => chayBang(ctx, { donVi: 'vy', vaiTro: ctx.vaiTro });

const { rong } = require('../buoc');

// dấu tiến độ của bảng điền (tbStage) → tình trạng để app chia việc + việc đang dở (bước 1…5: lib/buoc.js)
function trangThaiTuDau(d) {
  if (rong(d)) return { trangThai: 'chua', buoc: '' };
  if (d.xong) return { trangThai: 'xong', buoc: /^(ds|csv)$/.test(d.xongBy || '') ? '✓ không còn trong danh sách' : d.xongBy === 'tay' ? '✓ đánh dấu tay' : '✓ đã trả hồ sơ' };
  if (d.hoan && CHUA_KY.test(d.hoan.lyDo || '')) return { trangThai: 'cho-file', buoc: '📎 chờ file đã ký số', vanDe: d.hoan.lyDo }; // có file mới là làm tiếp (như Bắc Lũng)
  if (d.hoan) return { trangThai: 'kiem-tay', buoc: '⏸ tạm hoãn', vanDe: [d.hoan.lyDo, d.hoan.loi].filter(Boolean).join(' – ') };
  const f = d.fwd || {};
  const ld = d.ld || d.daDung || d.kd || d.kq || d.trk || d.sot || /^(trk|tra)$/.test(f.k || '') || (f.k === 'ld' && !f.bad && !f.tt);
  if (ld) {
    if (d.trk || f.k === 'tra') return { trangThai: 'dang', buoc: 'còn Trả hồ sơ' };
    if (d.kq || d.quet || f.k === 'trk') return { trangThai: 'dang', buoc: 'lãnh đạo đã trả về, làm 5 tác vụ' };
    return { trangThai: 'cho-ld', buoc: 'hồ sơ đang ở lãnh đạo' };
  }
  if (d.don) return { trangThai: 'dang', buoc: 'đã nhập đơn, còn chuyển lãnh đạo' };
  if (d.cv) return { trangThai: 'dang', buoc: 'còn nhập đơn' };
  if (d.tn) return { trangThai: 'dang', buoc: 'đã tiếp nhận, còn chuyển chuyên viên' };
  if (d.tnClick) return { trangThai: 'dang', buoc: 'Đã bấm Lưu hồ sơ – chờ kiểm lại' };
  return { trangThai: 'chua', buoc: '' };
}

module.exports = { TRANG_GIA_LAP, kiemPhien, chayLuong, trangThaiTuDau };
