'use strict';
// Đọc file bảng tính: CSV (UTF-8, có / không BOM; dấu phân cách , ; hoặc Tab) và XLSX (Excel) – không cần gói ngoài:
// XLSX là tệp nén ZIP chứa XML → tự đọc mục lục ZIP + giải nén bằng zlib của Node.
const fs = require('node:fs');
const zlib = require('node:zlib');

// ---------- CSV ----------
// dấu phân cách: theo dòng có chữ đầu tiên (Tab → ; → ,); mỗi hàng trả về mang .hang = số dòng thật trong file
function docCsv(text, sepDat) {
  text = String(text).replace(/^﻿/, '');
  const dong1 = text.split(/\r\n|\n|\r/).find((x) => x.trim() !== '') || '';
  const dem = (ch) => dong1.split(ch).length - 1;
  const sep = sepDat || (dem('\t') ? '\t' : dem(';') > dem(',') ? ';' : ',');
  const rows = [];
  let so = 1; // dòng thật đang đọc
  let dau = 1; // dòng thật lúc bắt đầu hàng
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else {
        if (c === '\n' || (c === '\r' && text[i + 1] !== '\n')) so++;
        cell += c;
      }
    } else if (c === '"' && cell === '') q = true; // chỉ dấu " ở ĐẦU ô mới mở trích dẫn (ô ="001…" giữ nguyên để bỏ vỏ sau)
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); row.hang = dau; rows.push(row); row = []; cell = '';
      dau = ++so;
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); row.hang = dau; rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
}

// ---------- ZIP ----------
function docZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('không phải file Excel (.xlsx) hợp lệ');
  const soMuc = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const muc = new Map();
  for (let n = 0; n < soMuc; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const kieu = buf.readUInt16LE(p + 10);
    const coNen = buf.readUInt32LE(p + 20);
    const dTen = buf.readUInt16LE(p + 28);
    const dExtra = buf.readUInt16LE(p + 30);
    const dGhiChu = buf.readUInt16LE(p + 32);
    const viTri = buf.readUInt32LE(p + 42);
    const ten = buf.toString('utf8', p + 46, p + 46 + dTen);
    muc.set(ten, { kieu, coNen, viTri });
    p += 46 + dTen + dExtra + dGhiChu;
  }
  return {
    ten: [...muc.keys()],
    doc(ten) {
      const m = muc.get(ten);
      if (!m) return null;
      const l = m.viTri;
      const dau = l + 30 + buf.readUInt16LE(l + 26) + buf.readUInt16LE(l + 28);
      const du = buf.subarray(dau, dau + m.coNen);
      if (m.kieu === 0) return du.toString('utf8');
      if (m.kieu === 8) return zlib.inflateRawSync(du).toString('utf8');
      throw new Error('file Excel nén kiểu lạ (' + m.kieu + ')');
    },
  };
}

