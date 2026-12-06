/* Synthetic page fixtures, not a claim about the user's unseen site implementation. */
"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(path.join(__dirname, "../captcha-src/canvas_dom_adapter.js"), "utf8");
const snapshots = fs.readFileSync(path.join(__dirname, "../captcha-src/canvas_snapshot.js"), "utf8");

function fixture(options = {}) {
  const state = {clock: 0, down: 0, up: 0, pressed: false, startX: 0, blockLeft: 100,
    handleLeft: 110, trail: [], events: [], rejected: false, accepted: false};
  const rect = (left, top, width, height) => ({left, top, width, height, right: left + width, bottom: top + height});
  class Element {
    constructor(name, parent = null) {
      this.name = name; this.parent = parent; this.listeners = {}; this.isConnected = true;
      this.style = {}; this.attributes = {}; this.className = ""; this.textContent = "";
      this.classList = {
        contains: token => this.className.split(/\s+/).includes(token),
        add: (...tokens) => { this.className = [...new Set([...this.className.split(/\s+/), ...tokens])].filter(Boolean).join(" "); },
        remove: (...tokens) => { this.className = this.className.split(/\s+/).filter(token => !tokens.includes(token)).join(" "); }
      };
    }
    get innerText() { return this.textContent; }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    removeEventListener(type, fn) { this.listeners[type] = (this.listeners[type] || []).filter(x => x !== fn); }
    getAttribute(name) { return name === "class" ? this.className : (this.attributes[name] ?? null); }
    setAttribute(name, value) { this.attributes[name] = String(value); }
    dispatchEvent(event) {
      if (!event.target) event.target = this;
      event.currentTarget = this;
      for (const fn of this.listeners[event.type] || []) fn(event);
      if (event.bubbles && this.parent) this.parent.dispatchEvent(event);
      return true;
    }
    getBoundingClientRect() { return rect(0, 0, 1, 1); }
    querySelector() { return null; }
    querySelectorAll() { return []; }
  }
  const document = new Element("document");
  const root = new Element("root", document);
  const track = new Element("track", root), handle = new Element("handle", track), label = new Element("label", track);
  root.getBoundingClientRect = () => root.isConnected ? rect(90, 20, 370, 310) : rect(0, 0, 0, 0);
  track.getBoundingClientRect = () => rect(100, 260, 320, 40);
  handle.getBoundingClientRect = () => rect(state.handleLeft, 260, 40, 40);
  track.className = "sliderContainer" + (options.staleFailure ? " sliderContainer_fail" : "");
  label.className = "sliderText"; label.textContent = options.staleFailure ? "Thử lại" : "Kéo sang phải";
  function pixels(width, height) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i += 4) data.set([100, 120, 140, 255], i);
    return {width, height, data};
  }
  const bgPixels = pixels(278, 155), piecePixels = pixels(63, 155);
  for (let y = 0; y < 155; y++) for (let x = 0; x < 63; x++)
    if (x < 7 || x >= 48 || y < 42 || y >= 85) piecePixels.data[(y * 63 + x) * 4 + 3] = 0;
  function canvas(name, image, left) {
    const node = new Element(name, root);
    Object.assign(node, {width: image.width, height: image.height, pixels: image,
      clientWidth: image.width * 1.25, clientHeight: image.height * 1.25});
    node.css = {width: node.clientWidth + "px", height: node.clientHeight + "px", boxSizing: "content-box"};
    node.getBoundingClientRect = () => rect(left(), 50, node.clientWidth, node.clientHeight);
    return node;
  }
  const background = canvas("background", bgPixels, () => 100), piece = canvas("piece", piecePixels, () => state.blockLeft);
  const nodes = {"canvas:not(.block)": background, "canvas.block": piece, ".sliderContainer": track,
    ".sliderContainer .slider": handle, ".slider": handle, ".sliderText": label};
  root.querySelector = selector => nodes[selector] || root.querySelectorAll(selector)[0] || null;
  root.querySelectorAll = selector => {
    if (nodes[selector]) return [nodes[selector]];
    if (selector.includes("_fail") && track.classList.contains("sliderContainer_fail")) return [track];
    if (selector.includes("_success") && track.classList.contains("sliderContainer_success")) return [track];
    return [];
  };
  track.querySelector = selector => selector === ".sliderText" ? label : selector === ".slider" ? handle : null;
  document.querySelectorAll = selector => selector === "#vbd-ajax-recaptcha" && root.isConnected ? [root] : [];
  document.querySelector = selector => document.querySelectorAll(selector)[0] || null;
  document.elementFromPoint = () => handle;
  document.createElement = tag => {
    assert.equal(tag, "canvas"); let input;
    return {width: 0, height: 0, getContext() { return {
      clearRect() {}, drawImage(node) { input = node.pixels; },
      getImageData() { return {...input, data: new Uint8ClampedArray(input.data)}; }
    }; }};
  };
  const kind = options.pointerOnly ? "pointer" : "mouse";
  const names = kind === "pointer" ? ["pointerdown", "pointermove", "pointerup"] : ["mousedown", "mousemove", "mouseup"];
  handle.addEventListener(names[0], event => {
    state.down++; state.pressed = true; state.startX = event.clientX; state.trail = [];
    if (!options.keepStaleFailure) {
      track.classList.remove("sliderContainer_fail", "sliderContainer_success");
      track.classList.add("sliderContainer_active"); label.textContent = "Kéo sang phải";
    }
  });
  const movementTarget=options.handleOnly?handle:document;
  movementTarget.addEventListener(names[1], event => {
    if (!state.pressed) return;
    state.trail.push(event.clientY);
    state.blockLeft = 100 + (event.clientX - state.startX) * 0.8;
    state.handleLeft = 110 + event.clientX - state.startX;
    if (options.abortOnMove === state.trail.length) options.abortController.abort();
  });
  movementTarget.addEventListener(names[2], () => {
    if (!state.pressed) return;
    state.up++; state.pressed = false; track.classList.remove("sliderContainer_active");
    if (options.response === "none") return;
    if (options.response === "dismiss") { root.isConnected = false; return; }
    const varying = new Set(state.trail.map(value => value.toFixed(4))).size > 1;
    const aligned = Math.abs(state.blockLeft + 7 * 1.25 - (100 + 137 * 1.25)) < 1.6;
    state.accepted = options.response !== "reject" && aligned && (!options.requireVariance || varying);
    state.rejected = !state.accepted;
    track.classList.add(state.accepted ? "sliderContainer_success" : "sliderContainer_fail");
    label.textContent = state.accepted ? "Xác thực thành công" : "Thử lại";
    if (options.refreshOnRelease) {
      for (let i = 0; i < bgPixels.data.length; i += 4) bgPixels.data[i] = 30;
      for (let i = 0; i < piecePixels.data.length; i += 4) piecePixels.data[i + 3] = 0;
    }
  });
  for (const type of ["mousedown", "mousemove", "mouseup", "pointerdown", "pointermove", "pointerup"])
    document.addEventListener(type, event => state.events.push({type, target: event.target.name, x: event.clientX, y: event.clientY,
      pointerId: event.pointerId, pointerType: event.pointerType}));
  const alpha = {x: 7, y: 42, width: 41, height: 43};
  class InputEvent { constructor(type, fields) { this.type = type; Object.assign(this, fields); } }
  const context = {document, MouseEvent: InputEvent, PointerEvent: InputEvent,
    console: {table() {}, info() {}, warn() {}}, Date: {now: () => state.clock}, clearTimeout,
    setTimeout(fn, ms) { return setTimeout(() => { state.clock += ms; fn(); }, 0); },
    getComputedStyle: node => ({visibility: "visible", display: "block", opacity: "1", ...node.css}),
    CaptchaMatchCore: {alphaBounds: () => alpha, solve(_bg, _part, opt) {
      return {status: "ok", targetX: 137, targetY: 42, width: 41, height: 43,
        sourceX: opt.sourceX, sourceY: opt.sourceY, dx: 137 - opt.sourceX, dy: 0, score: 0.8, margin: 0.3, alphaBounds: alpha};
    }}
  };
  context.window = context; document.defaultView = context;
  for (const node of [root, track, handle, label, background, piece]) node.ownerDocument = document;
  vm.createContext(context); vm.runInContext(snapshots, context); vm.runInContext(source, context);
  return {api: context.CaptchaSlider, state};
}

