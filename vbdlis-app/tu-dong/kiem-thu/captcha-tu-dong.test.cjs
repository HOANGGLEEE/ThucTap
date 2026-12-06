/* App CAPTCHA controller: real snapshot/core bundle with a fake DOM, clock and drag adapter.
   No live VBDLIS access, record changes, browser launch or network activity. */
"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const SOURCE = fs.readFileSync(path.join(__dirname, "../trang/captcha-tu-dong.js"), "utf8");
const BUNDLE = fs.readFileSync(path.join(__dirname, "../trang/captcha-slider.js"), "utf8");
const flush = async () => { for (let i = 0; i < 16; i++) await Promise.resolve(); };

async function setup(options = {}) {
  let clock = 1000000, id = 0;
  let hostConfig = {enabled: !!options.enabled, active: options.active !== false};
  const timers = new Map(), handlers = {}, documentHandlers = {};
  const pending = [], failures = [], stats = {analyses: 0, drags: 0, clears: 0, aborts: 0, flags: []};
  const control = {count: 1, hidden: !!options.hidden, scene: 0, targetX: 54, matchStatus: "ok", deny: false,
    failDrag: false, blockDrag: false, offset: 0,
    action: null, dragError: null, diagnoseError: null, supported: true, trackHeight: 20,
    railPresent: false, railHeight: 20, railDisplay: "block", railVisibility: "visible", railConnected: true};
  function image(width, height) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i += 4) data.set([90, 110, 130, 255], i);
    return {width, height, data};
  }
  const bg = image(96, 54), part = image(24, 54);
  for (let y = 0; y < part.height; y++) for (let x = 0; x < part.width; x++) {
    const shape = x >= 3 && x <= 18 && y >= 10 && y <= 29 && !(x > 12 && y < 15);
    part.data[(y * part.width + x) * 4 + 3] = shape ? 255 : 0;
  }
  const rect = (left, top, width, height) => ({left, top, width, height, right: left + width, bottom: top + height});
  let root;
  function replaceNodes() {
    const make = (pixels, left) => ({width: pixels.width, height: pixels.height, isConnected: true, pixels,
      getBoundingClientRect: () => rect(left + control.offset, 50, pixels.width, pixels.height)});
    const rail = {get isConnected() { return control.railConnected; },
      get display() { return control.railDisplay; }, get visibility() { return control.railVisibility; },
      getBoundingClientRect: () => rect(20, 110, 96, control.railHeight)};
    const nodes = {"canvas:not(.block)": make(bg, 20), "canvas.block": make(part, 20),
      ".sliderContainer": {isConnected: true, getBoundingClientRect: () => rect(20, 110, 96, control.trackHeight),
        querySelector: key => key === ".sliderbg" && control.railPresent ? rail : null},
      ".sliderContainer .slider": {isConnected: true, getBoundingClientRect: () => rect(20, 110, 20, 20)}};
    root = {isConnected: true, getBoundingClientRect: () => rect(20, 40, 100, 100), querySelector: key => control.supported ? nodes[key] : null};
  }
  replaceNodes();
  class FakeDate extends Date { constructor(...args) { super(...(args.length ? args : [clock])); } static now() { return clock; } }
  const context = {
    console: {info() {}, warn() {}, table() {}}, Date: FakeDate, AbortController, Uint8ClampedArray,
    location: {protocol: "https:", hostname: "example.test"},
    setTimeout(fn, delay = 0) { const key = ++id; timers.set(key, {at: clock + Number(delay), fn}); return key; },
    clearTimeout(key) { timers.delete(key); },
    getComputedStyle: node => ({display: node.display || "block", visibility: node.visibility || "visible", opacity: "1"}),
    document: {
      get hidden() { return control.hidden; },
      querySelectorAll() { return Array.from({length: control.count}, () => root); },
      addEventListener(name, fn) { (documentHandlers[name] ||= []).push(fn); },
      removeEventListener(name, fn) { documentHandlers[name] = (documentHandlers[name] || []).filter(x => x !== fn); },
      createElement(tag) {
        assert.equal(tag, "canvas"); let input;
        return {width: 0, height: 0, getContext(type, flags) {
          stats.flags.push(flags); assert.equal(type, "2d");
          return {clearRect() {}, drawImage(node) { input = node.pixels; },
            getImageData() { return {...input, data: new Uint8ClampedArray(input.data)}; }};
        }};
      }
    },
    CaptchaSlider: {version: "1.3.1",
      analyze() { stats.analyses++; return {status: control.matchStatus, targetX: control.targetX,
        targetY: 10, pieceDeltaCSS: 51, score: 0.8, margin: 0.3}; },
      async drag(result, opts) {
        stats.drags++;
        assert.equal(opts.maxGestureMs, 5000);
        if (control.dragError) throw control.dragError;
        if (control.failDrag) throw Object.assign(new Error("No movement"), {code: "CAPTCHA_NO_MOVEMENT"});
        if (control.blockDrag) await new Promise((resolve, reject) => {
          pending.push(resolve);
          opts.signal.addEventListener("abort", () => {
            stats.aborts++; reject(Object.assign(new Error("Stopped"), {code: "CAPTCHA_CANCELLED"}));
          }, {once: true});
        });
        return control.action || {eventsSent: true, verification: "not_checked; inspect the page response"};
      },
      diagnose() { if (control.diagnoseError) throw control.diagnoseError; return {ok: true}; },
      clearPreview() { stats.clears++; }
    }
  };
  context.window = context;
  context.top = options.iframe ? {} : context;
  context.addEventListener = (name, fn) => { (handlers[name] ||= []).push(fn); };
  context.removeEventListener = (name, fn) => { handlers[name] = (handlers[name] || []).filter(x => x !== fn); };
  vm.createContext(context);
  const solver = context.CaptchaSlider;
  vm.runInContext(BUNDLE, context);
  context.CaptchaSlider = solver;
  vm.runInContext(SOURCE, context);
  await flush();
  const api = context.__vbdlisCaptcha;
  if (options.enabled) api.configure(hostConfig);
  function configure(value) { hostConfig = {...value}; return api.configure(value); }
  async function advance(milliseconds, {heartbeat = true} = {}) {
    const end = clock + milliseconds;
    let iterations = 0, nextHeartbeat = clock + 3000;
    while (true) {
      const next = [...timers].filter(([, task]) => task.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (heartbeat && nextHeartbeat <= end && (!next || nextHeartbeat <= next[1].at)) {
        clock = nextHeartbeat; nextHeartbeat += 3000;
        if (!api.status().disposed) api.configure(hostConfig);
        await flush();
        continue;
      }
      if (!next) break;
      if (++iterations > 20000) throw new Error("Unexpected busy polling");
      const [key, task] = next; timers.delete(key); clock = task.at;
      Promise.resolve(task.fn()).catch(error => failures.push(error));
      await flush();
    }
    clock = end; await flush();
    assert.deepEqual(failures, []);
  }
  function scene(index) {
    control.scene = index;
    for (let i = 0; i < bg.data.length; i += 4) {
      bg.data[i] = 20 + index * 31; bg.data[i + 1] = 40 + index * 19; bg.data[i + 2] = 30 + index * 23;
    }
  }
  function smallPatch() {
    for (let y = 1; y < 5; y++) for (let x = 1; x < 5; x++) bg.data[(y * bg.width + x) * 4] += 40;
  }
  function event(name, body, where = "document") {
    for (const fn of (where === "document" ? documentHandlers : handlers)[name] || []) fn(body || {});
  }
  return {api, stats, control, bg, part, advance, configure, scene, smallPatch, event, replaceNodes,
    rerun: () => vm.runInContext(SOURCE, context), get now() { return clock; }, timers, pending,
    listenerCount: () => [...Object.values(handlers), ...Object.values(documentHandlers)].reduce((sum, fns) => sum + fns.length, 0),
    get installed() { return context.__vbdlisCaptcha; }};
}