// ---------- XML tối giản ----------
function giaiMa(s) {
  return String(s)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
const thuocTinh = (tag, ten) => {
  const m = new RegExp('\\b' + ten + '="([^"]*)"').exec(tag);
  return m ? giaiMa(m[1]) : null;
};
const chuTrongT = (xml) => {
  let s = '';
  const re = /<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g;
  let m;
  while ((m = re.exec(xml))) s += m[1] ? giaiMa(m[1]) : '';
  return s;
};
const cotSo = (ref) => {
  const m = /^([A-Z]+)/.exec(ref || '');
  if (!m) return -1;
  let n = 0;
  for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

function ngayExcel(so) {
  const ms = Math.round((Number(so) - 25569) * 86400000);
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

function docXlsx(buf) {
  const z = docZip(buf);
  if (!z.ten.includes('xl/workbook.xml')) throw new Error(z.ten.includes('xl/workbook.bin') ? 'là file Excel nhị phân (.xlsb) – lưu thành .xlsx hoặc CSV UTF-8' : 'không phải file Excel (.xlsx)');
  const chia = z.doc('xl/sharedStrings.xml');
  const chuoi = [];
  if (chia) {
    const re = /<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g;
    let m;
    // <rPh> = chú âm, không phải chữ trong ô
    while ((m = re.exec(chia))) chuoi.push(m[1] ? chuTrongT(m[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')) : '');
  }
  // kiểu ô ngày tháng (styles.xml)
  const laNgay = new Set();
  const st = z.doc('xl/styles.xml');
  if (st) {
    const tuDinh = new Map();
    for (const m of st.matchAll(/<numFmt\b[^>]*\/?>/g)) tuDinh.set(thuocTinh(m[0], 'numFmtId'), thuocTinh(m[0], 'formatCode') || '');
    const xfs = /<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/.exec(st);
    if (xfs) {
      let i = 0;
      for (const m of xfs[1].matchAll(/<xf\b[^>]*\/?>/g)) {
        const id = parseInt(thuocTinh(m[0], 'numFmtId') || '0', 10);
        const ma = tuDinh.get(String(id)) || '';
        if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[dy]/i.test(ma.replace(/\[[^\]]*\]|"[^"]*"/g, ''))) laNgay.add(i);
        i++;
      }
    }
  }
  // danh sách trang tính theo thứ tự trong workbook
  const wb = z.doc('xl/workbook.xml') || '';
  const rels = z.doc('xl/_rels/workbook.xml.rels') || '';
  const dich = new Map();
  for (const m of rels.matchAll(/<Relationship\b[^>]*\/?>/g)) dich.set(thuocTinh(m[0], 'Id'), thuocTinh(m[0], 'Target'));
  const trang = [];
  const lech1904 = /<workbookPr\b[^>]*\bdate1904="(?:1|true)"/.test(wb) ? 1462 : 0;
  for (const m of wb.matchAll(/<sheet\b[^>]*\/?>/g)) {
    const ten = thuocTinh(m[0], 'name');
    let t = dich.get(thuocTinh(m[0], 'r:id')) || '';
    t = t.replace(/^\/?xl\//, '').replace(/^\//, '');
    const xml = z.doc('xl/' + t);
    if (!xml) continue;
    const rows = [];
    for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      if (rm[2] === undefined) { rows.length++; continue; } // hàng trống
      const r = parseInt(thuocTinh('<row' + rm[1] + '>', 'r') || String(rows.length + 1), 10) - 1;
      const dong = [];
      for (const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const tag = '<c' + cm[1] + '>';
        const ref = thuocTinh(tag, 'r');
        const loai = thuocTinh(tag, 't');
        const s = parseInt(thuocTinh(tag, 's') || '-1', 10);
        const noi = cm[2] || '';
        const v = /<v>([\s\S]*?)<\/v>/.exec(noi);
        let gt = '';
        if (loai === 's') gt = v ? chuoi[parseInt(v[1], 10)] || '' : '';
        else if (loai === 'inlineStr') gt = chuTrongT(noi);
        else if (loai === 'b') gt = v && v[1] === '1' ? 'TRUE' : 'FALSE';
        else if (v) gt = giaiMa(v[1]);
        if (gt !== '' && (!loai || loai === 'n')) {
          if (laNgay.has(s) && /^\d+(\.\d+)?$/.test(gt)) gt = ngayExcel(Number(gt) + lech1904);
          else if (/\.\d{10,}|e-/i.test(gt) && Number.isFinite(Number(gt))) gt = String(parseFloat(Number(gt).toPrecision(15))); // 56.500000000000007 → 56.5
        }
        const c = ref ? cotSo(ref) : dong.length;
        dong[c] = gt;
      }
      for (let i = 0; i < dong.length; i++) if (dong[i] === undefined) dong[i] = '';
      dong.hang = r + 1;
      rows[r] = dong;
    }
    trang.push({ ten, an: /hidden/i.test(thuocTinh(m[0], 'state') || ''), dong: Array.from(rows, (x) => x || []).filter((x) => x.some((c) => String(c).trim() !== '')) });
  }
  return trang;
}

// đọc file bất kỳ (theo nội dung, không theo đuôi) → [{ ten, an, dong: [[ô…]…] }]
function docBangTinh(file, buf = fs.readFileSync(file)) {
  if (buf[0] === 0x50 && buf[1] === 0x4b) return docXlsx(buf);
  return [{ ten: 'CSV', dong: docCsv(buf.toString('utf8')) }];
}

module.exports = { docCsv, docXlsx, docBangTinh, docZip };
