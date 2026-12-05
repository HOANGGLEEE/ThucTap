'use strict';
// App tự cập nhật (03/12 – bạn: “có cách nào tự cập nhật lên không”). App nạp mã một lần lúc mở; sửa mã xong thì đổi số trong
// tu-dong\phien-ban.json → app đang mở thấy số mới: chạy thử nạp mã mới (--kiem-ma), được mới khởi động lại.
// Không chạy gì, bạn không thao tác 20 giây → tự khởi động lại. Đang chạy → chờ hết lượt, hoặc bạn bấm “Cập nhật ngay” (dừng an toàn → mở lại → chạy tiếp).
// Chỉ nhìn tệp trên máy này, không tải gì từ mạng. Cửa sổ Chrome của các luồng không đóng, giữ đăng nhập.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');

const GOC = path.join(__dirname, '..');
const MAIN = path.join(GOC, 'main.js');
const TEP = process.env.VBDLIS_APP_BAN || path.join(GOC, 'phien-ban.json'); // biến môi trường: chỉ dùng khi thử

function docBan() {
  try {
    const j = JSON.parse(fs.readFileSync(TEP, 'utf8').replace(/^﻿/, ''));
    return j && j.ban ? { ban: String(j.ban), noiDung: String(j.noiDung || '') } : null;
  } catch { return null; }
}

// chạy ở tiến trình riêng (node main.js --kiem-ma): nạp đủ mã của app và mã chạy trong trang, sai chỗ nào thì ném lỗi
function napThu() {
  require('./ung-dung');
  require('./quy-trinh/viet-yen');
  require('./quy-trinh/bac-lung');
  const { maBang } = require('./quy-trinh/bang-dien');
  const doc = (...x) => fs.readFileSync(path.join(GOC, ...x), 'utf8');
  for (const f of fs.readdirSync(path.join(GOC, 'trang')).filter((x) => x.endsWith('.js') && x !== 'tao-bang-dien.js')) new Function(doc('trang', f));
  new Function(doc('giao-dien', 'app.js'));
  new Function(maBang('vy'));
  new Function(maBang('bl', true));
  new Function(require('./quy-trinh/bien-the-bl').fillerBl(doc('trang', 'filler.js')));
}

// → '' khi mã mới nạp được, không thì câu lỗi
const kiemMa = () => new Promise((ok) => {
  execFile(process.execPath, [MAIN, '--kiem-ma'], { cwd: GOC, windowsHide: true, timeout: 60000 }, (e, ra, loi) => {
    if (!e) return ok('');
    const d = String(loi || '').split(/\r?\n/).filter((x) => /Error/.test(x))[0];
    ok((d || e.message || 'không rõ').trim().slice(0, 200));
  });
});

const moBanMoi = () => spawn(process.execPath, [MAIN, '--khong-mo-bang', '--doi-ban'], { cwd: GOC, detached: true, stdio: 'ignore', windowsHide: true }).unref();

module.exports = { docBan, napThu, kiemMa, moBanMoi };
