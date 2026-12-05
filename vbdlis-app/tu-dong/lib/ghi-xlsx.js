'use strict';
// Ghi file Excel (.xlsx) không cần gói ngoài: XLSX là tệp ZIP chứa XML → tự ghi ZIP (nén bằng zlib của Node).
// taoXlsx([{ ten, cot: [{ ten, rong, xuongDong }], hang: [[ô, …]], tieuDe, dauTrang: [[ô, …]], khongLoc }]) → Buffer
// [app] 04.12-42 – trang “theo mẫu” (mẫu “Danh sách không có GCN.xlsx” của bạn): { ten, mau: true, rong: [độ rộng | null], dong: [{ cao, o: [ô | null] }],
//   gop: ['A1:J1', …], dongBang: số dòng đứng yên, loc: 'A2:K9', inLap: '$2:$2', ngang } – ô dùng các kiểu …Mau / …Hd của KIEU
// ô: chữ / số / { v, k } với k là một kiểu trong KIEU. Ô chữ giữ nguyên (không thành công thức, không mất số 0 đầu).
const zlib = require('node:zlib');

const bang = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = bang[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function zip(tep) {
  const d = new Date();
  const gio = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const ngay = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const ra = [];
  const muc = [];
  let vt = 0;
  for (const [ten, chu] of tep) {
    const t = Buffer.from(ten, 'utf8');
    const goc = Buffer.from(chu, 'utf8');
    const nen = zlib.deflateRawSync(goc);
    const chung = Buffer.alloc(26);
    chung.writeUInt16LE(20, 0); // phiên bản cần để giải nén
    chung.writeUInt16LE(0x0800, 2); // tên tệp là UTF-8
    chung.writeUInt16LE(8, 4); // deflate
    chung.writeUInt16LE(gio, 6);
    chung.writeUInt16LE(ngay, 8);
    chung.writeUInt32LE(crc32(goc), 10);
    chung.writeUInt32LE(nen.length, 14);
    chung.writeUInt32LE(goc.length, 18);
    chung.writeUInt16LE(t.length, 22);
    const dau = Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), chung, t, nen]);
    const cuoi = Buffer.alloc(14);
    cuoi.writeUInt32LE(vt, 10);
    muc.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), chung, cuoi, t]));
    ra.push(dau);
    vt += dau.length;
  }
  const ml = Buffer.concat(muc);
  const het = Buffer.alloc(22);
  het.writeUInt32LE(0x06054b50, 0);
  het.writeUInt16LE(tep.length, 8);
  het.writeUInt16LE(tep.length, 10);
  het.writeUInt32LE(ml.length, 12);
  het.writeUInt32LE(vt, 16);
  return Buffer.concat([...ra, ml, het]);
}

// eslint-disable-next-line no-control-regex
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const chuCot = (i) => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

// kiểu ô (thứ tự = cellXfs bên dưới)
const KIEU = { thuong: 0, dau: 1, o: 2, oXuong: 3, xanh: 4, vang: 5, do: 6, tim: 7, lam: 8, to: 9, dam: 10, mo: 11, so: 12,
  // 04.12-42 theo mẫu: Times New Roman 12, viền mảnh đen, giữa ô (…Mau); trang Hướng dẫn: Aptos Narrow (…Hd); chuMau = ô định dạng Text (@)
  tdMau: 13, dauMau: 14, dauVang: 15, soMau: 16, chuMau: 17, vangMau: 18, tongMau: 19, tdHd: 20, chuHd: 21, dauHd: 22, oHd: 23,
  chuMauXd: 24 }; // 04.12-46: như chuMau, xuống dòng (số biên nhận dài) – 04.12-47: kiểu bg… (BG bên dưới) nối tiếp từ 25
