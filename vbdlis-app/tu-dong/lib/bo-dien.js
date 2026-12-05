'use strict';
// Bộ điền: nạp trang/filler.js (bản sao bộ điền của tiện ích cũ) vào “thế giới riêng” của mọi khung qua CDP và chạy các lệnh
// vbdlis-fill / vbdlis-act / vbdlis-scan giống background.js cũ: chạy trong mọi khung → bước 2 (ô ngày / ô số / ô có mặt nạ) bằng
// page-setter trong thế giới của trang → kiểm lại (verify). Lệnh filler gửi ra ngoài (chrome.runtime.sendMessage) đi qua kênh nối
// CDP (Runtime.addBinding) về Node. Gắn file: chặn hộp chọn file của Chrome (Page.setInterceptFileChooserDialog) rồi đặt file thẳng.
const fs = require('node:fs');
const path = require('node:path');
const { THE_GIOI, ngu } = require('./trang');

const FILLER = fs.readFileSync(path.join(__dirname, '..', 'trang', 'filler.js'), 'utf8');
const PS = new Function(fs.readFileSync(path.join(__dirname, '..', 'trang', 'page-setter.js'), 'utf8') + '\n;return { vbdlisPageSetter, vbdlisFireSelect2, vbdlisArmFile, vbdlisDanhMuc, vbdlisKiemThua };')();
const KENH = '__vtKenh';

const SHIM = `(() => {
  if (window.__vtShim) return;
  window.__vtShim = 1;
  const cho = new Map();
  let seq = 0;
  window.__vtTraLoi = (id, r) => { const f = cho.get(id); cho.delete(id); if (f) f(r); };
  const gui = (msg) => new Promise((resolve) => {
    const id = ++seq;
    cho.set(id, resolve);
    try { window.${KENH}(JSON.stringify({ id, msg })); } catch (e) { cho.delete(id); resolve({ ok: false, error: 'mất kênh nối app' }); }
  });
  try { window.chrome = window.chrome || {}; window.chrome.runtime = { sendMessage: gui, id: 'vbdlis-tu-dong' }; } catch (e) {}
})();`;

class BoDien {
  // doiFiller: bộ điền bản đổi (TB Bắc Lũng làm như Việt Yên: mã xã 07498 – bien-the-bl.js)
  constructor(trang, { tocDo = 1, doiFiller = null } = {}) {
    this.trang = trang;
    this.tocDo = tocDo;
    trang.thuVien = SHIM + '\n' + (doiFiller ? doiFiller(FILLER) : FILLER);
    this._kenh = null;
  }

  async _damBaoKenh() {
    if (this._kenh) return this._kenh;
    this._kenh = (async () => {
      this._nghe = (p, sid) => {
        if (sid !== this.trang.sessionId || p.name !== KENH) return;
        this._nhanKenh(p).catch(() => {});
      };
      this.trang.cdp.on('Runtime.bindingCalled', this._nghe);
      await this.trang.send('Runtime.addBinding', { name: KENH, executionContextName: THE_GIOI });
    })();
    this._kenh.catch(() => { this.dong(); });
    return this._kenh;
  }

  // thôi nghe kênh (lượt chạy xong) – không thì lượt sau có hai nơi cùng trả lời một lệnh (tải file hai lần)
  dong() {
    if (this._nghe) this.trang.cdp.off('Runtime.bindingCalled', this._nghe);
    this._nghe = null;
    this._kenh = null;
  }

