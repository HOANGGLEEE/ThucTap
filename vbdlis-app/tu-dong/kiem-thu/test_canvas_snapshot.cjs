'use strict';
const assert = require('node:assert/strict');
const { capture, compare } = require('../captcha-src/canvas_snapshot.js');

function image(width = 128, height = 96, alpha = 255) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([100, 120, 140, alpha], i * 4);
  return { width, height, data };
}
const copy = source => ({ width: source.width, height: source.height, data: new Uint8ClampedArray(source.data) });
function rectangle(target, x, y, width, height, color) {
  for (let yy = y; yy < y + height; yy++) for (let xx = x; xx < x + width; xx++) {
    target.data.set(color, (yy * target.width + xx) * 4);
  }
}
let tests = 0;
function test(name, run) { run(); tests++; console.log('PASS', name); }

test('identical input takes the exact path', () => {
  const original = image(), r = compare(capture(original), copy(original));
  assert.equal(r.ok, true); assert.equal(r.exact, true);
  assert.equal(r.whole.meanMaxChannelDiff, 0); assert.equal(r.whole.alphaIoU, 1);
});

test('plus/minus one RGB readback variation is accepted', () => {
  const original = image(), current = copy(original);
  for (let i = 0; i < current.data.length; i += 4) for (let c = 0; c < 3; c++) current.data[i + c] += ((i / 4 + c) % 2 ? 1 : -1);
  const r = compare(capture(original), current, { role: 'background', regions: [{ x: 20, y: 20, width: 24, height: 24 }] });
  assert.equal(r.ok, true); assert.equal(r.exact, false);
  assert.equal(r.whole.meanMaxChannelDiff, 1); assert.equal(r.whole.fractionOver8, 0);
});

test('RGB changes under alpha zero do not count as visual differences', () => {
  const original = image(63, 155, 0);
  rectangle(original, 8, 47, 32, 32, [150, 50, 80, 255]);
  const current = copy(original);
  for (let i = 0; i < current.data.length; i += 4) if (current.data[i + 3] === 0) current.data.set([255, 9, 77], i);
  const r = compare(capture(original), current, { role: 'piece' });
  assert.equal(r.ok, true); assert.equal(r.exact, false);
  assert.equal(r.whole.visiblePixels, 32 * 32); assert.equal(r.whole.meanMaxChannelDiff, 0);
});

test('a moved small hole is rejected despite a low whole-image average', () => {
  const original = image(278, 155), current = copy(original);
  rectangle(original, 140, 60, 5, 5, [10, 10, 10, 255]);
  rectangle(current, 150, 60, 5, 5, [10, 10, 10, 255]);
  const r = compare(capture(original), current, { regions: [{ x: 136, y: 56, width: 15, height: 15 }] });
  assert.equal(r.ok, false); assert(r.whole.meanMaxChannelDiff < 1.5);
  assert(r.whole.maxTileMean > 3); assert(r.regions[0].maxTileMean > 3);
});

test('a localized high-contrast pixel cannot hide in the global average', () => {
  const original = image(278, 155), current = copy(original);
  rectangle(current, 142, 61, 1, 1, [255, 255, 255, 255]);
  const r = compare(capture(original), current, { regions: [{ x: 140, y: 59, width: 5, height: 5 }] });
  assert(r.whole.meanMaxChannelDiff < 0.01);
  assert(r.whole.fractionOver8 < 0.002);
  assert.equal(r.ok, false); assert(r.regions[0].fractionOver8 > 0.002);
});

test('independent small-region check catches subtle localized change', () => {
  const original = image(278, 155), current = copy(original);
  rectangle(current, 142, 61, 2, 2, [108, 128, 148, 255]);
  const unrestricted = compare(capture(original), current);
  const protectedRegion = compare(capture(original), current, { regions: [{ x: 142, y: 61, width: 2, height: 2 }] });
  assert.equal(unrestricted.ok, true);
  assert.equal(protectedRegion.ok, false); assert.equal(protectedRegion.regions[0].meanMaxChannelDiff, 8);
});

test('changed alpha shape is rejected and errors use visible pixels only', () => {
  const original = image(63, 155, 0);
  rectangle(original, 8, 47, 32, 32, [90, 80, 70, 255]);
  const current = copy(original);
  rectangle(current, 8, 47, 2, 32, [90, 80, 70, 0]);
  const r = compare(capture(original), current, { role: 'piece' });
  assert.equal(r.ok, false); assert.equal(r.reason, 'alpha_changed');
  assert.equal(r.whole.visiblePixels, 32 * 32); assert(r.whole.alphaIoU < 0.995);
});

test('low-level alpha readback variation is accepted', () => {
  const original = image(32, 32), current = copy(original);
  for (let i = 3; i < current.data.length; i += 4) current.data[i] = 254;
  const r = compare(capture(original), current, { role: 'piece' });
  assert.equal(r.ok, true); assert.equal(r.whole.alphaMeanDiff, 1); assert.equal(r.whole.alphaIoU, 1);
});

test('dimensions must match, even if total byte length is equal', () => {
  const r = compare(capture(image(32, 64)), image(64, 32));
  assert.equal(r.ok, false); assert.equal(r.reason, 'dimensions_changed');
});

test('capture clones its input and gradual changes stay anchored to that original', () => {
  const original = image(), baseline = capture(original);
  for (let step = 1; step <= 3; step++) {
    const current = copy(original);
    for (let i = 0; i < current.data.length; i += 4) for (let c = 0; c < 3; c++) current.data[i + c] += step;
    const result = compare(baseline, current);
    assert.equal(result.ok, step === 1); assert.equal(result.whole.meanMaxChannelDiff, step);
  }
  original.data.fill(0);
  assert.equal(compare(baseline, image()).exact, true);
});

test('regions are clipped at image borders and malformed ones are rejected', () => {
  const original = image(32, 32), snap = capture(original);
  const r = compare(snap, original, { regions: [{ x: -3, y: -3, width: 8, height: 8 }] });
  assert.equal(r.regions[0].width, 5); assert.equal(r.regions[0].height, 5);
  assert.throws(() => compare(snap, original, { regions: [{ x: 99, y: 99, width: 8, height: 8 }] }), RangeError);
  assert.throws(() => compare(snap, original, { role: 'unknown' }), RangeError);
});

test('diagnostic metrics contain numeric values only', () => {
  const original = image(), current = copy(original);
  current.data[0]++;
  const r = compare(capture(original), current, { regions: [{ x: 0, y: 0, width: 8, height: 8 }] });
  for (const item of [r.whole, ...r.regions]) for (const value of Object.values(item)) assert.equal(typeof value, 'number');
  assert.equal(JSON.stringify(r).includes('Uint8'), false);
});

console.log(`All ${tests} snapshot tests passed.`);
