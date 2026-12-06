'use strict';
// CAPTCHA belongs to an already attached app page. This module never opens a tab,
// starts Chrome, changes a record, or uses the workflow's injectable libraries.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const WORLD = 'vbdlis-captcha';
const VERSION = '1.0.0';
const SOLVER_VERSION = '1.3.1';
const SCAN_MS = 3000;

// Copied into the isolated-world expression so large diagnostic/pixel structures
// never cross CDP or reach the dashboard. These fields contain gesture data only.
function compactStatus(value) {
  if (!value || typeof value !== 'object') return null;
  const pick = (source, keys) => Object.fromEntries(keys.filter(k => source && source[k] !== undefined)
    .map(k => [k, source[k]]));
  const error = e => e && typeof e === 'object' ? {
    code: String(e.code || 'CAPTCHA_ERROR').slice(0, 100),
    message: String(e.message || '').slice(0, 1500)
  } : null;
  const raw = value.lastAttempt;
  let lastAttempt = null;
  if (raw && typeof raw === 'object') {
    lastAttempt = pick(raw, ['at', 'completedAt', 'mode', 'stage']);
    lastAttempt.analysis = pick(raw.analysis, ['status', 'targetX', 'targetY', 'pieceDeltaCSS', 'score', 'margin']);
    lastAttempt.action = pick(raw.action, ['stage', 'elapsedMs', 'eventsSent', 'releaseSent', 'observedPieceDxCSS',
      'pointerDxCSS', 'residualCSS', 'railSource', 'measuredPiecePerPointerRatio']);
    if (raw.action?.siteOutcome) lastAttempt.action.siteOutcome = {
      status: String(raw.action.siteOutcome.status || 'unverified').slice(0, 80),
      message: String(raw.action.siteOutcome.message || '').slice(0, 600)
    };
    lastAttempt.error = error(raw.error);
    const geometry = raw.details?.geometry;
    if (geometry && typeof geometry === 'object') {
      const safe = pick(geometry, ['measurementSource', 'reason', 'toleranceCSS', 'changedFields']);
      for (const name of ['background', 'piece', 'rail', 'container']) {
        if (!geometry[name]) continue;
        safe[name] = {};
        for (const part of ['before', 'after', 'delta']) safe[name][part] = geometry[name][part]
          ? pick(geometry[name][part], ['left', 'top', 'width', 'height']) : null;
      }
      lastAttempt.details = {geometry: safe};
    }
  }
  return {
    version: String(value.version || '').slice(0, 40),
    solverVersion: String(value.solverVersion || '').slice(0, 40),
    enabled: value.enabled === true, active: value.active === true, busy: value.busy === true,
    phase: String(value.phase || 'idle').slice(0, 80), message: String(value.message || '').slice(0, 1500),
    widgetCount: Number.isFinite(value.widgetCount) ? value.widgetCount : 0,
    lastAttempt, error: error(value.error || value.diagnostic?.error),
    attempts: Number(value.attempts) || 0, nextAttemptAt: Number(value.nextAttemptAt) || null
  };
}

function pageScan(request) {
  const visible = node => {
    const rect = node.getBoundingClientRect(), css = getComputedStyle(node);
    return node.isConnected && rect.width > 0 && rect.height > 0 && css.display !== 'none'
      && css.visibility !== 'hidden' && css.visibility !== 'collapse' && Number(css.opacity || 1) !== 0;
  };
  const widgets = Array.from(document.querySelectorAll('#vbd-ajax-recaptcha')).filter(visible);
  const supported = widgets.filter(root => ['canvas:not(.block)', 'canvas.block', '.sliderContainer', '.sliderContainer .slider']
    .every(selector => root.querySelector(selector)));
  const api = globalThis.__vbdlisCaptcha;
  return {url: location.href, count: widgets.length, supported: supported.length,
    ready: api?.version === request.version && globalThis.CaptchaSlider?.version === request.solverVersion
      && ['configure', 'status', 'stop', 'dispose'].every(name => typeof api[name] === 'function'),
    status: typeof api?.status === 'function' ? compactStatus(api.status()) : null};
}

