'use strict';
// Báo cáo Excel của nút “Xuất Excel”. Tính từ dữ liệu đang nạp + dấu tiến độ, không hỏi VBDLIS.
// [app] 04.12-42 (05/12 – bạn gửi mẫu “Danh sách không có GCN.xlsx”: “xuất báo cáo exel nó phải giống mẫu này”, “ở cuối cùng thì có tổng số thửa nữa”):
// trang BanGiaoKeKhai theo đúng mẫu (một dòng một thửa, có họ tên chủ như mẫu, không số giấy tờ; dòng cuối “Tổng số thửa”).
// [app] 04.12-46 (05/12 – bạn chụp các trang Hướng dẫn, Tổng hợp, Theo thôn, Danh sách TB, Thửa đã tồn tại, Không giải quyết: “bỏ các sheet này đi”):
// file chỉ còn trang BanGiaoKeKhai (bỏ cả Cần xem).
// [app] 04.12-46 (05/12 – bạn: “xuất ra lại không có” Số biên nhận, Ngày tiếp nhận, Ngày thông báo): điền ba cột này – số biên nhận của hồ sơ (dấu
// sbn / dữ liệu TB), ngày app Lưu hồ sơ tiếp nhận (dấu tn), ngày ghi trên file thông báo TBXN của thửa (“Bắc Lũng, ngày … tháng … năm …”, lib/doc-pdf.js).

const { ngayThongBao } = require('./doc-pdf');

const p2 = (n) => String(n).padStart(2, '0');
const khoaThua = (x) => `${String(x.soTo).trim()}_${String(x.soThua).trim()}`;

// tên cột chép nguyên văn mẫu (hệ thống nhận file tìm sheet theo đúng tên cột)
const COT_MAU = ['STT', 'Mã xã 2 cấp', 'Số biên \nnhận', 'Ngày tiếp \nnhận', 'Ngày thông\n báo', 'Họ và tên \nchủ sử dụng', 'Số hiệu tờ\n trên bản đồ địa chính (2 cấp)',
  'Số thứ tự\n thửa trên bản đồ địa chính (2 cấp)', 'Diện tích\n thửa đất', 'Loại đất', 'Người thực hiện'];