test("an aligned gesture with a nonconstant vertical path passes a variance-checking fixture", async () => {
  const {api, state} = fixture({requireVariance: true});
  const report = await api.drag(api.analyze({preview: false}), {outcomeWaitMs: 100});
  assert.ok(state.accepted, "A constant clientY path is rejected even when final x is correct");
  assert.equal(report.siteOutcome.status, "accepted");
  assert.equal(report.releaseSent, true); assert.equal(state.down, 1); assert.equal(state.up, 1);
  assert.ok(Math.abs(report.observedPieceDxCSS - 162.5) < 0.01);
  assert.equal(state.events[0].target, "handle");
  assert.ok(state.events.filter(e => e.type === "mousemove").every(e => e.target === "handle"));
  assert.equal(state.events.filter(e => e.type === "mousemove").length,state.trail.length,
    "Each movement reaches the document listener exactly once through bubbling");
});

test("handle-scoped listeners and normal document bubbling both remain supported", async () => {
  const {api,state}=fixture({handleOnly:true,requireVariance:true});
  const report=await api.drag(api.analyze({preview:false}),{outcomeWaitMs:100});
  assert.equal(report.siteOutcome.status,"accepted");
  assert.equal(state.down,1);assert.equal(state.up,1);
  assert.equal(state.trail.length,state.events.filter(event=>event.type==="mousemove").length);
});