function expression(request, source = '') {
  const head = `/* vbdlis-captcha-host:${request.command} */\n(() => {\nconst request = ${JSON.stringify(request)};\nconst compactStatus = ${compactStatus.toString()};\n`;
  if (request.command === 'scan') return head + `return (${pageScan.toString()})(request);\n})()`;
  // A stop arriving before a delayed install raises the generation in this world.
  // That install cannot subsequently activate an obsolete configuration.
  return head + `
const previous = globalThis.__vbdlisCaptchaHost;
if (previous?.owner === request.owner && previous.revision > request.revision) return {stale:true};
if (request.command === 'status') return {status:compactStatus(globalThis.__vbdlisCaptcha?.status?.())};
if (request.command === 'stop' || request.command === 'dispose') {
  globalThis.__vbdlisCaptchaHost = {owner:request.owner, revision:request.revision};
  const api = globalThis.__vbdlisCaptcha;
  const status = api ? compactStatus(request.command === 'dispose' ? api.dispose() : api.stop()) : null;
  return {status};
}
if (location.href !== request.url) {
  globalThis.__vbdlisCaptcha?.stop?.();
  return {stale:true, reason:'url_changed'};
}
globalThis.__vbdlisCaptchaHost = {owner:request.owner, revision:request.revision};
${source ? `if (globalThis.__vbdlisCaptcha?.version !== request.version || globalThis.CaptchaSlider?.version !== request.solverVersion) {
  globalThis.__vbdlisCaptcha?.dispose?.();
  ${source}
}\n` : ''}
const api = globalThis.__vbdlisCaptcha;
if (!api || api.version !== request.version || globalThis.CaptchaSlider?.version !== request.solverVersion)
  return {stale:true, reason:'controller_missing'};
if (location.href !== request.url) { api.stop(); return {stale:true, reason:'url_changed'}; }
return {status:compactStatus(api.configure({enabled:request.enabled,active:request.active}))};
})()`;
}

class QuanLyCaptcha {
  constructor({onTrangThai = () => {}, choPhepUrl = () => false, now = Date.now} = {}) {
    this.onTrangThai = onTrangThai;
    this.choPhepUrl = choPhepUrl;
    this.now = now;
    this.owner = crypto.randomBytes(12).toString('hex');
    this.revision = 0;
    this.entries = new Map();
    this.closed = false;
    this.source = null;
    this.pending = new Set();
  }

  _publish(entry, patch) {
    if (this.closed || this.entries.get(entry.key) !== entry) return;
    entry.status = {...entry.status, ...patch, enabled: entry.enabled};
    try { this.onTrangThai(entry.key, entry.status); } catch (_) { /* UI errors cannot affect a page */ }
  }

  _current(entry, revision) {
    return !this.closed && this.entries.get(entry.key) === entry && !entry.removed
      && entry.revision === revision && entry.enabled && entry.active && !entry.trang.dong;
  }

  _track(promise) {
    this.pending.add(promise);
    promise.finally(() => this.pending.delete(promise)).catch(() => {});
    return promise;
  }

  _request(entry, command, extra = {}, revision = entry.revision) {
    return {command, owner:this.owner, revision, version:VERSION, solverVersion:SOLVER_VERSION, ...extra};
  }

  async _eval(entry, contextId, request, source = '', timeoutMs = 6000) {
    const response = await entry.trang.send('Runtime.evaluate', {
      expression: expression(request, source), contextId, returnByValue:true, awaitPromise:false
    }, timeoutMs);
    if (response.exceptionDetails) {
      const err = new Error('Không chạy được bộ xử lý CAPTCHA trong khung hiện tại.');
      err.code = 'CAPTCHA_CONTEXT_ERROR'; throw err;
    }
    return response.result?.value;
  }

  _loadSource() {
    if (!this.source) this.source = ['captcha-slider.js', 'captcha-tu-dong.js']
      .map(name => fs.readFileSync(path.join(__dirname, '..', 'trang', name), 'utf8')).join('\n;\n');
    return this.source;
  }

  async _stop(entry, dispose = false, except = null, revision = entry.revision) {
    await Promise.allSettled([...entry.contexts.keys()].filter(id => id !== except).map(async id => {
      try {
        let result = await this._eval(entry, id, this._request(entry, dispose ? 'dispose' : 'stop', {}, revision), '', 1500);
        // AbortSignal settles a drag asynchronously. Read its final cleanup
        // record without re-enabling the controller or renewing the lease.
        for (let n = 0; !dispose && result?.status?.busy && n < 3; n++) {
          if (entry.revision !== revision) break;
          await new Promise(resolve => setTimeout(resolve, 40));
          try { result = await this._eval(entry, id, this._request(entry, 'status', {}, revision), '', 250); }
          catch (_) { break; }
        }
        if (result?.status?.lastAttempt && this.entries.get(entry.key) === entry && entry.revision === revision)
          this._publish(entry, {lastAttempt:result.status.lastAttempt, error:result.status.error});
      } catch (_) { entry.contexts.delete(id); /* navigation/closed context */ }
      if (dispose) entry.contexts.delete(id);
    }));
  }

