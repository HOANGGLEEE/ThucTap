'use strict';
// Một tab của trình duyệt (phiên CDP): khung (frame), "thế giới riêng" (isolated world – như content script, trang không thấy
// biến của app), chạy hàm trong trang, chờ điều kiện, gắn file vào ô chọn file, hộp thoại alert/confirm.
const { EventEmitter } = require('node:events');

const THE_GIOI = 'vbdlis-tu-dong';
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));

class Trang extends EventEmitter {
  constructor(cdp, targetId, sessionId) {
    super();
    this.setMaxListeners(0);
    this.cdp = cdp;
    this.targetId = targetId;
    this.sessionId = sessionId;
    this.mainCtx = new Map(); // frameId → context mặc định (thế giới của trang)
    this.isoCtx = new Map(); // frameId → context thế giới riêng
    this.thuVien = '';        // mã nạp vào thế giới riêng trước mỗi lần chạy (window.__vt)
    this.daNapThuVien = new Set();
    this.mainFrameId = null;
    this.hopThoai = [];       // các hộp alert/confirm/prompt đã gặp (để luồng xử lý / ghi nhật ký)
    this.xuLyHopThoai = null; // (thông tin) → { accept, promptText } hoặc { deBan: true } – mặc định: chấp nhận
    this.dong = false;
    this._ngheSuKien();
  }

  static async gan(cdp, targetId) {
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    const t = new Trang(cdp, targetId, sessionId);
    await t._batDau();
    return t;
  }

  _ngheSuKien() {
    const la = (sid) => sid === this.sessionId;
    this._h = {
      'Runtime.executionContextCreated': (p, sid) => {
        if (!la(sid)) return;
        const c = p.context;
        const fid = c.auxData && c.auxData.frameId;
        if (!fid) return;
        if (c.auxData.isDefault) this.mainCtx.set(fid, c.id);
        else if (c.name === THE_GIOI) this.isoCtx.set(fid, c.id);
      },
      'Runtime.executionContextDestroyed': (p, sid) => {
        if (!la(sid)) return;
        for (const m of [this.mainCtx, this.isoCtx]) for (const [f, id] of m) if (id === p.executionContextId) m.delete(f);
        this.daNapThuVien.delete(p.executionContextId);
      },
      'Runtime.executionContextsCleared': (p, sid) => {
        if (!la(sid)) return;
        this.mainCtx.clear();
        this.isoCtx.clear();
        this.daNapThuVien.clear();
      },
      'Page.frameNavigated': (p, sid) => {
        if (!la(sid)) return;
        if (!p.frame.parentId) { this.mainFrameId = p.frame.id; this.url = p.frame.url; this.emit('dieuHuong', p.frame.url); }
      },
      'Page.loadEventFired': (p, sid) => { if (la(sid)) this.emit('taiXong'); },
      'Page.javascriptDialogOpening': (p, sid) => {
        if (!la(sid)) return;
        const tt = { loai: p.type, noiDung: p.message, luc: Date.now() };
        this.hopThoai.push(tt);
        if (this.hopThoai.length > 50) this.hopThoai.shift();
        this.emit('hopThoai', tt);
        const tl = (this.xuLyHopThoai && this.xuLyHopThoai(tt)) || { accept: true };
        if (tl.deBan) return; // hộp hỏi của chính app / bảng điền – bạn trả lời trong cửa sổ
        this.cdp.send('Page.handleJavaScriptDialog', { accept: tl.accept !== false, promptText: tl.promptText || '' }, this.sessionId).catch(() => {});
      },
      'Target.detachedFromTarget': (p) => {
        if (p.sessionId === this.sessionId && !this.dong) { this.dong = true; this.boNghe(); this.emit('dong'); }
      },
    };
    for (const [ev, fn] of Object.entries(this._h)) this.cdp.on(ev, fn);
    this.cdp.once('dong', () => { if (!this.dong) { this.dong = true; this.emit('dong'); } }); // cả cửa sổ Chrome đã đóng
  }

  boNghe() { for (const [ev, fn] of Object.entries(this._h)) this.cdp.off(ev, fn); }

  send(method, params = {}, timeoutMs) { return this.cdp.send(method, params, this.sessionId, timeoutMs); }

  async _batDau() {
    await this.send('Page.enable');
    await this.send('Runtime.enable');
    await this.send('DOM.enable').catch(() => {});
    const { frameTree } = await this.send('Page.getFrameTree');
    this.mainFrameId = frameTree.frame.id;
    this.url = frameTree.frame.url;
  }

  async cacKhung() {
    const { frameTree } = await this.send('Page.getFrameTree');
    const out = [];
    const di = (n, cha) => {
      out.push({ id: n.frame.id, url: n.frame.url, cha: cha || null, ten: n.frame.name || '' });
      for (const c of n.childFrames || []) di(c, n.frame.id);
    };
    di(frameTree, null);
    this.mainFrameId = frameTree.frame.id;
    this.url = frameTree.frame.url;
    return out;
  }

  async _ctxRieng(frameId) {
    if (this.isoCtx.has(frameId)) return this.isoCtx.get(frameId);
    const { executionContextId } = await this.send('Page.createIsolatedWorld', { frameId, worldName: THE_GIOI, grantUniveralAccess: true });
    this.isoCtx.set(frameId, executionContextId);
    return executionContextId;
  }