const vien = '<border><left style="thin"><color rgb="FFD5DBE1"/></left><right style="thin"><color rgb="FFD5DBE1"/></right><top style="thin"><color rgb="FFD5DBE1"/></top><bottom style="thin"><color rgb="FFD5DBE1"/></bottom><diagonal/></border>';
const nen = (c) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`;
const phong = (c, o = '') => `<font>${o}<sz val="11"/><color rgb="${c}"/><name val="Calibri"/><family val="2"/></font>`;
const vienDen = '<border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border>';
const phongTen = (ten, co, mau, o = '') => `<font>${o}<sz val="${co}"/><color rgb="${mau}"/><name val="${ten}"/><family val="${/Times/.test(ten) ? 1 : 2}"/></font>`;
const xf2 = (f, n, b, can, dd) => `<xf numFmtId="${dd || 0}" fontId="${f}" fillId="${n}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1"${dd ? ' applyNumberFormat="1"' : ''}${can ? ` applyAlignment="1"><alignment${can}/></xf>` : '/>'}`;
const GIUA = ' horizontal="center" vertical="center"';
// [app] 04.12-47 (05/12 – bạn gửi file mẫu “… 5-12 (trình bày lại).xlsx”: “làm theo mẫu này”): kiểu ô bg… của trang BanGiaoKeKhai – Times New
// Roman 11, viền xám mảnh; dòng tên cột nền xanh nhạt, kẻ đậm trên dưới; TB xen kẽ nền xám / trắng, dòng đầu mỗi TB kẻ trên màu đen; Số biên nhận, Họ
// tên căn trái; Diện tích căn phải “#,##0.0”; dòng TỔNG CỘNG (Times New Roman 12 đậm, nền xanh nhạt); ô ký tên trống.
const vienXam = (tren) => `<border><left style="thin"><color rgb="FF808080"/></left><right style="thin"><color rgb="FF808080"/></right><top style="thin"><color rgb="${tren}"/></top><bottom style="thin"><color rgb="FF808080"/></bottom><diagonal/></border>`;
const vienDam = '<border><left style="thin"><color rgb="FF808080"/></left><right style="thin"><color rgb="FF808080"/></right><top style="medium"><color rgb="FF000000"/></top><bottom style="medium"><color rgb="FF000000"/></bottom><diagonal/></border>';
const TRAI = ' horizontal="left" vertical="center"';
const PHAI = ' horizontal="right" vertical="center"';
// [tên, phông, nền, viền, căn, định dạng số] – phông 14–17, nền 10–11, viền 3–5, định dạng 164 = “#,##0.0” (thêm ở STYLES)
const BG = [
  ['bgTd', 14, 0, 0, GIUA + ' wrapText="1"', 0], ['bgDau', 15, 11, 3, GIUA + ' wrapText="1"', 0], ['bgTong', 10, 11, 3, GIUA, 0], ['bgTongDt', 10, 11, 3, PHAI, 164],
  ['bgKy', 10, 0, 0, ' horizontal="center"', 0], ['bgKy2', 17, 0, 0, ' horizontal="center"', 0],
];
for (const [al, can, dd] of [['So', GIUA, 0], ['Chu', GIUA, 49], ['Trai', TRAI, 49], ['Dt', PHAI, 164]])
  for (const x of ['', 'X']) for (const dn of ['', 'D']) BG.push([`bg${al}${x}${dn}`, 16, x ? 10 : 0, dn ? 5 : 4, can, dd]);
BG.forEach(([ten], i) => { KIEU[ten] = 25 + i; });
const xf = (f, n, b, can) => `<xf numFmtId="0" fontId="${f}" fillId="${n}" borderId="${b}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"${can || ''}/></xf>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts><fonts count="18">${phong('FF1F2933')}${phong('FFFFFFFF', '<b/>')}${phong('FF1B5E20', '<b/>')}${phong('FF7A4B00', '<b/>')}${phong('FFA61B1B', '<b/>')}${phong('FF4A2A82', '<b/>')}${phong('FF12467F', '<b/>')}<font><b/><sz val="16"/><color rgb="FF1F2933"/><name val="Calibri"/><family val="2"/></font>${phong('FF1F2933', '<b/>')}${phongTen('Times New Roman', 12, 'FF000000')}${phongTen('Times New Roman', 12, 'FF000000', '<b/>')}${phongTen('Aptos Narrow', 14, 'FF000000', '<b/>')}${phongTen('Aptos Narrow', 11, 'FFFFFFFF', '<b/>')}${phongTen('Aptos Narrow', 11, 'FF000000')}${phongTen('Times New Roman', 14, 'FF000000', '<b/>')}${phongTen('Times New Roman', 11, 'FF000000', '<b/>')}${phongTen('Times New Roman', 11, 'FF000000')}${phongTen('Times New Roman', 11, 'FF000000', '<i/>')}</fonts><fills count="12"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${nen('FF1F5E4B')}${nen('FFE3F4E6')}${nen('FFFFF1D0')}${nen('FFFCE3E1')}${nen('FFEDE6F8')}${nen('FFE2EEFB')}${nen('FFFFFF00')}${nen('FF1F497D')}${nen('FFF2F2F2')}${nen('FFDDEBF7')}</fills><borders count="6"><border><left/><right/><top/><bottom/><diagonal/></border>${vien}${vienDen}${vienDam}${vienXam('FF808080')}${vienXam('FF000000')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${25 + BG.length}">${[
  xf(0, 0, 0), xf(1, 2, 1, ' horizontal="center" wrapText="1"').replace('vertical="top"', 'vertical="center"'), xf(0, 0, 1), xf(0, 0, 1, ' wrapText="1"'),
  xf(2, 3, 1, ' wrapText="1"'), xf(3, 4, 1, ' wrapText="1"'), xf(4, 5, 1, ' wrapText="1"'), xf(5, 6, 1, ' wrapText="1"'), xf(6, 7, 1, ' wrapText="1"'),
  xf(7, 0, 0), xf(8, 0, 1), xf(0, 0, 0, ' wrapText="1"'), xf(0, 0, 1, ' horizontal="right"'),
  // 13 tdMau … 19 tongMau (trang theo mẫu), 20 tdHd … 23 oHd (trang Hướng dẫn)
  xf2(10, 0, 0, GIUA + ' wrapText="1"'), xf2(10, 0, 2, GIUA + ' wrapText="1"'), xf2(9, 8, 0, GIUA), xf2(9, 0, 2, GIUA), xf2(9, 0, 2, GIUA, 49), xf2(9, 8, 2, GIUA), xf2(10, 0, 2, GIUA),
  xf2(11, 0, 0), xf2(13, 0, 0, ' wrapText="1"'), xf2(12, 9, 0, ' horizontal="center"'), xf2(13, 0, 0, ' vertical="top" wrapText="1"'),
  xf2(9, 0, 2, GIUA + ' wrapText="1"', 49),
  ...BG.map(([, f, n, b, can, dd]) => xf2(f, n, b, can, dd)),
].join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