  _newEntry(item) {
    const entry = {key:item.key, trang:item.trang, enabled:!!item.enabled, active:!!item.active,
      revision:++this.revision, contexts:new Map(), lastScan:-Infinity, busy:null, again:false, removed:false,
      status:{enabled:!!item.enabled, active:false, phase:'idle', message:'Chờ luồng cho phép xử lý CAPTCHA.',
        widgetCount:0, lastAttempt:null, error:null}};
    entry.onNavigate = () => {
      entry.revision = ++this.revision; entry.lastScan = -Infinity; entry.again = true;
      this._track(this._stop(entry));
      this._publish(entry, {active:false, phase:'waiting', message:'Trang vừa chuyển; đang kiểm tra lại CAPTCHA.'});
    };
    entry.onClose = () => { this.dung(entry.key).catch(() => {}); };
    entry.trang.on?.('dieuHuong', entry.onNavigate);
    entry.trang.on?.('dong', entry.onClose);
    return entry;
  }

  _remove(entry) {
    entry.removed = true; entry.active = false; entry.revision = ++this.revision;
    entry.trang.off?.('dieuHuong', entry.onNavigate);
    entry.trang.off?.('dong', entry.onClose);
    if (this.entries.get(entry.key) === entry) this.entries.delete(entry.key);
    return this._track(this._stop(entry, true));
  }

  // Nonblocking from the app's heartbeat. Returning the work lets tests/shutdown
  // await completion; callers may simply attach .catch() without holding a lane.
  capNhat(items = []) {
    if (this.closed) return Promise.resolve();
    const desired = new Map(items.filter(x => x && typeof x.key === 'string' && x.trang && typeof x.trang.send === 'function')
      .map(x => [x.key, x]));
    const work = [];
    for (const [key, entry] of this.entries) if (!desired.has(key) || desired.get(key).trang !== entry.trang)
      work.push(this._remove(entry));
    for (const [key, item] of desired) {
      let entry = this.entries.get(key);
      if (!entry) { entry = this._newEntry(item); this.entries.set(key, entry); }
      const changed = entry.enabled !== !!item.enabled || entry.active !== !!item.active;
      if (changed) {
        entry.enabled = !!item.enabled; entry.active = !!item.active;
        entry.revision = ++this.revision; entry.lastScan = -Infinity; entry.again = true;
      }
      if (!entry.enabled || !entry.active || entry.trang.dong) {
        if (changed || !entry.wasStopped) work.push(this._track(this._stop(entry)));
        entry.wasStopped = true;
        this._publish(entry, {active:false, phase:'idle', widgetCount:0, message:!entry.enabled
          ? 'Tự xử lý CAPTCHA đang tắt.' : 'Luồng đang dừng; bộ xử lý CAPTCHA đã tạm ngừng.'});
        continue;
      }
      entry.wasStopped = false;
      if (!entry.busy && (entry.again || this.now() - entry.lastScan >= SCAN_MS)) work.push(this._run(entry));
      else if (entry.busy) work.push(entry.busy);
    }
    return Promise.allSettled(work).then(() => undefined);
  }

  _run(entry) {
    entry.again = false; entry.lastScan = this.now();
    const revision = entry.revision;
    const job = this._scan(entry, revision).catch(async error => {
      if (!this._current(entry, revision)) return;
      await this._stop(entry, false, null, revision);
      if (!this._current(entry, revision)) return;
      this._publish(entry, {active:false, phase:'blocked', error:{code:error.code || 'CAPTCHA_HOST_ERROR',
        message:String(error.message || 'Không đọc được CAPTCHA trong luồng này.').slice(0, 1500)},
        message:'Chưa xử lý được CAPTCHA trong luồng này; bạn có thể xác nhận trên trang.'});
    }).finally(() => {
      if (entry.busy === job) entry.busy = null;
      if (entry.again && this._current(entry, entry.revision)) this._run(entry);
    });
    entry.busy = job;
    return this._track(job);
  }