test("pointer mode drives a pointer-only page with one coherent gesture", async () => {
  const {api, state} = fixture({pointerOnly: true});
  const report = await api.drag(api.analyze({preview: false}), {inputType: "pointer", outcomeWaitMs: 100});
  assert.equal(report.inputKind, "pointer"); assert.equal(report.siteOutcome.status, "accepted");
  assert.equal(state.down, 1); assert.equal(state.up, 1);
  assert.ok(state.events.every(e => e.type.startsWith("pointer")));
  assert.equal(new Set(state.events.map(e => e.pointerId)).size, 1);
});

test("post-release rejection and refresh are reported as a site outcome, not pre-drag image drift", async () => {
  const {api, state} = fixture({response: "reject", refreshOnRelease: true});
  const report = await api.drag(api.analyze({preview: false}), {outcomeWaitMs: 100});
  assert.equal(report.siteOutcome.status, "rejected"); assert.ok(report.siteOutcome.message);
  assert.equal(report.releaseSent, true); assert.equal(state.up, 1); assert.equal(state.rejected, true);
});

test("an unchanged stale failure label does not reject the new attempt", async () => {
  const {api} = fixture({staleFailure: true, keepStaleFailure: true, response: "none"});
  const report = await api.drag(api.analyze({preview: false}), {outcomeWaitMs: 100});
  assert.equal(report.siteOutcome.status, "unverified");
});

test("failure cleared during dragging and reappearing on release is a fresh rejection", async () => {
  const {api} = fixture({staleFailure: true, response: "reject"});
  const report = await api.drag(api.analyze({preview: false}), {outcomeWaitMs: 100});
  assert.equal(report.siteOutcome.status, "rejected");
});

test("a dismissed widget is never promoted to verified acceptance", async () => {
  const {api} = fixture({response: "dismiss"});
  const report = await api.drag(api.analyze({preview: false}), {outcomeWaitMs: 100});
  assert.equal(report.siteOutcome.status, "dismissed"); assert.equal(report.releaseSent, true);
});

test("cancellation releases the document gesture once and preserves action diagnostics", async () => {
  const abortController = new AbortController();
  const {api, state} = fixture({abortController, abortOnMove: 4, response: "none"});
  await assert.rejects(api.drag(api.analyze({preview: false}), {signal: abortController.signal, outcomeWaitMs: 100}), error => {
    assert.equal(error.code, "CAPTCHA_CANCELLED"); assert.equal(error.details.action.releaseSent, true); return true;
  });
  assert.equal(state.up, 1); assert.equal(state.pressed, false); assert.equal(state.trail.length, 4);
});
