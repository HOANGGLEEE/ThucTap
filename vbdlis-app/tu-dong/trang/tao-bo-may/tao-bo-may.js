'use strict';
// Tạo trang/bo-may-bl.js (bộ máy Xã Bắc Lũng chạy trong trang) từ panel.js của tiện ích “VBDLIS Điền Nhanh” + phần viết tay (phan/).
//   cd vbdlis-app/tu-dong/trang/tao-bo-may && npm i --no-save acorn@8 acorn-walk@8 && node tao-bo-may.js [--panel <panel.js>] [--out <tệp>]
// Cách làm: đọc panel.js bằng acorn → các câu lệnh cấp trên cùng của IIFE (tên khai báo, dòng, tên cấp trên cùng mỗi câu dùng) → lấy bao đóng
// các khai báo mà phần viết tay (phan/00-dau.js, phan/90-chay.js, phan/99-api.js, phan/thay/*.js) gọi tới → chép NGUYÊN VĂN theo thứ tự gốc
// (kèm chú thích đứng trước); khai báo có phan/thay/<tên>.js thì đặt bản thay đúng chỗ đó; tên trong bo.js không chép (còn ai gọi → báo THIẾU).
// Dòng “//@chep a-b” trong phần viết tay = chép nguyên văn dòng a..b của panel.js (hàm bên trong runAll / autoScreen).
// CHÚ Ý: số dòng //@chep và KEM_DONG theo panel.js 1.22.8 (18629 dòng) – panel.js khác bản này thì dừng (sửa số dòng rồi chạy với --force).
const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const walk = require('acorn-walk');

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const PANEL = path.resolve(arg('--panel', path.join(__dirname, '..', '..', '..', '..', 'vbdlis-dien-nhanh', 'panel.js')));
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'bo-may-bl.js')));
const PHAN = path.join(__dirname, 'phan');
const SRC = fs.readFileSync(PANEL, 'utf8');
const L = SRC.split('\n');
const ver = (/const PANEL_VERSION = '([^']+)'/.exec(SRC) || [])[1];
const nDong = (SRC.match(/\n/g) || []).length;
if ((ver !== '1.22.8' || nDong !== 18629) && !process.argv.includes('--force')) {
  console.error(`panel.js là bản ${ver} (${nDong} dòng), không phải 1.22.8 (18629 dòng) – số dòng //@chep / KEM_DONG có thể lệch. Sửa rồi chạy --force.`);
  process.exit(1);
}

// ---------- phân tích panel.js ----------
const ast = acorn.parse(SRC, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
const iife = ast.body[0].expression.callee;
const body = iife.body.body;
const declNames = (st) => {
  const out = [];
  const pat = (p) => {
    if (!p) return;
    if (p.type === 'Identifier') out.push(p.name);
    else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.type === 'RestElement' ? q.argument : q.value));
    else if (p.type === 'ArrayPattern') p.elements.forEach(pat);
    else if (p.type === 'AssignmentPattern') pat(p.left);
    else if (p.type === 'RestElement') pat(p.argument);
  };
  if (st.type === 'VariableDeclaration') st.declarations.forEach((d) => pat(d.id));
  else if ((st.type === 'FunctionDeclaration' || st.type === 'ClassDeclaration') && st.id) out.push(st.id.name);
  return out;
};
const refsOfNode = (node) => {
  const ids = new Set();
  walk.fullAncestor(node, (n, s, anc) => {
    if (n.type !== 'Identifier') return;
    const p = anc[anc.length - 2];
    if (p) {
      if (p.type === 'MemberExpression' && p.property === n && !p.computed) return;
      if (p.type === 'Property' && p.key === n && !p.computed && !p.shorthand) return;
      if (p.type === 'MethodDefinition' && p.key === n && !p.computed) return;
      if ((p.type === 'LabeledStatement' || p.type === 'BreakStatement' || p.type === 'ContinueStatement') && p.label === n) return;
    }
    ids.add(n.name);
  });
  return [...ids];
};
const decls = body.map((st, i) => ({
  i,
  names: declNames(st),
  start: st.loc.start.line,
  cstart: (i ? body[i - 1].loc.end.line : iife.body.loc.start.line) + 1,
  end: st.loc.end.line,
  refs: refsOfNode(st),
}));
const top = {};
decls.forEach((d) => d.names.forEach((n) => (top[n] = d.i)));