  async _scan(entry, revision) {
    const response = await entry.trang.send('Page.getFrameTree', {}, 6000);
    if (!this._current(entry, revision)) return;
    const top = response.frameTree;
    if (!top?.frame || !this.choPhepUrl(top.frame.url)) {
      await this._stop(entry, false, null, revision);
      if (this._current(entry, revision)) this._publish(entry, {active:false, phase:'unsupported', widgetCount:0,
        message:'Trang hiện tại không thuộc phạm vi CAPTCHA của app.', error:null});
      return;
    }
    const frames = [];
    const collect = node => { if (this.choPhepUrl(node.frame.url)) frames.push(node.frame);
      for (const child of node.childFrames || []) collect(child); };
    collect(top);
    const scanned = [], currentContexts = new Set();
    for (const frame of frames) {
      if (!this._current(entry, revision)) return;
      const {executionContextId: contextId} = await entry.trang.send('Page.createIsolatedWorld',
        {frameId:frame.id, worldName:WORLD}, 6000);
      if (!Number.isInteger(contextId)) throw new Error('Khung CAPTCHA chưa sẵn sàng.');
      entry.contexts.set(contextId, frame.id); currentContexts.add(contextId);
      if (!this._current(entry, revision)) {
        await this._stop(entry, false); return;
      }
      const found = await this._eval(entry, contextId, this._request(entry, 'scan', {}, revision));
      if (!this._current(entry, revision)) return;
      if (!found || typeof found.url !== 'string' || !this.choPhepUrl(found.url)) {
        if (frame.id === top.frame.id) {
          await this._stop(entry, false, null, revision);
          if (this._current(entry, revision)) this._publish(entry, {active:false, phase:'unsupported', widgetCount:0,
            message:'Trang đã đổi địa chỉ; bộ xử lý CAPTCHA đang dừng.', error:null});
          return;
        }
        continue;
      }
      scanned.push({...found, contextId});
    }
    const count = scanned.reduce((sum, frame) => sum + frame.count, 0);
    const candidate = count === 1 ? scanned.find(frame => frame.count === 1 && frame.supported === 1) : null;
    // Keep the previous single watcher alive while the widget is absent. Its
    // stable-absence check distinguishes a new presentation from a brief blink;
    // stopping it here would preserve the old image history forever.
    const continuing = count === 0 ? scanned.find(frame => frame.contextId === entry.selectedContext && frame.ready) : null;
    const selected = candidate || continuing;
    await this._stop(entry, false, selected?.contextId ?? null, revision);
    for (const id of [...entry.contexts.keys()]) if (!currentContexts.has(id)) entry.contexts.delete(id);
    if (!this._current(entry, revision)) return;
    if (!selected) {
      entry.selectedContext = null;
      this._publish(entry, {active:false, widgetCount:count, error:null,
        phase:count > 1 ? 'blocked' : count ? 'unsupported' : 'waiting',
        message:count > 1 ? 'Có nhiều CAPTCHA đang hiển thị trong luồng; app chờ bạn chọn và xử lý.'
          : count ? 'CAPTCHA này chưa thuộc loại thanh kéo được hỗ trợ; bạn xác nhận trên trang.'
            : 'Đang theo dõi; chưa có CAPTCHA kéo đang hiển thị.'});
      return;
    }
    const result = await this._eval(entry, selected.contextId, this._request(entry, selected.ready ? 'configure' : 'install',
      {url:selected.url, enabled:true, active:true}, revision), selected.ready ? '' : this._loadSource());
    if (!this._current(entry, revision)) { await this._stop(entry, false); return; }
    if (!result || result.stale || !result.status) {
      entry.lastScan = -Infinity;
      this._publish(entry, {active:false, phase:'waiting', widgetCount:count,
        message:'Trang CAPTCHA vừa thay đổi; đang kiểm tra lại trước khi xử lý.'});
      return;
    }
    entry.selectedContext = selected.contextId;
    this._publish(entry, {...result.status, widgetCount:count});
  }

  async dung(key) {
    const entries = key === undefined ? [...this.entries.values()] : [this.entries.get(key)].filter(Boolean);
    await Promise.allSettled(entries.map(async entry => {
      entry.active = false; entry.revision = ++this.revision; entry.wasStopped = true;
      const revision = entry.revision;
      await this._track(this._stop(entry, false, null, revision));
      if (this.entries.get(entry.key) === entry && entry.revision === revision)
        this._publish(entry, {active:false, phase:'idle', message:'Đã dừng xử lý CAPTCHA trong luồng này.'});
    }));
  }

  async dong() {
    if (this.closed) return;
    this.closed = true;
    for (const entry of [...this.entries.values()]) this._remove(entry);
    await Promise.allSettled([...this.pending]);
  }
}

module.exports = {QuanLyCaptcha};
