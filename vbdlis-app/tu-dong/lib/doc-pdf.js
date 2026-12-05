'use strict';
// [app] 04.12-46 (05/12 – bạn: file báo cáo “xuất ra lại không có Số biên nhận, Ngày tiếp nhận, Ngày thông báo”): đọc chữ của file PDF thông báo (TBXN)
// để lấy ngày thông báo (“Bắc Lũng, ngày 04 tháng 12 năm 2026”). Không cần gói ngoài: PDF xuất từ Word có lớp chữ – mở nén các stream (zlib), đọc bảng
// ToUnicode của từng phông, giải chữ của các trang. File quét không có lớp chữ / PDF lạ → '' (ô để trống, không đoán).
const fs = require('node:fs');
const zlib = require('node:zlib');

// các đối tượng “N 0 obj … endobj”: { dict (chữ), data (Buffer stream đã mở nén hoặc null) } – bản ghi sau (cập nhật tăng dần, ký số) đè bản trước
function docDoiTuong(buf) {
  const s = buf.toString('latin1');
  const ds = new Map();
  const re = /(\d+)\s+\d+\s+obj\b/g;
  let m;
  while ((m = re.exec(s))) {
    const dau = m.index + m[0].length;
    const het = s.indexOf('endobj', dau);
    if (het < 0) break;
    const than = s.slice(dau, het);
    const st = /\bstream\r?\n/.exec(than);
    let dict = than;
    let data = null;
    if (st) {
      dict = than.slice(0, st.index);
      const a = dau + st.index + st[0].length;
      const lenM = /\/Length\s+(\d+)(?!\s+\d+\s+R)/.exec(dict);
      let b = lenM ? a + +lenM[1] : s.indexOf('endstream', a);
      if (b < a || b > het) b = s.indexOf('endstream', a);
      let raw = buf.subarray(a, b);
      if (/\/FlateDecode/.test(dict)) {
        try {
          raw = zlib.inflateSync(raw);
        } catch {
          try {
            raw = zlib.inflateSync(raw, { finishFlush: zlib.constants.Z_SYNC_FLUSH });
          } catch {
            raw = null;
          }
        }
      } else if (/\/Filter/.test(dict)) raw = null; // bộ lọc khác: bỏ
      data = raw;
    }
    ds.set(+m[1], { dict, data });
    re.lastIndex = het;
  }
  return ds;
}

// << … >> cân ngoặc bắt đầu ở vị trí i (s[i] = '<', s[i+1] = '<')
function longNgoac(s, i) {
  let sau = 0;
  for (let j = i; j < s.length - 1; j++) {
    if (s[j] === '<' && s[j + 1] === '<') { sau++; j++; } else if (s[j] === '>' && s[j + 1] === '>') { sau--; j++; if (!sau) return s.slice(i, j + 1); }
  }
  return '';
}
const giaTri = (dict, khoa) => {
  const i = dict.search(new RegExp(`/${khoa}\\b`));
  if (i < 0) return '';
  const sau = dict.slice(i + khoa.length + 1).trimStart();
  if (sau.startsWith('<<')) return longNgoac(sau, 0);
  const r = /^(\d+)\s+\d+\s+R/.exec(sau);
  if (r) return { ref: +r[1] };
  const a = /^\[([^\]]*)\]/.exec(sau);
  return a ? { mang: [...a[1].matchAll(/(\d+)\s+\d+\s+R/g)].map((x) => +x[1]) } : '';
};
const dictCua = (ds, v) => (typeof v === 'string' ? v : v && v.ref != null && ds.get(v.ref) ? ds.get(v.ref).dict : '');

// bảng ToUnicode: mã (chữ hex) → chữ; nByte theo codespacerange
function docCMap(data) {
  const s = data ? data.toString('latin1') : '';
  const bang = new Map();
  const u = (hex) => { let r = ''; for (let i = 0; i + 4 <= hex.length; i += 4) r += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16)); return r; };
  for (const k of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g))
    for (const x of k[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) bang.set(x[1].toLowerCase(), u(x[2]));
  for (const k of s.matchAll(/beginbfrange([\s\S]*?)endbfrange/g))
    for (const x of k[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<([0-9a-fA-F]*)>|\[([^\]]*)\])/g)) {
      const a = parseInt(x[1], 16);
      const b = parseInt(x[2], 16);
      const w = x[1].length;
      if (b - a > 65535) continue;
      const ds = x[5] ? [...x[5].matchAll(/<([0-9a-fA-F]*)>/g)].map((y) => y[1]) : null;
      for (let c = a; c <= b; c++) {
        const ma = c.toString(16).padStart(w, '0');
        if (ds) bang.set(ma, u(ds[c - a] || ''));
        else {
          const goc = x[4];
          const cuoi = parseInt(goc.slice(-4), 16) + (c - a);
          bang.set(ma, u(goc.slice(0, -4) + cuoi.toString(16).padStart(4, '0')));
        }
      }
    }
  const cs = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(s);
  return { bang, nByte: cs ? cs[1].length / 2 : 2 };
}