test("starts disabled without extension APIs; explicit inactive/disabled host blocks solve", async () => {
  const e = await setup();
  await e.advance(20000, {heartbeat: false});
  assert.equal(e.stats.drags, 0); assert.equal(e.stats.analyses, 0);
  assert.equal(e.api.version, "1.0.0");
  assert.equal((await e.api.solve()).error.code, "CAPTCHA_INACTIVE");
  e.configure({enabled: false, active: true});
  assert.equal((await e.api.solve()).error.code, "CAPTCHA_INACTIVE");
  assert.equal(e.api.status().phase, "idle", "A deliberately disabled feature is not an expired lease");
  e.configure({enabled: true, active: false});
  await e.advance(20000); assert.equal(e.stats.drags, 0);
  assert.throws(() => e.configure({enabled: true, active: "yes"}), error => error.code === "INVALID_CONFIG");
});

test("host heartbeat preserves stabilization and does not retry an unchanged image", async () => {
  const e = await setup({enabled: true});
  await e.advance(1300); assert.equal(e.stats.drags, 0);
  await e.advance(1000); assert.equal(e.stats.drags, 1);
  await e.advance(45000); assert.equal(e.stats.drags, 1);
  assert.equal(e.api.status().autoEnabled, true);
  assert.ok(e.api.status().leaseUntil > e.now);
  assert.ok(e.stats.flags.every(flags => flags.willReadFrequently === true));
});

