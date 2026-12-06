/* CDP is mocked; actual host expressions and bundled controller run in VM worlds.
   No live browser, account, CAPTCHA service, or land-record action is used. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {EventEmitter} = require('node:events');
const {QuanLyCaptcha} = require('../lib/captcha');

const URL_OK = 'https://bgi.mplis.gov.vn/';
const permitted = url => {
  try { const parsed = new URL(url); return parsed.origin === 'https://bgi.mplis.gov.vn'; }
  catch (_) { return false; }
};
const deferred = () => { let resolve; const promise = new Promise(ok => { resolve = ok; }); return {promise, resolve}; };
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };

function setup(options = {}) {
  const state = {now:0, operations:[], callbacks:[], nextContext:0, nextTimer:0};
  const frames = options.frames || [{id:'main', url:URL_OK, count:1}];
  const contexts = new Map();
  const page = new EventEmitter();
  page.dong = false; page.url = frames[0].url; page.targetId = 'chosen-by-app';
  const hooks = {};
  const rect = (w = 278, h = 155) => ({left:20, top:40, width:w, height:h, right:20+w, bottom:40+h});

  function createWorld(frame) {
    const listeners = new Map(), timers = new Map();
    const listen = (name, fn) => { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(fn); };
    const unlisten = (name, fn) => listeners.get(name)?.delete(fn);
    const child = {isConnected:true, getBoundingClientRect:() => rect()};
    const root = {isConnected:true, getBoundingClientRect:() => rect(),
      querySelector:() => frame.supported === false ? null : child};
    const document = {hidden:false,
      querySelectorAll:selector => selector === '#vbd-ajax-recaptcha' ? Array.from({length:frame.count || 0}, () => root) : [],
      addEventListener:listen, removeEventListener:unlisten};
    class ClockDate extends Date { constructor(...args) { super(...(args.length ? args : [state.now])); } static now() { return state.now; } }
    const context = {console:{info() {}, table() {}, warn() {}}, document, AbortController, Date:ClockDate,
      location:{get href() { return frame.url; }},
      getComputedStyle:() => ({display:'block', visibility:'visible', opacity:'1'}),
      addEventListener:listen, removeEventListener:unlisten,
      setTimeout(fn, ms) { const id = ++state.nextTimer; timers.set(id, {fn, at:state.now+Number(ms || 0)}); return id; },
      clearTimeout:id => timers.delete(id)};
    context.window = context; context.top = context;
    vm.createContext(context);
    const world = {id:++state.nextContext, frame, context, listeners, timers};
    contexts.set(world.id, world); frame.world = world;
    return world;
  }

  page.send = async (method, params = {}) => {
    if (method === 'Page.getFrameTree') {
      state.operations.push({command:'tree'});
      if (hooks.tree) await hooks.tree();
      return {frameTree:{frame:{id:frames[0].id, url:frames[0].url},
        childFrames:frames.slice(1).map(frame => ({frame:{id:frame.id, url:frame.url}}))}};
    }
    if (method === 'Page.createIsolatedWorld') {
      assert.equal(params.worldName, 'vbdlis-captcha');
      assert.equal(params.grantUniveralAccess, undefined);
      const frame = frames.find(item => item.id === params.frameId);
      if (!frame) throw new Error('Frame removed');
      if (hooks.world) await hooks.world(frame);
      const world = frame.world || createWorld(frame);
      state.operations.push({command:'world', frame:frame.id});
      return {executionContextId:world.id};
    }
    assert.equal(method, 'Runtime.evaluate', 'Host must not send Input, navigation, record or browser commands');
    const world = contexts.get(params.contextId);
    if (!world || world.frame.world !== world) throw new Error('Context destroyed');
    const request = JSON.parse(params.expression.match(/^const request = (.*);$/m)[1]);
    state.operations.push({command:request.command, frame:world.frame.id, enabled:request.enabled,
      active:request.active, revision:request.revision});
    if (hooks[request.command]) await hooks[request.command](world, request);
    const value = vm.runInContext(params.expression, world.context, {timeout:1000});
    return {result:{value:JSON.parse(JSON.stringify(value))}};
  };
  const manager = new QuanLyCaptcha({choPhepUrl:permitted, now:() => state.now,
    onTrangThai:(key, status) => state.callbacks.push({key, status:JSON.parse(JSON.stringify(status))})});
  const item = (extra = {}) => ({key:'bl/L1', trang:page, enabled:true, active:true, ...extra});
  const latest = key => state.callbacks.filter(x => x.key === (key || 'bl/L1')).at(-1)?.status;
  async function advance(milliseconds, pageTimers = false) {
    const end = state.now + milliseconds;
    if (pageTimers) {
      for (let n = 0; ; n++) {
        const next = [...contexts.values()].flatMap(world => [...world.timers].map(([id, timer]) => ({world, id, ...timer})))
          .filter(timer => timer.at <= end).sort((a, b) => a.at-b.at)[0];
        if (!next) break;
        if (n > 1000) throw new Error('Unexpected timer loop');
        state.now = next.at; next.world.timers.delete(next.id); await next.fn(); await flush();
      }
    }
    state.now = end; await flush();
  }
  return {state, frames, contexts, page, hooks, manager, item, latest, advance};
}

test('one supported widget is installed once in its own world; repeated heartbeats are throttled', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().active, true); assert.equal(s.latest().widgetCount, 1);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.version, '1.0.0');
  assert.equal(s.frames[0].world.context.CaptchaSlider.version, '1.3.1');
  const api = s.frames[0].world.context.__vbdlisCaptcha;
  const listeners = [...s.frames[0].world.listeners.values()].reduce((sum, set) => sum+set.size, 0);
  await s.advance(1000); await s.manager.capNhat([s.item()]);
  assert.equal(s.state.operations.filter(x => x.command === 'tree').length, 1);
  await s.advance(2000); await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, api);
  assert.equal([...s.frames[0].world.listeners.values()].reduce((sum, set) => sum+set.size, 0), listeners);
  assert.equal(s.state.operations.filter(x => x.command === 'install').length, 1);
  assert.equal(s.state.operations.filter(x => x.command === 'configure').length, 1);
});

test('disabled/inactive lanes never install a watcher; a pause immediately stops an existing watcher', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item({enabled:false})]);
  assert.equal(s.state.operations.length, 0);
  await s.manager.capNhat([s.item({active:false})]);
  assert.equal(s.state.operations.length, 0);
  await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.status().active, true);
  await s.manager.capNhat([s.item({active:false})]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.status().active, false);
  assert.equal(s.latest().active, false);
  assert.equal(s.frames[0].world.timers.size, 0);
});

test('no initial widget stays inactive; only the one allowed child frame is selected', async t => {
  const s = setup({frames:[{id:'main', url:URL_OK, count:0}, {id:'child', url:URL_OK+'form', count:0},
    {id:'third-party', url:'https://unrelated.invalid/', count:1}]});
  t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().phase, 'waiting');
  assert.equal(s.state.operations.filter(x => ['configure', 'install'].includes(x.command)).length, 0);
  assert.equal(s.frames[2].world, undefined);
  s.frames[1].count = 1;
  await s.advance(3000); await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  assert.equal(s.frames[1].world.context.__vbdlisCaptcha.status().active, true);
  assert.equal(s.state.operations.filter(x => x.command === 'install').length, 1);
});

test('two widgets across frames stop the current solver and never activate another', async t => {
  const s = setup({frames:[{id:'main', url:URL_OK, count:1}, {id:'child', url:URL_OK+'form', count:0}]});
  t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  s.frames[1].count = 1;
  await s.advance(3000); await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().phase, 'blocked'); assert.equal(s.latest().widgetCount, 2);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.status().active, false);
  assert.equal(s.frames[1].world.context.__vbdlisCaptcha, undefined);
});

test('previous watcher remains active through stable absence, then watches the next presentation', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  const api = s.frames[0].world.context.__vbdlisCaptcha;
  s.frames[0].count = 0;
  await s.advance(3000, true); await s.manager.capNhat([s.item()]);
  assert.equal(api.status().active, true); assert.equal(s.latest().widgetCount, 0);
  assert.equal(s.state.operations.filter(x => x.command === 'stop').length, 0);
  await s.advance(3000, true); await s.manager.capNhat([s.item()]);
  assert.equal(api.status().phase, 'waiting');
  s.frames[0].count = 1;
  await s.advance(3000); await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, api);
  assert.equal(api.status().active, true); assert.equal(s.latest().widgetCount, 1);
});

test('switching to a child frame stops the prior selected context before activating the child', async t => {
  const s = setup({frames:[{id:'main', url:URL_OK, count:1}, {id:'child', url:URL_OK+'form', count:0}]});
  t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  s.frames[0].count = 0; s.frames[1].count = 1;
  await s.advance(3000); await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.status().active, false);
  assert.equal(s.frames[1].world.context.__vbdlisCaptcha.status().active, true);
  const stop = s.state.operations.findIndex(x => x.command === 'stop' && x.frame === 'main');
  const activate = s.state.operations.findIndex(x => x.command === 'install' && x.frame === 'child');
  assert.ok(stop >= 0 && activate > stop);
});

test('page URL changing after scan cannot activate a stale candidate', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  s.hooks.install = world => { world.frame.url = 'https://unrelated.invalid/'; };
  await s.manager.capNhat([s.item()]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  assert.equal(s.latest().active, false);
  assert.equal(s.latest().phase, 'waiting');
  await s.advance(3000); await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().phase, 'unsupported');
});

test('stop arriving while install is in flight prevents late activation', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  const started = deferred(), release = deferred();
  s.hooks.install = async () => { started.resolve(); await release.promise; };
  const running = s.manager.capNhat([s.item()]);
  await started.promise;
  await s.manager.dung('bl/L1');
  release.resolve(); await running;
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  assert.equal(s.latest().active, false);
  assert.ok(s.state.operations.some(x => x.command === 'stop'));
});

test('pause during context creation stops that new context without installing', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  const started = deferred(), release = deferred();
  s.hooks.world = async () => { started.resolve(); await release.promise; };
  const running = s.manager.capNhat([s.item()]);
  await started.promise;
  await s.manager.capNhat([s.item({active:false})]);
  release.resolve(); await running;
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  assert.equal(s.state.operations.filter(x => x.command === 'install').length, 0);
});

test('concurrent heartbeats share one scan and removal disposes listeners/timers', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  const started = deferred(), release = deferred();
  s.hooks.tree = async () => { started.resolve(); await release.promise; };
  const first = s.manager.capNhat([s.item()]); await started.promise;
  const second = s.manager.capNhat([s.item()]);
  release.resolve(); await Promise.all([first, second]);
  assert.equal(s.state.operations.filter(x => x.command === 'tree').length, 1);
  await s.manager.capNhat([]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  assert.equal(s.frames[0].world.timers.size, 0);
  assert.equal([...s.frames[0].world.listeners.values()].reduce((sum, set) => sum+set.size, 0), 0);
  assert.equal(s.page.listenerCount('dieuHuong'), 0); assert.equal(s.page.listenerCount('dong'), 0);
});

test('an unscannable allowed frame blocks the whole target rather than guessing another frame', async t => {
  const s = setup({frames:[{id:'main', url:URL_OK, count:1}, {id:'child', url:URL_OK+'form', count:0}]});
  t.after(() => s.manager.dong());
  s.hooks.world = async frame => { if (frame.id === 'child') throw new Error('Frame not accessible'); };
  await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().phase, 'blocked'); assert.equal(s.latest().active, false);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
});

test('one lane error does not block another lane and callback payload contains no pixel arrays', async t => {
  const a = setup(), b = setup();
  t.after(() => a.manager.dong()); t.after(() => b.manager.dong());
  a.hooks.tree = async () => { throw new Error('Unavailable'); };
  await b.manager.capNhat([a.item({key:'bl/L1'}), b.item({key:'bl/L2'})]);
  assert.equal(b.latest('bl/L1').phase, 'blocked');
  assert.equal(b.latest('bl/L2').active, true);
  assert.ok(!JSON.stringify(b.state.callbacks).includes('Uint8ClampedArray'));
});

test('stop collects asynchronous cancellation/release diagnostics without re-enabling', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  const world = s.frames[0].world;
  let busy = true;
  const lastAttempt = {stage:'move', action:{releaseSent:false, eventsSent:true}, error:null};
  world.context.__vbdlisCaptcha = {
    version:'1.0.0',
    status:() => ({enabled:true, active:false, busy, phase:busy?'dragging':'cancelled', lastAttempt}),
    stop() {
      setTimeout(() => { busy = false; lastAttempt.action.releaseSent = true;
        lastAttempt.error = {code:'CAPTCHA_CANCELLED', message:'Đã hủy thao tác CAPTCHA.'}; }, 15);
      return this.status();
    },
    dispose() { return this.status(); },
    configure() { throw new Error('Must not configure after stop'); }
  };
  const before = s.state.operations.length;
  await s.manager.dung('bl/L1');
  assert.equal(s.latest().lastAttempt.action.releaseSent, true);
  assert.equal(s.latest().lastAttempt.error.code, 'CAPTCHA_CANCELLED');
  assert.ok(s.state.operations.slice(before).some(x => x.command === 'status'));
  assert.ok(s.state.operations.slice(before).every(x => ['stop', 'status'].includes(x.command)));
});

test('an older stop completing after resume cannot publish idle or cancel the newer configuration', async t => {
  const s = setup(); t.after(() => s.manager.dong());
  await s.manager.capNhat([s.item()]);
  const started = deferred(), release = deferred();
  s.hooks.stop = async () => { started.resolve(); await release.promise; };
  const stopping = s.manager.dung('bl/L1'); await started.promise;
  await s.manager.capNhat([s.item()]);
  assert.equal(s.latest().active, true);
  release.resolve(); await stopping;
  assert.equal(s.latest().active, true);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha.status().active, true);
});

test('closing manager prevents future scans and cancels a late install', async () => {
  const s = setup();
  const started = deferred(), release = deferred();
  s.hooks.install = async () => { started.resolve(); await release.promise; };
  const running = s.manager.capNhat([s.item()]); await started.promise;
  const closing = s.manager.dong(); release.resolve();
  await Promise.all([closing, running]);
  assert.equal(s.frames[0].world.context.__vbdlisCaptcha, undefined);
  const before = s.state.operations.length;
  await s.manager.capNhat([s.item()]);
  assert.equal(s.state.operations.length, before);
});