  async _nhanKenh(p) {
    let req;
    try { req = JSON.parse(p.payload); } catch { return; }
    let r;
    try {
      const m = req.msg || {};
      if (m.type === 'vbdlis-fill' || m.type === 'vbdlis-act' || m.type === 'vbdlis-scan') r = { ok: true, frames: await this.chay(m) };
      else if (m.type === 'vbdlis-select2') r = { ok: true, frames: [await this.select2(m.label)] };
      else if (m.type === 'vbdlis-danhmuc') r = { ok: true, result: await this.trang.chay(PS.vbdlisDanhMuc, [Number(m.xaId) || 0], { theGioi: 'trang', thoiGian: 60000 }) }; // danh mục Tổ dân phố của trang rỗng → nhờ trang tải lại
      else if (m.type === 'vbdlis-kiemthua') r = { ok: true, result: await this.trang.chay(PS.vbdlisKiemThua, [Number(m.xaId) || 0, (m.thua || []).map((t) => ({ soThua: String(t.soThua), soTo: String(t.soTo) }))], { theGioi: 'trang', thoiGian: 300000 }) }; // (chỉ đọc) thửa đã tồn tại chưa
      else if (m.type === 'vbdlis-whoami') r = { ok: true, tabId: this.trang.targetId };
      else if (/^vbdlis-(claim|shown|boot|beep|badge|notify-clear)$/.test(m.type)) r = { ok: true };
      else if (this.xuLyKhac) r = await this.xuLyKhac(m); // vt-* của bộ máy quy trình, vbdlis-config, vbdlis-notify…
      else r = { ok: false, error: 'lệnh lạ: ' + m.type };
    } catch (e) {
      r = { ok: false, error: String((e && e.message) || e) };
    }
    await this.trang.send('Runtime.evaluate', {
      expression: `window.__vtTraLoi && window.__vtTraLoi(${JSON.stringify(req.id)}, ${JSON.stringify(r)})`,
      contextId: p.executionContextId,
    }).catch(() => {});
  }

  // chạy một lệnh trong mọi khung (như execRaw + runInFrames của background.js cũ) → [kết quả từng khung]
  async chay(msg) {
    await this._damBaoKenh();
    msg = { speed: this.tocDo, ...msg };
    const res = [];
    for (const k of await this.trang.cacKhung()) {
      try {
        const kq = await this.trang.chay((m) => (window.__vbdlis ? window.__vbdlis.run(m) : null), [msg], { khung: k.id, thoiGian: 120000 });
        res.push({ khung: k.id, kq });
      } catch (e) { /* khung vừa đổi trang / không chạy được */ }
    }
    if (msg.type === 'vbdlis-fill') {
      for (const r of res) {
        const out = r.kq;
        if (!out || !out.retry || !out.retry.length) continue;
        try {
          const p = await this.trang.chay(PS.vbdlisPageSetter, [out.retry], { khung: r.khung, theGioi: 'trang' });
          const v = await this.trang.chay((t, m) => (window.__vbdlis ? window.__vbdlis.verify(t, m) : null), [out.token, p || []], { khung: r.khung });
          if (v) r.kq = v;
        } catch (e) {
          for (const it of out.retry) {
            const x = out.results && out.results[it.idx];
            if (x) { x.ok = false; x.msg = 'chưa kiểm tra được (' + ((e && e.message) || e) + ')'; }
          }
        }
      }
    }
    return res.map((r) => (r.kq && typeof r.kq === 'object' ? { ...r.kq, frameId: r.khung } : r.kq)).filter(Boolean);
  }

  fill(section, values) { return this.chay({ type: 'vbdlis-fill', section, values }); }
  act(action, thamSo = {}) { return this.chay({ type: 'vbdlis-act', action, ...thamSo }); }
  scan() { return this.chay({ type: 'vbdlis-scan' }); }

  // ô select2 chỉ nghe sự kiện “select2:select” → bắn sự kiện đó trong thế giới của trang (như fireSelect2 cũ)
  async select2(label) {
    const res = await this.act('markSelect', { label });
    const hits = res.filter((r) => r && r.ok);
    if (hits.length !== 1) return { ok: false, why: hits.length ? 'thấy nhiều ô ' + label : 'không thấy ô ' + label };
    return this.trang.chay(PS.vbdlisFireSelect2, [hits[0].id], { khung: hits[0].frameId, theGioi: 'trang' });
  }

