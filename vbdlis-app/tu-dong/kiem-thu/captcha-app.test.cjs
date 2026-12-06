/* App wiring tests: actual UngDung source/methods, isolated temporary profile,
   a stub CAPTCHA manager and existing-page objects. No browser or network actions. */
'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'vbdlis-captcha-app-test-'));
const priorProfile = process.env.VBDLIS_APP_GOC;
process.env.VBDLIS_APP_GOC = profile; // Must precede loading duong-dan and all app dependencies.
const appFile = path.join(__dirname, '../lib/ung-dung.js');
const localRequire = createRequire(appFile);
class StubCaptcha {
  constructor(options) { this.options = options; this.calls = []; }
  async capNhat(items) { this.calls.push({kind:'sync', items}); }
  async dung(key) { this.calls.push({kind:'stop', key}); }
  async dong() { this.calls.push({kind:'close'}); }
}
// Execute the actual file unchanged; only replace its host manager dependency.
const moduleUnderTest = {exports:{}};
new Function('require', 'module', 'exports', '__dirname', '__filename', fs.readFileSync(appFile, 'utf8'))(
  name => name === './captcha' ? {QuanLyCaptcha:StubCaptcha} : localRequire(name),
  moduleUnderTest, moduleUnderTest.exports, path.dirname(appFile), appFile
);
const {UngDung} = moduleUnderTest.exports;
const {P, damBaoThuMuc} = localRequire('./duong-dan');
assert.equal(P.GOC, profile);
test.after(() => {
  fs.rmSync(profile, {recursive:true, force:true});
  if (priorProfile === undefined) delete process.env.VBDLIS_APP_GOC;
  else process.env.VBDLIS_APP_GOC = priorProfile;
});

function app(saved) {
  damBaoThuMuc();
  fs.rmSync(P.CAI_DAT, {force:true});
  if (saved) fs.writeFileSync(P.CAI_DAT, JSON.stringify(saved));
  const value = new UngDung();
  value.phatAnh = () => {};
  value._luongVaoMuon = () => {};
  value._xetHet = () => {};
  return value;
}
function lane(name = 'L1', overrides = {}) {
  const trang = {dong:false, marker:name};
  return {ten:name, chay:true, nghi:false, bo:false, trangThai:'dang-chay',
    dt:{trang, noi() { throw new Error('A CAPTCHA reconciliation may not open a browser'); },
      layTrang() { throw new Error('A CAPTCHA reconciliation may not select another tab'); }}, ...overrides};
}
const lastSync = value => value.captcha.calls.filter(call => call.kind === 'sync').at(-1)?.items;

test('CAPTCHA defaults on, while an explicitly persisted false value survives construction', () => {
  assert.equal(app().caiDat.captchaTuDong, true);
  const disabled = app({captchaTuDong:false});
  assert.equal(disabled.caiDat.captchaTuDong, false);
  assert.equal(disabled.anh().captchaTuDong, false);
  assert.equal(disabled.anh().caiDat.captchaTuDong, '0');
});

test('real-mode scope accepts only the exact HTTPS VBDLIS origin without userinfo', () => {
  const value = app();
  for (const url of ['https://bgi.mplis.gov.vn/', 'https://bgi.mplis.gov.vn/dc/Home/XuLyCongViec',
    'https://bgi.mplis.gov.vn:443/anything']) assert.equal(value._choPhepCaptcha(url), true, url);
  for (const url of ['http://bgi.mplis.gov.vn/', 'https://bgi.mplis.gov.vn:444/',
    'https://bgi.mplis.gov.vn.example.test/', 'https://sub.bgi.mplis.gov.vn/',
    'https://bgi.mplis.gov.vn./', 'https://user@bgi.mplis.gov.vn/',
    'https://user:secret@bgi.mplis.gov.vn/', 'https://bgi.mplis.gov.vn@example.test/',
    'https://authen.mplis.gov.vn/', 'http://127.0.0.1:41000/gia-lap/',
    'javascript:alert(1)', '/dc/Home', '', null]) assert.equal(value._choPhepCaptcha(url), false, String(url));
});

