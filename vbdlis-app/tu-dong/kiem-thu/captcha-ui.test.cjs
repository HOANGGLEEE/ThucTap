'use strict';
// Controlled DOM/runtime model; this does not claim a live Chrome visual test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../giao-dien/app.js'), 'utf8');

function setup(options = {}) {
  class Element {
    constructor() {
      this.listeners = {}; this.children = []; this.style = {}; this.dataset = {};
      this.textContent = ''; this.innerHTML = ''; this.hidden = false; this.disabled = false;
      this.checked = false; this.value = ''; this.rows = []; this._queries = new Map();
      this.classList = {toggle() {}, add() {}, remove() {}};
      this.elements = {captchaTuDong: {value: '1'}};
    }
    get tBodies() { if (!this._body) this._body = new Element(); return [this._body]; }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    querySelector(selector) {
      if (!this._queries.has(selector)) this._queries.set(selector, new Element());
      return this._queries.get(selector);
    }
    querySelectorAll() { return []; }
    append(value) { this.children.push(value); }
    blur() { this.blurred = true; }
    contains() { return false; }
    remove() {}
    setAttribute() {}
    focus() {}
  }
  const nodes = new Map(), requests = [];
  const node = id => { if (!nodes.has(id)) nodes.set(id, new Element()); return nodes.get(id); };
  const document = {body: new Element(), activeElement: null, getElementById: node,
    createElement: () => new Element(), querySelectorAll: () => [], addEventListener() {}};
  class DateNow extends Date { static now() { return 1800000000000; } }
  const context = {document, location: {hash: '#fixture'}, innerHeight: 800, Date: DateNow,
    setTimeout() {}, setInterval() {}, clearTimeout() {}, console,
    EventSource: class { addEventListener() {} },
    async fetch(url, request) {
      requests.push({url, ...JSON.parse(request.body)});
      if (options.respond) return options.respond();
      return {json: async () => ({ok: true})};
    }};
  vm.createContext(context);
  // Expose closures only in the test VM; production app.js exports no test API.
  const instrumented = source.replace(/\}\)\(\);\s*$/, `
    globalThis.__testUi = {captchaDong, setState(value) { A = value; }, hydrate: veCaiDat};
  })();`);
  assert.notEqual(instrumented, source);
  vm.runInContext(instrumented, context);
  const state = {captchaTuDong: true, caiDat: {captchaTuDong: '1'}};
  context.__testUi.setState(state);
  return {api: context.__testUi, node, state, requests};
}

test('idle CAPTCHA status stays out of the per-luong display', () => {
  const {api} = setup();
  assert.equal(api.captchaDong(null), '');
  assert.equal(api.captchaDong({phase: 'watching', widgetCount: 0, message: 'Đang theo dõi'}), '');
  assert.equal(api.captchaDong({phase: 'watching', widgetCount: 0,
    lastAttempt: {completedAt: new Date(1800000000000 - 180000).toISOString()}}), '');
  assert.match(api.captchaDong({widgetCount: 1, message: 'Chờ ảnh ổn định'}), /Chờ ảnh ổn định/);
});

test('visible status escapes both text and title instead of interpreting markup', () => {
  const {api} = setup();
  const html = api.captchaDong({widgetCount: 1, message: '<img src=x onerror="go()">',
    error: {code: 'A" onclick="go()', message: 'a & b'}});
  assert.ok(!html.includes('<img'));
  assert.match(html, /&lt;img src=x onerror=&quot;go\(\)&quot;&gt;/);
  assert.match(html, /A&quot; onclick=&quot;go\(\)/);
  assert.match(html, /a &amp; b/);
});

test('dismissal and a completed gesture do not invent successful verification', () => {
  const {api} = setup();
  const uncertain = api.captchaDong({widgetCount: 0,
    lastAttempt: {at: new Date(1800000000000).toISOString(), action: {siteOutcome: {status: 'dismissed'}}}});
  assert.match(uncertain, /Chưa có xác nhận thành công từ trang/);
  assert.ok(!uncertain.includes('captcha-xong'));
  const accepted = api.captchaDong({phase: 'attempted', widgetCount: 0, message: 'Trang báo xác thực thành công',
    lastAttempt: {at: new Date(1800000000000).toISOString(), action: {siteOutcome: {status: 'accepted'}}}});
  assert.match(accepted, /captcha-xong/);
});

test('a new waiting challenge does not inherit green from the previous accepted attempt', () => {
  const {api} = setup();
  const html = api.captchaDong({phase: 'waiting', widgetCount: 1, message: 'Đang chờ ảnh ổn định',
    lastAttempt: {at: new Date(1800000000000).toISOString(), action: {siteOutcome: {status: 'accepted'}}}});
  assert.match(html, /Đang chờ ảnh ổn định/);
  assert.ok(!html.includes('captcha-xong'));
});

test('original error remains available in the row tooltip', () => {
  const {api} = setup();
  const html = api.captchaDong({phase: 'cooldown', message: 'Đang nghỉ', widgetCount: 1,
    lastAttempt: {error: {code: 'CAPTCHA_GEOMETRY_CHANGED', message: 'Thanh kéo đổi kích thước'}}});
  assert.match(html, /CAPTCHA_GEOMETRY_CHANGED/);
  assert.match(html, /Thanh kéo đổi kích thước/);
  assert.match(html, /captcha-can/);
});

test('explicit quick toggle sends a boolean command and keeps the settings selector in sync', async () => {
  const t = setup(), toggle = t.node('oCaptchaTuDong');
  assert.equal(t.requests.length, 0);
  toggle.checked = false;
  await toggle.onchange({target: toggle});
  assert.deepEqual(t.requests, [{url: '/api/lenh', lenh: 'datCaptchaTuDong', bat: false}]);
  assert.equal(toggle.checked, false); assert.equal(toggle.disabled, false);
  assert.equal(t.state.captchaTuDong, false);
  assert.equal(t.node('formCaiDat').elements.captchaTuDong.value, '0');
  t.state.caiDat.captchaTuDong = '1';
  t.api.hydrate();
  assert.equal(t.node('formCaiDat').elements.captchaTuDong.value, '1');
});

test('a failed quick toggle restores the actual enabled state', async () => {
  const t = setup({respond: async () => ({json: async () => ({ok: false, loi: 'Lệnh lỗi'})})});
  const toggle = t.node('oCaptchaTuDong'); toggle.checked = false;
  await toggle.onchange({target: toggle});
  assert.equal(toggle.checked, true); assert.equal(toggle.disabled, false);
  assert.equal(t.state.captchaTuDong, true);
  assert.equal(t.node('formCaiDat').elements.captchaTuDong.value, '1');
});

test('a pending quick toggle cannot dispatch a second conflicting command', async () => {
  let finish;
  const t = setup({respond: () => new Promise(resolve => { finish = resolve; })});
  const toggle = t.node('oCaptchaTuDong'); toggle.checked = false;
  const pending = toggle.onchange({target: toggle});
  assert.equal(toggle.disabled, true);
  toggle.checked = true;
  await toggle.onchange({target: toggle});
  assert.equal(t.requests.length, 1);
  finish({json: async () => ({ok: true})});
  await pending;
  assert.equal(toggle.checked, false); assert.equal(toggle.disabled, false);
});