test("physical rail remains usable while the container is zero-height", async () => {
  const e = await setup({enabled: true});
  e.control.trackHeight = 0; e.control.railPresent = true;
  await e.advance(2300); assert.equal(e.stats.drags, 1);
  assert.equal(e.api.status().lastAttempt.mode, "auto");
});

test("invalid physical rail and zero-height container never start analysis or input", async () => {
  for (const invalid of [{railDisplay:"none"}, {railVisibility:"hidden"}, {railConnected:false}, {railHeight:0}, {railHeight:NaN}]) {
    const e = await setup({enabled:true});
    Object.assign(e.control, {trackHeight:0, railPresent:true}, invalid);
    await e.advance(300);
    assert.equal(e.api.status().diagnostic.error.code, "WIDGET_HIDDEN");
    assert.equal(e.stats.analyses, 0); assert.equal(e.stats.drags, 0);
  }
});

test("unsupported widgets and multiple visible widgets are left untouched", async () => {
  const e = await setup({enabled:true}); e.control.supported = false;
  await e.advance(5000); assert.equal(e.stats.drags, 0);
  assert.equal(e.api.status().diagnostic.error.code, "WIDGET_UNSUPPORTED");
  const many = await setup({enabled:true}); many.control.count = 2;
  await many.advance(5000); assert.equal(many.stats.drags, 0); assert.equal(many.stats.analyses, 0);
  assert.equal(many.api.status().phase, "blocked");
  const none = await setup({enabled:true}); none.control.count = 0;
  await none.advance(5000); assert.equal(none.stats.drags, 0);
});

test("repeated injection leaves one controller and one set of listeners", async () => {
  const e = await setup({enabled:true}); const before = e.listenerCount();
  e.rerun(); e.rerun();
  assert.equal(e.installed, e.api); assert.equal(e.listenerCount(), before);
  await e.advance(2300); e.replaceNodes(); await e.advance(20000);
  assert.equal(e.stats.drags, 1); assert.equal(e.timers.size, 2, "One poll and one host lease timer");
});

test("loss of host heartbeat expires after 15 seconds and aborts a held gesture", async () => {
  const e = await setup({enabled:true}); e.control.blockDrag = true;
  await e.advance(2300, {heartbeat:false}); assert.equal(e.api.status().phase, "dragging");
  await e.advance(12700, {heartbeat:false});
  assert.equal(e.stats.aborts, 1); assert.equal(e.stats.drags, 1);
  assert.equal(e.api.status().phase, "lease-expired");
  assert.equal(e.api.status().autoEnabled, false); assert.equal(e.api.status().active, false);
  assert.equal(e.timers.size, 0);
  await e.advance(30000, {heartbeat:false}); assert.equal(e.stats.drags, 1);
});

test("a fresh host confirmation resumes after lease expiry without repeating the consumed image", async () => {
  const e = await setup({enabled:true});
  await e.advance(16000, {heartbeat:false}); assert.equal(e.stats.drags, 1);
  assert.equal(e.api.status().phase, "lease-expired");
  e.configure({enabled:true,active:true}); await e.advance(4000);
  assert.equal(e.stats.drags, 1);
  e.scene(1); await e.advance(4000); assert.equal(e.stats.drags, 2);
});