test('test mode accepts only the app loopback port under /gia-lap/', () => {
  const value = app({cheDo:'thu'}); value.may = {cong:41000};
  assert.equal(value._choPhepCaptcha('http://127.0.0.1:41000/gia-lap/mock.html?noext=1'), true);
  for (const url of ['https://bgi.mplis.gov.vn/', 'http://127.0.0.1:41001/gia-lap/',
    'http://localhost:41000/gia-lap/', 'https://127.0.0.1:41000/gia-lap/',
    'http://user@127.0.0.1:41000/gia-lap/', 'http://127.0.0.1:41000/api/lenh',
    'http://127.0.0.1:41000/gia-lap-evil/', 'http://127.0.0.1:41000/gia-lap',
    'http://127.0.0.1:41000/gia-lap/../api/lenh']) assert.equal(value._choPhepCaptcha(url), false, url);
  delete value.may;
  assert.equal(value._choPhepCaptcha('http://127.0.0.1:41000/gia-lap/'), false);
});

test('reconciliation uses only existing open lane pages and keeps cho-ban eligible', async () => {
  const value = app(); value.dk.dangChay = true;
  const running = lane(); const waiting = lane('L2', {trangThai:'cho-ban'});
  const paused = lane('L3', {nghi:true}); const skipped = lane('L4', {bo:true});
  const stopped = lane('L5', {chay:false}); const closed = lane('L6'); closed.dt.trang.dong = true;
  const unattached = lane('L7'); unattached.dt.trang = null;
  value.luong = [running, waiting, paused, skipped, stopped, closed, unattached, {ten:'L8'}];
  await value._dongBoCaptcha();
  const items = lastSync(value);
  assert.deepEqual(items.map(item => [item.key,item.active,item.enabled]), [
    ['bl:L1',true,true], ['bl:L2',true,true], ['bl:L3',false,true], ['bl:L4',false,true], ['bl:L5',false,true]
  ]);
  assert.equal(items[0].trang, running.dt.trang);
  assert.equal(items[1].trang, waiting.dt.trang);
  assert.equal(waiting.trangThai, 'cho-ban');
});

test('global pause, immediate stop, no running session, exit and preference are propagated', async () => {
  const value = app(); value.dk.dangChay = true; value.luong = [lane()];
  for (const changes of [{tamDung:true}, {dungNgay:true}, {dangChay:false}]) {
    Object.assign(value.dk, {tamDung:false,dungNgay:false,dangChay:true}, changes);
    await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].active, false);
  }
  Object.assign(value.dk, {tamDung:false,dungNgay:false,dangChay:true});
  value.thoat = true; await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].active, false);
  value.thoat = false; value.caiDat.captchaTuDong = false;
  await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].enabled, false);
});

test('first safe-stop permits the current step; second safe-stop immediately cancels CAPTCHA', async () => {
  const value = app(); value.dk.dangChay = true; value.luong = [lane()];
  await value.xuLyLenh({lenh:'dungAnToan'});
  assert.equal(value.dk.dungAnToan, true); assert.equal(Boolean(value.dk.dungNgay), false);
  assert.equal(value.captcha.calls.filter(call => call.kind === 'stop').length, 0);
  await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].active, true);
  await value.xuLyLenh({lenh:'dungAnToan'});
  assert.equal(value.dk.dungNgay, true);
  assert.equal(value.captcha.calls.filter(call => call.kind === 'stop').length, 1);
  await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].active, false);
});

test('CAPTCHA toggle is strict, persists, cancels before reconciliation and works while running', async () => {
  const value = app(); value.dk.dangChay = true; value.luong = [lane()];
  value.luuCaiDat(); const saved = fs.readFileSync(P.CAI_DAT, 'utf8');
  for (const bat of [undefined, null, 'true', '0', 0, 1, {}]) {
    await assert.rejects(value.xuLyLenh({lenh:'datCaptchaTuDong',bat}), /CAPTCHA/);
    assert.equal(value.caiDat.captchaTuDong, true);
    assert.equal(fs.readFileSync(P.CAI_DAT, 'utf8'), saved);
    assert.equal(value.captcha.calls.length, 0);
  }
  assert.deepEqual(await value.xuLyLenh({lenh:'datCaptchaTuDong',bat:false}), {bat:false});
  assert.equal(JSON.parse(fs.readFileSync(P.CAI_DAT, 'utf8')).captchaTuDong, false);
  assert.deepEqual(value.captcha.calls.map(call => call.kind), ['stop','sync']);
  assert.equal(lastSync(value)[0].enabled, false);
  assert.equal(value.dk.dangChay, true);
  assert.deepEqual(await value.xuLyLenh({lenh:'datCaptchaTuDong',bat:true}), {bat:true});
  assert.equal(JSON.parse(fs.readFileSync(P.CAI_DAT, 'utf8')).captchaTuDong, true);
  assert.equal(lastSync(value)[0].enabled, true); assert.equal(lastSync(value)[0].active, true);
});

