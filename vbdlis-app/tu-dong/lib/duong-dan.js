'use strict';
// Đường dẫn dùng chung. Dữ liệu chạy của app nằm NGOÀI repo, trong %USERPROFILE%\VBDLIS-App (không trong AppData: chương trình
// dạng gói MSIX ghi vào AppData thì Windows chuyển sang kho riêng của gói, Chrome mở từ đó sẽ lỗi / người dùng không thấy).
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

const GOC = process.env.VBDLIS_APP_GOC || path.join(os.homedir(), 'VBDLIS-App'); // biến môi trường: chỉ dùng khi thử
const TU_DONG = path.join(GOC, 'tu-dong');

const P = {
  GOC,
  TU_DONG,
  LUONG: path.join(GOC, 'luong'),                 // hồ sơ Chrome của từng luồng: luong\L1, luong\L2…
  BANG: path.join(GOC, 'bang-dieu-khien'),        // hồ sơ Chrome của cửa sổ bảng điều khiển
  NHAT_KY: path.join(TU_DONG, 'nhat-ky'),
  ANH_LOI: path.join(TU_DONG, 'anh-loi'),         // ảnh chụp trang lúc TB vướng (có tên người – chỉ để trên máy này, tự xóa sau 14 ngày)
  MAY_CHU: path.join(TU_DONG, 'may-chu.json'),     // cổng + mã của app đang chạy (mở lần hai thì chỉ mở lại cửa sổ)
  CAP_NHAT: path.join(TU_DONG, 'cap-nhat.json'),   // việc phải làm tiếp sau khi app tự khởi động lại để dùng bản mới
  CAI_DAT: path.join(TU_DONG, 'cai-dat.json'),
  TRANG_THAI: path.join(TU_DONG, 'trang-thai.json'),
  GIAO_DIEN: path.join(__dirname, '..', 'giao-dien'),
  REPO: path.resolve(__dirname, '..', '..', '..'), // D:\Extension
};

function damBaoThuMuc() {
  for (const d of [P.GOC, P.TU_DONG, P.LUONG, P.BANG, P.NHAT_KY, P.ANH_LOI]) fs.mkdirSync(d, { recursive: true });
}

function docJson(file, macDinh) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch { return macDinh; }
}

// ghi an toàn: ghi tệp tạm, đẩy hẳn xuống ổ đĩa rồi mới đổi tên (mất điện giữa chừng không làm hỏng tệp cũ, tệp mới không bị rỗng)
function ghiJson(file, obj) {
  const tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  try {
    fs.writeFileSync(fd, JSON.stringify(obj, null, 1), 'utf8');
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  // phần mềm diệt virus / Excel có thể giữ tệp một lát → thử lại vài lần
  for (let i = 0; ; i++) {
    try { fs.renameSync(tmp, file); return; } catch (e) {
      if (i >= 8 || !/EPERM|EACCES|EBUSY/.test(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1));
    }
  }
}

module.exports = { P, damBaoThuMuc, docJson, ghiJson };
