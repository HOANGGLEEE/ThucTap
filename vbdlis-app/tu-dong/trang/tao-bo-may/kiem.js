// kiểm tra tệp tạo ra: trùng khai báo cấp IIFE, tên dùng mà không khai báo (so với danh sách toàn cục của trình duyệt)
const fs = require('fs');
const acorn = require('acorn');
const walk = require('acorn-walk');
const f = process.argv[2];
const src = fs.readFileSync(f, 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 'latest', locations: true });
const body = ast.body.find((s) => s.type === 'ExpressionStatement').expression.callee.body.body;
const names = new Map();
for (const st of body) {
  const ns = [];
  if (st.type === 'VariableDeclaration') for (const d of st.declarations) if (d.id.type === 'Identifier') ns.push(d.id.name);
  if (st.type === 'FunctionDeclaration') ns.push(st.id.name);
  for (const n of ns) names.set(n, (names.get(n) || 0) + 1);
}
const dup = [...names].filter(([, c]) => c > 1);
console.log('top-level names', names.size, 'duplicates', dup);
// free identifiers (rough scope analysis via acorn-walk + manual scopes)
const declared = new Set(names.keys());
const free = new Map();
const GLOBALS = new Set(['window','document','console','setTimeout','clearTimeout','setInterval','clearInterval','Promise','JSON','Object','Array','String','Number','Boolean','Date','Math','RegExp','Error','Set','Map','WeakMap','parseInt','parseFloat','isNaN','location','sessionStorage','localStorage','navigator','getComputedStyle','HTMLAnchorElement','HTMLInputElement','HTMLTextAreaElement','HTMLSelectElement','Event','MouseEvent','KeyboardEvent','PointerEvent','InputEvent','FocusEvent','CustomEvent','MutationObserver','NodeFilter','Node','File','Blob','DataTransfer','chrome','undefined','NaN','Infinity','encodeURIComponent','decodeURIComponent','atob','btoa','Uint8Array','URL','Symbol','TextDecoder','TextEncoder','requestAnimationFrame','alert','confirm','performance','HTMLElement','Element','CSS','escape','unescape','arguments','globalThis','Intl','Reflect','Proxy','queueMicrotask','structuredClone','AbortController','fetch','Response','Notification','AudioContext','webkitAudioContext','HTMLButtonElement','HTMLFormElement','HTMLIFrameElement','NodeList','DOMParser','XMLSerializer','Range','Selection','getSelection','innerWidth','innerHeight','scrollX','scrollY','devicePixelRatio','addEventListener','removeEventListener','FileReader','Image','HTMLImageElement','HTMLCanvasElement','history','screen','open','close','print','top','self','parent','frames','name','status','isFinite','Function','BigInt','WeakSet','ResizeObserver','IntersectionObserver']);
walk.fullAncestor(ast, (n, st, anc) => {
  if (n.type !== 'Identifier') return;
  const p = anc[anc.length - 2];
  if (p) {
    if (p.type === 'MemberExpression' && p.property === n && !p.computed) return;
    if (p.type === 'Property' && p.key === n && !p.computed && !p.shorthand) return;
    if ((p.type === 'LabeledStatement' || p.type === 'BreakStatement' || p.type === 'ContinueStatement') && p.label === n) return;
    if (p.type === 'MethodDefinition' && p.key === n) return;
  }
  if (declared.has(n.name) || GLOBALS.has(n.name)) return;
  // local declarations: check if any ancestor function/block declares it (rough: search params & var decls in ancestors)
  for (let i = anc.length - 2; i >= 0; i--) {
    const a = anc[i];
    const has = (pat) => {
      if (!pat) return false;
      if (pat.type === 'Identifier') return pat.name === n.name;
      if (pat.type === 'ObjectPattern') return pat.properties.some((q) => has(q.type === 'RestElement' ? q.argument : q.value));
      if (pat.type === 'ArrayPattern') return pat.elements.some(has);
      if (pat.type === 'AssignmentPattern') return has(pat.left);
      if (pat.type === 'RestElement') return has(pat.argument);
      return false;
    };
    if ((a.type === 'FunctionDeclaration' || a.type === 'FunctionExpression' || a.type === 'ArrowFunctionExpression') && (a.params.some(has) || (a.id && a.id.name === n.name))) return;
    if (a.type === 'CatchClause' && has(a.param)) return;
    const blockBody = a.type === 'BlockStatement' || a.type === 'Program' ? a.body : a.type === 'SwitchCase' ? a.consequent : null;
    if (blockBody && blockBody.some((s) => (s.type === 'VariableDeclaration' && s.declarations.some((d) => has(d.id))) || ((s.type === 'FunctionDeclaration' || s.type === 'ClassDeclaration') && s.id && s.id.name === n.name))) return;
    if ((a.type === 'ForStatement' || a.type === 'ForOfStatement' || a.type === 'ForInStatement') && a.init !== undefined && a.init && a.init.type === 'VariableDeclaration' && a.init.declarations.some((d) => has(d.id))) return;
    if ((a.type === 'ForOfStatement' || a.type === 'ForInStatement') && a.left && a.left.type === 'VariableDeclaration' && a.left.declarations.some((d) => has(d.id))) return;
    // var hoisting inside functions
    if ((a.type === 'FunctionDeclaration' || a.type === 'FunctionExpression' || a.type === 'ArrowFunctionExpression') && a.body && a.body.type === 'BlockStatement') {
      let found = false;
      walk.simple(a.body, { VariableDeclaration(v) { if (v.kind === 'var' && v.declarations.some((d) => has(d.id))) found = true; } });
      if (found) return;
    }
  }
  if (!free.has(n.name)) free.set(n.name, n.loc.start.line);
});
console.log('free identifiers (possible ReferenceError):', [...free].map(([k, l]) => `${k}@${l}`).join(', ') || 'none');
