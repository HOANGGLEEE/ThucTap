'use strict';
// Mở / nối lại trình duyệt cho từng luồng (L1, L2…): mỗi luồng một hồ sơ Chrome riêng (%USERPROFILE%\VBDLIS-App\luong\Lx)
// và một cổng gỡ lỗi do Chrome tự chọn (--remote-debugging-port=0 → tệp DevToolsActivePort trong hồ sơ).
// Dùng Chrome đã cài trên máy (tự cập nhật); không có thì Chrome for Testing của app, rồi Edge.
// Đăng nhập, captcha, mật khẩu: người dùng tự làm trong cửa sổ đó – app không gõ hộ.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { Cdp } = require('./cdp');
const { Trang, ngu } = require('./trang');
const { P } = require('./duong-dan');

function timTrinhDuyet() {
  const ds = [];
  const pf = process.env.ProgramFiles || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const lad = process.env.LOCALAPPDATA || '';
  ds.push([path.join(pf, 'Google\\Chrome\\Application\\chrome.exe'), 'Chrome']);
  ds.push([path.join(pf86, 'Google\\Chrome\\Application\\chrome.exe'), 'Chrome']);
  if (lad) ds.push([path.join(lad, 'Google\\Chrome\\Application\\chrome.exe'), 'Chrome']);
  try {
    const v = fs.readFileSync(path.join(P.GOC, 'trinh-duyet', 'dang-dung.txt'), 'utf8').trim();
    if (v) ds.push([path.join(P.GOC, 'trinh-duyet', v, 'chrome-win64', 'chrome.exe'), 'Chrome for Testing']);
  } catch {}
  ds.push([path.join(pf86, 'Microsoft\\Edge\\Application\\msedge.exe'), 'Edge']);
  ds.push([path.join(pf, 'Microsoft\\Edge\\Application\\msedge.exe'), 'Edge']);
  for (const [f, ten] of ds) if (fs.existsSync(f)) return { exe: f, ten };
  return null;
}

async function layJson(url, ms = 1500) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

function docCong(hoSo) {
  try {
    const [cong, duong] = fs.readFileSync(path.join(hoSo, 'DevToolsActivePort'), 'utf8').split(/\r?\n/);
    const c = parseInt(cong, 10);
    return c > 0 ? { cong: c, duong: (duong || '').trim() } : null;
  } catch {
    return null;
  }
}

// tắt hộp “Lưu mật khẩu?” trong hồ sơ Chrome của luồng: không che trang, không lưu mật khẩu VBDLIS (chỉ sửa khi hồ sơ chưa mở)
function tatHoiMatKhau(hoSo) {
  const f = path.join(hoSo, 'Default', 'Preferences');
  try {
    const d = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
    if (d.credentials_enable_service === false && d.profile && d.profile.password_manager_enabled === false) return;
    d.credentials_enable_service = false;
    d.profile = { ...(d.profile || {}), password_manager_enabled: false };
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(d), 'utf8');
  } catch {}
}

// Chrome khác (mở tay, không có cổng điều khiển) đang giữ hồ sơ này: Chrome giữ tệp “lockfile” riêng cho nó
function hoSoDangMo(hoSo) {
  const f = path.join(hoSo, 'lockfile');
  if (!fs.existsSync(f)) return false;
  try { fs.closeSync(fs.openSync(f, 'r+')); return false; } catch { return true; }
}

class Luong {
  constructor(ten, { url, coThem = [], hoSo = ten } = {}) {
    this.ten = ten;                 // 'L1'
    this.hoSo = path.join(P.LUONG, hoSo);
    this.url = url;
    this.coThem = coThem;
    this.cdp = null;
    this.cong = null;
    this.trang = null;
    this.trinhDuyet = null;
  }

  dangNoi() { return !!(this.cdp && !this.cdp.closed); }

  // nối vào Chrome của luồng nếu đang mở; chưa mở thì mở (moiNeuChuaCo)
  async noi({ moiNeuChuaCo = true } = {}) {
    if (this.dangNoi()) return this;
    // hai nơi cùng gọi (kiểm phiên định kỳ + bạn bấm nút) → chờ nhau, không nối / mở hai lần
    while (this._dangNoi) await this._dangNoi.catch(() => {});
    if (this.dangNoi()) return this;
    this._dangNoi = this._noi(moiNeuChuaCo);
    try { return await this._dangNoi; } finally { this._dangNoi = null; }
  }