const oXml = (v, ref, k0) => {
  const c = v && typeof v === 'object' ? v : { v };
  const k = KIEU[c.k] != null ? KIEU[c.k] : k0;
  if (c.f) return `<c r="${ref}" s="${k}"><f>${esc(c.f)}</f>${typeof c.v === 'number' && Number.isFinite(c.v) ? `<v>${c.v}</v>` : ''}</c>`; // 04.12-47: công thức (SUM)
  if (c.v == null || c.v === '') return `<c r="${ref}" s="${k}"/>`;
  if (typeof c.v === 'number' && Number.isFinite(c.v)) return `<c r="${ref}" s="${k}"><v>${c.v}</v></c>`;
  return `<c r="${ref}" s="${k}" t="inlineStr"><is><t xml:space="preserve">${esc(String(c.v).slice(0, 32000))}</t></is></c>`;
};

// [app] 04.12-42: trang theo mẫu – ô, độ rộng, độ cao, gộp ô, dòng đứng yên, lọc đều do bên gọi đặt
function trangMau(t) {
  const ra = t.dong.map((d, i) => `<row r="${i + 1}"${d && d.cao ? ` ht="${d.cao}" customHeight="1"` : ''}>${((d && d.o) || []).map((v, j) => (v == null ? '' : oXml(v, chuCot(j) + (i + 1), 0))).join('')}</row>`);
  const n = t.dongBang || 0;
  const cot = (t.rong || []).map((w, i) => (w ? `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>` : '')).join('');
  const gop = t.gop || [];
  return {
    loc: t.loc || '',
    inLap: t.inLap || '',
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${t.dauTien ? ' tabSelected="1"' : ''}>${n ? `<pane ySplit="${n}" topLeftCell="A${n + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${n + 1}" sqref="A${n + 1}"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultColWidth="9" defaultRowHeight="${t.caoMacDinh || 15.75}"/>${cot ? `<cols>${cot}</cols>` : ''}<sheetData>${ra.join('')}</sheetData>${t.loc ? `<autoFilter ref="${t.loc}"/>` : ''}${gop.length ? `<mergeCells count="${gop.length}">${gop.map((g) => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : ''}${t.giuaTrang ? '<printOptions horizontalCentered="1"/>' : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${t.ngang ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>${t.chanTrang ? `<headerFooter><oddFooter>${esc(t.chanTrang)}</oddFooter></headerFooter>` : ''}${t.boQuaSoChu ? `<ignoredErrors><ignoredError sqref="${t.boQuaSoChu}" numberStoredAsText="1"/></ignoredErrors>` : ''}</worksheet>`,
  };
}

function trangXml(t) {
  if (t.mau) return trangMau(t);
  const ra = [];
  let r = 0;
  const o = (v, i, k0) => oXml(v, chuCot(i) + r, k0);
  const hang = (l, k, cao) => { r++; ra.push(`<row r="${r}"${cao ? ` ht="${cao}" customHeight="1"` : ''}>${l.map((v, i) => o(v, i, typeof k === 'function' ? k(i) : k)).join('')}</row>`); };
  if (t.tieuDe) hang([{ v: t.tieuDe, k: 'to' }], 0, 24);
  for (const l of t.dauTrang || []) hang(l, 0);
  if (t.tieuDe || (t.dauTrang || []).length) r++;
  const n = t.cot.length;
  hang(t.cot.map((c) => c.ten), KIEU.dau, 32);
  const dau = r;
  for (const l of t.hang) hang(l, (i) => (t.cot[i] && t.cot[i].xuongDong ? KIEU.oXuong : KIEU.o));
  const vung = `A${dau}:${chuCot(n - 1)}${Math.max(dau, r)}`;
  return {
    loc: t.khongLoc || !t.hang.length ? '' : vung,
    inLap: t.khongLoc ? '' : `$${dau}:$${dau}`,
    xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"${t.dauTien ? ' tabSelected="1"' : ''}>${t.khongLoc ? '' : `<pane ySplit="${dau}" topLeftCell="A${dau + 1}" activePane="bottomLeft" state="frozen"/>`}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${t.cot.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.rong || 12}" customWidth="1"/>`).join('')}</cols><sheetData>${ra.join('')}</sheetData>${t.khongLoc || !t.hang.length ? '' : `<autoFilter ref="${vung}"/>`}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`,
  };
}

function taoXlsx(cac) {
  const ten = cac.map((t) => String(t.ten).replace(/[[\]:*?/\\]/g, ' ').slice(0, 31));
  const x = cac.map((t, i) => trangXml({ ...t, dauTien: i === 0 }));
  const trich = (s) => `'${esc(s).replace(/'/g, "''")}'`;
  const dn = x.map((p, i) => [
    p.loc ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${trich(ten[i])}!${p.loc.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>` : '',
    p.inLap ? `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${trich(ten[i])}!${p.inLap}</definedName>` : '',
  ].join('')).join('');
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${x.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${ten.map((s, i) => `<sheet name="${esc(s)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${dn ? `<definedNames>${dn}</definedNames>` : ''}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${x.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...x.map((p, i) => [`xl/worksheets/sheet${i + 1}.xml`, p.xml]),
  ]);
}

module.exports = { taoXlsx };
