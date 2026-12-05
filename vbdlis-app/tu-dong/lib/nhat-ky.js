'use strict';
// Nhật ký hoạt động: giữ 1000 dòng gần nhất trong bộ nhớ (cho bảng điều khiển) + ghi tệp theo ngày trong
// %USERPROFILE%\VBDLIS-App\tu-dong\nhat-ky (ngoài repo). Không ghi tên người, số giấy tờ – chỉ số TB, bước, trạng thái.
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { P } = require('./duong-dan');

const pad = (n) => String(n).padStart(2, '0');
const gio = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
const ngay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

class NhatKy extends EventEmitter {
  constructor() {
    super();
    this.dong = [];   // { luc, muc: 'tin'|'loi'|'canh', luong, tb, noiDung }
    this.che = (s) => s; // che tên người / số giấy tờ trước khi ghi tệp (ung-dung.js đặt theo dữ liệu đang nạp)
    this.loi = [];    // riêng các dòng lỗi / cần bạn (khung “Thông báo lỗi”)
  }

  ghi(muc, noiDung, { luong = '', tb = '' } = {}) {
    const d = new Date();
    const dong = { luc: gio(d), muc, luong, tb, noiDung: String(noiDung) };
    this.dong.push(dong);
    if (this.dong.length > 1000) this.dong.shift();
    if (muc !== 'tin') {
      this.loi.push(dong);
      if (this.loi.length > 200) this.loi.shift();
    }
    const txt = `[${dong.luc}] ${luong ? luong + ' ' : ''}${tb ? 'TB ' + tb + ': ' : ''}${dong.noiDung}`;
    try { fs.appendFileSync(path.join(P.NHAT_KY, ngay(d) + '.log'), (muc === 'tin' ? '' : muc.toUpperCase() + ' ') + this.che(txt) + '\r\n', 'utf8'); } catch {}
    this.emit('dong', dong);
    return dong;
  }

  tin(noiDung, ng) { return this.ghi('tin', noiDung, ng); }
  canh(noiDung, ng) { return this.ghi('canh', noiDung, ng); }
  baoLoi(noiDung, ng) { return this.ghi('loi', noiDung, ng); }
}

module.exports = { NhatKy, gio, ngay };
