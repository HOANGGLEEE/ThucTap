'use strict';
// Máy chủ nội bộ cho bảng điều khiển: chỉ nghe 127.0.0.1, cổng ngẫu nhiên, mọi lệnh phải kèm mã bí mật (mã nằm sau dấu # trên
// địa chỉ cửa sổ bảng điều khiển – trang web khác không đọc được). Kiểm Host để chặn trò “DNS rebinding”.
// GET /            → giao diện (thư mục giao-dien)
// GET /api/su-kien → luồng sự kiện (SSE): ảnh trạng thái + dòng nhật ký mới
// POST /api/lenh   → lệnh từ bảng điều khiển (JSON)
// GET /gia-lap/... → trang giả lập VBDLIS của repo (chế độ Thử)
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const LOAI = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
};

function bangNhau(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

class MayChu {
  constructor({ thuMucGiaoDien, thuMucGiaLap, xuLyLenh, layAnh, doiGiaLap, ma }) {
    this.doiGiaLap = doiGiaLap; // (tên tệp, tham số, nội dung) → nội dung đã đổi (chế độ Chạy thử)
    this.thuMucGiaoDien = thuMucGiaoDien;
    this.thuMucGiaLap = thuMucGiaLap;
    this.xuLyLenh = xuLyLenh;
    this.layAnh = layAnh;
    this.khach = new Set();
    this.ma = ma || crypto.randomBytes(24).toString('hex'); // khởi động lại để dùng bản mới: giữ mã cũ, bảng điều khiển đang mở tự nối lại
    this.cong = 0;
  }

  batDau(cong = 0) {
    return new Promise((resolve, reject) => {
      this.server = http.createServer((q, r) => this._xuLy(q, r).catch((e) => {
        try { r.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); r.end(String(e && e.message)); } catch {}
      }));
      this.server.on('error', reject);
      this.server.listen(cong, '127.0.0.1', () => {
        this.cong = this.server.address().port;
        // giữ kết nối SSE sống (một số trình duyệt đóng luồng im lặng quá lâu)
        this._nhip = setInterval(() => { for (const k of this.khach) { try { k.write(': nhip\n\n'); } catch {} } }, 20000);
        resolve(this.cong);
      });
    });
  }

  diaChi() { return `http://127.0.0.1:${this.cong}/#${this.ma}`; }

  async _xuLy(req, res) {
    if ((req.headers.host || '') !== `127.0.0.1:${this.cong}`) { res.writeHead(403); res.end(); return; }
    const url = new URL(req.url, `http://127.0.0.1:${this.cong}`);
    const p = decodeURIComponent(url.pathname);

    if (p === '/api/su-kien') {
      if (!bangNhau(url.searchParams.get('t'), this.ma)) { res.writeHead(403); res.end(); return; }
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 2000\n\n');
      this.khach.add(res);
      this._gui(res, 'anh', this.layAnh());
      req.on('close', () => this.khach.delete(res));
      return;
    }

    if (p === '/api/lenh') {
      if (req.method !== 'POST' || !bangNhau(req.headers['x-ma'], this.ma)) { res.writeHead(403); res.end(); return; }
      let body = '';
      for await (const ch of req) {
        body += ch;
        if (body.length > 2e6) { res.writeHead(413); res.end(); return; }
      }
      let lenh;
      try { lenh = JSON.parse(body || '{}'); } catch { res.writeHead(400); res.end(); return; }
      let kq;
      try { kq = { ok: true, ...(await this.xuLyLenh(lenh)) }; } catch (e) { kq = { ok: false, loi: String((e && e.message) || e) }; }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(kq));
      return;
    }

    // tệp tĩnh: giao diện hoặc trang giả lập (không cho ra ngoài thư mục)
    let goc = this.thuMucGiaoDien;
    let rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
    if (rel.startsWith('gia-lap/') && this.thuMucGiaLap) { goc = this.thuMucGiaLap; rel = rel.slice('gia-lap/'.length); }
    const file = path.resolve(goc, rel);
    if (!file.startsWith(path.resolve(goc) + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
    const csp = goc === this.thuMucGiaoDien ? { 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:" } : {};
    res.writeHead(200, { 'Content-Type': LOAI[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store', ...csp });
    if (goc === this.thuMucGiaLap && url.searchParams.get('xa') === 'bl' && this.doiGiaLap) { res.end(this.doiGiaLap(fs.readFileSync(file, 'utf8'))); return; }
    fs.createReadStream(file).pipe(res);
  }

  _gui(res, su, duLieu) {
    try { res.write(`event: ${su}\ndata: ${JSON.stringify(duLieu)}\n\n`); } catch {}
  }

  phat(su, duLieu) { for (const k of this.khach) this._gui(k, su, duLieu); }

  soKhach() { return this.khach.size; }

  dung() {
    clearInterval(this._nhip);
    for (const k of this.khach) { try { k.end(); } catch {} }
    try { this.server.close(); } catch {}
  }
}

module.exports = { MayChu };