test('global pause cancels immediately and resume reconciles active lanes', async () => {
  const value = app(); value.dk.dangChay = true; value.luong = [lane()];
  await value.xuLyLenh({lenh:'tamDung'});
  assert.equal(value.dk.tamDung, true);
  assert.deepEqual(value.captcha.calls.map(call => [call.kind,call.key]), [['stop',undefined]]);
  value.dk.cauDao.loiLienTiep = 3;
  await value.xuLyLenh({lenh:'tiepTuc'});
  assert.equal(value.dk.tamDung, false); assert.equal(value.dk.cauDao.loiLienTiep, 0);
  assert.equal(lastSync(value)[0].active, true);
});

test('one-lane pause cancels only that lane and resume preserves other lane eligibility', async () => {
  const value = app(); value.dk.dangChay = true;
  value.luong = [lane('L1'),lane('L2')];
  await value.xuLyLenh({lenh:'nghiLuong',ten:'L1',nghi:true});
  assert.deepEqual(value.captcha.calls.filter(call => call.kind === 'stop').map(call => call.key), ['bl:L1']);
  assert.deepEqual(lastSync(value).map(item => item.active), [false,true]);
  assert.deepEqual(value.cd.luongNghi, ['L1']);
  await value.xuLyLenh({lenh:'nghiLuong',ten:'L1',nghi:false});
  assert.deepEqual(lastSync(value).map(item => item.active), [true,true]);
  assert.deepEqual(value.cd.luongNghi, []);
});

test('the circuit breaker immediately cancels CAPTCHA when it pauses the run', async () => {
  const value = app(); value.dk.dangChay = true; value.luong = [lane()];
  value.nghiRoiTiep('Lỗi mô phỏng');
  assert.equal(value.dk.tamDung, true); assert.ok(value.dk.tuTiep > Date.now());
  assert.deepEqual(value.captcha.calls.map(call => call.kind), ['stop']);
  await value._dongBoCaptcha(); assert.equal(lastSync(value)[0].active, false);
});

test('closing a lane waits for CAPTCHA cancellation before closing its browser', async () => {
  const value = app(); const target = lane('L2'); const order = [];
  let finishCancel;
  value.captcha.dung = key => { order.push(['cancel',key]); return new Promise(resolve => { finishCancel = resolve; }); };
  target.dt.dong = async () => { order.push(['browser-close']); };
  const closing = value._dongLuong(target);
  assert.deepEqual(order, [['cancel','bl:L2']]);
  finishCancel(); await closing;
  assert.deepEqual(order, [['cancel','bl:L2'],['browser-close']]);
  assert.equal(target.trangThai, 'chua-mo');
});

test('CAPTCHA status callbacks and dashboard snapshots do not mark records or workflows done', () => {
  const value = app(); const target = lane('L1', {trangThai:'cho-ban',tb:'123'});
  value.luong = [target]; value.luongDv.bl = new Map([['L1',target]]);
  value.duLieu.tb = [{so:'123',chu:[],thua:[],file:[]}];
  value.tt = {'123':{trangThai:'cho-ban',buoc:'Lưu kho',dau:{tn:100,cv:200}}};
  const before = JSON.stringify(value.tt);
  const report = {phase:'attempted',message:'Trang báo xác thực thành công.',
    lastAttempt:{action:{siteOutcome:{status:'accepted'}}}};
  value.captcha.options.onTrangThai('bl:L1', report);
  assert.equal(target.captcha, report); assert.equal(target.trangThai, 'cho-ban');
  assert.equal(JSON.stringify(value.tt), before);
  const state = value.anh();
  assert.equal(state.luong[0].captcha, report); assert.equal(state.tb[0].trangThai, 'cho-ban');
  assert.equal(JSON.stringify(value.tt), before);
  value.captcha.options.onTrangThai('unknown:L1', report);
  assert.equal(JSON.stringify(value.tt), before);
});