  async _noi(moiNeuChuaCo) {
    let c = docCong(this.hoSo);
    let ver = c ? await layJson(`http://127.0.0.1:${c.cong}/json/version`) : null;
    if (!ver) {
      if (!moiNeuChuaCo) return null;
      const td = timTrinhDuyet();
      if (!td) throw new Error('máy chưa có Chrome / Edge');
      this.trinhDuyet = td;
      fs.mkdirSync(this.hoSo, { recursive: true });
      // Chrome vừa đóng còn giữ hồ sơ một lát → chờ; vẫn giữ = cửa sổ khác đang mở hồ sơ này (mở thêm sẽ thành 2 tab, VBDLIS văng phiên)
      for (let i = 0; hoSoDangMo(this.hoSo); i++) {
        if (i >= 20) throw new Error(`Chrome luồng ${this.ten} đang mở mà app không điều khiển được – đóng hết cửa sổ Chrome của luồng này rồi bấm “Mở Chrome các luồng”`);
        await ngu(300);
      }
      try { fs.unlinkSync(path.join(this.hoSo, 'DevToolsActivePort')); } catch {}
      tatHoiMatKhau(this.hoSo);
      const co = [
        `--user-data-dir=${this.hoSo}`,
        '--remote-debugging-port=0',
        '--no-first-run',
        '--no-default-browser-check',
        // chạy đủ nhanh cả khi cửa sổ bị che / thu nhỏ (Chrome mặc định làm chậm trang ẩn)
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        ...this.coThem,
        this.url || 'about:blank',
      ];
      const ch = spawn(td.exe, co, { detached: true, stdio: 'ignore', windowsHide: false });
      ch.unref();
      for (let i = 0; i < 100 && !ver; i++) {
        await ngu(200);
        c = docCong(this.hoSo);
        if (c) ver = await layJson(`http://127.0.0.1:${c.cong}/json/version`);
      }
      if (!ver) throw new Error(`không mở được trình duyệt cho luồng ${this.ten}`);
    }
    this.cong = c.cong;
    const cdp = new Cdp(ver.webSocketDebuggerUrl);
    await cdp.connect();
    cdp.on('dong', () => { if (this.cdp === cdp) { this.cdp = null; this.trang = null; } });
    this.cdp = cdp;
    return this;
  }

  // tab làm việc: tab đang mở trang VBDLIS (hoặc trang thử), không có thì tab đầu tiên / mở tab mới
  async layTrang() {
    if (this.trang && !this.trang.dong) return this.trang;
    while (this._dangLay) await this._dangLay.catch(() => {});
    if (this.trang && !this.trang.dong) return this.trang;
    this._dangLay = this._layTrang();
    try { return await this._dangLay; } finally { this._dangLay = null; }
  }

  // tab đang ở trang khác (trang thử của lần mở app trước – cổng cũ, đổi chế độ Thật / Thử…) → mở đúng trang làm việc
  async veTrangLamViec() {
    const trang = await this.layTrang();
    const u = String(trang.url || '');
    const dung = /mplis\.gov\.vn/.test(this.url) ? /^https:\/\/[\w.-]*mplis\.gov\.vn/i.test(u) : u.startsWith(new URL(this.url).origin + '/gia-lap/');
    if (!dung) await trang.dieuHuong(this.url);
    return trang;
  }

  async _layTrang() {
    // không tự mở Chrome ở đây (chỉ nút Mở / Thêm Chrome mới mở): cửa sổ vừa bị đóng thì báo, không bật lại
    if (!(await this.noi({ moiNeuChuaCo: false }))) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở” ở luồng này');
    const { targetInfos } = await this.cdp.send('Target.getTargets');
    const tabs = targetInfos.filter((t) => t.type === 'page' && !/^(chrome|devtools|edge):/.test(t.url));
    const hop = this.url ? new URL(this.url).host : '';
    let t = tabs.find((x) => hop && x.url.includes(hop)) || tabs.find((x) => /mplis\.gov\.vn/.test(x.url)) || tabs[0];
    if (!t) {
      const { targetId } = await this.cdp.send('Target.createTarget', { url: this.url || 'about:blank' });
      t = { targetId };
    }
    this.trang = await Trang.gan(this.cdp, t.targetId);
    const tr = this.trang;
    tr.on('dong', () => { if (this.trang === tr) this.trang = null; });
    return tr;
  }

  async dong() {
    try { if (this.cdp) await this.cdp.send('Browser.close'); } catch {}
    this.cdp = null;
    this.trang = null;
  }
}

module.exports = { Luong, timTrinhDuyet, layJson, docCong };
