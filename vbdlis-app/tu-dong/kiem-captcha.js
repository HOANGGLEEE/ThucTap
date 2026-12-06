'use strict';
// Chạy bằng Node.js: node tu-dong/kiem-captcha.js. Không mở app hoặc Chrome.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = __dirname;
const sourceNames = ['canvas_match_core.js', 'canvas_snapshot.js', 'canvas_dom_adapter.js'];
const bundleFile = path.join(root, 'trang', 'captcha-slider.js');
const bundle = '/* CART3R Slider CAPTCHA extension: locally bundled solver v1.3.1. */\n'
  + sourceNames.map(name => fs.readFileSync(path.join(root, 'captcha-src', name), 'utf8')).join('\n');
if (fs.readFileSync(bundleFile, 'utf8') !== bundle) {
  throw new Error('captcha-slider.js khác mã trong captcha-src; cần ghép lại trước khi kiểm thử.');
}

const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'vbdlis-captcha-check-'));
const run = args => {
  const result = spawnSync(process.execPath, args, {cwd: root, stdio: 'inherit',
    env: {...process.env, VBDLIS_APP_GOC: sandbox}});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Kiểm tra thất bại (mã ${result.status}): ${args.join(' ')}`);
};
try {
  run([path.join(root, 'main.js'), '--kiem-ma']);
  const tests = fs.readdirSync(path.join(root, 'kiem-thu')).filter(name => name.endsWith('.cjs'))
    .sort().map(name => path.join(root, 'kiem-thu', name));
  if (!tests.length) throw new Error('Thiếu kiểm thử CAPTCHA.');
  run(['--test', ...tests]);
  console.log('Đạt: mã app nạp được, bundle khớp mã nguồn, các kiểm thử CAPTCHA đạt.');
} finally {
  fs.rmSync(sandbox, {recursive: true, force: true});
}
