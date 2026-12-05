'use strict';
// VBDLIS Tự Động – điểm khởi động. Chạy: node main.js [--khong-mo-bang]
// App đang chạy rồi (có may-chu.json + trả lời) → chỉ mở lại cửa sổ bảng điều khiển rồi thoát.
// --doi-ban: bản mới thay bản đang thoát (app tự cập nhật) · --kiem-ma: chỉ nạp thử mã rồi thoát
if (process.argv.includes('--kiem-ma')) {
  require('./lib/cap-nhat').napThu();
  process.exit(0);
}
const { P, damBaoThuMuc, docJson } = require('./lib/duong-dan');
const { UngDung } = require('./lib/ung-dung');

process.on('unhandledRejection', (e) => { console.error('Lỗi chưa bắt:', e); });

// khóa một bản: ống có tên của Windows – app tắt / hỏng thì tự mất
function giuKhoa() {
  return new Promise((ok) => {
    const s = require('node:net').createServer((c) => c.destroy());
    s.once('error', () => ok(false));
    s.listen('\\\\.\\pipe\\vbdlis-tu-dong-' + require('node:os').userInfo().username + (process.env.VBDLIS_APP_GOC ? '-' + require('node:crypto').createHash('sha1').update(process.env.VBDLIS_APP_GOC).digest('hex').slice(0, 8) : ''), () => { s.unref(); ok(true); });
  });
}

async function moAppDangChay(moBang) {
  const cu = docJson(P.MAY_CHU, null);
  if (cu && cu.cong && cu.ma) {
    try {
      const r = await fetch(`http://127.0.0.1:${cu.cong}/api/lenh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-ma': cu.ma },
        body: JSON.stringify({ lenh: moBang ? 'moBang' : 'kiemPhien' }),
        signal: AbortSignal.timeout(3000),
      });
      if (r.ok) { console.log('App đang chạy – đã mở lại bảng điều khiển.'); process.exit(0); }
    } catch {}
  }
}

(async () => {
  damBaoThuMuc();
  const moBang = !process.argv.includes('--khong-mo-bang');
  const doiBan = process.argv.includes('--doi-ban');
  for (let i = 0; !(await giuKhoa()); i++) {
    if (!doiBan) await moAppDangChay(moBang); // bản kia có thể đang khởi động / đang thoát → thử lại
    if (i >= 10) throw new Error('một bản app khác đang chạy mà không trả lời – tắt nó (Task Manager → Node.js) rồi mở lại');
    await new Promise((r) => setTimeout(r, 1000));
  }
  const app = new UngDung();
  await app.khoiDong({ moBang, doiBan });
  console.log(`VBDLIS Tự Động: ${app.may.diaChi().replace(/#.*/, '')} (mã trong may-chu.json)`);
})().catch((e) => {
  console.error('Không khởi động được app:', e);
  process.exit(1);
});