test("host pause or disable aborts the active gesture and clears both timers", async () => {
  for (const config of [{enabled:true,active:false}, {enabled:false,active:true}]) {
    const e = await setup({enabled:true}); e.control.blockDrag = true;
    await e.advance(2300); assert.equal(e.api.status().busy, true);
    assert.equal((await e.api.solve()).error.code, "BUSY");
    e.configure(config); await flush();
    assert.equal(e.stats.aborts, 1); assert.equal(e.api.status().autoEnabled, false);
    assert.equal(e.api.status().phase, "idle", "The automatic poll cannot turn an intentional pause into an error state");
    assert.equal(e.api.status().lastAttempt.error.code, "CAPTCHA_CANCELLED", "Cancellation evidence is retained separately");
    await e.advance(30000); assert.equal(e.stats.drags, 1); assert.equal(e.timers.size, 0);
  }
});

test("stop cancels manual input as well as automatic input", async () => {
  const e = await setup({enabled:true}); e.control.blockDrag = true;
  const solving = e.api.solve(); await flush();
  assert.equal(e.stats.drags, 1); assert.equal(e.api.status().busy, true);
  e.api.stop(); const result = await solving;
  assert.equal(result.error.code, "CAPTCHA_CANCELLED"); assert.equal(e.stats.aborts, 1);
  await e.advance(20000, {heartbeat:false}); assert.equal(e.stats.drags, 1);
});

test("trusted user input cancels a drag; generated events do not cancel it", async () => {
  const e = await setup({enabled:true}); e.control.blockDrag = true;
  await e.advance(2300); e.event("pointerdown", {isTrusted:false}); await flush();
  assert.equal(e.stats.aborts, 0);
  e.event("pointerdown", {isTrusted:true}); await flush();
  assert.equal(e.stats.aborts, 1); assert.equal(e.api.status().busy, false);
});

test("pagehide stops and a restored document waits for fresh host confirmation", async () => {
  const e = await setup({enabled:true}); e.control.blockDrag = true;
  await e.advance(2300); e.event("pagehide", {}, "window"); await flush();
  assert.equal(e.stats.aborts, 1); assert.equal(e.timers.size, 0);
  e.event("pageshow", {persisted:true}, "window");
  await e.advance(20000, {heartbeat:false}); assert.equal(e.stats.drags, 1);
  assert.equal(e.api.status().active, false);
  e.control.blockDrag = false; e.scene(1); e.configure({enabled:true,active:true});
  await e.advance(4000); assert.equal(e.stats.drags, 2);
});

test("dispose removes its own listeners/global and reinjection creates a fresh disabled instance", async () => {
  const e = await setup({enabled:true}); e.control.blockDrag = true;
  await e.advance(2300); e.api.dispose(); await flush();
  assert.equal(e.stats.aborts, 1); assert.equal(e.listenerCount(), 0); assert.equal(e.timers.size, 0);
  assert.equal(e.installed, undefined); assert.equal(e.api.status().disposed, true);
  assert.equal(e.api.status().phase, "disposed", "Finishing an aborted poll cannot overwrite disposal status");
  assert.equal((await e.api.solve()).error.code, "CAPTCHA_DISPOSED");
  e.rerun(); assert.notEqual(e.installed, e.api); assert.equal(e.installed.status().autoEnabled, false);
});

test("new scenes respect spacing and burst cooldown while prior images remain consumed", async () => {
  const e = await setup({enabled:true}); await e.advance(2300); assert.equal(e.stats.drags, 1);
  e.scene(1); await e.advance(14000); assert.equal(e.stats.drags, 1);
  await e.advance(4000); assert.equal(e.stats.drags, 2);
  e.scene(2); await e.advance(33000); assert.equal(e.stats.drags, 3);
  e.scene(3); await e.advance(290000); assert.equal(e.stats.drags, 3);
  await e.advance(15000); assert.equal(e.stats.drags, 4);
  e.scene(2); await e.advance(30000); assert.equal(e.stats.drags, 4);
});

test("small pixel changes cannot create repeated analysis or automatic retries", async () => {
  const e = await setup({enabled:true}); await e.advance(2300); e.smallPatch();
  await e.advance(25000); assert.equal(e.stats.drags, 1); assert.equal(e.stats.analyses, 2);
  await e.advance(30000); assert.equal(e.stats.analyses, 2);
});