  // cài móc “Tải lên” trong trang: nút Tải lên của dòng dùng file bảng điền đã đặt sẵn (như vbdlis-arm-file cũ)
  mocFile() { return this.trang.chay(PS.vbdlisArmFile, [], { theGioi: 'trang' }); }

  // Gắn file: bật chặn hộp chọn file, chạy hanhDong() (vd. bấm “Tải lên”), trang mở hộp chọn file → đặt cacFile vào đúng ô đó.
  async ganFileKhiTrangHoi(cacFile, hanhDong, { thoiGian = 15000 } = {}) {
    for (const f of cacFile) if (!fs.existsSync(f)) throw new Error('không thấy file ' + path.basename(f));
    const t = this.trang;
    await t.send('Page.setInterceptFileChooserDialog', { enabled: true });
    let nghe;
    const hoi = new Promise((resolve) => {
      const het = setTimeout(() => resolve(null), thoiGian);
      nghe = (p, sid) => {
        if (sid !== t.sessionId) return;
        clearTimeout(het);
        resolve(p);
      };
      t.cdp.on('Page.fileChooserOpened', nghe);
    });
    try {
      await hanhDong();
      const p = await hoi;
      if (!p) return { ok: false, why: 'trang không mở hộp chọn file' };
      // ô còn giữ file của lần tải trước (trang báo “Thử lại”): đưa lại đúng file đó thì Chrome không báo “change”, trang không tải gì → xoá ô trước, như trang tự làm
      try {
        const o = await t.send('DOM.resolveNode', { backendNodeId: p.backendNodeId });
        await t.send('Runtime.callFunctionOn', { objectId: o.object.objectId, functionDeclaration: 'function(){ if (this.files && this.files.length) this.value = ""; }' });
        await t.send('Runtime.releaseObject', { objectId: o.object.objectId }).catch(() => {});
      } catch {}
      await t.send('DOM.setFileInputFiles', { files: cacFile, backendNodeId: p.backendNodeId });
      return { ok: true };
    } finally {
      t.cdp.off('Page.fileChooserOpened', nghe);
      await t.send('Page.setInterceptFileChooserDialog', { enabled: false }).catch(() => {});
    }
  }

  // bộ máy quy trình đánh dấu nút “Tải lên” bằng selector `chon` → app bấm nút đó (cú bấm thật qua CDP), trang mở hộp chọn file,
  // app đặt file thật từ đĩa. Tìm nút trong mọi khung.
  async taiLen(chon, cacFile) {
    let khung = null;
    for (const k of await this.trang.cacKhung()) {
      try {
        if (await this.trang.chay((s) => !!document.querySelector(s), [chon], { khung: k.id })) { khung = k.id; break; }
      } catch {}
    }
    if (!khung) return { ok: false, why: 'không thấy nút Tải lên đã đánh dấu (' + chon + ')' };
    return this.ganFileKhiTrangHoi(cacFile, async () => {
      // cú bấm thật (có user activation) vào giữa nút; không được thì bấm bằng mã
      const toaDo = await this.trang.chay((s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const tren = document.elementFromPoint(x, y); // nút bị che / trang phóng to → bấm bằng mã
        return { x, y, w: r.width, h: r.height, thay: !!tren && (el === tren || el.contains(tren) || tren.contains(el)) };
      }, [chon], { khung });
      const laKhungChinh = khung === this.trang.mainFrameId;
      if (toaDo && toaDo.w > 0 && toaDo.h > 0 && toaDo.thay && laKhungChinh) {
        for (const type of ['mousePressed', 'mouseReleased']) {
          await this.trang.send('Input.dispatchMouseEvent', { type, x: toaDo.x, y: toaDo.y, button: 'left', clickCount: 1 });
        }
      } else {
        await this.trang.chay((s) => { const el = document.querySelector(s); if (el) el.click(); }, [chon], { khung });
      }
    });
  }

  ngu(ms) { return ngu(ms * Math.max(1, this.tocDo)); }
}

module.exports = { BoDien };