  async _ctxTrang(frameId) {
    for (let i = 0; i < 40 && !this.mainCtx.has(frameId); i++) await ngu(50);
    if (!this.mainCtx.has(frameId)) throw new Error('khung chưa sẵn sàng');
    return this.mainCtx.get(frameId);
  }

  // Chạy fn(...args) trong trang. the_gioi: 'rieng' (mặc định – có window.__vt) hoặc 'trang' (thế giới của trang: jQuery, Kendo…)
  async chay(fn, args = [], { khung, theGioi = 'rieng', thoiGian = 30000 } = {}) {
    const frameId = khung || this.mainFrameId;
    const contextId = theGioi === 'trang' ? await this._ctxTrang(frameId) : await this._ctxRieng(frameId);
    if (theGioi !== 'trang' && this.thuVien && !this.daNapThuVien.has(contextId)) {
      const r0 = await this.send('Runtime.evaluate', { expression: this.thuVien, contextId, returnByValue: true }, thoiGian);
      if (r0.exceptionDetails) throw new Error('nạp thư viện trang lỗi: ' + moTaLoi(r0.exceptionDetails));
      // khung chính: thêm bộ máy quy trình (chỉ khung trên cùng, sau thư viện chung)
      if (frameId === this.mainFrameId && this.thuVienKhungChinh) {
        const r1 = await this.send('Runtime.evaluate', { expression: this.thuVienKhungChinh, contextId, returnByValue: true }, thoiGian);
        if (r1.exceptionDetails) throw new Error('nạp bộ máy quy trình lỗi: ' + moTaLoi(r1.exceptionDetails));
      }
      this.daNapThuVien.add(contextId);
    }
    const expression = '(' + fn.toString() + ')(...' + JSON.stringify(args) + ')';
    const r = await this.send('Runtime.evaluate', { expression, contextId, awaitPromise: true, returnByValue: true, userGesture: true }, thoiGian + 2000);
    if (r.exceptionDetails) throw new Error(moTaLoi(r.exceptionDetails));
    return r.result ? r.result.value : undefined;
  }

  // Chạy trong mọi khung (khung nào lỗi / chưa sẵn sàng thì bỏ qua). Trả [{ khung, url, kq }]
  async chayMoiKhung(fn, args = [], tuyChon = {}) {
    const out = [];
    for (const k of await this.cacKhung()) {
      try { out.push({ khung: k.id, url: k.url, kq: await this.chay(fn, args, { ...tuyChon, khung: k.id }) }); } catch (e) { /* khung vừa đổi trang */ }
    }
    return out;
  }

  // Chờ tới khi fn trả giá trị "đúng" (khác null/false/undefined/'') – chạy lặp trong mọi khung. Trả { khung, kq } hoặc null nếu quá giờ.
  async cho(fn, args = [], { thoiGian = 15000, nhip = 300, moiKhung = true } = {}) {
    const het = Date.now() + thoiGian;
    do {
      try {
        if (moiKhung) {
          for (const r of await this.chayMoiKhung(fn, args)) if (r.kq) return r;
        } else {
          const kq = await this.chay(fn, args);
          if (kq) return { khung: this.mainFrameId, kq };
        }
      } catch (e) { /* trang đang chuyển */ }
      await ngu(nhip);
    } while (Date.now() < het);
    return null;
  }

  // Gắn file vào ô input[type=file] tìm bằng selector (trong khung chỉ định) – như bạn chọn file trong hộp thoại
  async ganFile(selector, cacFile, { khung } = {}) {
    const frameId = khung || this.mainFrameId;
    const contextId = await this._ctxRieng(frameId);
    const r = await this.send('Runtime.evaluate', { expression: 'document.querySelector(' + JSON.stringify(selector) + ')', contextId });
    if (!r.result || !r.result.objectId) throw new Error('không thấy ô chọn file ' + selector);
    await this.send('DOM.setFileInputFiles', { files: cacFile, objectId: r.result.objectId });
    return true;
  }

  async dieuHuong(url, { thoiGian = 45000 } = {}) {
    const daTai = new Promise((resolve) => {
      const t = setTimeout(() => { this.off('taiXong', xong); resolve(false); }, thoiGian);
      const xong = () => { clearTimeout(t); resolve(true); };
      this.once('taiXong', xong);
    });
    const r = await this.send('Page.navigate', { url });
    if (r.errorText) throw new Error('không mở được ' + url + ': ' + r.errorText);
    return daTai;
  }

  async taiLai(thoiGian = 45000) {
    let het;
    const xong = new Promise((ok) => { this.once('taiXong', ok); het = setTimeout(ok, thoiGian); });
    await this.send('Page.reload');
    await xong;
    clearTimeout(het);
    await ngu(500);
  }

  async chupAnh(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    require('node:fs').writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
  }

  async dua_len_truoc() { await this.send('Page.bringToFront').catch(() => {}); }
}

function moTaLoi(d) {
  if (!d) return 'lỗi';
  const e = d.exception;
  return (e && (e.description || e.value)) || d.text || 'lỗi';
}

module.exports = { Trang, ngu, THE_GIOI };