// ---------- phần viết tay ----------
const chep = (txt) =>
  txt.replace(/^[ \t]*\/\/@chep (\d+)-(\d+)[^\n]*$/gm, (m, a, b) => `  // ---- chép nguyên văn panel.js ${a}–${b} ----\n` + L.slice(+a - 1, +b).join('\n'));
const doc = (f) => chep(fs.readFileSync(path.join(PHAN, f), 'utf8').replace(/\r\n/g, '\n'));
const THAY = {};
for (const f of fs.readdirSync(path.join(PHAN, 'thay'))) if (f.endsWith('.js')) THAY[f.slice(0, -3)] = doc(path.join('thay', f)).replace(/\n+$/, '');
const THAY_TEN = {}; // dòng đầu “// @thay a,b,c” = một tệp thay nhiều khai báo (đặt ở chỗ khai báo đứng trước nhất)
for (const [k, v] of Object.entries(THAY)) {
  const m = /^\/\/ @thay ([\w$,]+)/.exec(v);
  for (const n of m ? m[1].split(',') : [k]) THAY_TEN[n] = k;
}
const BO = require('./bo.js');
const KEM_DONG = [14171]; // câu lệnh không tên chép nguyên văn (dòng bắt đầu): msgObserver.observe(...)
const dau = doc('00-dau.js');
const chay = doc('90-chay.js');
const api = doc('99-api.js');
const tay = [dau, chay, api, ...Object.values(THAY)].join('\n');
const DEF = new Set(); // tên phần viết tay tự khai báo ở cấp trên cùng (2 dấu cách) – không chép bản panel.js cùng tên
for (const m of [dau, chay, api].join('\n').matchAll(/^  (?:async\s+)?(?:function\s+|const\s+|let\s+)([A-Za-z_$][\w$]*)/gm)) DEF.add(m[1]);
const refsOfText = (text) => {
  let t = text.replace(/\/\/[^\n]*/g, ' ');
  t = t.replace(/'(?:\\.|[^'\\\n])*'/g, "''").replace(/"(?:\\.|[^"\\\n])*"/g, '""');
  t = t.replace(/`(?:\\.|[^`\\])*`/g, (m) => (m.match(/\$\{[^}]*\}/g) || []).join(' '));
  const ids = new Set();
  for (const m of t.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)/g)) ids.add(m[2]);
  return [...ids];
};

// ---------- bao đóng ----------
const need = new Set();
const miss = new Map();
const q = [];
const push = (n, from) => {
  const i = top[n];
  if (i == null || THAY_TEN[n] || DEF.has(n)) return;
  if (BO.includes(n)) {
    if (!miss.has(n)) miss.set(n, from);
    return;
  }
  if (need.has(i)) return;
  need.add(i);
  q.push(i);
};
refsOfText(tay).forEach((r) => push(r, 'phần viết tay'));
KEM_DONG.forEach((s) => decls.find((d) => d.start === s).refs.forEach((r) => push(r, 'dòng ' + s)));
while (q.length) {
  const d = decls[q.shift()];
  d.refs.forEach((r) => d.names.includes(r) || push(r, d.names.join(',')));
}

// ---------- ghép ----------
const parts = [dau];
const done = new Set();
let nChep = 0;
for (const d of decls) {
  if (d.names.length && d.names.every((n) => DEF.has(n))) continue;
  const tn = d.names.map((n) => THAY_TEN[n]).find(Boolean);
  if (tn) {
    if (!done.has(tn)) {
      done.add(tn);
      parts.push(THAY[tn]);
    }
    continue;
  }
  if (need.has(d.i) || KEM_DONG.includes(d.start)) {
    parts.push(L.slice(d.cstart - 1, d.end).join('\n'));
    nChep += d.end - d.cstart + 1;
  }
}
Object.keys(THAY).forEach((k) => done.has(k) || parts.push(THAY[k]));
parts.push(chay, api);
fs.writeFileSync(OUT, parts.join('\n') + '\n');
console.log(`chép ${need.size} khai báo (${nChep} dòng) của panel.js ${ver}, thay ${Object.keys(THAY).length}; ghi ${OUT}`);
if (miss.size) {
  console.error('THIẾU (bị gọi mà nằm trong bo.js, chưa có bản thay):\n  ' + [...miss].map(([n, f]) => `${n} <- ${f}`).join('\n  '));
  process.exitCode = 2;
}