// chữ các trang của file PDF ('' khi không đọc được)
function chuPdf(file) {
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch {
    return '';
  }
  const ds = docDoiTuong(buf);
  const cmapCua = new Map(); // số đối tượng phông → cmap
  const phong = (ref) => {
    if (cmapCua.has(ref)) return cmapCua.get(ref);
    const d = (ds.get(ref) || {}).dict || '';
    const tu = giaTri(d, 'ToUnicode');
    // phông đơn (TrueType / Type1 mã WinAnsi, không bảng ToUnicode – file TB cũ “CHUACOGIAY…”): mỗi byte là một chữ Latin
    const c = tu && tu.ref != null && ds.get(tu.ref) ? docCMap(ds.get(tu.ref).data) : d && !/\/Subtype\s*\/Type0/.test(d) ? { don: true } : null;
    cmapCua.set(ref, c);
    return c;
  };
  const ra = [];
  for (const [, o] of ds) {
    if (!/\/Type\s*\/Page\b/.test(o.dict)) continue;
    const res = dictCua(ds, giaTri(o.dict, 'Resources'));
    const fd = dictCua(ds, giaTri(res, 'Font'));
    const tenPhong = new Map([...fd.matchAll(/\/([^\s/<>[\]()]+)\s+(\d+)\s+\d+\s+R/g)].map((x) => [x[1], +x[2]]));
    const ct = giaTri(o.dict, 'Contents');
    const refs = ct && ct.ref != null ? [ct.ref] : (ct && ct.mang) || [];
    const noi = Buffer.concat(refs.map((r) => (ds.get(r) && ds.get(r).data) || Buffer.alloc(0))).toString('latin1');
    let cm = null;
    const giai = (bytesHex) => {
      if (!cm) return '';
      let r = '';
      if (cm.don) {
        for (let i = 0; i + 2 <= bytesHex.length; i += 2) r += String.fromCharCode(parseInt(bytesHex.slice(i, i + 2), 16));
        return r;
      }
      const w = cm.nByte * 2;
      for (let i = 0; i + w <= bytesHex.length; i += w) r += cm.bang.get(bytesHex.slice(i, i + w).toLowerCase()) ?? '';
      return r;
    };
    // quét nội dung: /Tên … Tf đổi phông; chuỗi <hex> / (chữ) → chữ; Td / TD / T* / Tm / ' / " / ET → xuống dòng
    const tok = /\/([^\s/<>[\]()]+)|<([0-9a-fA-F\s]*)>|\(((?:\\.|[^\\)])*)\)|\b(Tf|Td|TD|Tm|ET)\b|(T\*)/g;
    let ten = '';
    let m;
    while ((m = tok.exec(noi))) {
      if (m[1] != null) ten = m[1];
      else if (m[2] != null) ra.push(giai(m[2].replace(/\s+/g, '')));
      else if (m[3] != null) {
        const b = m[3].replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, e) => (/^[0-7]+$/.test(e) ? String.fromCharCode(parseInt(e, 8)) : { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[e] || e));
        ra.push(cm ? giai([...b].map((c) => (c.charCodeAt(0) & 255).toString(16).padStart(2, '0')).join('')) : '');
      } else if (m[4] === 'Tf') cm = tenPhong.has(ten) ? phong(tenPhong.get(ten)) : null;
      else ra.push('\n');
    }
    ra.push('\n');
  }
  return ra.join('').normalize('NFC');
}

const boDau = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const nhoNgay = new Map();
// ngày thông báo của file TBXN → 'dd/mm/yyyy' | '' – ưu tiên “<nơi>, ngày … tháng … năm …” (dòng địa danh, ngày của thông báo)
function ngayThongBao(file) {
  let k = file;
  try {
    const st = fs.statSync(file);
    k = `${file}|${st.size}|${st.mtimeMs}`;
  } catch {
    return '';
  }
  if (nhoNgay.has(k)) return nhoNgay.get(k);
  let kq = '';
  try {
    const t = boDau(chuPdf(file)).replace(/\s+/g, ' ');
    const re = /(,\s*)?ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})\s*nam\s*(\d{4})/g;
    const ds = [...t.matchAll(re)].filter((x) => +x[2] >= 1 && +x[2] <= 31 && +x[3] >= 1 && +x[3] <= 12);
    const m = ds.find((x) => x[1]) || ds[0];
    if (m) kq = `${m[2].padStart(2, '0')}/${m[3].padStart(2, '0')}/${m[4]}`;
  } catch {
    kq = '';
  }
  nhoNgay.set(k, kq);
  return kq;
}

module.exports = { chuPdf, ngayThongBao };