const soMau = (v) => { const s = String(v ?? '').replace(/\s+/g, ''); return /^\d+$/.test(s) ? String(parseInt(s, 10)) : s; };
const dtMau = (v) => { const s = String(v ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : s; };
const ngayVn = (ms) => { const n = new Date(ms); return `${p2(n.getDate())}/${p2(n.getMonth() + 1)}/${n.getFullYear()}`; };
// 04.12-47: ô Ngày thông báo của file dữ liệu (“14/11/2026”, “14-11-2026”, “14.11.2026”, số ngày của Excel) → 'dd/mm/yyyy' | ''
function ngayDuLieu(v) {
  const s = String(v ?? '').trim();
  if (/^\d{5}(\.0+)?$/.test(s)) return ngayVn(Date.UTC(1899, 11, 30) + parseInt(s, 10) * 86400000 + new Date().getTimezoneOffset() * 60000);
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  return m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12 ? `${p2(+m[1])}/${p2(+m[2])}/${m[3]}` : '';
}
// file thông báo của TB (Việt Yên / KH: kind “tbxn”; Bắc Lũng cách cũ: loai “tb”) – file có thửa này đứng trước
function ngayTbCua(t, q) {
  const ds = (t.file || []).filter((f) => f && f.path && (f.kind === 'tbxn' || f.loai === 'tbxn' || f.loai === 'tb'));
  const k = `${soMau(q.soTo)}|${soMau(q.soThua)}`;
  const cua = (f) => (f.pairs || []).some((p) => String(p).split('|').map(soMau).join('|') === k) || (f.to !== undefined && f.to !== '' && `${soMau(f.to)}|${soMau(f.thua)}` === k);
  for (const f of [...ds.filter(cua), ...ds.filter((f) => !cua(f))]) {
    const n = ngayThongBao(f.path);
    if (n) return n;
  }
  return '';
}
// 04.12-43 (bạn chọn “TB đã nhập lên”): thửa của mọi TB đã có hồ sơ trên VBDLIS (đã Lưu hồ sơ tiếp nhận – từ bước 2 trở đi, cả TB đã Xong / đang ⏸ sau
// tiếp nhận); bỏ TB Kết ISO “Không giải quyết”, TB thửa trùng hết và thửa đã tồn tại trên VBDLIS (app không nhập). TB chưa tiếp nhận / chỉ “đã bấm Lưu hồ
// sơ mà chưa rõ” không ghi. Người thực hiện để trống (04.12-46: số biên nhận / ngày tiếp nhận / ngày thông báo có điền).
// tb: duLieu.tb · hien: anh().tb · dauCua(so) → dấu tiến độ · → [trang BanGiaoKeKhai] (cho lib/ghi-xlsx.js)
function taoBaoCao({ tenDonVi, maXa, tb, hien, dauCua }) {
  const H = new Map(hien.map((h) => [String(h.so), h]));
  const thuaGhi = [];
  let soTbGhi = 0; // số TB đã có thửa ghi (đổi màu nền theo TB)
  for (const t of tb) {
    const h = H.get(String(t.so)) || { trangThai: 'chua', buocSo: 1 };
    const d = dauCua(t.so) || {};
    const thua = (t.thua || []).filter((x) => x && (x.soThua || x.soTo));
    const xong = h.trangThai === 'xong';
    const coHoSo = !!(d.sbn || d.tn || d.cv || h.buocSo > 1 || xong);
    const kg = d.bl4KG && (d.bl4iso || d.trk || d.xong);
    const trung = !!d.bl2tr && !kg && !d.bl4iso && !d.xong;
    if (!coHoSo || kg || trung) continue;
    const bo = d.bl2bo || {};
    const ten = (t.chu || []).map((c) => String(c.hoTen || '').trim()).filter(Boolean).join(', ') || String((t.nguoiNop && t.nguoiNop.hoTen) || '').trim();
    const sbn = String(d.sbn || t.soBienNhan || '').replace(/\s+/g, ' ').trim();
    const tn = typeof d.tn === 'number' && d.tn > 1e12 ? ngayVn(d.tn) : '';
    // 04.12-47: thửa VBDLIS báo “Thửa đất đã tồn tại” khi bảng điền thêm vào đơn (dấu tonTai “tờ|thửa” – TB làm kiểu Việt Yên, ở cả Việt Yên lẫn Bắc
    // Lũng) không được nhập → không ghi, như thửa trong bl2bo của cách cũ
    const ton = new Set((d.tonTai || []).map((k) => String(k).split('|').map(soMau).join('|')));
    const nhom = soTbGhi;
    for (const q of thua) if (!bo[khoaThua(q)] && !ton.has(`${soMau(q.soTo)}|${soMau(q.soThua)}`)) thuaGhi.push({ ten, q, sbn, tn, ntb: ngayDuLieu(t.ngayThongBao) || ngayTbCua(t, q), nhom });
    if (thuaGhi.length && thuaGhi[thuaGhi.length - 1].nhom === nhom) soTbGhi++;
  }
  const ngay = new Date();
  const noi = String(tenDonVi || '').replace(/^(Xã|Phường|Thị trấn)(?=\s)/u, (m) => m.toLowerCase());
  const o = (v, k) => ({ v, k });
  const lap = (n, k) => Array.from({ length: n }, () => o('', k));
  // 04.12-47 (bạn gửi “… 5-12 (trình bày lại).xlsx”: “làm theo mẫu này”): bố cục theo file đó – TB xen kẽ nền xám (TB đầu xám) / trắng, dòng đầu mỗi
  // TB kẻ trên màu đen, một dòng một thửa (không xuống dòng), dòng TỔNG CỘNG: số hồ sơ – số thửa, tổng diện tích (công thức SUM), hai dòng ký tên trống
  const dong = [
    { cao: 48, o: [o(`Danh sách bàn giao Kê khai đăng ký đất đai theo KH 2959\n(Kèm theo biên bản bàn giao ngày ${p2(ngay.getDate())} tháng ${p2(ngay.getMonth() + 1)} năm ${ngay.getFullYear()} của ${noi})`, 'bgTd'), ...lap(10, 'bgTd')] },
    { cao: 66, o: COT_MAU.map((s) => o(s, 'bgDau')) },
    ...thuaGhi.map(({ ten, q, sbn, tn, ntb, nhom }, i) => {
      const x = (nhom % 2 ? '' : 'X') + (i === 0 || thuaGhi[i - 1].nhom !== nhom ? 'D' : '');
      return { cao: 16.95, o: [o(i + 1, `bgSo${x}`), o(maXa || '', `bgChu${x}`), o(sbn, `bgTrai${x}`), o(tn, `bgChu${x}`), o(ntb, `bgChu${x}`), o(ten, `bgTrai${x}`),
        o(soMau(q.soTo), `bgChu${x}`), o(soMau(q.soThua), `bgChu${x}`), o(dtMau(q.dienTich), `bgDt${x}`), o(String(q.mdsd || '').trim(), `bgChu${x}`), o('', `bgSo${x}`)] };
    }),
  ];
  const cuoi = dong.length; // dòng thửa cuối (chưa có thửa nào: dòng tên cột)
  const r = cuoi + 1;
  const tongDt = Math.round(thuaGhi.reduce((c, { q }) => { const v = dtMau(q.dienTich); return c + (typeof v === 'number' ? v : 0); }, 0) * 10) / 10;
  dong.push({ cao: 24, o: [o(`TỔNG CỘNG: ${soTbGhi} hồ sơ – ${thuaGhi.length} thửa`, 'bgTong'), ...lap(7, 'bgTong'), { v: tongDt, f: thuaGhi.length ? `SUM(I3:I${cuoi})` : '', k: 'bgTongDt' }, o('m²', 'bgTong'), o('', 'bgTong')] });
  dong.push(null);
  const ky = (k) => [o('', k), null, null, null, o('', k), null, null, null, o('', k), null, null];
  dong.push({ cao: 15.6, o: ky('bgKy') }, { o: ky('bgKy2') });
  return [{
    ten: 'BanGiaoKeKhai', mau: true, rong: [6, 9, 44, 12, 12, 26, 11, 11, 12, 9, 16], caoMacDinh: 14.4,
    dong, gop: ['A1:K1', `A${r}:H${r}`, ...[r + 2, r + 3].flatMap((n) => [`A${n}:D${n}`, `E${n}:H${n}`, `I${n}:K${n}`])], dongBang: 2, loc: `A2:K${cuoi}`, inLap: '$2:$2', ngang: true,
    giuaTrang: true, chanTrang: '&C&"Times New Roman"Trang &P / &N', boQuaSoChu: `A3:K${cuoi}`, // ô chữ số (mã xã, tờ, thửa) – không hiện tam giác xanh
  }];
}

module.exports = { taoBaoCao };