test("ambiguous analysis and no-movement failures consume the image and preserve errors", async () => {
  const e = await setup({enabled:true}); e.control.matchStatus = "ambiguous";
  await e.advance(2300); assert.equal(e.stats.drags, 0); assert.equal(e.stats.analyses, 1);
  await e.advance(20000); assert.equal(e.stats.analyses, 1);
  const stuck = await setup({enabled:true}); stuck.control.failDrag = true;
  await stuck.advance(2300); assert.equal(stuck.stats.drags, 1);
  assert.equal(stuck.api.status().lastAttempt.error.code, "CAPTCHA_NO_MOVEMENT");
  stuck.scene(1); await stuck.advance(30000); assert.equal(stuck.stats.drags, 1);
});

test("stable absence rearms a new presentation but does not reset the per-frame 12-in-10-min budget", async () => {
  const e = await setup({enabled:true});
  for (let i = 0; i < 12; i++) {
    if (i) {
      e.control.count = 0; await e.advance(4000); e.control.count = 1;
      await e.advance(14000);
    } else await e.advance(2300);
    assert.equal(e.stats.drags, i + 1);
  }
  e.control.count = 0; await e.advance(4000); e.control.count = 1;
  await e.advance(30000);
  assert.equal(e.stats.drags, 12); assert.match(e.api.status().message, /nghỉ/);
});

test("the same image returns once after stable closure, while a blink or host pause preserves consumption", async () => {
  const e = await setup({enabled:true}); await e.advance(2300);
  assert.equal(e.stats.drags, 1);
  e.control.count = 0; await e.advance(1000); e.control.count = 1;
  await e.advance(20000);
  assert.equal(e.stats.drags, 1, "A brief disappearance does not create a new presentation");
  e.configure({enabled:true,active:false}); await e.advance(4000);
  e.configure({enabled:true,active:true}); await e.advance(20000);
  assert.equal(e.stats.drags, 1, "Pausing and resuming cannot clear the consumed image");
  e.control.count = 0; await e.advance(4000); e.control.count = 1;
  await e.advance(3000);
  assert.equal(e.stats.drags, 2, "A stable closure followed by a fresh presentation rearms once");
  await e.advance(20000);
  assert.equal(e.stats.drags, 2, "The reopened presentation is consumed again after its single attempt");
});

test("geometry error details stay attached to the failed attempt across later polls", async () => {
  const e = await setup({enabled:true});
  e.control.dragError = Object.assign(new Error("Physical rail moved"), {
    code:"CAPTCHA_GEOMETRY_CHANGED", details:{geometry:{measurementSource:".sliderbg",changedFields:["rail.top"]},
      action:{stage:"probe",pointerDxCSS:10,observedPieceDxCSS:8,releaseSent:true}}
  });
  await e.advance(2300); await e.advance(5000);
  const state = e.api.status();
  assert.equal(state.lastAttempt.error.code, "CAPTCHA_GEOMETRY_CHANGED");
  assert.equal(state.lastAttempt.action.observedPieceDxCSS, 8);
  assert.equal(state.lastAttempt.details.geometry.changedFields[0], "rail.top");
  state.lastAttempt.action.releaseSent = false;
  assert.equal(e.api.status().lastAttempt.action.releaseSent, true);
  assert.doesNotMatch(JSON.stringify(e.api.status()), /Uint8ClampedArray|"data":\[/);
});

test("page dismissal remains unverified, and diagnose preserves the completed attempt", async () => {
  const e = await setup({enabled:true});
  e.control.action = {stage:"after_release",eventsSent:true,releaseSent:true,siteOutcome:{status:"dismissed"}};
  assert.equal((await e.api.solve()).ok, true);
  assert.match(e.api.status().message, /chưa có tín hiệu xác nhận/);
  const target = e.api.status().lastAttempt.analysis.targetX;
  e.control.targetX += 10; await e.api.analyze();
  e.control.diagnoseError = Object.assign(new Error("Canvas changed"), {code:"CAPTCHA_SNAPSHOT_CHANGED"});
  const r = await e.api.diagnose(); assert.equal(r.ok, true);
  assert.equal(r.state.lastAttempt.analysis.targetX, target);
  assert.equal(r.state.diagnostic.canvasError.error.code, "CAPTCHA_SNAPSHOT_CHANGED");
});
