'use strict';
// Kết nối Chrome DevTools Protocol (CDP): một WebSocket tới cấp trình duyệt; mỗi tab là một "phiên" (sessionId, kiểu flatten).
// Dùng WebSocket có sẵn của Node (≥ 22) – không cần gói ngoài.
const { EventEmitter } = require('node:events');

class Cdp extends EventEmitter {
  constructor(wsUrl) {
    super();
    this.setMaxListeners(0);
    this.wsUrl = wsUrl;
    this.id = 0;
    this.pending = new Map();
    this.ws = null;
    this.closed = false;
  }

  connect(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      const t = setTimeout(() => {
        try { ws.close(); } catch {}
        reject(new Error('không kết nối được trình duyệt (CDP quá thời gian)'));
      }, timeoutMs);
      ws.onopen = () => { clearTimeout(t); this.ws = ws; resolve(this); };
      ws.onerror = () => { if (!this.ws) { clearTimeout(t); reject(new Error('lỗi kết nối CDP')); } };
      ws.onclose = () => {
        this.closed = true;
        for (const [, p] of this.pending) { clearTimeout(p.timer); p.reject(new Error('mất kết nối trình duyệt')); }
        this.pending.clear();
        this.emit('dong');
      };
      ws.onmessage = (ev) => this._nhan(ev.data);
    });
  }

  _nhan(data) {
    let m;
    try { m = JSON.parse(typeof data === 'string' ? data : Buffer.from(data).toString('utf8')); } catch { return; }
    if (m.id != null) {
      const p = this.pending.get(m.id);
      if (!p) return;
      this.pending.delete(m.id);
      clearTimeout(p.timer);
      if (m.error) {
        const e = new Error((m.error.message || 'lỗi CDP') + (m.error.data ? ' – ' + m.error.data : '') + ' [' + p.method + ']');
        e.cdp = m.error;
        p.reject(e);
      } else p.resolve(m.result || {});
      return;
    }
    if (m.method) this.emit(m.method, m.params || {}, m.sessionId);
  }

  send(method, params = {}, sessionId, timeoutMs = 30000) {
    if (!this.ws || this.closed || this.ws.readyState !== 1) return Promise.reject(new Error('mất kết nối trình duyệt'));
    const id = ++this.id;
    const msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('CDP quá thời gian: ' + method));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      try { this.ws.send(JSON.stringify(msg)); } catch (e) { clearTimeout(timer); this.pending.delete(id); reject(e); }
    });
  }

  close() { try { if (this.ws) this.ws.close(); } catch {} }
}

module.exports = { Cdp };
