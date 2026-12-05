'use strict';
// Xã Bắc Lũng làm GIỐNG HỆT Phường Việt Yên (03/12 – bạn: “để giống hệt Việt Yên đi”): cùng bảng điền, cùng bộ điền, cùng 5 bước; chỉ khác
// mã xã 07777 → 07498, tên Phường/Xã, Thời hạn / Nguồn gốc mặc định, và xã thì đất ở giữ ONT (không đổi ODT), thửa điền đúng như file dữ liệu.
// Đổi ngay lúc nạp vào trang (trang/bang-dien.js, trang/filler.js giữ nguyên). Chỗ nào không khớp thì báo lỗi, không chạy bản đổi thiếu.
const { BL } = require('../du-lieu');

const XA_VY = '07777';
const XA_BL = BL.MA_XA;
const DUOI_BANG = [
  ['Phường/Xã', "const DEFAULT_PHUONG = 'Phường Việt Yên (Phường Bích Động - Thị xã Việt Yên cũ)';", `const DEFAULT_PHUONG = ${JSON.stringify(BL.PHUONG)};`],
  ['Thời hạn', "const DEFAULT_THOI_HAN = '50 năm';", `const DEFAULT_THOI_HAN = ${JSON.stringify(BL.THOI_HAN)};`],
  ['Nguồn gốc', "const DEFAULT_NGUON_GOC = 'Công nhận QSDĐ như giao đất không thu tiền sử dụng đất';", `const DEFAULT_NGUON_GOC = ${JSON.stringify(BL.NGUON_GOC)};`],
  ['ONT giữ nguyên', "    if (/^(ONT|ONT\\s*[+,\\/;&]\\s*CLN|CLN\\s*[+,\\/;&]\\s*ONT)$/i.test(m)) return 'ODT';\n", ''],
  ['Nguồn gốc đất ở theo file', '    if (isDatO(t) && (!v || norm(v) === norm(DEFAULT_NGUON_GOC))) return DAT_O_NGUON_GOC;\n', ''],
  ['Thời hạn đất ở theo file', '    if (isDatO(t) && (!v || k(v) === k(DEFAULT_THOI_HAN))) return DAT_O_THOI_HAN;\n', ''],
  // mẫu tab Trường dùng chung hai đơn vị: giá trị Phường/Xã cố định bạn lưu lúc làm Việt Yên không được dùng cho Bắc Lũng
  ['Phường/Xã của mẫu', '      const rp = recepPlan();\n', "      const rp = recepPlan();\n      if (rp.phuongXa.use === 'fix') rp.phuongXa = { use: 'tb' };\n"],
];

function doi(ma, ten, cu, moi) {
  const n = ma.split(cu).length - 1;
  if (n !== 1) throw new Error(`bảng điền cho Bắc Lũng: chỗ “${ten}” thấy ${n} (cần đúng 1) – bản app này chưa chạy được, đừng dùng`);
  return ma.replace(cu, () => moi);
}

function doiMaXa(ma, ten, itNhat) {
  const n = (ma.match(/2959(?:\\s\*)?\\?\s*\\?\.(?:\\s\*)?07777/g) || []).length;
  if (n < itNhat) throw new Error(`${ten} cho Bắc Lũng: chỉ thấy ${n} chỗ mã xã ${XA_VY} (cần từ ${itNhat}) – bản app này chưa chạy được`);
  return ma.split(XA_VY).join(XA_BL);
}

const bangBl = (ma) => DUOI_BANG.reduce((m, [ten, cu, moi]) => doi(m, ten, cu, moi), doiMaXa(ma, 'bảng điền', 12));
const fillerBl = (ma) => doiMaXa(ma, 'bộ điền', 2);

// trang giả lập Việt Yên → cùng trang đó cho Bắc Lũng (chế độ Chạy thử): mã xã, tên xã, tài khoản trong Cài đặt của Bắc Lũng
function trangGiaLapBl(ma, { cv = '', ld = '' } = {}) {
  const gon = (x) => String(x || '').replace(/[^\w.@-]/g, '');
  let m = ma.split(XA_VY).join(XA_BL)
    .split('Phường Việt Yên (Phường Bích Động - Thị xã Việt Yên cũ)').join(BL.PHUONG)
    .split('Phường Việt Yên').join('Xã Bắc Lũng')
    .split('Thị xã Việt Yên').join('Huyện Lục Nam')
    .split('href="?view=tiepnhan"').join('href="?nopanel=1&xa=bl&view=tiepnhan"'); // đi menu vẫn ở trang của Bắc Lũng
  // giữ đuôi của các tài khoản mồi nhử (…_vy2, …_vy_cu): vẫn là tài khoản khác
  if (gon(cv)) m = m.split('bgi.chuyenvien03_vy').join(gon(cv));
  if (gon(ld)) m = m.split('bgi.lanhdao02_vy').join(gon(ld));
  return m;
}

module.exports = { bangBl, fillerBl, trangGiaLapBl };
