'use strict';
// Lõi app VBDLIS Tự Động: cài đặt, dữ liệu TB + trạng thái từng TB (lưu lại → mở lại app vẫn chạy tiếp), các luồng Chrome,
// lệnh từ bảng điều khiển, vòng chạy song song: hàng chờ TB dùng chung – luồng nào rảnh thì nhận TB tiếp theo;
// tạm dừng / dừng an toàn (làm xong TB đang dở) / cầu dao (quá N lỗi liên tiếp thì nghỉ ít phút rồi TỰ chạy tiếp); ước tính giờ còn lại.
// CAPTCHA kéo hình: bộ xử lý riêng theo luồng; đăng nhập, mật khẩu và CAPTCHA khác vẫn chờ bạn.
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFile } = require('node:child_process');
const os = require('node:os');
const { P, damBaoThuMuc, docJson, ghiJson } = require('./duong-dan');
const { NhatKy } = require('./nhat-ky');
const { MayChu } = require('./may-chu');
const { Luong, timTrinhDuyet } = require('./trinh-duyet');
const { ngu } = require('./trang');
const hopThoai = require('./hop-thoai');
const duLieuMod = require('./du-lieu');
const { docCsv } = require('./bang-tinh');

const duLieuVy = require('./du-lieu-vy');
const { chayBang, kiemPhienChung, bangChung, coFileMoi, CHUA_KY } = require('./quy-trinh/bang-dien');
const { TI_LE, KET } = require('./quy-trinh/chong-dung');
const { trangGiaLapBl } = require('./quy-trinh/bien-the-bl');
const { giuMayThuc } = require('./giu-may');
const matKhau = require('./mat-khau'); // [app] 06.12-11
const { TienDo, hienLuc } = require('./tien-do');
const baoMay = require('./bao-may');
const capNhat = require('./cap-nhat');
const { CapNhatGithub } = require('./cap-nhat-github'); // [app] 06.12-14 máy khác tự cập nhật qua GitHub
const Buoc = require('./buoc');
const { dauCua, hoanTrung } = require('./quy-trinh/bac-lung');
const { taoXlsx } = require('./ghi-xlsx');
const { taoBaoCao } = require('./bao-cao');
const { QuanLyCaptcha } = require('./captcha');
// [app] 04.12-7: lý do ⏸ mà chỉ bạn sửa được trên VBDLIS – không tự bỏ tạm hoãn / thử lại
const CAN_BAN_SUA = /VBDLIS không cho Kết ISO|Xóa tập tin không thành công|tiện ích không xóa lần nữa/u;

// mỗi đơn vị: quy trình, cách đọc dữ liệu, tệp tiến độ, hồ sơ Chrome riêng (đăng nhập tài khoản riêng, không lẫn nhau)
const DON_VI = {
  vy: { ten: 'Phường Việt Yên', maXa: '07777', quyTrinh: () => require('./quy-trinh/viet-yen'), nap: duLieuVy.nap, trangThai: path.join(P.TU_DONG, 'trang-thai-vy.json'), hoSo: (ten) => 'VY-' + ten, luu: 'luu-vy-' },
  bl: { ten: 'Xã Bắc Lũng', maXa: '07498', quyTrinh: () => require('./quy-trinh/bac-lung'), nap: duLieuMod.nap, trangThai: P.TRANG_THAI, hoSo: (ten) => ten, luu: 'luu-' },
};
const LUONG_TOI_DA = 20;
const NGHI_PHUT = [2, 5, 10]; // nhiều lỗi liền nhau: nghỉ bao lâu rồi tự chạy tiếp (lần nghỉ liền sau dài hơn; có TB xong thì đếm lại)
const URL_THAT = 'https://bgi.mplis.gov.vn/';
const TRONG_LUONG = Symbol('trongLuong'); // [app] 04.12-15: lệnh đổi trạng thái do chính luồng gửi (giữa hai lượt) – bảng điều khiển không gửi được dấu này
const HET_VIEC = new Set(['xong', 'kiem-tay', 'bo-qua']); // TB không còn gì làm trong lượt này
const KHONG_VIEC = new Set([...HET_VIEC, 'cho-ld', 'cho-file']); // TB không có việc làm ngay
const CHAY_DUOC = new Set(['chua', 'loi', 'cho-ld', 'cho-ban', 'dang', 'cho-file']); // TB còn phải làm khi bấm Chạy
// [app] 04.12-23: số tờ / số thửa so như bảng điền (idNorm: bỏ khoảng trắng, số 0 đầu)
const idSo = (x) => { const v = String(x ?? '').replace(/\s+/g, ''); return /^\d+$/.test(v) ? String(parseInt(v, 10)) : v.toLowerCase(); };
// [app] 04.12-23: ⏸ “cửa sổ thửa chưa đóng” trước bản 04.12-22 (bảng điền tưởng lưu hỏng khi VBDLIS báo “Thửa đất đã tồn tại”) → làm lại một lần bằng bản đã sửa
const BAN_22 = Date.parse('2026-12-04T11:06:00+07:00');
// [app] 04.12-27: ⏸ ở cửa sổ thửa (đơn / tiếp nhận) trước bản 04.12-27 – hộp “Thửa đất đã tồn tại” chưa kịp hiện chữ, bảng bấm Đồng ý như hộp thường → làm lại một lần
const BAN_27 = Date.parse('2026-12-04T12:15:00+07:00');
// [app] 04.12-28: TB làm như Việt Yên bị 🤖 ⏸ vì đứng ở cửa sổ thửa / chủ (bấm Lưu mà cửa sổ chưa đóng – VBDLIS chậm) → 10 phút sau tự làm tiếp một lần
// 04.12-30: thêm cửa sổ “Cập nhật dữ liệu pháp lý” (bấm Thực hiện 90 giây chưa thấy “thành công” – TB 11840) và “Chọn người xử lý tác vụ tiếp theo” (11905);
// mỗi loại cửa sổ một lần (tt.laiVuong { th, pl, cn }; số 1 của bản 28 = đã làm lại cửa sổ thửa / chủ)
const VUONG_CUA_VY = /đứng ở “cửa sổ “(Thông tin (thửa đất|cá nhân)|Cập nhật dữ liệu pháp lý|Chọn người xử lý tác vụ tiếp theo|Kết ISO)””|cửa sổ (thửa|chủ)( \S+)? chưa đóng|không phải người máy” quá \d+ phút|đứng ở “cửa sổ “Quy trình xử lý””|rồi mà chưa thấy cửa sổ “(Quy trình xử lý|Chọn người xử lý tác vụ tiếp theo)”|giây chưa thấy “Cập nhật dữ liệu pháp lý thành công”/u;
// 04.12-35 (trang thật 14:38, TB 11769: bảng điền tự ⏸ “90 giây chưa thấy Cập nhật dữ liệu pháp lý thành công” – câu khác với lúc 🤖 đứng ở cửa sổ pháp lý)
// 04.12-33 (trang thật 13:52–13:53: 11871 bấm “Xử lý hồ sơ” 3 lần chưa thấy Quy trình, 11879 đứng ở Quy trình, 11876 bấm “Chuyển tiếp” chưa thấy cửa sổ
// chọn người): làm lại một lần; chưa bấm Thực thi nên không chuyển trùng
// 04.12-32 (trang thật 13:19–13:36: captcha ở Cập nhật của Lưu kho hiện lúc có lúc không, L5 11841 / L1 11727 chờ bạn quá 10 phút → ⏸): làm lại Lưu kho
// một lần (không giải captcha – hiện lại thì vẫn chờ bạn như cũ)
// [app] 04.12-37: thêm loại 'iso' – ⏸ “đứng ở cửa sổ Kết ISO” (trang thật 04/12 16:37, TB 11921: 60 giây cửa sổ Kết ISO chưa đóng) làm lại một lần sau 10 phút
const loaiVuong = (ly) => (/người máy/u.test(ly) ? 'cap' : /Kết ISO/u.test(ly) ? 'iso' : /pháp lý/u.test(ly) ? 'pl' : /Chọn người/u.test(ly) ? 'cn' : /Quy trình xử lý/u.test(ly) ? 'qt' : 'th');
const KET_THUA_27 = /cửa sổ thửa chưa đóng|cửa sổ thửa \S+ chưa đóng|đã bấm Lưu mục này \d+ lần mà đơn vẫn chưa có|đứng ở “cửa sổ “Thông tin thửa đất””|đã bấm Lưu thửa này \d+ lần mà bảng vẫn chưa có/u;
const KET_THUA_CU = /cửa sổ thửa chưa đóng|cửa sổ thửa \S+ chưa đóng|đã bấm Lưu mục này \d+ lần mà đơn vẫn chưa có|đứng ở “cửa sổ “Thông tin thửa đất””/u;

// [app] 06.12-10 (bạn: “Làm 1, 2, 3” – ý 3): TB ⏸ gom theo lý do trên bảng điều khiển. lai = nhóm được “Làm tiếp cả nhóm” (vướng một bước / cửa sổ chậm /
// captcha quá giờ). Nhóm chờ bạn quyết thì không có nút: VBDLIS chặn (bản cũ chưa ký số…), đã bấm mà chưa rõ (bấm lại hàng loạt có thể làm hai lần), thửa
// đã tồn tại (app tự xử lý khi bấm Chạy: chuyển lãnh đạo, Kết ISO “Không giải quyết”), bạn tự ⏸
const NHOM_HOAN = {
  'cua-so': { ten: 'Cửa sổ VBDLIS chậm, chưa đóng', giai: 'VBDLIS chậm nên cửa sổ chưa đóng / chưa hiện kịp. Làm tiếp = làm từ chỗ dở', lai: true },
  vuong: { ten: 'Vướng ở một bước', giai: '🤖 vướng ở một bước (xem cột “Việc đang dở, vấn đề”). Làm tiếp = làm từ chỗ dở, giữ phần đã làm', lai: true },
  captcha: { ten: 'Chờ “không phải người máy” quá lâu', giai: 'Ô xác nhận không phải người máy hiện quá lâu. Làm tiếp = làm lại bước đó', lai: true },
  'chua-ro': { ten: 'Đã bấm mà chưa rõ kết quả', giai: 'Xem từng TB trên VBDLIS rồi bấm Làm tiếp ở TB đó (bấm hàng loạt có thể làm hai lần)', lai: false },
  'chua-ky': { ten: 'VBDLIS chặn – cần bạn sửa', giai: 'Bản cũ chưa ký số không xóa được, hoặc VBDLIS không cho Kết ISO. Sửa trên VBDLIS rồi Làm tiếp từng TB', lai: false },
  'ton-tai': { ten: 'Thửa đã tồn tại', giai: 'Mọi thửa VBDLIS báo đã tồn tại – bấm Chạy là app tự làm: chuyển lãnh đạo, Kết ISO “Không giải quyết”', lai: false },
  ban: { ten: 'Bạn tạm hoãn', giai: 'Bạn đã đổi sang Tạm hoãn hoặc bấm “Dừng TB này”', lai: false },
  khac: { ten: 'Lý do khác', giai: 'Xem từng TB', lai: false },
};
// [app] 06.12-10 (ý 1): chỉ còn luồng Lãnh đạo chạy, không còn TB nào để làm, bao nhiêu phút liền như vậy thì coi là xong việc. Dài hơn 10 phút: TB 🤖 tự ⏸
// được app tự thử lại 10 phút sau (_laiVuongVy, _laiChuaRoVy, _laiTraCu) – thử lại thì TB vào hàng chờ, đếm lại từ đầu
const YEN_PHUT = 15;
const TAT_MAY_GIAY = 60;
// [app] 06.12-12 (bạn: “app hẳn như các app khác”): cửa sổ riêng của app = “VBDLIS Tự Động.exe” + WebView2 (tu-dong\webview2)
const VO_EXE = path.resolve(__dirname, '..', '..', 'VBDLIS Tự Động.exe');
const VO_DLL = path.resolve(__dirname, '..', 'webview2', 'Microsoft.Web.WebView2.WinForms.dll');

// [app] 06.12-11 (bạn: “web nó hay đăng xuất tài khoản của tôi ra tôi muốn là app tự điền tài khoản mật khẩu”): trang đăng nhập VBDLIS. Chỉ điền khi
// cửa sổ đúng ở trang này (không bao giờ gõ mật khẩu vào trang khác)
const DN_HOST = 'authen.mplis.gov.vn';
// đọc trang đăng nhập: đúng trang chưa, có ô tên + ô mật khẩu + nút Đăng nhập không, VBDLIS đang báo lỗi gì, bảng chọn ảnh của reCAPTCHA có đang hiện không
const DN_DOC = (host) => {
  const thay = (el) => {
    if (!el || !el.getClientRects().length) return false;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.right > 0;
  };
  const pw = [...document.querySelectorAll('input[type=password]')].find(thay);
  const khung = pw ? pw.closest('form') || document.body : null;
  const ten = khung && [...khung.querySelectorAll('input')].find((i) => i !== pw && /^(text|email|)$/.test(i.type) && thay(i));
  const nut = khung && ([...khung.querySelectorAll('button, input[type=submit]')].find((x) => thay(x) && /đăng nhập/i.test(x.textContent || x.value || ''))
    || [...khung.querySelectorAll('button[type=submit], input[type=submit]')].find(thay));
  const loi = [...document.querySelectorAll('body *')]
    .filter((e) => !e.children.length && !e.closest('label, a, button, script, style') && thay(e))
    .map((e) => (e.textContent || '').trim())
    .find((t) => t.length < 200 && /(mật khẩu|tài khoản|tên đăng nhập)[^.]{0,40}(sai|không đúng|không chính xác|không hợp lệ)|(sai|không đúng|không chính xác)[^.]{0,30}(mật khẩu|tài khoản)|(bị|tạm|đã) kho[áa]/i.test(t)) || '';
  const anh = [...document.querySelectorAll('iframe')].some((f) => /recaptcha\/(api2|enterprise)\/bframe/.test(f.src || '') && thay(f) && f.getBoundingClientRect().width > 100 && f.getBoundingClientRect().height > 100);
  // [app] 06.12-13: sau khi tên + mật khẩu đúng VBDLIS có thể hỏi “Xác thực hai bước” (mã Google Authenticator) – không còn ô mật khẩu
  const hai = !pw && /xác thực hai bước|google authenticator|mã xác thực/i.test(document.body ? document.body.innerText || '' : '');
  return { dung: location.hostname === host, form: !!(pw && ten && nut), loi, anh, hai };
};
// chọn ô tên / ô mật khẩu (bôi đen chữ cũ – chữ gõ vào thay chữ cũ)
const DN_CHON = (loai) => {
  const pw = [...document.querySelectorAll('input[type=password]')].find((i) => i.getClientRects().length);
  const khung = pw ? pw.closest('form') || document.body : null;
  const el = loai === 'mk' ? pw : khung && [...khung.querySelectorAll('input')].find((i) => i !== pw && /^(text|email|)$/.test(i.type) && i.getClientRects().length);
  if (!el) return false;
  el.focus();
  el.select();
  return document.activeElement === el;
};
// hai ô đã nhận đúng chữ chưa (mật khẩu: chỉ so độ dài, không đọc ra)
const DN_DA_DIEN = (ten, n) => {
  const pw = [...document.querySelectorAll('input[type=password]')].find((i) => i.getClientRects().length);
  const khung = pw ? pw.closest('form') || document.body : null;
  const el = khung && [...khung.querySelectorAll('input')].find((i) => i !== pw && /^(text|email|)$/.test(i.type) && i.getClientRects().length);
  return { ten: !!el && el.value === ten, mk: !!pw && pw.value.length === n };
};
// tích “Ghi nhớ đăng nhập” rồi bấm Đăng nhập
const DN_BAM = () => {
  const pw = [...document.querySelectorAll('input[type=password]')].find((i) => i.getClientRects().length);
  const khung = pw ? pw.closest('form') || document.body : null;
  if (!khung) return false;
  const nho = khung.querySelector('input[type=checkbox]');
  if (nho && !nho.checked) nho.click();
  const nut = [...khung.querySelectorAll('button, input[type=submit]')].find((x) => x.getClientRects().length && /đăng nhập/i.test(x.textContent || x.value || ''))
    || khung.querySelector('button[type=submit], input[type=submit]');
  if (!nut) return false;
  nut.click();
  return true;
};

// [app] 04.12-2 (bạn 04/12: “tôi muốn xem file đã tải lên app hay chưa chứ không phải xem trên web”): mỗi file của TB đã tải lên VBDLIS chưa – theo dấu
// blUp { tên file: { at, dong: [dòng], b } } bộ máy ghi lúc tải xong; đã lưu = sau lúc tải, Giấy tờ đính kèm / Lưu kho đã lưu (bl4gt / bl4lk), hồ sơ tiếp
// nhận đã lưu (tn / sbn, file bước 1), hoặc TB đã qua bước 4. Bản cũ chưa ghi từng file mà Giấy tờ đính kèm đã xong → coi là đã tải + lưu
function fileTai(t, d) {
  d = d || {};
  const up = d.blUp && typeof d.blUp === 'object' ? d.blUp : {};
  const moc = (k) => +d[k] || 0;
  const sau = Math.max(moc('trk'), moc('tra'), moc('xong'));
  return (t.file || []).map((f) => {
    const u = up[f.ten];
    if (u && u.at) {
      const luu = Math.max(sau, u.b === 1 ? Math.max(moc('tn'), moc('sbn')) : Math.max(moc('bl4gt'), moc('bl4lk')));
      return { ten: f.ten, da: luu >= u.at ? 'luu' : 'tai', luc: u.at, dong: Array.isArray(u.dong) ? u.dong : [] };
    }
    if (moc('bl4gt') && (f.kind || f.loai) !== 'tbxn' && t.kieuFile !== 'vy') return { ten: f.ten, da: 'luu', luc: moc('bl4gt'), dong: [], suy: 1 };
    if (moc('bl4lk') && t.kieuFile === 'vy') return { ten: f.ten, da: 'luu', luc: moc('bl4lk'), dong: [], suy: 1 };
    if (moc('quet')) return { ten: f.ten, da: 'luu', luc: moc('quet'), dong: [], suy: 1 }; // Việt Yên: lưu kho hồ sơ quét xong
    return { ten: f.ten, da: 'chua', luc: 0, dong: [], vuong: vuongTai(f, d) };
  });
}
// [app] 04.12-11 (bạn 04/12: “2397 đã đính hồ sơ quét đâu”): file chưa tải vì dòng giấy tờ trên VBDLIS có sẵn bản cũ chưa ký số mà VBDLIS không cho “Xóa tệp”
// (dấu bl4xoaL bộ máy ghi) → nói rõ ngay ở file, khỏi phải đọc nhật ký
function vuongTai(f, d) {
  const xl = d.bl4xoaL && typeof d.bl4xoaL === 'object' ? d.bl4xoaL : null;
  if (!xl || !xl.loi || +d.bl4gt || +d.bl4lk) return '';
  const k = String(xl.k || '');
  const tenDong = k === 'don' ? 'ĐƠN ĐĂNG KÝ' : k === 'gt' ? 'GIẤY TỜ' : /^tb:/.test(k) ? `THÔNG BÁO THỬA ${k.slice(3)}` : k;
  const ten = String(f.ten || '').toLowerCase();
  const loai = f.loai || f.kind || '';
  const laDong = k === 'don' ? loai === 'don' || /-don(_signed)?\.pdf$|\.ddk\.pdf$/.test(ten)
    : k === 'gt' ? loai === 'gt' || /-gt(_signed)?\.pdf$/.test(ten)
    : /^tb:/.test(k) && /-tb(_signed)?\.pdf$/.test(ten) && ten.includes(`_${k.slice(3)}-`);
  const p = (n) => String(n).padStart(2, '0');
  const t = new Date(+xl.at || 0);
  const luc = +xl.at ? ` lúc ${p(t.getHours())}:${p(t.getMinutes())}` : '';
  return laDong
    ? `dòng “${tenDong}” trên VBDLIS đang có bản cũ CHƯA ký số (có từ trước, không phải app tải); app bấm “${xl.d ? 'Xóa” cả dòng' : 'Xóa tệp”'}${luc} để thay bản này thì ${xl.loi} – chưa Lưu kho hồ sơ quét được`
    : `app dừng ở dòng “${tenDong}” (VBDLIS không cho xóa bản cũ) nên chưa tải file này, chưa Lưu kho hồ sơ quét`;
}

class Huy extends Error {}

// [app] 04.12-45 (05/12 – bạn: “đặt tên file exel báo cáo phải là Bắc Lũng - danh sách bàn giao kê khai (ngày bao nhiêu)”): tên file Xuất Excel =
// “<tên đơn vị bỏ chữ Xã / Phường> - danh sách bàn giao kê khai (dd.mm).xlsx” – ngày xuất; xuất lần nữa trong ngày → “… (dd.mm) (2).xlsx”
const TEN_BAO_CAO = 'danh sách bàn giao kê khai';
// 04.12-46: ngày viết “5-12” như file bạn tự đổi tên (“Bắc Lũng - danh sách bàn giao kê khai 5-12.xlsx”), không còn “(05.12)”
const tenBaoCao = (tenDonVi, d = new Date()) => `${String(tenDonVi || '').replace(/^(Xã|Phường|Thị trấn)\s+/u, '').trim()} - ${TEN_BAO_CAO} ${d.getDate()}-${d.getMonth() + 1}`;
const laBaoCao = (ten) => String(ten || '').normalize('NFC').toLowerCase().includes(TEN_BAO_CAO);

// “Chọn thư mục đợt”: file dữ liệu nằm ngay trong thư mục bạn chọn (không tìm ở nơi khác). Nhiều file ngang nhau → không đoán, báo tên để bạn chọn tay
function timFileDuLieu(thuMuc) {
  const doc = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }); } catch { return []; } };
  const dung = (ds) => ds.filter((e) => e.isFile() && /\.(csv|xlsx)$/i.test(e.name) && !/^(~\$|\.|ket-qua-chay|bat-thuong)/i.test(e.name) && !laBaoCao(e.name)); // 04.12-45: file báo cáo không phải dữ liệu
  const tren = doc(thuMuc);
  const con = tren.filter((e) => e.isDirectory()).flatMap((d) => dung(doc(path.join(thuMuc, d.name))).map((e) => path.join(thuMuc, d.name, e.name)));
  const top = dung(tren).map((e) => path.join(thuMuc, e.name));
  const ten = (re) => (f) => re.test(path.basename(f));
  for (const ds of [top.filter(ten(/^du-lieu\.csv$/i)), top.filter(ten(/^du-lieu/i)), con.filter(ten(/^du-lieu\.csv$/i)), con.filter(ten(/^du-lieu/i)), top]) {
    if (ds.length === 1) return ds[0];
    if (ds.length > 1) throw new Error(`Trong thư mục có ${ds.length} file dữ liệu, app không đoán:\n${ds.slice(0, 8).map((f) => '– ' + path.relative(thuMuc, f)).join('\n')}\n\nỞ bước 1: chọn đúng file dữ liệu, rồi chọn thư mục TB.`);
  }
  throw new Error('Trong thư mục này không có file dữ liệu (du-lieu.csv / .xlsx). Ở bước 1: chọn file dữ liệu ở nơi khác, rồi chọn thư mục TB.');
}

// [app] 04.12-20 “Chọn đợt”: thư mục đợt đang dùng (đợt cũ chưa ghi thuMucDot: suy từ thư mục dinh-file / nơi để file dữ liệu)
function thuMucDotCua(cd) {
  if (cd.thuMucDot) return cd.thuMucDot;
  const t = cd.thuMucFile || '';
  if (t && /^dinh-file$/i.test(path.basename(t))) return path.dirname(t);
  if (cd.fileDuLieu) return path.dirname(cd.fileDuLieu);
  return t;
}
// file dữ liệu ngay trong thư mục (chỉ tầng trên cùng – để liệt kê nhanh, không đọc các thư mục TB)
const fileDlTren = (d) => { try { return fs.readdirSync(d).find((n) => /^du-lieu.*\.(csv|xlsx)$/i.test(n) && !/^~\$/.test(n)) || ''; } catch { return ''; } };
// số TB trong du-lieu.csv (cột “TB” / “Số TB”); không đọc được → null
function demTbCsv(f) {
  try {
    if (!/\.csv$/i.test(f) || fs.statSync(f).size > 30e6) return null;
    const b = fs.readFileSync(f);
    const txt = b[0] === 0xff && b[1] === 0xfe ? b.toString('utf16le') : b[0] === 0xfe && b[1] === 0xff ? null : b.toString('utf8');
    if (txt == null) return null;
    const rows = docCsv(txt);
    if (!rows.length) return null;
    const i = rows[0].findIndex((c) => /^(so )?tb$/.test(duLieuMod.fold(String(c)).trim()));
    if (i < 0) return null;
    return new Set(rows.slice(1).map((r) => String(r[i] || '').trim()).filter(Boolean)).size;
  } catch { return null; }
}
// các thư mục đợt có sẵn: trong thư mục chứa đợt đang dùng, D:\data, Downloads\data (mỗi đợt = thư mục có du-lieu.csv / .xlsx)
function dsThuMucDot(dang) {
  const goc = [];
  const them = (d) => { if (d && !goc.some((g) => g.toLowerCase() === d.toLowerCase()) && fs.existsSync(d)) goc.push(d); };
  if (dang) them(path.dirname(dang));
  them('D:\\data');
  them(path.join(os.homedir(), 'Downloads', 'data'));
  const ds = [];
  for (const g of goc) {
    let con = [];
    try { con = fs.readdirSync(g, { withFileTypes: true }); } catch {}
    for (const e of con) {
      if (!e.isDirectory()) continue;
      const d = path.join(g, e.name);
      if (ds.some((x) => x.duong.toLowerCase() === d.toLowerCase())) continue;
      const f = fileDlTren(d);
      if (!f) continue;
      let luc = 0;
      try { luc = fs.statSync(path.join(d, f)).mtimeMs; } catch {}
      ds.push({ ten: e.name, duong: d, goc: g, file: f, luc, dinh: fs.existsSync(path.join(d, 'dinh-file')), dv: /bac lung/.test(duLieuMod.fold(e.name)) ? 'bl' : 'vy', dang: !!dang && d.toLowerCase() === dang.toLowerCase() });
    }
  }
  ds.sort((a, b) => b.dang - a.dang || b.luc - a.luc);
  const top = ds.slice(0, 40);
  for (const x of top) x.tb = demTbCsv(path.join(x.duong, x.file));
  return { ds: top, goc };
}

// gom TB có cùng người (tên / số giấy tờ của chủ hoặc người nộp): cả cụm luôn giao cho MỘT luồng – hai luồng không cùng mở hồ sơ của một người
function gomCum(ds, boQua = new Set()) {
  const cha = new Map(ds.map((t) => [t.so, t.so]));
  const goc = (s) => { while (cha.get(s) !== s) s = cha.get(s); return s; };
  const thay = new Map();
  for (const t of ds) for (const p of [t.nguoiNop, ...(t.chu || [])]) {
    if (!p) continue;
    for (const k of [p.hoTen && 't:' + duLieuMod.fold(p.hoTen), p.soGiayTo && !boQua.has(p.soGiayTo) && 'g:' + p.soGiayTo]) {
      if (!k) continue;
      if (thay.has(k)) cha.set(goc(t.so), goc(thay.get(k)));
      else thay.set(k, t.so);
    }
  }
  return new Map(ds.map((t) => [t.so, goc(t.so)]));
}

const pad = (n) => String(n).padStart(2, '0');
function thoiDiem(d = new Date()) {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

class UngDung {
  constructor() {
    damBaoThuMuc();
    this.nk = new NhatKy();
    this.caiDat = Object.assign(
      { cheDo: 'that', nguongCauDao: 5, choToiDaGiay: 90, donVi: 'bl', xacNhan: false, captchaTuDong: true, baoMay: !process.env.VBDLIS_APP_GOC }, // xacNhan: hỏi trước các nút quan trọng – mặc định TẮT (02/12 – bạn: “tôi muốn tự động không dừng lại chỗ nào”)
      docJson(P.CAI_DAT, {})
    );
    this._chuyenCaiDat();
    this._docTt();
    this.luongDv = {}; // đơn vị → các luồng (đổi đơn vị rồi quay lại: cửa sổ Chrome vẫn còn)
    this.luong = [];
    this.dk = this._dkMoi();
    this.hangCho = [];
    this.thoat = false;
    this.ban = capNhat.docBan() || { ban: '', noiDung: '' }; // bản mã đang chạy
    this.moLuc = Date.now();
    this.cn = { moi: null, xetLuc: 0, dang: false, ngay: false, chayTiep: false }; // bản mới trên máy (xem _xetBanMoi)
    this.gh = new CapNhatGithub({ nk: this.nk, banDangChay: () => this.ban.ban, doi: () => this.phatAnh() }); // [app] 06.12-14 (xem _xetGithub)
    this.soLenh = 0;
    this.lenhCuoi = Date.now();
    this.cum = new Map(); // số TB → cụm cùng người
    this.chuCum = new Map(); // cụm → luồng đang giữ (trong một lượt chạy)
    this.nk.on('dong', () => this.phatAnh());
    this.captcha = new QuanLyCaptcha({
      choPhepUrl: (url) => this._choPhepCaptcha(url),
      onTrangThai: (key, status) => {
        const [dv, ten] = String(key).split(':');
        const L = this.luongDv[dv]?.get(ten);
        if (!L) return;
        L.captcha = status;
        this.phatAnh();
      },
    });
  }

  // cài đặt riêng từng đơn vị: caiDat.dv.vy / .bl (bản cũ chỉ có Bắc Lũng, ghi thẳng ở ngoài → chuyển vào)
  _chuyenCaiDat() {
    const c = this.caiDat;
    if (!DON_VI[c.donVi]) c.donVi = 'bl';
    const moi = !c.dv;
    c.dv = c.dv || {};
    if (moi && (c.fileDuLieu || c.thuMucFile || c.blCV || c.blLD || c.soLuong)) c.dv.bl = { soLuong: c.soLuong, fileDuLieu: c.fileDuLieu, thuMucFile: c.thuMucFile, cv: c.blCV, ld: c.blLD };
    for (const k of ['soLuong', 'fileDuLieu', 'thuMucFile', 'blCV', 'blLD']) delete c[k];
    for (const k of Object.keys(DON_VI)) c.dv[k] = Object.assign({ soLuong: 2, fileDuLieu: '', thuMucFile: '', cv: '', ld: '', vaiTro: {}, chon: [] }, JSON.parse(JSON.stringify(c.dv[k] || {})));
    // ô tài khoản còn trống → lấy từ cau-hinh.local.json của tiện ích trên máy này (tệp riêng, không đưa lên git)
    const ch = docJson(path.join(P.REPO, 'vbdlis-dien-nhanh', 'cau-hinh.local.json'), {}) || {};
    const gon = (x) => (typeof x === 'string' ? x.replace(/\s+/g, '') : '');
    const bl = ch.bacLung || {};
    for (const [k, o, v] of [['vy', 'cv', ch.ctCV], ['vy', 'ld', ch.ctLD], ['bl', 'cv', bl.cv || bl.cv2], ['bl', 'ld', bl.ld]]) if (!c.dv[k][o] && gon(v)) c.dv[k][o] = gon(v);
  }

  // cài đặt của đơn vị đang chọn
  get cd() { return this.caiDat.dv[this.caiDat.donVi]; }

  get dv() { return DON_VI[this.caiDat.donVi]; }

  _docTt() {
    this.kho = new TienDo(this.dv.trangThai, this.caiDat.donVi);
    const r = this.kho.docLai();
    const tt = r.d;
    if (r.baoLoi) this.nk.canh(r.baoLoi);
    // mất tiến độ mà không có bản sao đủ mới: nhớ luôn trong file tiến độ (tắt mở app vẫn còn) – chưa xác nhận thì không cho chạy
    this.nghi = r.nghi || (typeof tt.nghi === 'string' ? tt.nghi : '');
    if (this.nghi) this.nk.baoLoi('Tiến độ: ' + this.nghi);
    this.tt = tt.tb; // số TB → { trangThai, buoc, luong, vanDe, luc, ms, tien }
    // app tắt ngang lúc đang chạy: TB “đang làm” → làm dở (giữ dấu tiến độ, lần chạy sau làm tiếp)
    for (const t of Object.values(this.tt)) if (['dang', 'cho-ban'].includes(t.trangThai)) t.trangThai = 'chua';
    this.lichSuMs = Array.isArray(tt.lichSuMs) ? tt.lichSuMs : [];
    this.duLieu = { file: '', thuMucFile: '', tb: [], kiemTra: [], tongHop: {} };
    if (r.baoLoi || r.nghi) try { this.ghiTtNgay(); } catch (e) { this.nk.baoLoi('Không lưu được tiến độ: ' + e.message); }
  }

  _dkMoi() {
    return { dangChay: false, tamDung: false, tuTiep: 0, lanNghi: 0, dungAnToan: false, batDau: 0, luotNay: { tong: 0, xong: 0 }, cauDao: { loiLienTiep: 0, nguong: Number(this.caiDat.nguongCauDao) || 5 } };
  }

  quyTrinh() { return this.dv.quyTrinh(); }

  // cách làm một TB: 'vy' = như Việt Yên (bảng điền) · 'cu' = cách Bắc Lũng cũ. TB đã bắt đầu theo cách nào thì giữ cách đó tới khi bạn đặt lại ○
  kieuLam(t) {
    if (this.caiDat.donVi === 'vy') return 'vy';
    if (!t) return 'cu';
    return this._kieuDaLam(this.tt[t.so]) || t.kieuLam || 'cu';
  }

  _kieuDaLam(s) {
    const d = (s && s.dau) || {};
    if (!Object.keys(d).some((k) => k !== 'giao')) return ''; // chưa làm gì: theo file
    if (s.kieu) return s.kieu;
    return ['tn', 'cv', 'don', 'ld'].every((k) => !d[k] || d[k + 'By'] === 'csv') && !d.xong && !d.sbn ? '' : 'cu'; // làm dở từ trước bản này
  }

  // quy trình đọc dấu tiến độ của TB
  qtCua(t) { return this.kieuLam(t) === 'vy' ? DON_VI.vy.quyTrinh() : DON_VI.bl.quyTrinh(); }

  urlLamViec() {
    if (this.caiDat.cheDo === 'thu') return `http://127.0.0.1:${this.may.cong}/gia-lap/${this.quyTrinh().TRANG_GIA_LAP || ''}`;
    return URL_THAT;
  }

  // Chỉ xử lý CAPTCHA trong trang công việc đã được app gắn; không mở/chọn tab khác.
  _choPhepCaptcha(url) {
    try {
      const u = new URL(url);
      if (u.username || u.password) return false;
      if (this.caiDat.cheDo === 'thu') {
        return !!this.may?.cong && u.origin === `http://127.0.0.1:${this.may.cong}` && u.pathname.startsWith('/gia-lap/');
      }
      return u.origin === new URL(URL_THAT).origin;
    } catch { return false; }
  }

  async _dongBoCaptcha() {
    if (!this.captcha) return;
    const enabled = this.caiDat.captchaTuDong !== false;
    const active = !!this.dk.dangChay && !this.dk.tamDung && !this.dk.dungNgay && !this.thoat;
    const items = this.luong.filter((L) => L.dt?.trang && !L.dt.trang.dong).map((L) => ({
      key: L.captchaKey || `${this.caiDat.donVi}:${L.ten}`, trang: L.dt.trang, enabled,
      active: active && !!L.chay && !L.nghi && !L.bo,
    }));
    await this.captcha.capNhat(items);
  }

  _taoLuong() {
    const n = Math.max(1, Math.min(LUONG_TOI_DA, parseInt(this.cd.soLuong, 10) || 1));
    const kho = this.luongDv[this.caiDat.donVi] || (this.luongDv[this.caiDat.donVi] = new Map());
    this.luong = Array.from({ length: n }, (_, i) => {
      const ten = 'L' + (i + 1);
      const l = kho.get(ten) || { ten, trangThai: 'chua-mo', cong: '', taiKhoan: '', tb: '', buoc: '', ghiChu: '', dangNhap: false };
      kho.set(ten, l);
      l.captchaKey = `${this.caiDat.donVi}:${ten}`;
      l.dt = l.dt || new Luong(ten, { hoSo: this.dv.hoSo(ten) });
      l.dt.url = this.urlLamViec();
      l.bo = false;
      l.vaiTro = (this.cd.vaiTro || {})[ten] === 'ld' ? 'ld' : 'cv';
      l.nghi = (this.cd.luongNghi || []).includes(ten); // [app] 04.12-15: bạn tắt phiên này (nút Tắt / Tiếp tục ở mục 2)
      return l;
    });
  }

  // ---------------- khởi động ----------------
  async khoiDong({ moBang = true, doiBan = false } = {}) {
    const cu = doiBan ? docJson(P.MAY_CHU, {}) || {} : {}; // thay bản cũ: giữ cổng + mã
    try { // đọc sẵn mã chạy trong trang: cả lượt chạy chỉ dùng một bản
      require('./quy-trinh/bang-dien').maBang('bl', true);
      require('./quy-trinh/bac-lung').maBoMay();
    } catch (e) { this.nk.baoLoi(e.message); }
    this.may = new MayChu({
      ma: typeof cu.ma === 'string' && cu.ma.length >= 32 ? cu.ma : '',
      thuMucGiaoDien: P.GIAO_DIEN,
      thuMucGiaLap: path.join(P.REPO, 'vbdlis-dien-nhanh', 'test'),
      xuLyLenh: async (l) => {
        this.lenhCuoi = Date.now();
        this.soLenh++;
        try { return await this.xuLyLenh(l); } finally { this.soLenh--; this.lenhCuoi = Date.now(); }
      },
      layAnh: () => this.anh(),
      doiGiaLap: (ma) => trangGiaLapBl(ma, this.caiDat.dv.bl),
    });
    const congThu = parseInt(process.env.VBDLIS_APP_CONG, 10) || 0; // biến môi trường: chỉ dùng khi thử
    await this.may.batDau(Number(cu.cong) || congThu).catch(async (e) => {
      if (!cu.cong) throw e;
      await this.may.batDau(0); // cổng cũ bận: mở cổng khác + mở lại bảng điều khiển
      moBang = true;
    });
    ghiJson(P.MAY_CHU, { cong: this.may.cong, ma: this.may.ma, pid: process.pid, luc: new Date().toISOString() });
    this._donAnhLoi();
    this._taoLuong();
    this.nk.tin(`${doiBan ? 'App đã tự khởi động lại' : 'App mở'}${this.ban.ban ? ' – bản ' + this.ban.ban : ''} (đơn vị ${this.dv.ten}, chế độ ${this.caiDat.cheDo === 'that' ? 'Thật' : 'Thử'}, ${this.luong.length} luồng)`);
    if (this.cd.fileDuLieu) await this.napDuLieu().catch((e) => this.nk.baoLoi('Nạp dữ liệu lỗi: ' + e.message));
    this.kiemPhien().catch(() => {});
    if (moBang) this.moBang();
    this._chaySauCapNhat(doiBan);
    // kiểm phiên định kỳ khi đang rảnh (bạn vừa đăng nhập thì bảng tự cập nhật); cập nhật giờ khi đang chạy
    this._nhip = setInterval(() => {
      if (this.dk.dangChay) this.phatAnh();
      this._dongBoCaptcha().catch(() => {}); // mỗi bộ xử lý tự báo lỗi ở dòng trạng thái của luồng
      this._tuChayTiep();
      this._xetXongViec(); // [app] 06.12-10
      // đang chạy: luồng chưa chạy (vừa mở / vừa đăng nhập) cũng được kiểm → vào làm cùng
      if (Date.now() - (this._kiemCuoi || 0) > (this.dk.dangChay ? 6000 : 15000)) this.kiemPhien().then(() => this._luongVaoMuon()).catch(() => {});
      this._tuThoatNeuRanh();
      this._xetBanMoi();
      this._xetGithub();
    }, 1000);
  }

  // ---------------- tự cập nhật ----------------
  // thấy số bản mới trong phien-ban.json: rảnh thì tự khởi động lại, đang chạy thì chờ hết lượt (hoặc bạn bấm “Cập nhật ngay”)
  _xetBanMoi() {
    const c = this.cn;
    if (this.thoat || c.dang || Date.now() < c.xetLuc) return;
    c.xetLuc = Date.now() + 3000;
    const m = capNhat.docBan();
    if (!m || m.ban === this.ban.ban) {
      if (c.moi) { c.moi = null; this.phatAnh(); }
      return;
    }
    if (!c.moi || c.moi.ban !== m.ban) {
      c.moi = m;
      this.nk.tin(`Có bản app mới ${m.ban}${this.dk.dangChay ? ' – hết lượt chạy này thì app tự khởi động lại (bấm “Cập nhật ngay” để đổi luôn)' : ' – app sắp tự khởi động lại'}`);
      this.phatAnh();
    }
    const ban = () => this.thoat || this.dk.dangChay || this._dangBatDau || !!this.tatMay || (!c.ngay && (this.soLenh > 0 || Date.now() - this.lenhCuoi < 20000));
    if (ban() || (c.hong === m.ban && Date.now() < c.thuLai)) return; // bản vừa nạp thử bị lỗi: 2 phút sau thử lại; số bản khác thì thử ngay
    c.dang = true;
    capNhat.kiemMa().then((loi) => {
      c.dang = false;
      if (loi) {
        Object.assign(c, { hong: m.ban, thuLai: Date.now() + 120000 });
        this.nk.baoLoi(`Bản app ${m.ban} chưa nạp được (${loi}) – vẫn dùng bản đang chạy, 2 phút nữa thử lại`);
        if (c.ngay && c.chayTiep) this.batDauChay().catch((e) => this.nk.baoLoi(e.message));
        Object.assign(c, { ngay: false, chayTiep: false });
        return;
      }
      if (ban()) return;
      ghiJson(P.CAP_NHAT, { luc: Date.now(), chayTiep: !!c.chayTiep, luong: c.luong || [] });
      this.thoatApp(`cập nhật lên bản ${m.ban}`, { moLai: true });
    }).catch((e) => { c.dang = false; c.xetLuc = Date.now() + 120000; this.nk.baoLoi('Chưa tự cập nhật được: ' + e.message); });
  }

  // [app] 06.12-14 tự cập nhật qua GitHub (máy khác – máy nguồn có .git thì tắt, xem cap-nhat-github.js): tới giờ thì kiểm; bản đã tải + chạy thử
  // được thì lúc app rảnh (như _xetBanMoi: không chạy, bạn không thao tác 20 giây, không đếm ngược tắt máy; bấm “Cập nhật ngay” thì không chờ 20 giây)
  // thay tệp, phien-ban.json ghi sau cùng → _xetBanMoi thấy bản mới → khởi động lại
  _xetGithub() {
    const g = this.gh;
    const c = this.cn;
    if (!g.bat || this.thoat) return;
    g.nhip();
    if (!g.san || g.dang || g.dangThay || c.moi || c.dang) return;
    if (this.dk.dangChay || this._dangBatDau || this.tatMay || (!c.ngay && (this.soLenh > 0 || Date.now() - this.lenhCuoi < 20000))) return;
    if (g.thay()) { c.xetLuc = 0; return; }
    if (c.ngay) { // thay hỏng (đã trả lại bản cũ) sau khi bạn bấm Cập nhật ngay: chạy tiếp lượt vừa dừng
      if (c.chayTiep) this.batDauChay().catch((e) => this.nk.baoLoi(e.message));
      Object.assign(c, { ngay: false, chayTiep: false });
    }
  }

  // bạn bấm “Cập nhật ngay”. Đang chạy: dừng an toàn (làm xong bước đang dở) → khởi động lại → tự chạy tiếp
  async capNhatNgay() {
    const c = this.cn;
    const gh = !c.moi && this.gh.san; // [app] 06.12-14 bản tải từ GitHub, chưa thay tệp (đã chạy thử lúc tải)
    if (!c.moi && !gh) throw new Error('Chưa có bản mới.');
    if (c.ngay) return;
    const loi = gh ? '' : await capNhat.kiemMa(); // mã mới hỏng thì không dừng lượt đang chạy
    if (loi) throw new Error('Bản mới chưa nạp được, app vẫn dùng bản đang chạy: ' + loi);
    c.ngay = true;
    if (this.dk.dangChay) {
      c.chayTiep = !this.dk.dungAnToan; // bạn đã bấm dừng từ trước thì mở lại không tự chạy
      c.luong = this.luong.filter((L) => L.chay).map((L) => L.ten);
      if (!this.dk.dungAnToan) await this.xuLyLenh({ lenh: 'dungAnToan' });
    }
    Object.assign(c, { xetLuc: 0, thuLai: 0 });
    this.phatAnh();
  }

  // vừa khởi động lại giữa một lượt chạy: chờ các luồng đang chạy lúc nãy sẵn sàng (tối đa 60 giây) rồi chạy tiếp
  async _chaySauCapNhat(doiBan) {
    const v = docJson(P.CAP_NHAT, null);
    try { fs.unlinkSync(P.CAP_NHAT); } catch {}
    if (!doiBan || !v || !v.chayTiep || Date.now() - v.luc > 5 * 60000) return;
    const can = new Set(v.luong || []);
    for (const het = Date.now() + 60000; Date.now() < het && !this.thoat && !this.dk.dangChay; await ngu(1000)) {
      await this.kiemPhien().catch(() => {});
      const san = this.luong.filter((L) => L.trangThai === 'san-sang').map((L) => L.ten);
      if (san.length && [...can].every((x) => san.includes(x))) break;
    }
    if (this.thoat || this.dk.dangChay) return;
    this.nk.tin('Chạy tiếp lượt đang dở trước khi cập nhật');
    this._boHoanVuong();
    await this.batDauChay().catch((e) => this.nk.baoLoi('Chưa tự chạy tiếp được sau khi cập nhật: ' + e.message));
  }

  // vừa cập nhật giữa lượt: TB 🤖 tự ⏸ vì vướng một bước trong lượt đó còn lần “thử lại một lần” chưa dùng → làm lại bằng bản mới
  // Không đụng: bạn ⏸ / đổi tay, việc hỏi bạn, đã bấm Lưu hồ sơ mà chưa rõ số, mọi thửa đã tồn tại (chưa tạo hồ sơ), TB không chọn
  _boHoanVuong() {
    if (this.caiDat.donVi !== 'bl') return;
    const chon = new Set(this.cd.chon || []);
    const ra = [];
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      const { hoan, ...d } = s.dau || {};
      if (t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || s.vanDe === 'đổi tay' || this.kieuLam(t) === 'vy') continue;
      // [app] 04.12-2: ⏸ “đã bấm Thực thi mà chưa rõ” (fwd.bad) – bản mới tự mở lại hồ sơ kiểm, không chờ bạn
      if (!hoan || (hoan.ask && !(d.fwd && d.fwd.bad)) || d.tnClick || !/^🤖 (vướng|đứng|dừng)/u.test(hoan.lyDo || '') || Date.now() - (hoan.at || 0) > 3 * 3600000) continue;
      // [app] 04.12-7: ⏸ vì VBDLIS chặn (không cho xóa tệp chưa ký số / không cho Kết ISO khi chưa Lưu kho) – bản mới cũng không làm được, cần bạn sửa trên VBDLIS
      if (CAN_BAN_SUA.test(`${hoan.lyDo || ''} ${hoan.loi || ''}`)) continue; // câu chi tiết nằm ở hoan.loi
      this.datTt(t.so, { dau: d, ...this._ttHien(d, t), luc: thoiDiem() });
      ra.push(t.so);
    }
    if (ra.length) this.nk.tin(`Bỏ tạm hoãn TB ${ra.join(', ')} (🤖 tự hoãn vì vướng trước khi cập nhật) – làm lại một lần bằng bản mới`);
  }

  // [app] 04.12-28 (trang thật 04/12 12:3x–12:4x, VBDLIS chậm, “CDP quá thời gian”: TB 11922, 11928 ⏸ vì bấm “Lưu” mà cửa sổ thửa / chủ chưa đóng, 🤖 tự
  // làm tiếp 2 lần không xong): TB làm như Việt Yên bị 🤖 ⏸ vì đứng ở cửa sổ thửa / chủ → 10 phút sau tự bỏ ⏸, làm tiếp từ chỗ dở MỘT lần (như bạn bấm
  // “làm tiếp”: giữ mọi dấu đã làm, bỏ bộ đếm điền lại). Lần sau vẫn vướng thì để ⏸. Không đụng: bạn ⏸ / đổi tay, việc hỏi bạn, đã bấm Lưu hồ sơ mà chưa rõ số
  _laiVuongVy() {
    if (this.caiDat.donVi !== 'bl') return;
    const chon = new Set(this.cd.chon || []);
    const ra = [];
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      const h = (s.dau || {}).hoan;
      if (!h || t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || s.vanDe === 'đổi tay' || this.kieuLam(t) !== 'vy') continue;
      const ly = `${h.lyDo || ''} ${h.loi || ''}`;
      const lv = typeof s.laiVuong === 'object' && s.laiVuong ? s.laiVuong : s.laiVuong ? { th: 1 } : {};
      const lo = loaiVuong(ly);
      if (lo === 'cap' ? (+lv.cap || 0) >= 3 : lv[lo]) continue; // [app] 04.12-41: captcha chờ 3 phút rồi ⏸ → làm lại tới 3 lần
      if (h.ask || s.dau.tnClick || !/^🤖 (vướng|đứng)/u.test(h.lyDo || '') || CAN_BAN_SUA.test(ly) || !VUONG_CUA_VY.test(ly)) continue;
      if (Date.now() - (+h.at || 0) < 10 * 60000 * TI_LE) continue;
      const { hoan, ...d } = s.dau;
      const dl = s.daLam || {};
      this.datTt(t.so, { dau: d, daLam: Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k))), ...this._ttHien(d, t), vanDe: '', laiVuong: { ...lv, [lo]: lo === 'cap' ? (+lv.cap || 0) + 1 : 1 }, luc: thoiDiem() });
      ra.push(t.so);
      const L = this.luong.find((x) => (x.nhom || []).includes(t.so));
      if (L) { if (L.kho) L.kho.capNhat(); }
      else if (this.dk.dangChay && !this.hangCho.includes(t.so) && this._duocChay(t.so)) this.hangCho.push(t.so);
    }
    if (!ra.length) return;
    this.ghiTtNgay();
    this.nk.tin(`Bỏ tạm hoãn TB ${ra.join(', ')} (🤖 ⏸ vì đứng ở cửa sổ thửa / chủ / pháp lý / chọn người / Quy trình lúc VBDLIS chậm, hoặc chờ xác nhận “không phải người máy” quá 10 phút): 10 phút sau làm tiếp từ chỗ dở, mỗi loại cửa sổ một lần; vướng nữa thì để ⏸`);
    this.phatAnh();
  }

  // [app] 04.12-41 (trang thật 04/12: TB 11882 ⏸ “đã bấm Thực thi mà chưa rõ” 4 tiếng, 11909 3 tiếng 20 phút – chờ bạn bấm “làm tiếp”; bạn bấm thì bảng điền
  // mở lại hồ sơ, theo màn hình VBDLIS: 11882 thật ra chưa qua → làm lại, 11909 đã qua → làm tiếp; bạn 04/12 tối: “làm tôi 1 2 3”): TB làm như Việt Yên ⏸ vì
  // “cần bạn xác nhận (đã bấm mà chưa rõ kết quả)” ở Thực thi / Chuyển tiếp / Kết ISO / Trả hồ sơ → 10 phút sau tự làm như bạn bấm “làm tiếp”, mỗi loại MỘT
  // lần; vẫn chưa rõ thì để ⏸. Không đụng: Lưu hồ sơ chưa rõ số (bấm lại có thể ra hồ sơ trùng), Lưu đơn / Lưu thông tin đăng ký, bạn ⏸ / đổi tay
  _laiChuaRoVy() {
    if (this.caiDat.donVi !== 'bl') return;
    const chon = new Set(this.cd.chon || []);
    const ra = [];
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      const d0 = s.dau || {};
      const h = d0.hoan;
      if (!h || t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || s.vanDe === 'đổi tay' || this.kieuLam(t) !== 'vy') continue;
      const ly = `${h.lyDo || ''} ${h.loi || ''}`;
      if (!/^🤖 vướng/u.test(h.lyDo || '') || !/đã bấm mà chưa rõ kết quả/u.test(ly) || /Lưu hồ sơ|Lưu thông tin đăng ký|Lưu đơn/u.test(ly) || (d0.tnClick && !d0.tn) || CAN_BAN_SUA.test(ly)) continue;
      const lo = 'ro_' + (/Kết ISO/u.test(ly) ? 'iso' : /Trả hồ sơ/u.test(ly) ? 'tra' : 'th');
      const lv = typeof s.laiVuong === 'object' && s.laiVuong ? s.laiVuong : s.laiVuong ? { th: 1 } : {};
      if (lv[lo]) continue;
      if (Date.now() - (+h.at || 0) < 10 * 60000 * TI_LE) continue;
      const { hoan, blWait, ...d } = d0;
      const dl = s.daLam || {};
      this.datTt(t.so, { trangThai: 'chua', dau: d, daLam: Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k))), ...this._ttHien(d, t), vanDe: '', laiVuong: { ...lv, [lo]: 1 }, luc: thoiDiem() });
      ra.push(t.so);
      const L = this.luong.find((x) => (x.nhom || []).includes(t.so));
      if (L) { if (L.kho) L.kho.capNhat(); }
      else if (this.dk.dangChay && !this.hangCho.includes(t.so) && this._duocChay(t.so)) this.hangCho.push(t.so);
    }
    if (!ra.length) return;
    this.ghiTtNgay();
    this.nk.tin(`Bỏ tạm hoãn TB ${ra.join(', ')} (đã bấm Thực thi / Kết ISO / Trả hồ sơ mà chưa rõ kết quả, 10 phút trước): mở lại hồ sơ, làm tiếp theo màn hình VBDLIS – đã qua thì làm bước sau, chưa qua thì làm lại; vẫn chưa rõ thì để ⏸`);
    this.phatAnh();
  }

  // [app] 04.12-41: TB theo số biên nhận đọc trên trang (bỏ khoảng trắng, chữ hoa, bỏ . - ở cuối) – đúng MỘT TB mới nhận
  _tbTheoSo(so) {
    const k = (v) => String(v || '').normalize('NFC').replace(/\s+/g, '').replace(/[.\-]+$/, '').toUpperCase();
    const w = k(so);
    if (!w) return null;
    const ds = this.duLieu.tb.filter((t) => { const s = this.tt[t.so] || {}; return [t.soBienNhan, (s.dau || {}).sbn, (s.sua || {}).soBienNhan].some((v) => v && typeof v !== 'object' && k(v) === w); });
    return ds.length === 1 ? ds[0] : null;
  }

  // [app] 04.12-29 (trang thật 04/12 13:08, TB 11779: Kết ISO “Không giải quyết”, chuyển bước 5, bấm “Thực hiện”, “Đồng ý” Trả hồ sơ mà 1 phút cửa sổ chưa
  // đóng – VBDLIS chậm, 13:09 mất mạng → ⏸ chờ bạn bấm “Đã trả” / “Chưa trả – làm lại”). TB cách cũ ⏸ vì Trả hồ sơ chưa rõ → 10 phút sau tự bỏ ⏸ + dấu “đang
  // Trả hồ sơ”, MỘT lần: bộ máy mở lại hồ sơ – dòng Trả hồ sơ đã tích → ✓; chưa tích → Trả hồ sơ lại; không còn ở Danh sách hồ sơ thụ lý → tìm 2 lần cách
  // nhau 10 phút rồi ✓ (luật có sẵn 1.22.18). Lần sau vẫn chưa rõ thì để ⏸ chờ bạn
  _laiTraCu() {
    if (this.caiDat.donVi !== 'bl') return;
    const chon = new Set(this.cd.chon || []);
    const ra = [];
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      const d0 = s.dau || {};
      const h = d0.hoan;
      if (!h || !h.ask || t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || s.vanDe === 'đổi tay' || s.laiTra || this.kieuLam(t) !== 'cu') continue;
      if (!d0.trk || d0.tra || d0.xong || !d0.fwd || d0.fwd.k !== 'tra' || !/^🤖 vướng/u.test(h.lyDo || '')) continue;
      if (Date.now() - (+h.at || 0) < 10 * 60000 * TI_LE) continue;
      const { hoan, fwd, ...d } = d0;
      this.datTt(t.so, { dau: d, ...this._ttHien(d, t), vanDe: '', laiTra: 1, luc: thoiDiem() });
      ra.push(t.so);
      if (this.dk.dangChay && !this.luong.some((x) => (x.nhom || []).includes(t.so)) && !this.hangCho.includes(t.so) && this._duocChay(t.so)) this.hangCho.push(t.so);
    }
    if (!ra.length) return;
    this.ghiTtNgay();
    this.nk.tin(`Bỏ tạm hoãn TB ${ra.join(', ')} (Trả hồ sơ đã bấm mà chưa rõ – VBDLIS chậm): mở lại hồ sơ – đã trả thì ✓, chưa trả thì Trả hồ sơ lại, không còn ở danh sách thì tìm 2 lần rồi ✓`);
    this.phatAnh();
  }

  // nhiều lỗi liền nhau (mạng / VBDLIS trục trặc): mọi luồng nghỉ ít phút rồi TỰ chạy tiếp – không chờ bạn. Bạn bấm ▶ Tiếp tục = chạy tiếp ngay
  nghiRoiTiep(cau, ng = {}) {
    const d = this.dk;
    if (!d.dangChay || d.tamDung) return;
    const phut = NGHI_PHUT[Math.min(d.lanNghi, NGHI_PHUT.length - 1)];
    d.lanNghi++;
    d.tamDung = true;
    this.captcha.dung().catch(() => {});
    d.tuTiep = Date.now() + phut * 60000 * TI_LE;
    this.nk.baoLoi(`${cau} – mọi luồng nghỉ ${phut} phút, tự chạy tiếp lúc ${thoiDiem(new Date(d.tuTiep)).slice(11, 16)} (muốn chạy ngay: ▶ Tiếp tục).`, ng);
    this.bao(`Nghỉ ${phut} phút rồi tự chạy tiếp – ${this.dv.ten}`, cau, { the: 'nghi' });
    this.phatAnh();
  }

  // thông báo Windows (Cài đặt → tắt được). Nội dung đã che tên, số giấy tờ
  bao(tieuDe, noiDung, o = {}) {
    if (!this.caiDat.baoMay) return;
    baoMay.bao({ tieuDe, noiDung: this.nk.che(noiDung), ...o }).then((loi) => {
      if (loi && !this._baoHong) { this._baoHong = true; this.nk.canh('Không hiện được thông báo Windows: ' + loi); }
    });
  }

  // luồng cần bạn: quá 8 giây chưa xong mới báo (trang tự qua thì thôi), xong thì gỡ thông báo
  baoCanBan(L, cau) {
    clearTimeout(L.henBao);
    clearTimeout(L.henGo);
    L.henGo = null;
    if (L.daBao === cau) return;
    L.henBao = setTimeout(() => {
      if (L.trangThai !== 'cho-ban' && L.trangThai !== 'chua-mo') return;
      L.daBao = cau;
      this.bao(`${L.ten} cần bạn – ${this.dv.ten}`, cau, { the: 'luong-' + L.ten, nam: true });
    }, 8000);
  }

  hetBaoCanBan(L) {
    clearTimeout(L.henBao);
    if (!L.daBao || L.henGo) return;
    // hỏi lại ngay cùng câu thì giữ nguyên thông báo đang hiện
    L.henGo = setTimeout(() => { L.henGo = null; L.daBao = ''; if (this.caiDat.baoMay) baoMay.boBao('luong-' + L.ten); }, 4000);
  }

  // gọi mỗi giây: hết giờ nghỉ → chạy tiếp; luồng dừng vì lỗi (trang treo, mất kết nối…) mà cửa sổ còn mở → tự vào lại
  _tuChayTiep() {
    const d = this.dk;
    if (!d.dangChay || this.thoat) return;
    if (d.tamDung && d.tuTiep && Date.now() >= d.tuTiep) {
      Object.assign(d, { tamDung: false, tuTiep: 0 });
      d.cauDao.loiLienTiep = 0;
      this.nk.tin('Hết giờ nghỉ – tự chạy tiếp');
      this.phatAnh();
    }
    if (d.tamDung || d.dungAnToan) { this._xetHet(); return; }
    for (const L of this.luong) {
      if (L.chay || L.nghi || !L.loiDung || !L.vaoLai || L.dangVao || Date.now() < L.vaoLai) continue;
      L.dangVao = true;
      L.dt.noi({ moiNeuChuaCo: false }).catch(() => null).then((ok) => {
        L.dangVao = false;
        if (L.chay || !L.loiDung) return;
        if (!ok) { L.vaoLai = 0; L.trangThai = 'chua-mo'; this.nk.canh('Cửa sổ Chrome của luồng này đã đóng – bấm “Mở” để chạy tiếp', { luong: L.ten }); this.baoCanBan(L, 'Cửa sổ Chrome của luồng đã đóng – mở bảng điều khiển, bấm “Mở” ở luồng này'); return; }
        this.nk.tin('Tự vào chạy lại', { luong: L.ten });
        L.loiDung = false;
        L.ngan = 0;
        L.trangThai = 'chua-dang-nhap';
        return this.kiemPhien().then(() => this._luongVaoMuon());
      }).catch(() => {});
    }
    if (Date.now() - (this._laiVuongLuc || 0) > 60000) { // [app] 04.12-28
      this._laiVuongLuc = Date.now();
      try { this._laiVuongVy(); } catch (e) { this.nk.canh('Chưa tự làm tiếp được TB ⏸ vì cửa sổ chưa đóng: ' + e.message); }
      try { this._laiTraCu(); } catch (e) { this.nk.canh('Chưa tự mở lại được TB ⏸ vì Trả hồ sơ chưa rõ: ' + e.message); } // [app] 04.12-29
      try { this._laiChuaRoVy(); } catch (e) { this.nk.canh('Chưa tự làm tiếp được TB ⏸ vì đã bấm mà chưa rõ: ' + e.message); } // [app] 04.12-41
    }
    this._xetHet();
  }

  _tuThoatNeuRanh() {
    if (this.may.soKhach() > 0 || this.dk.dangChay) { this._ranhTu = 0; return; }
    if (!this._ranhTu) this._ranhTu = Date.now();
    if (Date.now() - this._ranhTu > 5 * 60 * 1000) this.thoatApp('không còn cửa sổ bảng điều khiển nào mở, không chạy gì');
  }

  // [app] 06.12-12: có cửa sổ app riêng (exe + WebView2) thì dùng nó; exe báo máy không dùng được WebView2 (lệnh moBang chrome) → Chrome như cũ
  _coVo() { return !this._khongVo && fs.existsSync(VO_EXE) && fs.existsSync(VO_DLL); }

  moBang() {
    if (this._coVo()) {
      // exe --hien: cửa sổ app đang mở thì đưa lên, chưa mở thì mở (exe không mở thêm app). Gọi 3 lần trong 30 giây mà vẫn gọi → coi như
      // cửa sổ app không hiện được, dùng Chrome (tránh vòng gọi nhau)
      const luc = Date.now();
      this._voLan = (this._voLan || []).filter((t) => luc - t < 30000);
      if (this._voLan.length < 3) {
        this._voLan.push(luc);
        const p = spawn(VO_EXE, ['--hien'], { cwd: path.dirname(VO_EXE), detached: true, stdio: 'ignore' });
        p.on('error', (e) => {
          this._khongVo = true;
          this.nk.canh(`Không mở được cửa sổ app (${e.message}) – bảng điều khiển mở bằng Chrome như cũ`);
          this.moBang();
        });
        p.unref();
        return;
      }
      this._khongVo = true;
      this.nk.canh('Cửa sổ app không hiện được – bảng điều khiển mở bằng Chrome như cũ');
    }
    const td = timTrinhDuyet();
    if (!td) return this.nk.baoLoi('Máy chưa có Chrome / Edge để mở bảng điều khiển');
    spawn(td.exe, [`--user-data-dir=${P.BANG}`, `--app=${this.may.diaChi()}`, '--window-size=1500,960', '--no-first-run', '--no-default-browser-check'], { detached: true, stdio: 'ignore' }).unref();
  }

  // ---------------- dữ liệu ----------------
  async napDuLieu() {
    // dữ liệu app đã ghi trong lúc chạy (số biên nhận VBDLIS cấp, TB bộ máy tách vì chủ có nhiều hồ sơ) đè lên dữ liệu file
    const sua = new Map();
    const tbMoi = [];
    for (const [so, s] of Object.entries(this.tt)) {
      if (s.moi) tbMoi.push({ ...s.moi, ...(s.sua || {}), so });
      else if (s.sua) sua.set(so, s.sua);
    }
    const dvNap = this.caiDat.donVi;
    const cd = this.cd;
    const kieuDaLam = new Map(dvNap === 'bl' ? Object.entries(this.tt).map(([so, s]) => [so, this._kieuDaLam(s)]).filter((x) => x[1]) : []);
    const coGt = new Set(Object.keys(this.tt).filter((so) => this.tt[so].coGt));
    const kq = await this.dv.nap({ file: cd.fileDuLieu, thuMucFile: cd.thuMucFile, sua, tbMoi, kieuDaLam, coGt });
    if (dvNap !== this.caiDat.donVi) return; // vừa đổi đơn vị trong lúc đọc file
    for (const t of kq.tb) { this._coTt(t); this._dauTuFile(t); if (t.coGt) this.ttTb(t.so).coGt = true; }
    this.luuTt();
    this._datChe(kq.tb);
    if (kq.trang) this.nk.tin(`File Excel: đọc trang tính “${kq.trang}”`);
    this.duLieu = { file: cd.fileDuLieu, thuMucFile: cd.thuMucFile, ...kq };
    for (const t of kq.tb) if (this.kieuLam(t) === 'vy') this._boChoKy(t);
    for (const L of this.luong) if (L.kho) L.kho.capNhat();
    const th = kq.tongHop || {};
    this.nk.tin(`Nạp dữ liệu: ${kq.tb.length} TB · lỗi cứng ${th.loiCung || 0} · chuẩn hoá ${th.chuanHoa || 0} · cảnh báo ${th.canhBao || 0}`);
    this.phatAnh();
  }

  // Việt Yên: TB ⏸ vì file chưa ký số, nay thư mục đã có bản khác → bỏ ⏸, làm tiếp từ chỗ dở (như Bắc Lũng)
  _boChoKy(t) {
    const s = this.ttTb(t.so);
    const hoan = (s.dau || {}).hoan;
    if (!hoan || !CHUA_KY.test(hoan.lyDo || '') || !coFileMoi(t, s)) return;
    const { hoan: bo, ...dau } = s.dau;
    delete s.fileKy;
    Object.assign(s, { dau }, this._ttHien(dau, t), { luc: thoiDiem() });
    this.luuTt();
    this.nk.tin('Đã có file mới – bỏ chờ, làm tiếp từ chỗ dở', { tb: t.so });
    if (this.dk.dangChay && this._duocChay(t.so) && !t.loiCung && !this.hangCho.includes(t.so) && !this.luong.some((L) => (L.nhom || []).includes(t.so))) this.hangCho.push(t.so);
  }

  // lượt này chỉ chạy các TB đã chọn (dk.chi) → TB khác không vào hàng chờ
  _duocChay(so) { return !this.dk.chi || this.dk.chi.has(so); }

  // đổi sang file dữ liệu khác: chọn TB của đợt cũ không còn đúng
  _doiFile(f) {
    if (f !== this.cd.fileDuLieu && (this.cd.chon || []).length) { this.cd.chon = []; this.nk.tin('Đổi file dữ liệu – bỏ các TB đã chọn'); }
    this.cd.fileDuLieu = f;
  }

  ttTb(so) { return this.tt[so] || (this.tt[so] = { trangThai: 'chua' }); }

  datTt(so, gt) {
    const t = this.ttTb(so);
    const vuong = gt.trangThai !== t.trangThai && ['kiem-tay', 'loi'].includes(gt.trangThai);
    Object.assign(t, gt);
    if (vuong) this._chupLoi(so);
    this.luuTt();
    this.phatAnh();
  }

  // TB vừa vướng lúc đang chạy → chụp trang của luồng (xem lại bằng chuột phải trên bảng TB)
  _chupLoi(so) {
    const L = this.dk && this.dk.dangChay && this.luong.find((x) => (x.nhom || []).includes(so) || x.tb === so);
    const trang = L && L.dt.trang;
    if (!trang || trang.dong) return;
    const file = path.join(P.ANH_LOI, `TB${String(so).replace(/[^\w.-]/g, '_')}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`);
    trang.chupAnh(file).then(() => { this.ttTb(so).anhLoi = file; this.luuTt(); this.phatAnh(); }).catch(() => {});
  }

  _donAnhLoi() {
    try {
      for (const f of fs.readdirSync(P.ANH_LOI)) {
        const p = path.join(P.ANH_LOI, f);
        if (/^TB.*\.png$/.test(f) && Date.now() - fs.statSync(p).mtimeMs > 14 * 864e5) fs.unlinkSync(p);
      }
    } catch {}
  }

  // kết quả các TB → file Excel cạnh file dữ liệu – các trang tính: lib/bao-cao.js (04.12-42: hai trang đầu theo mẫu “Danh sách không có GCN”,
  // có họ tên chủ như mẫu, không số giấy tờ)
  xuatKetQua() {
    if (!this.duLieu.tb.length) throw new Error('Chưa có dữ liệu.');
    const buf = taoXlsx(taoBaoCao({ tenDonVi: this.dv.ten, maXa: this.dv.maXa, file: path.basename(this.duLieu.file), cheDo: this.caiDat.cheDo, tb: this.duLieu.tb, hien: this.anh().tb, dauCua: (so) => this.ttTb(so).dau, che: (s) => this.nk.che(s) }));
    const goc = path.join(path.dirname(this.duLieu.file), tenBaoCao(this.dv.ten));
    // xuất lần nữa trong ngày: ghi file thứ hai “(2)”, “(3)”…, không đè file có thể đang mở trong Excel
    for (let i = 1; i <= 99; i++) {
      const file = `${goc}${i > 1 ? ` (${i})` : ''}.xlsx`;
      try {
        fs.writeFileSync(file, buf, { flag: 'wx' });
      } catch (e) {
        if (e.code === 'EEXIST') continue;
        throw new Error(`Không ghi được file báo cáo (${e.code || e.message}): ${file}`);
      }
      this.nk.tin('Đã xuất báo cáo Excel: ' + file);
      return file;
    }
    throw new Error('Hôm nay đã xuất 99 file báo cáo trong thư mục đợt – xóa bớt rồi bấm lại.');
  }

  // xếp cửa sổ Chrome các luồng thành lưới trên màn hình
  async xepCuaSo() {
    const ds = this.luong.filter((L) => L.dt.dangNoi());
    if (!ds.length) throw new Error('Chưa mở Chrome luồng nào.');
    const trang0 = await ds[0].dt.layTrang();
    const m = await trang0.chay(() => ({ x: screen.availLeft || 0, y: screen.availTop || 0, w: screen.availWidth, h: screen.availHeight }));
    const cot = Math.ceil(Math.sqrt(ds.length));
    const hang = Math.ceil(ds.length / cot);
    // cửa sổ hẹp quá thì trang VBDLIS đổi sang bố cục điện thoại → giữ rộng tối thiểu 1200 × 700, không đủ chỗ thì xếp so le
    const w = Math.floor(Math.max(m.w / cot, Math.min(1200, m.w)));
    const h = Math.floor(Math.max(m.h / hang, Math.min(700, m.h)));
    const vt = (k, n, dai, co) => (n > 1 ? Math.round(k * (dai - co) / (n - 1)) : 0);
    for (const [i, L] of ds.entries()) {
      const trang = await L.dt.layTrang();
      const { windowId } = await L.dt.cdp.send('Browser.getWindowForTarget', { targetId: trang.targetId });
      await L.dt.cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
      await L.dt.cdp.send('Browser.setWindowBounds', { windowId, bounds: {
        left: m.x + vt(i % cot, cot, m.w, w), top: m.y + vt(Math.floor(i / cot), hang, m.h, h), width: w, height: h,
      } });
      await trang.dua_len_truoc();
    }
  }

  // cờ riêng của TB lưu cùng trạng thái (bạn đặt lại ○ → làm từ bước 1, file nhận lại)
  _coTt(t) {
    const s = this.tt[t.so] || {};
    t.lamTuDau = !!s.lamTuDau;
    t.fileLuc = s.fileLuc || 0;
  }

  // cột Tiến độ trong file (tiện ích xuất / bạn ghi) → dấu ban đầu, TB hiện đúng bước ngay (chỉ khi app chưa có dấu nào thật, bạn chưa đặt lại Bước 1)
  _dauTuFile(t) {
    if (t.lamTuDau || this.luong.some((L) => (L.nhom || []).includes(t.so))) return;
    const s = this.ttTb(t.so);
    if (this.kieuLam(t) !== 'vy') {
      const d = dauCua(t, s.dau);
      if (d === s.dau || (Buoc.rong(d) && Buoc.rong(s.dau)) || ['kiem-tay', 'bo-qua'].includes(s.trangThai)) return;
      s.dau = d;
      Object.assign(s, this._ttHien(d, t));
      return;
    }
    if (!t.dauFile || !Object.keys(t.dauFile).length || Object.keys(s.dau || {}).length || s.trangThai !== 'chua') return;
    s.dau = t.dauFile;
    if (this.caiDat.donVi === 'bl') s.kieu = 'vy';
    Object.assign(s, this._ttHien(s.dau, t));
  }

  // dấu tiến độ → { trangThai, buoc, vanDe } để hiện lúc không chạy (“đang làm” → chưa xong, hiện là ◐ Đang dở)
  _ttHien(dau, t) {
    const x = this.qtCua(t).trangThaiTuDau(dau);
    return { trangThai: x.trangThai === 'dang' ? 'chua' : x.trangThai, buoc: x.buoc || '', vanDe: x.vanDe || '' };
  }

  // ---------- “Khôi phục tiến độ từ bản sao lưu” (bạn 03/12, sau lần 113 TB ✓ bị đổi về Bước 2 lúc 21:32) ----------
  // Chỉ TB của đợt đang nạp (chưa nạp đợt nào: mọi TB). Hai luật giữ an toàn:
  //   – TB bây giờ đã tiếp nhận mà bản sao chưa → giữ nguyên (trả về “chưa làm” thì app tiếp nhận lại = hồ sơ trùng trên VBDLIS);
  //   – chiTien (mặc định): chỉ lấy TB mà bản sao đi xa hơn bây giờ (Xong > Bước 5 … Bước 1) – không lùi TB nào.
  _ttGon(s) {
    const { giao, ...d } = (s && s.dau) || {};
    const tt = !s || ['dang', 'cho-ban'].includes(s.trangThai) ? 'chua' : s.trangThai;
    return JSON.stringify([tt, d]);
  }

  _daNhan(s) {
    const d = (s && s.dau) || {};
    return !!(s && (s.moi || (s.sua && s.sua.soBienNhan))) || ['tn', 'tnClick', 'sbn', 'cv', 'don', 'ld', 'kd', 'kq', 'quet', 'trk', 'tra', 'xong'].some((k) => d[k]);
  }

  // 'xong' | 'hoan' | 'b1'…'b5' như ô Trạng thái của bảng; hang: Xong = 6, còn lại theo bước (⏸ tính theo bước đang đứng)
  _nhomTt(so, s) {
    const t = this.duLieu.tb.find((x) => x.so === so) || { so };
    const vy = this.caiDat.donVi === 'vy' || (s && s.kieu === 'vy');
    const b = Buoc.buocTu((s && s.dau) || {}, t, vy);
    const ma = s && s.trangThai === 'xong' ? 'xong' : s && s.trangThai === 'kiem-tay' ? 'hoan' : 'b' + b;
    return { ma, hang: ma === 'xong' ? 6 : b };
  }

  _tbKhoiPhuc(bak) {
    if (this.duLieu.tb.length) return this.duLieu.tb.map((t) => t.so);
    return [...new Set([...Object.keys(this.tt), ...Object.keys(bak)])];
  }

  _demTt(tb, ds) {
    const o = {};
    for (const so of ds) {
      const { ma } = this._nhomTt(so, tb[so]);
      o[ma] = (o[ma] || 0) + 1;
    }
    return o;
  }

  // → { doi: [số TB sẽ đổi], giu: [số TB giữ vì đã tiếp nhận sau bản này], lui: [TB bản sao kém hơn, chiTien bỏ qua] }
  _keHoachKhoiPhuc(bak, chiTien) {
    const doi = [];
    const giu = [];
    const lui = [];
    for (const so of this._tbKhoiPhuc(bak)) {
      const c = this.tt[so];
      const b = bak[so];
      if (this._ttGon(c) === this._ttGon(b)) continue;
      if (this._daNhan(c) && !this._daNhan(b)) { giu.push(so); continue; }
      if (chiTien && this._nhomTt(so, b).hang <= this._nhomTt(so, c).hang) { lui.push(so); continue; }
      doi.push(so);
    }
    return { doi, giu, lui };
  }

  dsSaoLuu() {
    const ds = this._tbKhoiPhuc({});
    const ban = this.kho.dsBan().map((b) => {
      const k1 = this._keHoachKhoiPhuc(b.d.tb, true);
      const k0 = this._keHoachKhoiPhuc(b.d.tb, false);
      return { ten: b.ten, luc: hienLuc(b.luc), loai: b.loai, dem: this._demTt(b.d.tb, this._tbKhoiPhuc(b.d.tb)), tien: { doi: k1.doi.length, giu: k1.giu.length, lui: k1.lui.length }, het: { doi: k0.doi.length, giu: k0.giu.length } };
    });
    return { hien: this._demTt(this.tt, ds), coDot: !!this.duLieu.tb.length, ds: ban };
  }

  async khoiPhuc(ten, chiTien) {
    if (this.dk.dangChay) throw new Error('Đang chạy – bấm Dừng (chờ dừng hẳn) rồi mới khôi phục tiến độ.');
    const bak = this.kho.docBan(ten).tb;
    const k = this._keHoachKhoiPhuc(bak, chiTien);
    if (!k.doi.length) throw new Error(`Bản này không có TB nào để đổi${k.giu.length ? ` (${k.giu.length} TB giữ nguyên: bản này còn ở Bước 1, trả về thì app tiếp nhận lại)` : ''}${k.lui.length ? ` – ${k.lui.length} TB ở bản này kém hơn bây giờ; muốn lùi cả các TB đó thì bỏ tích “Không lùi TB nào”` : ''}.`);
    const luc = hienLuc(Number(this.kho.dsBan().find((b) => b.ten === ten)?.luc) || Date.now());
    const giuTen = this.kho.giuTruoc({ donVi: this.caiDat.donVi, tb: this.tt, lichSuMs: this.lichSuMs.slice(-50) });
    for (const so of k.doi) {
      const b = bak[so];
      if (!b) { delete this.tt[so]; continue; }
      const s = structuredClone(b);
      if (['dang', 'cho-ban'].includes(s.trangThai)) s.trangThai = 'chua';
      this.tt[so] = s;
    }
    const nghi = this.nghi;
    this.nghi = '';
    this.ghiTtNgay();
    this.nk.tin(`Khôi phục tiến độ: ${k.doi.length} TB về như bản lúc ${luc}${k.giu.length ? `, giữ ${k.giu.length} TB (bản này còn ở Bước 1, bây giờ đã qua tiếp nhận)` : ''}${k.lui.length ? `, bỏ qua ${k.lui.length} TB bây giờ đã đi xa hơn` : ''} – tiến độ trước khi khôi phục giữ ở sao-luu\\${giuTen}${nghi ? ' (bỏ thanh đỏ “Chưa cho chạy”)' : ''}`);
    if (this.duLieu.file) await this.napDuLieu().catch((e) => this.nk.baoLoi('Nạp lại dữ liệu sau khi khôi phục lỗi: ' + e.message));
    // trang VBDLIS của luồng còn nhớ dấu cũ (bản bộ máy đã gửi app) → tải lại để bộ máy lấy đúng tiến độ vừa khôi phục
    this._taiLaiTrangLuong().catch(() => {});
    this.phatAnh();
    return { doi: k.doi.length, giu: k.giu.length, lui: k.lui.length, luc, giuTen };
  }

  async _taiLaiTrangLuong() {
    let n = 0;
    await Promise.all(this.luong.map(async (L) => {
      try {
        if (L.chay || !(await L.dt.noi({ moiNeuChuaCo: false }))) return;
        const trang = await L.dt.layTrang();
        await trang.taiLai(30000);
        n++;
      } catch {}
    }));
    if (n) this.nk.tin(`Đã tải lại trang VBDLIS của ${n} luồng (lấy tiến độ vừa khôi phục)`);
  }

  // file sao lưu tiến độ của tiện ích (tien-do-vbdlis-….json) / cấu hình tab Trường: bổ sung phần app chưa có, không đè phần app đã ghi
  napTienDo(file) {
    const j = docJson(file, null);
    if (!j || !/^vbdlis-(tien-do|cau-hinh-truong)$/.test(j.loai || '')) throw new Error('Không phải file tiến độ (tien-do-vbdlis-….json) hay cấu hình tab Trường của tiện ích.');
    let tb = 0;
    if (j.loai === 'vbdlis-tien-do') {
      const dv = j.donVi === 'bl' ? 'bl' : 'vy';
      if (dv !== this.caiDat.donVi) throw new Error(`File này là tiến độ của ${DON_VI[dv].ten} – đổi ô Xã/Phường rồi nạp lại.`);
      if (dv === 'bl') throw new Error('Xã Bắc Lũng: app đã tự đọc tiến độ trong cột Tiến độ của file dữ liệu – không nạp file này.');
      for (const [so, v] of Object.entries(j.tienDo || {})) {
        if (!v || typeof v !== 'object') continue;
        const s = this.ttTb(String(so));
        if (Object.keys(s.dau || {}).length) continue;
        s.dau = v;
        Object.assign(s, this._ttHien(v), { luc: thoiDiem() });
        tb++;
      }
      this.ghiTtNgay();
    }
    const chung = bangChung();
    const mau = { ...(chung.doc('tbTpl') || {}) };
    const xoa = chung.doc('tbTplDel') || {};
    let them = 0;
    for (const [k, t] of Object.entries(j.mauTruong || {})) {
      if (/^(__proto__|constructor|prototype)$/.test(k) || !t || typeof t !== 'object' || t.key !== k || !Array.isArray(t.items) || mau[k] || (xoa[k] && xoa[k] >= (t.at || 0))) continue;
      if (!/^(w:|d:|chu|thua|donDK|giayTo|bienNhan)/.test(k)) continue;
      mau[k] = { ...t, btns: t.btns || [] };
      them++;
    }
    if (them) chung.ghi('tbTpl', mau, null);
    this.nk.tin(`Nạp từ tiện ích: tiến độ ${tb} TB, ${them} mẫu tab Trường`);
    this.phatAnh();
    return { tb, mau: them };
  }

  // che tên người, số giấy tờ trong tệp nhật ký (trên màn hình vẫn thấy)
  _datChe(ds) {
    const ten = [...new Set(ds.flatMap((t) => [t.nguoiNop, ...(t.chu || [])]).map((p) => (p && p.hoTen) || '').filter((x) => x.length > 3))].sort((a, b) => b.length - a.length);
    const re = ten.length ? new RegExp(ten.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+')).join('|'), 'giu') : null;
    this.nk.che = (s) => (re ? String(s).replace(re, '[tên]') : String(s)).replace(/(?<!\d)\d{8}(\d{4})(?!\d)/g, '…$1');
  }

  ghiTtNgay() {
    this.kho.luu({ donVi: this.caiDat.donVi, tb: this.tt, lichSuMs: this.lichSuMs.slice(-50), ...(this.nghi ? { nghi: this.nghi } : {}) }, { khongTia: !!this.nghi });
    if (this.kho.loiSao && !this._baoSao) { this._baoSao = true; this.nk.canh('Không ghi được bản sao tiến độ (file chính vẫn lưu): ' + this.kho.loiSao); }
  }

  // gộp các lần đổi liền nhau (≤ 0,4 giây); không dời hẹn cũ – đổi liên tục vẫn được lưu
  luuTt() {
    if (this._luu) return;
    this._luu = setTimeout(() => {
      this._luu = null;
      try { this.ghiTtNgay(); } catch (e) { this.nk.baoLoi('Không lưu được tiến độ: ' + e.message); }
    }, 400);
  }

  luuCaiDat() { ghiJson(P.CAI_DAT, this.caiDat); }

  // ---------------- luồng / phiên ----------------
  async kiemPhien() {
    this._kiemCuoi = Date.now();
    const qt = this.quyTrinh();
    const cd = this.cd;
    await Promise.all([...this.luong].map(async (L) => {
      if (L.chay || ['dang-chay', 'cho-ban', 'tam-dung'].includes(L.trangThai)) return;
      try {
        const ok = await L.dt.noi({ moiNeuChuaCo: false });
        if (!ok) { Object.assign(L, { trangThai: 'chua-mo', cong: '', taiKhoan: '', dangNhap: false, ghiChu: L.loiDung ? L.ghiChu : '' }); return; }
        L.cong = L.dt.cong;
        const trang = await L.dt.layTrang();
        const ts = { cheDo: this.caiDat.cheDo, caiDat: this._caiDatQt(), cv: cd.cv, ld: cd.ld, vaiTro: L.vaiTro };
        const kq = L.vaiTro === 'ld' ? await kiemPhienChung(trang, ts) : await qt.kiemPhien(trang, ts);
        if (L.chay) return; // vừa vào chạy trong lúc kiểm
        L.dangNhap = !!kq.dangNhap;
        L.taiKhoan = kq.taiKhoan || '';
        L.trangThai = L.loiDung ? 'loi' : kq.dangNhap ? 'san-sang' : 'chua-dang-nhap';
        if (!L.loiDung) L.ghiChu = kq.ghiChu || '';
        if (!L.loiDung && L.dnHai && Date.now() - L.dnHai < 90000 && /trang đăng nhập/.test(L.ghiChu)) L.ghiChu = 'VBDLIS hỏi mã xác thực hai bước – nhập mã Google Authenticator trong cửa sổ này'; // [app] 06.12-13
        // [app] 06.12-11: đang ở trang đăng nhập mà bạn đã lưu mật khẩu → tự đăng nhập (không chờ), xong kiểm lại
        if (!kq.dangNhap && /trang đăng nhập/.test(kq.ghiChu || '')) this._tuDangNhap(L, trang).then((ok) => ok && setTimeout(() => this.kiemPhien().catch(() => {}), 3000)).catch(() => {});
        if (kq.dangNhap && this.caiDat.cheDo !== 'thu') {
          // hai tab VBDLIS trong cùng cửa sổ: trang đá văng phiên của nhau
          const { targetInfos } = await L.dt.cdp.send('Target.getTargets');
          const n = targetInfos.filter((t) => t.type === 'page' && /^https:\/\/bgi\.mplis\.gov\.vn/i.test(t.url)).length;
          if (n > 1) Object.assign(L, { dangNhap: false, trangThai: 'chua-dang-nhap', ghiChu: `có ${n} tab VBDLIS trong cửa sổ này – đóng bớt, chỉ để 1 tab (nhiều tab sẽ văng phiên)` });
        }
      } catch (e) {
        if (L.chay) return;
        L.trangThai = 'loi';
        L.ghiChu = e.message;
      }
    }));
    this.phatAnh();
  }

  // cài đặt đưa cho quy trình Bắc Lũng (giữ tên ô cũ blCV / blLD)
  _caiDatQt() { return { ...this.caiDat, blCV: this.caiDat.dv.bl.cv || '', blLD: this.caiDat.dv.bl.ld || '' }; }

  async moLuong(ten) {
    this._taoLuong();
    await Promise.all(this.luong.filter((L) => !L.chay && (!ten || L.ten === ten)).map(async (L) => {
      try {
        L.loiDung = false;
        L.ngan = 0;
        await L.dt.noi();
        if (!L.bo) await L.dt.veTrangLamViec();
        if (L.bo) { await this._dongLuong(L); return; } // bạn đã bớt luồng này trong lúc Chrome đang mở
        L.cong = L.dt.cong;
        this.nk.tin(`Mở Chrome luồng ${L.ten} (cổng ${L.cong}) – đăng nhập VBDLIS trong cửa sổ này`, { luong: L.ten });
      } catch (e) {
        if (L.bo) { await this._dongLuong(L); return; }
        L.trangThai = 'loi';
        L.ghiChu = e.message;
        this.nk.baoLoi(e.message, { luong: L.ten });
      }
    }));
    await this.kiemPhien();
  }

  async hienLuong(ten) {
    const L = this.luong.find((x) => x.ten === ten);
    if (!L) return;
    if (!L.chay && (L.trangThai === 'chua-mo' || L.loiDung || !L.dt.dangNoi())) await this.moLuong(ten); // mở / mở lại luồng này → vào làm cùng
    await L.dt.noi();
    const trang = await L.dt.layTrang();
    try {
      const { windowId } = await L.dt.cdp.send('Browser.getWindowForTarget', { targetId: trang.targetId });
      await L.dt.cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
    } catch {}
    await trang.dua_len_truoc();
  }

  // [app] 06.12-11 (bạn: “web nó hay đăng xuất tài khoản của tôi ra tôi muốn là app tự điền tài khoản mật khẩu”): cửa sổ của luồng ở trang đăng nhập
  // VBDLIS mà bạn đã lưu mật khẩu cho vai trò của luồng (chuyên viên / lãnh đạo) → điền tên đăng nhập (Cài đặt) + mật khẩu, tích “Ghi nhớ đăng nhập”, bấm
  // Đăng nhập. Trang có Google reCAPTCHA: thường tự qua; hiện bảng chọn ảnh thì app chờ bạn (không tự làm). Một tài khoản mỗi lúc chỉ một luồng
  // đăng nhập, mỗi luồng tối đa 1 lần / 45 giây. VBDLIS báo sai mật khẩu / tài khoản bị khoá → thôi hẳn với tài khoản đó tới khi bạn lưu lại mật khẩu;
  // 3 lần liền chưa vào được (lỗi app không đọc ra) → thôi, báo bạn, sau đó 1 giờ thử 1 lần (đăng nhập sai nhiều lần có thể bị khoá tài khoản).
  // Chế độ Thử không dùng. true = đã vào được VBDLIS
  // [app] 06.12-13 (VBDLIS thật 06/12 17:58: mật khẩu đúng, VBDLIS hỏi tiếp “Xác thực hai bước” – app đếm nhầm thành 3 lần hỏng): màn hình mã
  // xác thực (Google Authenticator) → không tính là hỏng (tên + mật khẩu đã đúng), báo bạn nhập mã trong cửa sổ luồng (10 phút một lần mỗi tài khoản),
  // đưa cửa sổ lên. App không nhập mã. Đọc trang tối đa 5 giây / lần mỗi luồng
  async _tuDangNhap(L, trang) {
    const vt = L.vaiTro === 'ld' ? 'ld' : 'cv';
    const ten = String(this.cd[vt] || '').trim();
    const ma = (this.cd.mk || {})[vt];
    if (!ten || !ma || this.thoat || this.caiDat.cheDo !== 'that') return false;
    this.dnSai = this.dnSai || {};
    this.dnHong = this.dnHong || {};
    this.dnKhoa = this.dnKhoa || {};
    if (this.dnSai[vt]) return false; // sai mật khẩu: chờ bạn lưu lại
    const ng = { luong: L.ten };
    const luc = Date.now();
    if (L.dnCuoi && luc - L.dnCuoi < 45000) return false;
    if (L.dnDoc && luc - L.dnDoc < 5000) return false;
    L.dnDoc = luc;
    const sai = (loi) => {
      this.dnSai[vt] = loi;
      this.nk.baoLoi(`VBDLIS báo “${loi}” khi app tự đăng nhập ${ten} – app thôi tự đăng nhập tài khoản này; lưu lại mật khẩu đúng ở Cài đặt`, ng);
      this.bao(`Tự đăng nhập không được – ${this.dv.ten}`, `VBDLIS báo: ${loi}. Lưu lại mật khẩu đúng ở trang Cài đặt của app`, { the: 'dn-sai' });
      this.phatAnh();
    };
    const choBan = () => {
      if (L.dnAnh && luc - L.dnAnh < 5 * 60000) return;
      L.dnAnh = luc;
      this.nk.canh('VBDLIS cần bạn xác nhận “không phải người máy” lúc đăng nhập – làm trong cửa sổ này, app chạy tiếp', ng);
      this.bao(`${L.ten} cần bạn – ${this.dv.ten}`, 'VBDLIS cần bạn xác nhận lúc đăng nhập', { the: 'dn-' + L.ten });
      this.hienLuong(L.ten).catch(() => {});
    };
    const choMa = () => {
      L.dnHai = Date.now();
      delete this.dnHong[vt]; // tới được bước này = tên + mật khẩu đúng
      this.dnMa = this.dnMa || {};
      if (this.dnMa[vt] && Date.now() - this.dnMa[vt] < 10 * 60000) return;
      this.dnMa[vt] = Date.now();
      this.nk.canh(`VBDLIS hỏi mã xác thực hai bước (Google Authenticator) – bạn nhập mã trong cửa sổ luồng ${L.ten} (luồng nào hỏi thì nhập ở luồng đó); tích “Ghi nhớ thiết bị trong 24 giờ” thì 24 giờ đó VBDLIS không hỏi lại, app tự đăng nhập lại được`, ng);
      this.bao(`Cần mã xác thực – ${this.dv.ten}`, `VBDLIS hỏi mã Google Authenticator ở ${L.ten} – nhập mã trong cửa sổ của luồng`, { the: 'dn-ma' });
      this.hienLuong(L.ten).catch(() => {});
      this.phatAnh();
    };
    let f = null;
    try {
      trang = trang || (await L.dt.layTrang());
      f = await trang.chay(DN_DOC, [DN_HOST], { thoiGian: 5000 });
    } catch { return false; }
    if (!f || !f.dung) return false;
    if (f.hai) { choMa(); return false; }
    if (!f.form) return false;
    if (f.anh) { choBan(); return false; }
    const hong = this.dnHong[vt];
    if (hong && hong.n >= 3 && Date.now() - hong.luc < 60 * 60000) return false;
    if (this.dnKhoa[vt] || this.dnSai[vt]) return false; // luồng khác đang đăng nhập tài khoản này
    let daBam = false, xong = false, cho = false;
    this.dnKhoa[vt] = L.ten;
    try {
      if (f.loi && hong) { sai(f.loi); return false; } // lỗi còn trên trang sau lần app điền
      const mk = await matKhau.giaiMa(ma);
      if (!mk) return false;
      L.dnCuoi = Date.now();
      daBam = true;
      this.nk.tin(`VBDLIS đã đăng xuất – tự đăng nhập lại tài khoản ${ten}`, ng);
      for (const [loai, chu] of [['ten', ten], ['mk', mk]]) {
        if (!(await trang.chay(DN_CHON, [loai], { thoiGian: 5000 }))) throw new Error(`không chọn được ô ${loai === 'mk' ? 'Mật khẩu' : 'Tên đăng nhập'}`);
        await trang.send('Input.insertText', { text: chu }, 5000);
      }
      const v = await trang.chay(DN_DA_DIEN, [ten, mk.length], { thoiGian: 5000 });
      if (!v || !v.ten || !v.mk) throw new Error('điền xong mà ô chưa nhận chữ');
      if (!(await trang.chay(DN_BAM, [], { thoiGian: 5000 }))) throw new Error('không thấy nút Đăng nhập');
      // chờ rời trang đăng nhập (tối đa 25 giây)
      for (let i = 0; i < 50 && !this.thoat; i++) {
        await ngu(500);
        const h = await trang.chay(() => location.hostname, [], { thoiGian: 3000 }).catch(() => '');
        if (!h) continue; // đang chuyển trang
        if (h !== DN_HOST) {
          xong = true;
          delete this.dnHong[vt];
          this.nk.tin(`Đã tự đăng nhập lại (${ten})`, ng);
          this.phatAnh();
          return true;
        }
        const g = await trang.chay(DN_DOC, [DN_HOST], { thoiGian: 3000 }).catch(() => null);
        if (g && g.hai) {
          cho = true;
          this.nk.tin(`Đã điền đúng tên + mật khẩu (${ten}) – VBDLIS hỏi tiếp mã xác thực hai bước`, ng);
          choMa();
          return false;
        }
        if (g && g.loi) { sai(g.loi); return false; }
        if (g && g.anh) { cho = true; choBan(); return false; }
      }
      this.nk.canh('Đã điền và bấm Đăng nhập mà 25 giây chưa vào được VBDLIS – lát nữa app thử lại', ng);
      return false;
    } catch (e) {
      this.nk.canh('Chưa tự đăng nhập được: ' + e.message, ng);
      return false;
    } finally {
      delete this.dnKhoa[vt];
      if (daBam && !xong && !cho && !this.dnSai[vt]) {
        const n = ((this.dnHong[vt] || {}).n || 0) + 1;
        this.dnHong[vt] = { n, luc: Date.now() };
        if (n >= 3) {
          this.nk.canh(`Tự đăng nhập ${n} lần liền chưa vào được VBDLIS (${ten}) – app thôi, 1 giờ nữa thử lại 1 lần; bạn đăng nhập tay trong cửa sổ luồng, hoặc lưu lại mật khẩu ở Cài đặt để app thử ngay`, ng);
          this.bao(`${L.ten} cần bạn đăng nhập – ${this.dv.ten}`, `Tự đăng nhập ${n} lần liền chưa vào được VBDLIS – đăng nhập tay trong cửa sổ của luồng này`, { the: 'dn-' + L.ten });
          this.phatAnh();
        }
      }
    }
  }

  // [app] 06.12-11: lưu / xoá mật khẩu VBDLIS của tài khoản chuyên viên / lãnh đạo (mã hoá bằng Windows, xem lib/mat-khau.js)
  async luuMatKhau(vaiTro, mk) {
    const vt = vaiTro === 'ld' ? 'ld' : vaiTro === 'cv' ? 'cv' : '';
    if (!vt) throw new Error('vai trò không hợp lệ');
    mk = String(mk || '');
    if (mk.length > 200) throw new Error('mật khẩu quá dài');
    const cd = this.cd;
    const mkCu = { ...(cd.mk || {}) };
    if (!mk) delete mkCu[vt];
    else {
      if (!String(cd[vt] || '').trim()) throw new Error(`Chưa có tên đăng nhập ${vt === 'ld' ? 'lãnh đạo' : 'chuyên viên'} – gõ tên đăng nhập rồi bấm “Lưu cài đặt” trước.`);
      mkCu[vt] = await matKhau.maHoa(mk);
    }
    cd.mk = mkCu;
    this.luuCaiDat();
    if (this.dnSai) delete this.dnSai[vt];
    if (this.dnHong) delete this.dnHong[vt];
    for (const L of this.luong) if ((L.vaiTro === 'ld' ? 'ld' : 'cv') === vt) L.dnCuoi = 0;
    this.nk.tin(mk ? `Đã lưu mật khẩu ${vt === 'ld' ? 'lãnh đạo' : 'chuyên viên'} (mã hoá) – VBDLIS đăng xuất thì app tự đăng nhập lại` : `Đã xoá mật khẩu ${vt === 'ld' ? 'lãnh đạo' : 'chuyên viên'} – app thôi tự đăng nhập tài khoản này`);
    this.phatAnh();
    if (mk) setTimeout(() => this.kiemPhien().catch(() => {}), 500); // cửa sổ nào đang ở trang đăng nhập thì vào luôn
    return {};
  }

  async _dongLuong(L) {
    await this.captcha.dung(L.captchaKey || `${this.caiDat.donVi}:${L.ten}`);
    await L.dt.dong();
    Object.assign(L, { trangThai: 'chua-mo', cong: '', taiKhoan: '', dangNhap: false, ghiChu: '' });
  }

  // [app] 06.12-09 (bạn: “thêm nút đóng … đóng tất cả – để khi nào tôi tắt máy đỡ phải đóng từng app chrome”): đóng hẳn cửa sổ Chrome của một
  // luồng (ten) hoặc mọi luồng. Thoát app vẫn để Chrome mở như cũ; phiên đăng nhập nằm trong hồ sơ Chrome của luồng, lần sau bấm Mở là mở lại.
  // Luồng đang chạy thì không đóng (bấm Tắt ở luồng đó / Dừng an toàn trước).
  async dongChrome(ten, dungTruoc = false) {
    // [app] 06.12-10 (ý 2): bấm “Đóng tất cả” lúc đang chạy → dừng an toàn (các luồng làm xong bước đang dở), dừng hẳn thì đóng (_xetHet → _sauKhiDung)
    if (!ten && this.dk.dangChay) {
      if (!dungTruoc) throw new Error('Đang chạy – bấm “Dừng an toàn”, chờ dừng hẳn rồi mới Đóng tất cả.');
      if (!this.dk.sauDung) this.dk.sauDung = 'dong';
      this.nk.tin('Đóng tất cả: dừng an toàn trước – các luồng làm xong bước đang dở, dừng hẳn thì đóng mọi cửa sổ Chrome');
      if (!this.dk.dungAnToan) Object.assign(this.dk, { dungAnToan: true, tamDung: false, tuTiep: 0 });
      this._xetHet();
      this.phatAnh();
      return { cho: true };
    }
    const ds = this.luong.filter((L) => !ten || L.ten === ten);
    if (ten && !ds.length) throw new Error('không có luồng ' + ten);
    const ban = ds.find((L) => L.chay);
    if (ban) throw new Error(`Luồng ${ban.ten} đang chạy – bấm “Tắt” ở luồng này hoặc “Dừng an toàn” rồi mới đóng.`);
    const dong = [];
    await Promise.all(ds.map(async (L) => {
      try {
        if (!L.dt.dangNoi() && !(await L.dt.noi({ moiNeuChuaCo: false }))) { // Chrome của luồng này không mở
          if (L.trangThai !== 'chua-mo') Object.assign(L, { trangThai: 'chua-mo', cong: '', taiKhoan: '', dangNhap: false, ghiChu: '' });
          return;
        }
        await this._dongLuong(L);
        dong.push(L.ten);
      } catch (e) {
        this.nk.canh(`Không đóng được Chrome luồng ${L.ten}: ${e.message}`, { luong: L.ten });
      }
    }));
    dong.sort();
    if (dong.length) this.nk.tin(ten ? `Đóng Chrome luồng ${ten}` : `Đóng Chrome ${dong.length} luồng: ${dong.join(', ')}`, ten ? { luong: ten } : {});
    this.phatAnh();
    return { dong: dong.length };
  }

  // thêm / bớt số Chrome (kể cả lúc đang chạy: luồng mới vào làm cùng khi đăng nhập xong; chỉ bớt được luồng không chạy)
  // them: thêm / bớt so với số HIỆN TẠI của app (bấm nhanh nhiều lần vẫn đúng số lần bấm)
  async datSoLuong(n, { mo = false, them = 0 } = {}) {
    if (them) n = this.luong.length + (them > 0 ? 1 : -1);
    n = Math.max(1, Math.min(LUONG_TOI_DA, parseInt(n, 10) || 1));
    const bo = this.luong.slice(n);
    const ban = bo.find((L) => L.chay);
    if (ban) throw new Error(`Luồng ${ban.ten} đang chạy – bấm “Dừng an toàn” trước rồi bớt Chrome.`);
    const cu = this.luong.length;
    if (n === cu) return;
    this.cd.soLuong = n;
    this.luuCaiDat();
    for (const L of bo) L.bo = true;
    this._taoLuong();
    this.nk.tin(`Số Chrome chạy song song: ${n}`);
    this.phatAnh();
    for (const L of bo) if (L.bo && L.dt.dangNoi()) await this._dongLuong(L);
    if (mo && n > cu) for (const L of this.luong.slice(cu, n)) await this.moLuong(L.ten);
  }

  async datVaiTro(ten, vaiTro) {
    const L = this.luong.find((x) => x.ten === ten);
    if (!L) throw new Error('không có luồng ' + ten);
    if (L.chay) throw new Error(`Luồng ${ten} đang chạy – dừng trước rồi đổi vai trò.`);
    const khac = vaiTro === 'ld' && this.luong.find((x) => x !== L && x.vaiTro === 'ld');
    if (khac) throw new Error(`Luồng ${khac.ten} đang là Lãnh đạo – mỗi đơn vị chỉ một luồng Lãnh đạo (hai luồng sẽ cùng mở một hồ sơ).`);
    this.cd.vaiTro = { ...(this.cd.vaiTro || {}), [ten]: vaiTro === 'ld' ? 'ld' : 'cv' };
    this.luuCaiDat();
    this._taoLuong();
    this.nk.tin(`Luồng ${ten}: vai trò ${vaiTro === 'ld' ? 'LÃNH ĐẠO (tự ký duyệt, chuyển bước 4)' : 'chuyên viên'}`);
    await this.kiemPhien();
  }

  async doiDonVi(dv) {
    if (!DON_VI[dv]) throw new Error('đơn vị lạ');
    if (dv === this.caiDat.donVi) return;
    if (this.dk.dangChay) throw new Error('Đang chạy – dừng trước rồi đổi Xã/Phường.');
    await this.captcha.dung();
    clearTimeout(this._luu);
    this._luu = null;
    this.ghiTtNgay();
    this.caiDat.donVi = dv;
    this.luuCaiDat();
    this._docTt();
    this.dk = this._dkMoi();
    this.hangCho = [];
    this._taoLuong();
    this.nk.tin('Đổi sang ' + this.dv.ten);
    this.phatAnh();
    if (this.cd.fileDuLieu) await this.napDuLieu().catch((e) => this.nk.baoLoi('Nạp dữ liệu lỗi: ' + e.message));
    await this.kiemPhien();
  }

  // ---------------- chạy ----------------
  async batDauChay() {
    if (this.dk.dangChay) return;
    if (this.nghi) throw new Error(`Tiến độ bị mất một phần: ${this.nghi}.

Xem danh sách TB và VBDLIS: TB nào đã tiếp nhận thì bấm phải → chọn đúng bước của nó (hoặc Xong, Tạm hoãn). Xong bấm “Tôi đã kiểm, cho chạy” ở thanh đỏ trên cùng.`);
    if (!this.duLieu.tb.length && !this.luong.some((L) => L.vaiTro === 'ld')) throw new Error('Chưa có dữ liệu – chọn file dữ liệu trước.');
    const tk = [this.cd.cv, this.cd.ld].map((x) => String(x || '').trim().toLowerCase());
    if (!tk[0] || !tk[1]) throw new Error(`Chưa đặt đủ tài khoản chuyên viên và lãnh đạo ${this.dv.ten} – xem tab Cài đặt.`);
    if (tk[0] === tk[1]) throw new Error('Tài khoản chuyên viên và lãnh đạo đang là cùng một tên – sửa ở tab Cài đặt.');
    if (this._dangBatDau) return;
    this._dangBatDau = true;
    try { await this._batDau(); } finally { this._dangBatDau = false; }
  }

  async _batDau() {
    for (const L of this.luong) { L.loiDung = false; L.ngan = 0; L.vaoLai = 0; L.lanLoi = 0; }
    await this.kiemPhien();
    if (this.caiDat.cheDo === 'thu') {
      // trang giả lập ở cổng của lần mở app trước → mở lại ở cổng này
      for (const L of this.luong) if (L.dt.dangNoi()) await L.dt.veTrangLamViec().catch(() => {});
      await this.kiemPhien();
    }
    const tatCa = this.luong.filter((L) => L.trangThai === 'san-sang' && !L.nghi);
    const san = tatCa.filter((L) => L.vaiTro !== 'ld');
    if (!tatCa.length && this.luong.some((L) => L.trangThai === 'san-sang' && L.nghi)) throw new Error('Các phiên đã đăng nhập đều đang tắt – bấm “Tiếp tục” ở phiên muốn chạy (mục 2 Cửa sổ Chrome).');
    if (!tatCa.length) throw new Error('Chưa luồng nào đăng nhập – bấm “Mở tất cả”, đăng nhập VBDLIS trong từng cửa sổ rồi bấm “Kiểm phiên”.');
    const chon = new Set(this.cd.chon || []);
    this._boHoanTrung(chon);
    const ds = this.duLieu.tb.filter((t) => !t.loiCung && CHAY_DUOC.has(this.ttTb(t.so).trangThai) && (!chon.size || chon.has(t.so)));
    if (chon.size && !ds.length && san.length) throw new Error(`Không TB nào trong ${chon.size} TB đã chọn cần chạy (đã xong, ⏸ hoặc lỗi dữ liệu). Chọn TB khác, hoặc bấm “Bỏ chọn” để chạy cả đợt.`);
    // TB chưa làm trước, TB lỗi lần trước làm sau
    this.hangCho = [...ds.filter((t) => this.ttTb(t.so).trangThai !== 'loi'), ...ds.filter((t) => this.ttTb(t.so).trangThai === 'loi')].map((t) => t.so);
    if (!this.hangCho.length && tatCa.length === san.length) throw new Error('Không còn TB nào cần chạy.');
    if (!san.length && this.hangCho.length) this.nk.canh('Chưa luồng chuyên viên nào sẵn sàng – chỉ luồng Lãnh đạo chạy; đăng nhập luồng chuyên viên thì luồng đó tự vào làm');
    this.dk = this._dkMoi();
    Object.assign(this.dk, { dangChay: true, dungNgay: false, batDau: Date.now(), luotNay: { tong: this.hangCho.length, xong: 0 }, daDem: new Set(), ket: new Map(), chi: chon.size ? chon : null });
    // TB đã ở ◐ trước lượt này: chỉ tính là xong khi ✓; TB ○: tính khi đã chuyển lãnh đạo
    const daLd = (t) => { const d = this.ttTb(t.so).dau; return !!(d && d.ld) || (/^buoc[345]$/.test(t.tienDo) && !t.lamTuDau); };
    this.dk.daLd = new Set(ds.filter(daLd).map((t) => t.so));
    // Việt Yên: số 033205007296 dùng chung cho chủ chỉ có CMND – không phải cùng một người
    // (TB Bắc Lũng làm như Việt Yên cũng vậy; còn TB cách cũ mang số đó thì vẫn giữ chung một luồng)
    const soChung = !this.duLieu.tb.some((t) => this.kieuLam(t) === 'cu' && [t.nguoiNop, ...(t.chu || [])].some((p) => p && p.soGiayTo === duLieuMod.CMND_THAY));
    this.cum = gomCum(this.duLieu.tb, soChung ? new Set([duLieuMod.CMND_THAY]) : undefined);
    this.chuCum = new Map();
    // cụm chỉ còn TB ◐ (chờ lãnh đạo / nhận hồ sơ bước 4): chia đều sẵn cho các luồng
    const cumLd = [...new Set(ds.map((t) => this.cum.get(t.so)))].filter((c) => ds.filter((t) => this.cum.get(t.so) === c).every((t) => this.dk.daLd.has(t.so)));
    // ưu tiên luồng đã làm cụm đó ở lượt trước (màn hình của luồng có thể còn mở dở TB), nhưng không dồn quá phần chia đều
    const luongCu = (c) => { const t = ds.find((x) => this.cum.get(x.so) === c && this.ttTb(x.so).luong); return t ? san.find((l) => l.ten === this.ttTb(t.so).luong) : null; };
    const soCum = new Map(san.map((l) => [l.ten, 0]));
    const phan = Math.ceil(cumLd.length / Math.max(1, san.length));
    const conLai = !san.length ? [] : cumLd.filter((c) => {
      const l = luongCu(c);
      if (!l || soCum.get(l.ten) >= phan) return true;
      this.chuCum.set(c, l.ten);
      soCum.set(l.ten, soCum.get(l.ten) + 1);
      return false;
    });
    for (const c of conLai) {
      const ten = [...soCum].sort((x, y) => x[1] - y[1])[0][0];
      this.chuCum.set(c, ten);
      soCum.set(ten, soCum.get(ten) + 1);
    }
    // cụm đang làm dở (đã có dấu, chưa ◐) → về luồng cũ
    for (const t of ds) {
      const c = this.cum.get(t.so);
      const l = !this.chuCum.has(c) && Object.keys(this.ttTb(t.so).dau || {}).some((k) => k !== 'giao') && luongCu(c);
      if (l) this.chuCum.set(c, l.ten);
    }
    this.nk.tin(`Bắt đầu chạy ${this.hangCho.length} TB trên ${tatCa.length} luồng (${tatCa.map((l) => l.ten + (l.vaiTro === 'ld' ? ' Lãnh đạo' : '')).join(', ')})${chon.size ? ' – chỉ TB đã chọn' : ''}`);
    this.phatAnh();
    this.soChay = 0;
    for (const L of tatCa) this._chayMot(L);
  }

  // (03/12 – bạn: “cái bước 2 mà thửa trùng hết thì tích đã xử lý hết và chuyển tiếp cho lãnh đạo”) TB bản trước đã ⏸ vì lý do này → làm tiếp trong lượt này.
  // Không đụng TB bạn đã bỏ chọn
  _boHoanTrung(chon) {
    if (this.caiDat.donVi !== 'bl') return;
    const ra = [];
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      if (t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || this.kieuLam(t) === 'vy' || !hoanTrung(t, s.dau)) continue;
      const { hoan, ...d } = s.dau;
      this.datTt(t.so, { dau: d, ...this._ttHien(d, t), luc: thoiDiem() });
      ra.push(t.so);
    }
    if (ra.length) this.nk.tin(`Bỏ tạm hoãn TB ${ra.join(', ')}: mọi thửa đã tồn tại – tích “Đã xử lý”, chuyển lãnh đạo`);
    // [app] 04.12-23: TB làm như Việt Yên
    const sang = [];
    const lai = [];
    const thuHet = []; // [app] 04.12-24
    for (const t of this.duLieu.tb) {
      const s = this.ttTb(t.so);
      if (t.loiCung || (chon.size && !chon.has(t.so)) || s.trangThai !== 'kiem-tay' || this.kieuLam(t) !== 'vy') continue;
      if (this._trungHetSangCu(t.so, true)) { sang.push(t.so); continue; }
      const h = (s.dau || {}).hoan;
      // [app] 04.12-24: mọi thửa nằm trong danh sách bỏ qua mà chưa đủ dấu tonTai (bản trước 04.12-24 chưa ghi dấu này) → bỏ ⏸, chỉ giữ lại thửa có dấu,
      // bảng điền thử lại từng thửa còn lại; thửa nào VBDLIS báo đã tồn tại thì có dấu – đủ hết mới giao cách cũ để Kết ISO “Không giải quyết”.
      // [app] 04.12-26 (trang thật 04/12 11:37 TB 11794: thửa 250/62 nằm trong danh sách bỏ qua từ lần cửa sổ thửa kẹt 10:25, chưa thử lại): không còn mốc giờ –
      // mọi TB như vậy, tối đa 2 lần mỗi TB (thuHetN)
      if (h && !h.ask && s.vanDe !== 'đổi tay' && !/^bạn /u.test(String(h.lyDo || '')) && (s.thuHetN || 0) < 2 && !s.dau.ld && !s.dau.don && (s.dau.boQua || []).length) {
        const ton = new Set((s.dau.tonTai || []).map((k) => String(k).split('|').map(idSo).join('|')));
        const bo = (s.dau.boQua || []).map(String);
        const chua = bo.filter((k) => !ton.has(k.split('|').map(idSo).join('|')));
        const ca = (t.thua || []).length > 0 && (t.thua || []).every((x) => bo.some((k) => k.split('|').map(idSo).join('|') === `${idSo(x.soTo)}|${idSo(x.soThua)}`));
        if (chua.length && ca) {
          const { hoan, ...d } = s.dau;
          const giu = bo.filter((k) => !chua.includes(k));
          if (giu.length) d.boQua = giu;
          else delete d.boQua;
          const dl = s.daLam || {};
          this.datTt(t.so, { dau: d, daLam: Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k))), ...this._ttHien(d, t), vanDe: '', thuHetN: (s.thuHetN || 0) + 1, luc: thoiDiem() });
          thuHet.push(t.so);
          continue;
        }
      }
      const lyH = h ? `${h.lyDo || ''} ${h.loi || ''}` : '';
      const cu22 = !!h && (+h.at || 0) < BAN_22 && KET_THUA_CU.test(lyH);
      const cu27 = !!h && !s.lai27 && (+h.at || 0) < BAN_27 && KET_THUA_27.test(lyH); // [app] 04.12-27
      if (!h || h.ask || s.vanDe === 'đổi tay' || !(cu22 || cu27)) continue;
      const { hoan, ...d } = s.dau;
      const dl = s.daLam || {};
      this.datTt(t.so, { dau: d, daLam: Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k))), ...this._ttHien(d, t), vanDe: '', ...(cu27 ? { lai27: 1 } : {}), luc: thoiDiem() });
      lai.push(t.so);
    }
    if (sang.length) this.nk.tin(`TB ${sang.join(', ')}: mọi thửa VBDLIS báo “Thửa đất đã tồn tại” → giao cho cách cũ: tích “Đã xử lý”, chuyển lãnh đạo (không lưu đơn); về bước 4 Kết ISO “Không giải quyết”, Trả hồ sơ`);
    if (thuHet.length) this.nk.tin(`Bỏ tạm hoãn TB ${thuHet.join(', ')}: mọi thửa bị bỏ qua nhưng chưa chắc VBDLIS báo “Thửa đất đã tồn tại” với từng thửa – thử lại hết các thửa; thửa nào cũng báo đã tồn tại mới chuyển lãnh đạo, Kết ISO “Không giải quyết”`);
    if (lai.length) this.nk.tin(`Bỏ tạm hoãn TB ${lai.join(', ')} (⏸ ở cửa sổ thửa: “cửa sổ thửa chưa đóng” / “bấm Lưu 3 lần” – thửa đã tồn tại mà bảng tưởng lưu hỏng, hộp báo chưa kịp hiện chữ) – làm lại bằng bản đã sửa`);
  }

  // [app] 04.12-23 (bạn 04/12 11:1x: “hồ sơ mà có 5 thửa mà 5 thửa đều trùng hết thì hãy đóng và chuyển tiếp cho lãnh đạo xong đánh dấu số biên nhận đó
  // và kết iso không giải quyết”). TB Bắc Lũng làm như Việt Yên mà MỌI thửa VBDLIS báo “Thửa đất đã tồn tại” (bảng điền bỏ qua hết → đơn 0 thửa → ⏸) → giao
  // TB đó cho cách Bắc Lũng cũ, cách đã có sẵn đúng luật này (1.22.28 + 03.12-16, trang thật 03/12 TB 52 đi hết tới ✓): bước 2 không mở đơn, tích hết
  // “Đã xử lý”, chuyển lãnh đạo, ghi dấu bl2tr “cả N thửa đã tồn tại” (dấu của số biên nhận này); về bước 4: Lưu kho, Kết ISO “Không giải quyết” + Ghi chú
  // lý do, chuyển tiếp, Trả hồ sơ. Chỉ TB đã tiếp nhận + chuyển (cv), chưa có đơn, chưa chuyển lãnh đạo, ⏸ do 🤖 (không phải bạn), mọi thửa đều trong danh
  // sách bỏ qua của bảng điền. Dấu mới: giữ phần tiếp nhận (tn, cv), Số biên nhận, mọi thửa vào bl2bo (đã tồn tại – không thêm lại). Trả về dấu mới | null
  _dauTrungHet(t, s) {
    const d = (s && s.dau) || {};
    if (!t || this.caiDat.donVi !== 'bl' || this.kieuLam(t) !== 'vy') return null;
    const h = d.hoan;
    if (!h || h.ask || /^bạn /u.test(String(h.lyDo || '')) || (s && s.vanDe === 'đổi tay')) return null;
    if (!d.cv || d.don || d.ld || d.kd || d.kq || d.trk || d.tra || d.xong) return null;
    const sbn = String(t.soBienNhan || '').trim();
    const thua = t.thua || [];
    // [app] 04.12-24 (bạn 04/12 11:1x: “chỉ được kết đơn đó có số thửa trùng hết thôi / phải chạy hết tất cả thửa chứ không phải chạy 1 thửa đầu xong đã
    // kết luận kết iso đâu”): TỪNG thửa phải có dấu tonTai – bảng điền đã thử đúng thửa đó và VBDLIS hiện hộp “Thửa đất đã tồn tại”. Thửa chỉ nằm trong danh
    // sách bỏ qua (cửa sổ đóng không lưu, bỏ qua từ lần chạy trước…) không tính
    const bo = new Set((d.tonTai || []).map((k) => String(k).split('|').map(idSo).join('|')));
    if (!sbn || !thua.length || !thua.every((x) => idSo(x.soTo) && idSo(x.soThua) && bo.has(`${idSo(x.soTo)}|${idSo(x.soThua)}`))) return null;
    const luc = Date.now();
    const moi = {};
    for (const g of ['giao', 'tn', 'tnBy', 'cv', 'cvBy']) if (d[g] != null) moi[g] = d[g];
    moi.sbn = sbn;
    moi.bl2bo = Object.fromEntries(thua.map((x) => [`${String(x.soTo).trim()}_${String(x.soThua).trim()}`, luc]));
    return moi;
  }

  // đổi TB sang cách cũ (xem _dauTrungHet). imLang: đầu lượt (hàng chờ dựng sau đó, ghi nhật ký gộp). true = đã đổi
  _trungHetSangCu(so, imLang) {
    so = String(so);
    const t = this.duLieu.tb.find((x) => x.so === so);
    const d = this._dauTrungHet(t, this.tt[so]);
    if (!d) return false;
    this.datTt(so, { kieu: 'cu' });
    this.datTt(so, { dau: d, ...this._ttHien(d, t), vanDe: `cả ${t.thua.length} thửa đã tồn tại trên VBDLIS – tích “Đã xử lý”, chuyển lãnh đạo (không lưu đơn); về bước 4 Kết ISO “Không giải quyết”`, luc: thoiDiem() });
    this.ghiTtNgay();
    if (imLang) return true;
    const L = this.luong.find((x) => (x.nhom || []).includes(so));
    if (L) { if (L.kho) L.kho.capNhat(); }
    else if (this.dk.dangChay && !t.loiCung && !this.hangCho.includes(so) && this._duocChay(so)) this.hangCho.push(so);
    this.nk.tin(`TB ${so}: cả ${t.thua.length} thửa VBDLIS báo “Thửa đất đã tồn tại” → giao cho cách cũ: tích “Đã xử lý”, chuyển lãnh đạo (không lưu đơn); về bước 4 Kết ISO “Không giải quyết”, Trả hồ sơ`, { tb: so });
    this.phatAnh();
    return true;
  }

  // một luồng vào chạy; luồng cuối cùng dừng = hết lượt
  _chayMot(L) {
    if (L.chay) return;
    L.chay = true;
    this._dongBoCaptcha().catch(() => {});
    L.vaoLai = 0;
    L.batDau = Date.now();
    this.hetBaoCanBan(L);
    this.thucMay = this.thucMay || giuMayThuc(); // đang chạy thì máy không tự ngủ (màn hình vẫn tắt được)
    this.soChay++;
    const qt = this.quyTrinh();
    (qt.chayLuong ? this.chayLuongQT(L) : this.chayLuong(L)).catch((e) => this.nk.baoLoi(e.message, { luong: L.ten })).then(() => {
      L.chay = false;
      this.captcha.dung(L.captchaKey || `${this.caiDat.donVi}:${L.ten}`).catch(() => {});
      L.ngan = Date.now() - L.batDau < 15000 ? (L.ngan || 0) + 1 : 0; // vào rồi ra ngay: quá 3 lần thì thôi tự vào lại
      this.soChay--;
      if (L.loiDung && this.dk.dangChay && !this.dk.dungAnToan && !this.thoat) {
        // dừng vì lỗi mà cửa sổ còn mở → 30 giây sau tự vào lại (lỗi liền nhau thì chờ lâu hơn, tới 10 phút)
        L.lanLoi = Date.now() - L.batDau > 10 * 60000 ? 1 : (L.lanLoi || 0) + 1;
        const giay = Math.min(600, 30 * L.lanLoi);
        L.vaoLai = Date.now() + giay * 1000 * TI_LE;
        L.ghiChu = `${L.ghiChu} – ${giay} giây nữa tự vào chạy lại`;
      }
      if (this.soChay > 0) {
        if (this.soChay === this.luong.filter((x) => x.chay && x.vaiTro === 'ld').length && !this.dk.dungAnToan) this.nk.tin('Luồng chuyên viên đã hết việc – luồng Lãnh đạo vẫn chạy (bấm “Dừng an toàn” để tắt)');
        return;
      }
      this._xetHet();
    });
  }

  // không còn luồng nào chạy, không còn luồng nào sắp tự vào lại → hết lượt
  _xetHet() {
    const d = this.dk;
    if (!d.dangChay || this.soChay > 0) return;
    if (!d.dungAnToan && !d.dungNgay && !this.thoat && this.luong.some((x) => x.vaoLai && (x.loiDung || this.hangCho.length || x.vaiTro === 'ld'))) return;
    const lyDo = d.dungNgay ? 'dừng ngay' : d.dungAnToan ? 'dừng an toàn' : this.hangCho.length ? 'dừng' : 'hết TB trong lượt';
    // [app] 06.12-10: dừng vì bạn bấm “Đóng tất cả” lúc đang chạy (dong) / vì xong việc (xong; lượt tự hết như cũ cũng là xong việc)
    const sau = this.thoat || this.cn.ngay ? '' : d.sauDung || (lyDo === 'hết TB trong lượt' ? 'xong' : '');
    Object.assign(d, { dangChay: false, tamDung: false, tuTiep: 0, dungAnToan: false, sauDung: '', yenTu: 0 });
    this.captcha.dung().catch(() => {});
    for (const x of this.luong) x.vaoLai = 0;
    if (this.thucMay) { this.thucMay(); this.thucMay = null; }
    this.nk.tin(`Đã dừng (${lyDo}): xong ${d.luotNay.xong} / ${d.luotNay.tong} TB lượt này`);
    if (!/^dừng (ngay|an toàn)$/.test(lyDo) && !this.thoat) this.bao(`Hết lượt – ${this.dv.ten}`, `Xong ${d.luotNay.xong} / ${d.luotNay.tong} TB lượt này`, { the: 'het-luot' });
    this.luuTt();
    this.phatAnh();
    if (sau) setTimeout(() => this._sauKhiDung(sau).catch((e) => this.nk.baoLoi('Sau khi dừng: ' + e.message)), 1500 * TI_LE);
  }

  // [app] 06.12-10 (bạn: “Làm 1, 2, 3” – ý 1): xong việc thì đóng Chrome, tắt máy nếu bạn chọn. Luồng Lãnh đạo không tự dừng (còn ký hồ sơ mới tới) nên
  // lượt có luồng Lãnh đạo không bao giờ tự hết: coi là xong việc khi mọi luồng chuyên viên đã ra (không luồng nào sắp tự vào lại), hàng chờ trống, và
  // YEN_PHUT phút liền như vậy mà luồng Lãnh đạo không ký thêm hồ sơ nào → dừng an toàn, dừng hẳn thì _sauKhiDung. TB ⏸ được app tự thử lại (10 phút sau)
  // vào hàng chờ trong khoảng này → đếm lại. Không có luồng Lãnh đạo: lượt tự hết như cũ (_xetHet, “hết TB trong lượt”)
  _xetXongViec() {
    const d = this.dk;
    if (!this.cd.khiXong || !d.dangChay || d.dungAnToan || d.dungNgay || d.tamDung || d.sauDung || this.thoat || this.cn.ngay || this._dangBatDau) {
      if (d.yenTu) { d.yenTu = 0; this.phatAnh(); }
      return;
    }
    const ld = this.luong.filter((L) => L.chay && L.vaiTro === 'ld');
    const cv = this.luong.some((L) => L.vaiTro !== 'ld' && (L.chay || L.dangVao || (L.loiDung && L.vaoLai)));
    if (!ld.length || cv || this.hangCho.length) {
      if (d.yenTu) { d.yenTu = 0; this.phatAnh(); }
      return;
    }
    const dem = ld.map((L) => `${L.ten}:${L.ldDem == null ? '' : L.ldDem}`).join('|');
    if (!d.yenTu || d.yenDem !== dem) { d.yenTu = Date.now(); d.yenDem = dem; this.phatAnh(); return; }
    if (Date.now() - d.yenTu < YEN_PHUT * 60000 * TI_LE) return;
    d.sauDung = 'xong';
    d.yenTu = 0;
    this.nk.tin(`Xong việc: luồng chuyên viên đã xong hết, ${YEN_PHUT} phút liền không còn TB nào để làm và luồng Lãnh đạo không ký thêm hồ sơ nào → dừng an toàn rồi ${this.cd.khiXong === 'tat' ? 'đóng Chrome, tắt máy' : 'đóng Chrome'}`);
    Object.assign(d, { dungAnToan: true, tamDung: false, tuTiep: 0 });
    this._xetHet();
    this.phatAnh();
  }

  // [app] 06.12-10: lượt đã dừng hẳn. loai 'dong' = bạn bấm “Đóng tất cả” lúc đang chạy → chỉ đóng Chrome; 'xong' = xong việc → làm theo ô “Xong việc thì”
  async _sauKhiDung(loai) {
    if (this.thoat || this.dk.dangChay) return;
    const k = loai === 'xong' ? this.cd.khiXong || '' : 'dong';
    if (!k) return;
    await this.dongChrome('').catch((e) => this.nk.baoLoi('Không đóng được Chrome: ' + e.message));
    if (loai !== 'xong' || k !== 'tat') return;
    this.cd.khiXong = 'dong'; // tắt máy chỉ cho lần này – lần chạy sau muốn tắt máy thì chọn lại
    this.luuCaiDat();
    this._henTatMay();
  }

  // đếm ngược TAT_MAY_GIAY giây rồi tắt máy; bảng điều khiển hiện thanh đỏ có nút “Huỷ tắt máy” (chưa mở bảng thì app mở)
  _henTatMay() {
    clearTimeout(this._tatMayHen);
    this.tatMay = { luc: Date.now() + TAT_MAY_GIAY * 1000 };
    this.nk.canh(`Xong việc – máy tự tắt sau ${TAT_MAY_GIAY} giây (bấm “Huỷ tắt máy” trên bảng điều khiển để giữ máy)`);
    this.bao(`Máy sắp tắt – ${this.dv.ten}`, `Xong việc. Máy tự tắt sau ${TAT_MAY_GIAY} giây – bấm “Huỷ tắt máy” trên bảng điều khiển để giữ máy`, { the: 'tat-may' });
    if (this.may && (this.may.soKhach() === 0 || this._coVo())) this.moBang(); // [app] 06.12-12: cửa sổ app đang ở khay → đưa lên
    this._tatMayHen = setTimeout(() => this._tatMayNgay(), TAT_MAY_GIAY * 1000);
    this.phatAnh();
  }

  _tatMayNgay() {
    if (!this.tatMay || this.thoat) return;
    this.tatMay = null;
    this.luuTt();
    this.phatAnh();
    if (this.caiDat.cheDo !== 'that') { this.nk.tin('Chế độ Thử: không tắt máy thật (chế độ Thật lúc này máy tắt)'); return; }
    this.nk.tin('Tắt máy (xong việc)');
    // không /f: phần mềm khác còn việc chưa lưu thì Windows hỏi bạn, không tự đóng mất
    execFile('shutdown.exe', ['/s', '/t', '0'], { windowsHide: true }, (e) => { if (e) this.nk.baoLoi('Không tắt được máy: ' + e.message); });
  }

  huyTatMay() {
    if (!this.tatMay) return { huy: 0 };
    clearTimeout(this._tatMayHen);
    this.tatMay = null;
    this.nk.tin('Bạn huỷ tắt máy');
    this.phatAnh();
    return { huy: 1 };
  }

  // [app] 06.12-10 (ý 3): nhóm lý do của TB ⏸ (xem NHOM_HOAN)
  _nhomHoan(t, s) {
    const d = s.dau || {};
    const h = d.hoan || {};
    const lyDo = String(h.lyDo || '');
    const ly = `${lyDo} ${h.loi || ''}`;
    if (s.vanDe === 'đổi tay' || /^bạn /u.test(lyDo)) return 'ban';
    if (CAN_BAN_SUA.test(ly) || CHUA_KY.test(ly) || /chưa (được )?ký số/u.test(ly)) return 'chua-ky';
    if (hoanTrung(t, d) || this._dauTrungHet(t, s) || /đã tồn tại/u.test(ly)) return 'ton-tai';
    if (h.ask || /chưa rõ kết quả|mà chưa xác nhận được|mà chưa thấy trang báo xong/u.test(ly)) return 'chua-ro';
    if (/người máy/u.test(ly)) return 'captcha';
    if (VUONG_CUA_VY.test(ly) || /cửa sổ[^–]{0,60}chưa đóng|đứng ở “cửa sổ/u.test(ly)) return 'cua-so';
    if (/^🤖 (vướng|đứng|dừng)/u.test(lyDo || String(s.vanDe || ''))) return 'vuong';
    return 'khac';
  }

  // đang chạy mà luồng khác vừa sẵn sàng (mới mở thêm Chrome, vừa đăng nhập, mở lại cửa sổ đã đóng) → vào làm cùng
  _luongVaoMuon() {
    if (!this.dk.dangChay || this.dk.tamDung || this.dk.dungAnToan || this.thoat) return;
    for (const L of this.luong) {
      if (L.chay || L.nghi || L.trangThai !== 'san-sang' || L.loiDung || L.ngan >= 3) continue;
      let con = this.hangCho.some((s) => { const c = this.chuCum.get(this.cum.get(s) || s); return !c || c === L.ten; });
      if (L.vaiTro !== 'ld' && !con) con = this._chiaLai(L); // [app] 04.12-34
      if (L.vaiTro !== 'ld' && !con) continue;
      this.nk.tin('Luồng vào làm cùng', { luong: L.ten });
      this._chayMot(L);
    }
  }

  // [app] 04.12-34 (trang thật 04/12 14:14: L1 trang treo → luồng dừng vì lỗi, TB của L1 trả về hàng chờ, luồng khác nhận hết – L2 giữ 52 TB chờ lãnh
  // đạo; 14:14:49 L1 vào lại nhưng hàng chờ trống → đứng không): luồng rảnh, hàng chờ trống → lấy bớt TB đang chờ lãnh đạo (◐ bước 3) của luồng giữ nhiều
  // nhất, tới phần chia đều. Chỉ cụm (cùng người) nằm trọn trong nhóm luồng đó, mọi TB đang chờ lãnh đạo, không phải TB luồng đó đang làm. Cụm chuyển ghi
  // chủ là luồng rảnh (luồng kia không nhận lại). true = đã chia
  _chiaLai(L) {
    if (L.vaiTro === 'ld') return false;
    const khac = this.luong.filter((x) => x !== L && x.chay && x.vaiTro !== 'ld' && Array.isArray(x.nhom));
    if (!khac.length) return false;
    const tong = khac.reduce((a, x) => a + x.nhom.length, 0);
    const phan = Math.floor(tong / (khac.length + 1));
    if (phan < 3) return false;
    const M = khac.slice().sort((a, b) => b.nhom.length - a.nhom.length)[0];
    if (M.nhom.length - phan < 3) return false;
    const thanh = new Map(); // cụm → mọi TB của cụm
    for (const [so, c] of this.cum) { if (!thanh.has(c)) thanh.set(c, []); thanh.get(c).push(so); }
    const trongM = new Set(M.nhom);
    const chuyen = [];
    const cumDi = [];
    for (const so of M.nhom.slice().reverse()) { // TB nhận sau cùng đi trước
      if (chuyen.length >= M.nhom.length - phan) break;
      const c = this.cum.get(so) || so;
      if (cumDi.includes(c) || this.chuCum.get(c) !== M.ten) continue;
      const ca = (thanh.get(c) || [so]).filter((x) => trongM.has(x) || this.hangCho.includes(x));
      if (!ca.every((x) => trongM.has(x) && x !== String(M.tb || '') && this.ttTb(x).trangThai === 'cho-ld')) continue;
      cumDi.push(c);
      chuyen.push(...ca);
    }
    if (chuyen.length < 3) return false;
    M.nhom = M.nhom.filter((x) => !chuyen.includes(x));
    for (const c of cumDi) this.chuCum.set(c, L.ten);
    this.hangCho.push(...chuyen.filter((x) => !this.hangCho.includes(x)));
    if (M.kho) M.kho.capNhat();
    this.nk.tin(`Chia lại: ${chuyen.length} TB đang chờ lãnh đạo từ ${M.ten} (giữ ${M.nhom.length + chuyen.length} TB) sang ${L.ten} – ${L.ten} rảnh mà hàng chờ trống`, { luong: L.ten });
    this.phatAnh();
    return true;
  }

  async chayLuong(L) {
    try {
      while (this.dk.dangChay && !this.dk.dungAnToan && !this.thoat) {
        while ((this.dk.tamDung || L.nghi) && !this.thoat && !this.dk.dungAnToan) {
          if (L.trangThai !== 'tam-dung') { L.trangThai = 'tam-dung'; this.phatAnh(); }
          await ngu(400);
        }
        if (this.thoat || this.dk.dungAnToan) break;
        const so = this.hangCho.shift();
        if (so == null) break;
        const tb = this.duLieu.tb.find((t) => t.so === so);
        if (!tb) continue;
        L.trangThai = 'dang-chay';
        await this.chayMotTb(L, tb);
      }
    } finally {
      Object.assign(L, { tb: '', buoc: '', ghiChu: '' });
      if (!['loi', 'chua-mo'].includes(L.trangThai)) L.trangThai = L.dangNhap ? 'san-sang' : 'chua-dang-nhap';
      this.phatAnh();
    }
  }

  // ----- quy trình chạy theo LUỒNG (bộ máy trong trang tự làm cả nhóm TB, như Bắc Lũng) -----
  async chayLuongQT(L) {
    const app = this;
    const ng = { luong: L.ten };
    L.nhom = []; // số TB đã giao cho luồng
    L.roi = new Set(); // TB đã rời nhóm (⏸…) trong lần vào chạy này
    const tim = (so) => app.duLieu.tb.find((t) => t.so === so);
    const daBaoTay = new Map(); // [app] 04.12-41: câu “hồ sơ bạn mở – không nhận” đã báo lúc (10 phút báo lại)
    // Bắc Lũng: luồng đang làm loại TB nào ('vy' / 'cu'); '' = không chia loại (Việt Yên, Lãnh đạo)
    let kieu = '';
    let kieuTu = 0;
    const dungKieu = (so) => !kieu || app.kieuLam(tim(so)) === kieu;
    const cuaLuong = () => [...L.nhom, ...app.hangCho.filter((s) => { const c = app.chuCum.get(app.cum.get(s) || s); return !c || c === L.ten; })];
    const conK = (k, boQua) => cuaLuong().some((s) => tim(s) && app.kieuLam(tim(s)) === k && !boQua.has(app.ttTb(s).trangThai));
    const conViec = (k) => conK(k, KHONG_VIEC);
    const conCho = (k) => conK(k, HET_VIEC);
    // [app] 04.12-27 (bạn 04/12 11:47, video: hồ sơ trùng hết thửa → đóng đơn, tích hết “Đã xử lý”, Chuyển tiếp lãnh đạo, Thực thi): TB của luồng vừa giao
    // cách cũ vì MỌI thửa đã tồn tại (bl2bo đủ thửa, chưa bl2tr / chưa chuyển lãnh đạo) → làm ngay bằng cách cũ (bước 2: không mở đơn, tích hết, chuyển
    // lãnh đạo), xong quay lại kiểu Việt Yên – không để chờ tới khi hết việc kiểu Việt Yên
    const gapCu = () => cuaLuong().some((so) => {
      const t = tim(so);
      if (!t || app.kieuLam(t) !== 'cu' || !(t.thua || []).length) return false;
      const s = app.ttTb(so);
      const d = s.dau || {};
      return ['chua', 'dang'].includes(s.trangThai) && d.bl2bo && !d.bl2tr && !d.ld && !d.hoan && !d.don && t.thua.every((x) => d.bl2bo[`${String(x.soTo).trim()}_${String(x.soThua).trim()}`]);
    });
    const nhanNeu = (dk, n) => {
      const moi = [];
      for (let i = 0; i < app.hangCho.length && moi.length < n; ) {
        const so = app.hangCho[i];
        const c = app.cum.get(so) || so;
        const chu = app.chuCum.get(c);
        if ((chu && chu !== L.ten) || !dk(so, c) || !dungKieu(so)) { i++; continue; }
        app.chuCum.set(c, L.ten);
        // cả cụm cùng người đi cùng luồng
        const ca = app.hangCho.filter((s) => (app.cum.get(s) || s) === c && dungKieu(s));
        app.hangCho = app.hangCho.filter((s) => !ca.includes(s));
        i = 0;
        for (const s of ca) if (tim(s)) { app.datTt(s, { luong: L.ten, ...(app.caiDat.donVi === 'bl' && L.vaiTro !== 'ld' ? { kieu: app.kieuLam(tim(s)) } : {}) }); moi.push(s); }
      }
      L.nhom.push(...moi);
      app.phatAnh();
      return moi.map(tim);
    };
    const luuLuong = path.join(P.TU_DONG, `${this.dv.luu}${L.ten}.json`);
    let kho = docJson(luuLuong, {}) || {};
    const ctx = {
      luong: L.ten,
      vaiTro: L.vaiTro,
      cheDo: this.caiDat.cheDo,
      caiDat: this._caiDatQt(),
      choToiDa: (Number(this.caiDat.choToiDaGiay) || 90) * 1000,
      url: this.urlLamViec(),
      dangHoi: () => !!L.xacNhan, // “Chạy có xác nhận” đang chờ bạn
      // ⏸ tạm hoãn một TB (trang đứng ở TB đó, không ai trả lời) → luồng làm TB khác; false = không hoãn được / đã ⏸ / đã xong
      hoanTb(so, lyDo) {
        const t = tim(so);
        const cu = app.ttTb(so);
        if (!t || L.vaiTro === 'ld' || !L.nhom.includes(so) && !(cu.dau && cu.luong === L.ten)) return false;
        if (cu.dau && (cu.dau.hoan || cu.dau.xong || cu.dau.tra)) return false;
        const dau = { ...(cu.dau || {}), hoan: { at: Date.now(), lyDo, loi: '' } };
        app.datTt(so, { trangThai: 'kiem-tay', vanDe: lyDo, dau, luc: thoiDiem(), ...(app.kieuLam(t) === 'vy' ? app._ttHien(dau, t) : {}) });
        app.ghiTtNgay();
        if (L.kho) L.kho.capNhat();
        return true;
      },
      // [app] 04.12-41 (bạn 04/12 tối: “tôi mở giao diện nào trên vbdlis thì app tự nhận diện đang ở giao diện nào và tự điền tiếp”): bảng điền thấy hồ sơ đang
      // mở không thuộc TB của luồng này / là TB ⏸ → TB đó về luồng này (bỏ khỏi luồng khác / hàng chờ), TB ⏸ thì bỏ ⏸ như bấm “làm tiếp” (chỉ khi bạn đã thao tác
      // trên trang sau lúc ⏸ – không gỡ ⏸ bảng điền vừa đặt). Không nhận: TB đã xong, TB luồng khác đang làm, TB làm cách khác loại luồng đang chạy. true = đã đổi
      nhanTay(la, nguoi) {
        const bao = (cau, so) => { const k = `${so}|${cau}`; if (Date.now() - (daBaoTay.get(k) || 0) > 10 * 60000) { daBaoTay.set(k, Date.now()); app.nk.canh(cau, { ...ng, ...(so ? { tb: so } : {}) }); } return false; };
        const t = la.tb ? tim(la.tb) : app._tbTheoSo(la.so);
        if (!t) return bao(`Hồ sơ đang mở (${la.kind || 'màn hình hồ sơ'}) có số biên nhận không khớp đúng một TB trong dữ liệu – app không làm hồ sơ này`, '');
        const so = t.so;
        const s = app.ttTb(so);
        const d = s.dau || {};
        if (d.xong || d.tra || s.trangThai === 'xong') return bao(`Bạn mở “${la.kind}” của TB ${so} – TB này đã ✓ Xong, app không làm lại`, so);
        if (t.loiCung) return bao(`Bạn mở “${la.kind}” của TB ${so} – TB có lỗi dữ liệu (lỗi cứng), sửa file dữ liệu trước`, so);
        if (!dungKieu(so)) return bao(`Bạn mở “${la.kind}” của TB ${so} – TB này làm ${app.kieuLam(t) === 'vy' ? 'như Việt Yên' : 'cách cũ'}, luồng ${L.ten} đang chạy loại kia; app nhận TB này khi luồng đổi loại`, so);
        const khac = app.luong.find((x) => x !== L && String(x.tb) === so && x.buoc);
        if (khac) return bao(`Bạn mở “${la.kind}” của TB ${so} – luồng ${khac.ten} đang làm TB này, luồng ${L.ten} không làm chen`, so);
        const viec = [];
        if (!L.nhom.includes(so)) {
          for (const x of app.luong) if (x !== L && (x.nhom || []).includes(so)) { x.nhom = x.nhom.filter((y) => y !== so); if (x.kho) x.kho.capNhat(); }
          app.hangCho = app.hangCho.filter((y) => y !== so);
          L.nhom.push(so);
          L.roi.delete(so);
          app.datTt(so, { luong: L.ten, ...(app.caiDat.donVi === 'bl' ? { kieu: app.kieuLam(t) } : {}) });
          viec.push(`giao cho luồng ${L.ten}`);
        }
        if (d.hoan && (+nguoi || 0) > (+d.hoan.at || 0)) {
          const { hoan, blWait, ...d2 } = d;
          const dl = s.daLam || {};
          app.datTt(so, { trangThai: 'chua', vanDe: '', dau: d2, daLam: Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k))), ...(app.kieuLam(t) === 'vy' ? app._ttHien(d2, t) : {}), luc: thoiDiem() });
          viec.push('bỏ ⏸');
        }
        if (!viec.length) return false;
        app.ghiTtNgay();
        app.phatAnh();
        app.nk.tin(`Bạn mở “${la.kind}” của TB ${so} trên VBDLIS → ${viec.join(', ')}; 🤖 làm tiếp theo màn hình đang mở (bạn ngưng tay khoảng 30 giây là chạy)`, { ...ng, tb: so });
        return true;
      },
      // bảng điền (Việt Yên / Lãnh đạo): tài khoản theo Cài đặt của đơn vị; bạn sửa trong bảng điền thì ghi ngược lại
      taiKhoan: () => ({ cv: app.cd.cv || '', ld: app.cd.ld || '' }),
      datTaiKhoan(o) {
        for (const [k, v] of Object.entries(o)) app.cd[k] = String(v).replace(/\s+/g, '');
        app.luuCaiDat();
        app.phatAnh();
      },
      ganKho(kho) { L.kho = kho; },
      ldDem(n) { L.ldDem = n; }, // [app] 06.12-10: luồng Lãnh đạo – số hồ sơ đã ký hôm nay
      dangNhapLai() { app._tuDangNhap(L).catch(() => {}); }, // [app] 06.12-11: cửa sổ đang ở trang đăng nhập
      datKieu(k) { kieu = k; kieuTu = Date.now(); },
      // loại TB làm tiếp: loại còn việc làm ngay ('vy' trước) → loại còn TB chờ lãnh đạo / chờ file (thay nhau) → '' = hết
      chonKieu(truoc) {
        if (gapCu()) return 'cu'; // [app] 04.12-27
        return ['vy', 'cu'].find(conViec) || [truoc === 'vy' ? 'cu' : 'vy', truoc || 'cu'].find(conCho) || '';
      },
      // loại đang làm hết việc mà loại kia còn việc; hoặc cả hai chỉ còn chờ → đổi sau 4 phút
      nenDoi() {
        if (kieu === 'vy' && gapCu()) return true; // [app] 04.12-27: TB trùng hết thửa → sang cách cũ chuyển lãnh đạo ngay
        if (!kieu || conViec(kieu)) return false;
        const kia = kieu === 'vy' ? 'cu' : 'vy';
        return conViec(kia) || (conCho(kia) && Date.now() - kieuTu > 4 * 60000 * TI_LE);
      },
      urlVy: app.caiDat.donVi === 'bl' && app.caiDat.cheDo === 'thu' ? `http://127.0.0.1:${app.may.cong}/gia-lap/mock-vbdlis.html?nopanel=1&xa=bl` : '',
      urlCu: app.caiDat.donVi === 'bl' && app.caiDat.cheDo === 'thu' ? app.urlLamViec() : '',
      luu() { app.luuTt(); },
      thoat: () => app.thoat,
      // dấu tiến độ bảng điền vừa ghi → trạng thái TB trên bảng điều khiển
      dauDoi(so, dau) {
        if (dau && dau.hoan && app.caiDat.donVi === 'bl') setTimeout(() => app._trungHetSangCu(so), 0); // [app] 04.12-23: mọi thửa đã tồn tại → cách cũ
        const x = app.qtCua(tim(so)).trangThaiTuDau(dau);
        const cu = app.ttTb(so);
        const gt = { trangThai: x.trangThai, buoc: x.buoc || '', vanDe: x.vanDe || '' };
        if (x.trangThai === 'chua' && cu.trangThai === 'dang') delete gt.trangThai;
        if (Object.keys(gt).every((k) => (cu[k] || '') === gt[k])) return;
        app.datTt(so, { ...gt, luc: thoiDiem() });
        if (['kiem-tay', 'cho-file'].includes(x.trangThai) && cu.vanDeBao !== x.vanDe) { cu.vanDeBao = x.vanDe; app.nk.canh(x.trangThai === 'cho-file' ? '📎 chờ file: ' + x.vanDe : '⏸ tạm hoãn: ' + (x.vanDe || ''), { ...ng, tb: so }); }
        if (x.trangThai === 'cho-ld' || x.trangThai === 'xong') ctx.xongTb(so, x.trangThai);
      },
      // bước đang làm của luồng (chỉ hiện, không lưu – có thể có tên người)
      buocLuong(ten, so) {
        if (L.buoc === ten && L.tb === so) return;
        L.buoc = ten;
        if (L.tb !== so) { if (L.doiCho) app._doiChoLuong(L, so); L.tb = so; if (so && L.nhom.includes(so) && app.ttTb(so).trangThai === 'chua') app.datTt(so, { trangThai: 'dang' }); }
        app.phatAnh();
      },
      // nhận thêm khoảng n TB từ hàng chờ chung (nguyên cụm cùng người)
      // – không quá phần chia đều cho các luồng đang chạy (đợt ít TB thì luồng nào cũng có việc)
      nhanThem: (n) => nhanNeu(() => true, Math.min(n, Math.ceil(app.hangCho.length / Math.max(1, app.luong.filter((x) => x.vaiTro !== 'ld' && ['san-sang', 'dang-chay', 'cho-ban', 'tam-dung'].includes(x.trangThai)).length)))),
      // đầu lượt: mọi TB ◐ đã chia cho luồng này
      nhanDau: () => nhanNeu((so, c) => app.chuCum.get(c) === L.ten, Infinity),
      boKhoiNhom(so) { L.nhom = L.nhom.filter((s) => s !== so); L.roi.add(so); },
      nhanLai(so) { if (!L.nhom.includes(so)) L.nhom.push(so); },
      nhom: () => L.nhom.filter(dungKieu).map(tim).filter(Boolean),
      tatCa: () => app.duLieu.tb,
      // TB lạ (bộ máy vừa tách, app chưa kịp nhận) cũng là của luồng này
      cuaToi: (so) => !tim(so) || (L.nhom.includes(so) && dungKieu(so)),
      con: () => app.hangCho.filter((s) => { const c = app.chuCum.get(app.cum.get(s) || s); return (!c || c === L.ten) && dungKieu(s); }).length,
      tt: (so) => app.ttTb(so),
      capNhatTb(so, gt) { app.datTt(so, { ...gt, luc: thoiDiem() }); },
      luuDau(so, dau) { app.ttTb(so).dau = dau; app.ghiTtNgay(); },
      dau: (so) => (app.tt[so] || {}).dau || null,
      suaDuLieu(so, sua) {
        const { giao, tb: bo, ...o } = sua;
        if (!Object.keys(o).length) return;
        const t = app.ttTb(so);
        t.sua = Object.assign(t.sua || {}, o);
        const tb = tim(so);
        if (tb) Object.assign(tb, o);
        app.ghiTtNgay();
        app.phatAnh();
        if (o.thua) app._henNapLai();
      },
      // TB mới do bộ máy tách (chủ có nhiều hồ sơ trên VBDLIS): thêm vào dữ liệu, giao luôn cho luồng này
      themTb(so, x) {
        const { giao, tb: bo, buoc4, ...o } = x;
        const t = app.ttTb(so);
        t.moi = { ...o, tienDo: buoc4 ? 'buoc4' : '' };
        t.luong = L.ten;
        t.kieu = 'cu'; // TB do bộ máy cách cũ tách
        if (!tim(so)) app.duLieu.tb.push({ ...t.moi, so, hang: [], file: [], maKiemTra: [], loiCung: '', choFile: '' });
        if (!L.nhom.includes(so)) L.nhom.push(so);
        if (app.dk.chi) { app.dk.chi.add(so); app.cd.chon = [...new Set([...(app.cd.chon || []), so])]; app.luuCaiDat(); } // tách từ TB đã chọn → cũng là TB đã chọn
        app.ghiTtNgay();
        app.nk.canh('Chủ có nhiều hồ sơ trên VBDLIS – đã tách thêm TB này', { ...ng, tb: so });
        app._henNapLai();
      },
      luuDoc: (k) => kho[k],
      luuGhi(k, v) {
        if (v === undefined) delete kho[k];
        else kho[k] = v;
        ghiJson(luuLuong, kho);
      },
      buoc(ten, so) { L.buoc = ten; if (so) { if (L.tb !== so && L.doiCho) app._doiChoLuong(L, so); L.tb = so; app.datTt(so, { buoc: ten, ...(app.ttTb(so).trangThai === 'chua' && L.nhom.includes(so) ? { trangThai: 'dang' } : {}) }); } else app.phatAnh(); },
      log: (m, so) => app.nk.tin(m, { ...ng, tb: so || '' }),
      canh: (m, so) => app.nk.canh(m, { ...ng, tb: so || '' }),
      baoLoi: (m, so) => app.nk.baoLoi(m, { ...ng, tb: so || '' }),
      ghiChu(m) { if (L.trangThai !== 'cho-ban') { L.ghiChu = m; app.phatAnh(); } },
      tamDungTatCa(m) {
        app.nghiRoiTiep(m, ng);
      },
      loi(m, so) {
        app.nk.baoLoi(m, { ...ng, tb: so || '' });
        app.dk.cauDao.loiLienTiep++;
        if (app.dk.cauDao.loiLienTiep >= app.dk.cauDao.nguong) app.nghiRoiTiep(`Cầu dao: ${app.dk.cauDao.loiLienTiep} lỗi liên tiếp`);
      },
      tot() { app.dk.cauDao.loiLienTiep = 0; },
      // đếm tiến độ lượt này – mỗi TB một lần
      xongTb(so, trangThai) {
        const d = app.dk;
        d.lanNghi = 0;
        if (!d.daDem || d.daDem.has(so) || (trangThai === 'cho-ld' && d.daLd.has(so))) return;
        d.daDem.add(so);
        d.luotNay.xong = d.daDem.size;
        d.luotNay.tong = Math.max(d.luotNay.tong, d.daDem.size);
        app.phatAnh();
      },
      dk: () => ({ dung: app.thoat || !!app.dk.dungNgay, tamDung: app.dk.tamDung || !!L.nghi, boTb: L.boTb || '' }),
      // [app] 04.12-15: giữa hai lượt (bộ máy trong trang đang nghỉ) → đổi trạng thái bạn đã bấm cho TB luồng đang làm
      doiCho: () => app._doiChoLuong(L),
      dung: () => app.thoat || !app.dk.dangChay || !!app.dk.dungNgay,
      dungAnToan: () => app.dk.dungAnToan,
      async diemDung() {
        while ((app.dk.tamDung || L.nghi) && !app.thoat && !app.dk.dungAnToan) {
          if (L.trangThai !== 'tam-dung') { L.trangThai = 'tam-dung'; app.phatAnh(); }
          await ngu(400);
        }
        if (L.trangThai === 'tam-dung') { L.trangThai = 'dang-chay'; app.phatAnh(); }
        if (app.thoat) throw new Huy('thoát app');
      },
      batChoBan(thongDiep, so) {
        L.trangThai = 'cho-ban';
        L.ghiChu = thongDiep;
        if (so && L.nhom.includes(so)) { L.tbChoBan = so; app.datTt(so, { trangThai: 'cho-ban' }); }
        app.nk.canh('Chờ bạn: ' + thongDiep, { ...ng, tb: so || '' });
        app.baoCanBan(L, `${so ? 'TB ' + so + ': ' : ''}${thongDiep}`);
        app.hienLuong(L.ten).catch(() => {}); // đưa cửa sổ cần bạn ra trước
      },
      // “Chạy có xác nhận” (trang/xac-nhan.js hỏi mỗi 0,5 giây): '' = còn chờ · 'cho' = bấm · 'dung' = dừng TB này
      xacNhan(m) {
        const id = String(m.id || '');
        let x = L.xacNhan;
        if (x && x.id !== id) { app.boXacNhan(L); x = null; }
        if (m.bo) { app.boXacNhan(L); return { ok: true }; }
        if (!app.caiDat.xacNhan) { if (x) app.boXacNhan(L); return { ok: true, tl: 'cho' }; }
        if (L.xnXong && L.xnXong.id === id) return { ok: true, tl: L.xnXong.tl }; // trang hỏi lại vì chưa nhận được câu trả lời
        if (!x) {
          const so = String(m.tb || '');
          x = L.xacNhan = { id, tb: so, nut: String(m.nut || ''), cau: `${so ? (/^\d+[a-z]?$/i.test(so) ? 'TB ' : '') + so + ': ' : ''}sắp bấm “${m.nut}”`, tl: '', thay: Date.now() };
          app.nk.canh(`Chờ bạn cho bấm “${x.nut}”`, { ...ng, tb: so });
          if (!app.luong.some((l) => l !== L && l.xacNhan)) app.hienLuong(L.ten).catch(() => {}); // luồng khác đang hỏi → cửa sổ này lên sau
        }
        x.thay = Date.now();
        if (!x.tl && (m.tl === 'cho' || m.tl === 'dung')) x.tl = m.tl;
        if (x.tl && !app.dk.tamDung) {
          L.xnXong = { id, tl: x.tl };
          app.nk.tin(x.tl === 'cho' ? `Bạn cho bấm “${x.nut}”` : `Bạn bấm “Dừng TB này” – không bấm “${x.nut}”`, { ...ng, tb: x.tb });
          app.boXacNhan(L);
          return { ok: true, tl: L.xnXong.tl };
        }
        const gc = 'chờ bạn cho bấm – ' + x.cau;
        if (['dang-chay', 'cho-ban'].includes(L.trangThai) && (L.trangThai !== 'cho-ban' || L.ghiChu !== gc)) { L.trangThai = 'cho-ban'; L.ghiChu = gc; app.phatAnh(); }
        return { ok: true, tl: '', cau: `${L.ten} – ${x.cau}` };
      },
      hetChoBan(so) {
        app.hetBaoCanBan(L);
        if (L.trangThai === 'cho-ban' && !L.xacNhan) { L.trangThai = 'dang-chay'; L.ghiChu = ''; }
        for (const s of new Set([so, L.tbChoBan])) if (s && app.ttTb(s).trangThai === 'cho-ban') app.datTt(s, { trangThai: 'dang' });
        L.tbChoBan = '';
        app.phatAnh();
      },
      ngu,
    };
    L.trangThai = 'dang-chay';
    this.phatAnh();
    // trang tải lại / đóng lúc đang chờ xác nhận → thôi hỏi (chưa bấm gì; làm lại tới đó sẽ hỏi lại)
    const canhXn = setInterval(() => { if (L.xacNhan && Date.now() - L.xacNhan.thay > 6000) this.boXacNhan(L); }, 2000);
    try {
      const trang = await L.dt.layTrang();
      ctx.trang = trang;
      await trang.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}); // cửa sổ bị che vẫn chạy như đang xem
      if (L.vaiTro === 'ld') await chayBang(ctx, { donVi: this.caiDat.donVi, vaiTro: 'ld' });
      else await this.quyTrinh().chayLuong(ctx);
    } catch (e) {
      if (!(e instanceof Huy)) {
        L.loiDung = true; // _chayMot hẹn giờ tự vào lại; cửa sổ đã đóng thì bạn bấm “Mở” ở luồng này
        L.trangThai = 'loi';
        L.ghiChu = e.message;
        this.nk.baoLoi(`Luồng dừng vì lỗi: ${e.message}`, ng);
        const so = L.buoc && L.vaiTro !== 'ld' ? L.tb : ''; // đang làm dở TB này
        if (so && this.dk.ket) {
          this.dk.ket.set(so, (this.dk.ket.get(so) || 0) + 1);
          if (this.dk.ket.get(so) >= KET && ctx.hoanTb(so, `🤖 đứng ở TB này ${KET} lần: luồng dừng vì lỗi`)) { this.dk.ket.delete(so); this.nk.canh(`Luồng hỏng ${KET} lần ở TB này – ⏸ tạm hoãn, làm TB khác`, { ...ng, tb: so }); }
        }
      }
    } finally {
      clearInterval(canhXn);
      this.boXacNhan(L);
      this.hetBaoCanBan(L);
      // TB đã giao mà chưa làm xong trong lượt → trả lại hàng chờ cho lượt sau
      for (const s of L.nhom) if (['dang', 'cho-ban'].includes(this.ttTb(s).trangThai)) this.datTt(s, { trangThai: 'chua' });
      // luồng này hỏng mà luồng khác còn chạy → trả TB chưa xong về hàng chờ cho luồng khác
      if (L.trangThai === 'loi' && this.dk.dangChay && !this.dk.dungAnToan) {
        for (const [c, ten] of [...this.chuCum]) if (ten === L.ten) this.chuCum.delete(c);
        const tuHoan = (s) => { const t = this.ttTb(s); return t.trangThai === 'kiem-tay' && t.vanDe !== 'đổi tay' && /^🤖 (vướng|đứng|dừng)/u.test(((t.dau || {}).hoan || {}).lyDo || ''); };
        this.hangCho.push(...[...new Set([...L.nhom, ...L.roi])].filter((s) => !this.hangCho.includes(s) && ((L.nhom.includes(s) && CHAY_DUOC.has(this.ttTb(s).trangThai)) || tuHoan(s))));
      }
      L.nhom = [];
      Object.assign(L, { tb: '', buoc: '' });
      this._doiChoLuong(L); // [app] 04.12-15
      L.boTb = '';
      if (!['loi', 'chua-mo'].includes(L.trangThai)) { L.trangThai = L.dangNhap ? 'san-sang' : 'chua-dang-nhap'; L.ghiChu = ''; }
      this.phatAnh();
    }
  }

  // [app] 04.12-15: đổi trạng thái bạn đã bấm lúc luồng đang làm đúng TB đó (trừ TB tru – luồng vừa sang làm TB đó)
  async _doiChoLuong(L, tru = '') {
    const ds = Object.entries(L.doiCho || {}).filter(([so]) => so !== String(tru || ''));
    if (!ds.length) return;
    for (const [so] of ds) delete L.doiCho[so];
    if (L.boTb && !(L.boTb in L.doiCho)) L.boTb = '';
    for (const [so, trangThai] of ds) {
      try { await this.xuLyLenh({ lenh: 'datTrangThai', so, trangThai, [TRONG_LUONG]: true }); }
      catch (e) { this.nk.baoLoi(`Không đổi được trạng thái: ${e.message}`, { tb: so }); }
    }
    this.phatAnh();
  }

  // câu hỏi của luồng đã trả lời / không còn → luồng chạy tiếp, đưa cửa sổ của luồng đang hỏi kế tiếp ra trước
  boXacNhan(L) {
    if (!L.xacNhan) return;
    L.xacNhan = null;
    if (L.trangThai === 'cho-ban') { L.trangThai = 'dang-chay'; L.ghiChu = ''; }
    const ke = this.luong.find((l) => l.xacNhan && !l.xacNhan.tl);
    if (ke) this.hienLuong(ke.ten).catch(() => {});
    this.phatAnh();
  }

  taoCtx(L, tb, trang) {
    const app = this;
    const ng = { luong: L.ten, tb: tb.so };
    const tien = this.ttTb(tb.so).tien || (this.ttTb(tb.so).tien = {});
    return {
      luong: L.ten,
      tb,
      trang,
      cheDo: this.caiDat.cheDo,
      caiDat: this.caiDat,
      thuMucFile: this.duLieu.thuMucFile,
      choToiDa: (Number(this.caiDat.choToiDaGiay) || 90) * 1000,
      tien, // tiến độ riêng của TB (lưu lại): bước nào đã xong, số hồ sơ…
      luuTien() { app.luuTt(); },
      log: (m) => this.nk.tin(m, ng),
      canh: (m) => this.nk.canh(m, ng),
      buoc(ten) {
        L.buoc = ten;
        app.datTt(tb.so, { buoc: ten });
      },
      async diemDung() {
        while ((app.dk.tamDung || L.nghi) && !app.thoat) await ngu(300);
        if (app.thoat) throw new Huy('thoát app');
      },
      // chờ bạn (captcha, hết phiên…): báo trên bảng điều khiển, chờ kiemXong() đúng rồi chạy tiếp
      async choBan(thongDiep, kiemXong, { thoiGian = 8 * 3600e3 } = {}) {
        L.trangThai = 'cho-ban';
        L.ghiChu = thongDiep;
        app.datTt(tb.so, { trangThai: 'cho-ban' });
        app.nk.canh('Chờ bạn: ' + thongDiep, ng);
        const het = Date.now() + thoiGian;
        try {
          while (Date.now() < het) {
            if (app.thoat) throw new Huy('thoát app');
            await ngu(1500);
            try { if (await kiemXong()) return true; } catch {}
          }
          return false;
        } finally {
          L.trangThai = 'dang-chay';
          L.ghiChu = '';
          app.datTt(tb.so, { trangThai: 'dang' });
        }
      },
      ngu,
    };
  }

  async chayMotTb(L, tb) {
    Object.assign(L, { tb: tb.so, buoc: '', ghiChu: '' });
    this.datTt(tb.so, { trangThai: 'dang', luong: L.ten, buoc: '', vanDe: '' });
    const t0 = Date.now();
    let kq;
    try {
      const trang = await L.dt.layTrang();
      kq = await this.quyTrinh().chayTB(this.taoCtx(L, tb, trang));
      if (!kq || !kq.trangThai) kq = { trangThai: 'kiem-tay', ghiChu: 'quy trình không trả kết quả' };
    } catch (e) {
      if (e instanceof Huy) {
        this.datTt(tb.so, { trangThai: 'chua', buoc: '' });
        return;
      }
      kq = { trangThai: 'loi', ghiChu: (e && e.message) || String(e) };
    }
    const ms = Date.now() - t0;
    this.datTt(tb.so, { trangThai: kq.trangThai, vanDe: kq.ghiChu || '', luc: thoiDiem(), ms, luong: L.ten, buoc: kq.trangThai === 'xong' ? '' : this.ttTb(tb.so).buoc });
    this.dk.luotNay.xong++;
    const ng = { luong: L.ten, tb: tb.so };
    if (kq.trangThai === 'loi') {
      this.dk.cauDao.loiLienTiep++;
      this.nk.baoLoi(kq.ghiChu || 'lỗi', ng);
      if (this.dk.cauDao.loiLienTiep >= this.dk.cauDao.nguong) this.nghiRoiTiep(`Cầu dao: ${this.dk.cauDao.loiLienTiep} lỗi liên tiếp`);
    } else {
      this.dk.cauDao.loiLienTiep = 0;
      if (kq.trangThai === 'xong' || kq.trangThai === 'cho-ld') {
        this.lichSuMs.push(ms);
        if (this.lichSuMs.length > 50) this.lichSuMs.shift();
      }
      const b = Buoc.buocTu(this.ttTb(tb.so).dau, tb, this.kieuLam(tb) === 'vy');
      const ten = { xong: '✓ Xong', 'kiem-tay': '⏸ Tạm hoãn' }[kq.trangThai] || `Bước ${b} – ${Buoc.TEN[b]}`;
      (kq.trangThai === 'kiem-tay' ? this.nk.canh : this.nk.tin).call(this.nk, `${ten}${kq.ghiChu ? ' – ' + kq.ghiChu : ''} (${Math.round(ms / 1000)} s)`, ng);
    }
  }

  uocTinhConLai() {
    if (!this.dk.dangChay) return 0;
    // theo tốc độ thật của lượt này (đã gồm số luồng chạy song song)
    const { tong, xong } = this.dk.luotNay;
    if (xong >= 1 && this.dk.batDau) return Math.round(((tong - xong) * (Date.now() - this.dk.batDau)) / xong);
    const ds = this.lichSuMs.slice(-20);
    if (!ds.length) return 0;
    const tb = ds.reduce((a, b) => a + b, 0) / ds.length;
    const dangLam = this.luong.filter((l) => l.tb).length;
    const soLuong = Math.max(1, this.luong.filter((l) => ['dang-chay', 'cho-ban', 'tam-dung'].includes(l.trangThai)).length);
    return Math.round(((this.hangCho.length + dangLam * 0.5) * tb) / soLuong);
  }

  // ---------------- lệnh từ bảng điều khiển ----------------
  // dữ liệu đổi giữa lúc chạy (bộ máy tách TB) → ghép lại file ký số cho các TB
  _henNapLai() {
    clearTimeout(this._nl);
    this._nl = setTimeout(() => this.napDuLieu().catch((e) => this.nk.baoLoi('Nạp lại dữ liệu lỗi: ' + e.message)), 1500);
  }

  async xuLyLenh(l) {
    if (this.dk.dangChay && ['chonFile', 'chonThuMuc', 'chonDot', 'datDuLieu', 'napTienDo'].includes(l.lenh)) throw new Error('Đang chạy – dừng trước rồi đổi dữ liệu.');
    switch (l.lenh) {
      case 'moBang': // [app] 06.12-12: chrome = exe báo máy không dùng được WebView2
        if (l.chrome && !this._khongVo) { this._khongVo = true; this.nk.canh('Máy không dùng được cửa sổ app (WebView2) – bảng điều khiển mở bằng Chrome như cũ'); }
        this.moBang();
        return {};
      case 'moLuong': await this.moLuong(l.ten); return {};
      case 'doiDonVi': await this.doiDonVi(String(l.donVi)); return {};
      case 'soLuong': await this.datSoLuong(l.n, { mo: !!l.mo, them: Number(l.them) || 0 }); return {};
      case 'vaiTroLuong': await this.datVaiTro(String(l.ten), l.vaiTro); return {};
      case 'napTienDo': {
        const f = l.file || (await hopThoai.chonFile({ tieuDe: 'Chọn file tien-do-vbdlis-….json (tiện ích: ☰ Tiến độ → Lưu tiến độ)', loc: 'Tiến độ / cấu hình của tiện ích (*.json)|*.json', thuMucDau: path.join(os.homedir(), 'Downloads') }));
        if (!f) return { huy: true };
        return this.napTienDo(f);
      }
      case 'dsSaoLuu': return this.dsSaoLuu();
      case 'khoiPhuc': return this.khoiPhuc(String(l.ten || ''), l.chiTien !== false);
      case 'xepCuaSo': await this.xepCuaSo(); return {};
      case 'xuatKetQua': return { file: this.xuatKetQua() };
      case 'xemAnh': {
        const f = (this.tt[String(l.so)] || {}).anhLoi;
        if (!f || !fs.existsSync(f)) throw new Error('TB này chưa có ảnh lúc lỗi.');
        spawn('explorer.exe', [f], { detached: true, stdio: 'ignore' }).unref();
        return {};
      }
      case 'hienLuong': await this.hienLuong(l.ten); return {};
      case 'dongChrome': return await this.dongChrome(l.ten ? String(l.ten) : '', !!l.dungTruoc);
      case 'huyTatMay': return this.huyTatMay(); // [app] 06.12-10
      case 'luuMatKhau': return await this.luuMatKhau(String(l.vaiTro || ''), l.mk); // [app] 06.12-11
      case 'khiXong': { // [app] 06.12-10: ô “Xong việc thì” (đổi được cả lúc đang chạy)
        const g = ['dong', 'tat'].includes(l.gia) ? l.gia : '';
        if ((this.cd.khiXong || '') !== g) {
          this.cd.khiXong = g;
          this.luuCaiDat();
          this.nk.tin(`Xong việc thì: ${{ '': 'để nguyên', dong: 'đóng Chrome', tat: 'đóng Chrome và tắt máy' }[g]}`);
        }
        this.phatAnh();
        return {};
      }
      case 'kiemPhien': await this.kiemPhien(); return {};
      case 'chonFile': {
        const f = await hopThoai.chonFile({ thuMucDau: this.cd.fileDuLieu ? path.dirname(this.cd.fileDuLieu) : '' });
        if (!f) return { huy: true };
        this._doiFile(f);
        delete this.cd.thuMucDot; // [app] 04.12-20
        this.luuCaiDat();
        await this.napDuLieu();
        return {};
      }
      // một thư mục có cả file dữ liệu và file quét của đợt
      case 'chonDot': {
        // [app] 04.12-20: hộp chọn thư mục kiểu mới, mở sẵn ở thư mục chứa các đợt; chọn nhầm thư mục con của đợt (dinh-file, TB xxxx…)
        // → dùng thư mục đợt chứa nó; đang chạy thì báo ngay, không mở hộp
        if (this.dk.dangChay) throw new Error('Đang chạy – bấm “Dừng an toàn” rồi mới đổi đợt.');
        const dang = thuMucDotCua(this.cd);
        const dauMo = [dang && path.dirname(dang), 'D:\\data', path.join(os.homedir(), 'Downloads', 'data'), path.join(os.homedir(), 'Downloads')].find((x) => x && fs.existsSync(x)) || '';
        let d = l.thuMuc || (await hopThoai.chonThuMuc({
          tieuDe: 'Chọn thư mục đợt – thư mục có du-lieu.csv (và dinh-file / các thư mục TB)',
          nutChon: 'Chọn thư mục đợt này', nhan: 'Thư mục đợt:', thuMucDau: dauMo,
          noiNhanh: ['D:\\data', path.join(os.homedir(), 'Downloads', 'data')].filter((x) => fs.existsSync(x)),
        }));
        if (!d) return { huy: true };
        if (this.dk.dangChay) throw new Error('Đang chạy – bấm “Dừng an toàn” rồi mới đổi đợt.');
        d = String(d).trim().replace(/[\\/]+$/, '');
        if (!fs.existsSync(d)) throw new Error('Không thấy thư mục: ' + d);
        let f;
        let len = '';
        try { f = timFileDuLieu(d); } catch (e) {
          const cha = path.dirname(d);
          if (cha === d || !/không có file dữ liệu/.test(e.message) || !fileDlTren(cha)) throw e;
          len = path.basename(d);
          d = cha;
          f = timFileDuLieu(d);
        }
        const dinh = path.join(d, 'dinh-file');
        this._doiFile(f);
        this.cd.thuMucDot = d;
        this.cd.thuMucFile = this.caiDat.donVi === 'bl' && fs.existsSync(dinh) ? dinh : d;
        this.luuCaiDat();
        if (len) this.nk.tin(`Chọn đợt: bạn chọn thư mục con “${len}” – dùng thư mục đợt “${path.basename(d)}” chứa nó`);
        await this.napDuLieu();
        return { file: f, thuMuc: this.cd.thuMucFile, dot: d, ten: path.basename(d), len, tb: this.duLieu.tb.length };
      }
      case 'dsDot': return { dang: thuMucDotCua(this.cd), ...dsThuMucDot(thuMucDotCua(this.cd)) };
      case 'moDot': {
        const d = thuMucDotCua(this.cd);
        if (!d || !fs.existsSync(d)) throw new Error('Chưa chọn thư mục đợt (hoặc thư mục đã bị chuyển đi).');
        spawn('explorer.exe', [d], { detached: true, stdio: 'ignore' }).unref();
        return {};
      }
      case 'chonTb': {
        if (this.dk.dangChay) throw new Error('Đang chạy – dừng trước rồi đổi TB đã chọn.');
        const co = new Set(this.duLieu.tb.map((t) => t.so));
        const s = new Set(l.bo ? [] : this.cd.chon || []);
        for (const x of l.them || []) if (co.has(String(x))) s.add(String(x));
        for (const x of l.bot || []) s.delete(String(x));
        this.cd.chon = [...s];
        this.luuCaiDat();
        this.phatAnh();
        return { chon: this.cd.chon };
      }
      case 'thuBao': {
        const loi = await baoMay.bao({ tieuDe: 'VBDLIS Tự Động', noiDung: 'Thông báo thử – khi app cần bạn (captcha, hết phiên…) thông báo hiện ở đây.', the: 'thu' });
        if (loi) throw new Error('Windows không hiện được thông báo: ' + loi);
        return {};
      }
      case 'chonThuMuc': {
        const d = await hopThoai.chonThuMuc({ tieuDe: 'Chọn thư mục TB (file ĐĐK / TBXN)', thuMucDau: this.cd.thuMucFile });
        if (!d) return { huy: true };
        this.cd.thuMucFile = d;
        delete this.cd.thuMucDot; // [app] 04.12-20
        this.luuCaiDat();
        if (this.cd.fileDuLieu) await this.napDuLieu();
        else this.phatAnh();
        return {};
      }
      case 'datDuLieu': // đặt thẳng đường dẫn (khi thử / tự động)
        if (l.file != null) this._doiFile(String(l.file));
        if (l.thuMuc != null) this.cd.thuMucFile = String(l.thuMuc);
        if (l.file != null || l.thuMuc != null) delete this.cd.thuMucDot; // [app] 04.12-20
        this.luuCaiDat();
        await this.napDuLieu();
        return {};
      case 'napLai':
        if (!this.cd.fileDuLieu) throw new Error('Chưa chọn file dữ liệu.');
        await this.napDuLieu();
        return {};
      case 'chay': await this.batDauChay(); return {};
      case 'tienDoDaKiem':
        if (this.nghi) { this.nghi = ''; this.ghiTtNgay(); this.nk.tin('Bạn đã kiểm tiến độ – cho chạy'); this.phatAnh(); }
        return {};
      case 'tamDung':
        if (this.dk.dangChay) { this.dk.tamDung = true; this.dk.tuTiep = 0; this.nk.tin('Tạm dừng – các luồng dừng ở thao tác kế tiếp'); }
        await this.captcha.dung();
        return {};
      case 'nghiLuong': {
        // [app] 04.12-15 (bạn: “tôi muốn có nút tắt phiên – bấm vào thì phiên đó dừng lại hoặc tiếp tục”): tắt = luồng dừng ở thao tác kế tiếp (giữ TB đang
        // làm, như ‖ Tạm dừng nhưng chỉ phiên này), lượt chạy sau không dùng phiên này; Tiếp tục = chạy tiếp / vào làm cùng ngay nếu đang chạy
        const L = this.luong.find((x) => x.ten === String(l.ten));
        if (!L) throw new Error('không có phiên ' + l.ten);
        L.nghi = typeof l.nghi === 'boolean' ? l.nghi : !L.nghi;
        if (L.nghi) await this.captcha.dung(L.captchaKey || `${this.caiDat.donVi}:${L.ten}`);
        const ds = new Set(this.cd.luongNghi || []);
        if (L.nghi) ds.add(L.ten);
        else ds.delete(L.ten);
        this.cd.luongNghi = [...ds];
        this.luuCaiDat();
        this.nk.tin(L.nghi ? (L.chay ? `Bạn tắt phiên ${L.ten} – luồng dừng ở thao tác kế tiếp, giữ TB đang làm; bấm “Tiếp tục” để chạy tiếp` : `Bạn tắt phiên ${L.ten} – lượt chạy không dùng phiên này`) : `Bạn bật lại phiên ${L.ten} – chạy tiếp`, { luong: L.ten });
        if (!L.nghi) this._luongVaoMuon();
        await this._dongBoCaptcha();
        this.phatAnh();
        return { nghi: L.nghi };
      }
      case 'tiepTuc':
        Object.assign(this.dk, { tamDung: false, tuTiep: 0, lanNghi: 0 });
        this.dk.cauDao.loiLienTiep = 0;
        this.nk.tin('Tiếp tục');
        await this._dongBoCaptcha();
        return {};
      case 'dungAnToan':
        if (this.dk.dangChay) {
          if (this.dk.dungAnToan) { this.dk.dungNgay = true; this.cn.chayTiep = false; this.nk.tin('Dừng ngay – các luồng dừng ở thao tác kế tiếp'); }
          else { this.dk.dungAnToan = true; this.nk.tin('Dừng an toàn – các luồng làm xong bước đang dở rồi dừng (bấm lần nữa: dừng ngay)'); }
          this.dk.tamDung = false;
          this.dk.tuTiep = 0;
          if (this.dk.dungNgay) await this.captcha.dung();
          this._xetHet(); // chỉ còn luồng đang hẹn giờ vào lại → dừng luôn
          this.phatAnh();
        }
        return {};
      case 'caiDat': {
        if (this.dk.dangChay) throw new Error('Đang chạy – dừng trước rồi đổi cài đặt.');
        const c = l.caiDat || {};
        // tài khoản: cv / ld của đơn vị đang chọn; blCV / blLD (bảng điều khiển bản cũ) = Xã Bắc Lũng
        const gonTk = (x) => String(x).replace(/\s+/g, '');
        if (c.cv != null) this.cd.cv = gonTk(c.cv);
        if (c.ld != null) this.cd.ld = gonTk(c.ld);
        if (c.blCV != null) this.caiDat.dv.bl.cv = gonTk(c.blCV);
        if (c.blLD != null) this.caiDat.dv.bl.ld = gonTk(c.blLD);
        if (c.cheDo === 'that' || c.cheDo === 'thu') this.caiDat.cheDo = c.cheDo;
        if (c.nguongCauDao != null) this.caiDat.nguongCauDao = Math.max(1, parseInt(c.nguongCauDao, 10) || 5);
        if (c.baoMay != null) this.caiDat.baoMay = c.baoMay === true || c.baoMay === '1';
        if (c.xacNhan != null) this.caiDat.xacNhan = c.xacNhan === true || c.xacNhan === '1';
        if (c.captchaTuDong != null) this.caiDat.captchaTuDong = c.captchaTuDong === true || c.captchaTuDong === '1';
        if (c.choToiDaGiay != null) this.caiDat.choToiDaGiay = Math.max(10, parseInt(c.choToiDaGiay, 10) || 90);
        this.luuCaiDat();
        this.dk.cauDao.nguong = this.caiDat.nguongCauDao;
        if (c.soLuong != null) await this.datSoLuong(c.soLuong);
        this._taoLuong();
        await this._dongBoCaptcha();
        this.nk.tin(`Cài đặt: ${this.cd.soLuong} luồng, chế độ ${this.caiDat.cheDo === 'that' ? 'Thật' : 'Thử'}, cầu dao ${this.caiDat.nguongCauDao}`);
        this.phatAnh();
        return {};
      }
      case 'datCaptchaTuDong':
        if (typeof l.bat !== 'boolean') throw new Error('Trạng thái CAPTCHA phải là bật hoặc tắt.');
        this.caiDat.captchaTuDong = l.bat;
        this.luuCaiDat();
        if (!l.bat) await this.captcha.dung();
        await this._dongBoCaptcha();
        this.nk.tin(l.bat ? 'CAPTCHA kéo hình: BẬT – xử lý trong các luồng đang chạy' : 'CAPTCHA kéo hình: TẮT – chờ bạn xác thực');
        this.phatAnh();
        return { bat: l.bat };
      // “Hỏi tôi trước các nút quan trọng” – đổi được cả lúc đang chạy; tắt lúc đang chờ = cho bấm nút đang chờ
      case 'datXacNhan':
        this.caiDat.xacNhan = !!l.bat;
        this.luuCaiDat();
        this.nk.tin(this.caiDat.xacNhan ? 'Chạy có xác nhận: BẬT – app hỏi bạn trước các nút quan trọng' : 'Chạy có xác nhận: TẮT – app tự bấm hết');
        this.phatAnh();
        return {};
      case 'xacNhan': {
        const L = this.luong.find((x) => x.ten === l.ten);
        if (!L || !L.xacNhan || L.xacNhan.id !== l.id) throw new Error('Luồng này không còn chờ câu đó – xem lại bảng điều khiển.');
        if (!['cho', 'dung'].includes(l.tl)) throw new Error('câu trả lời lạ');
        if (!L.xacNhan.tl) L.xacNhan.tl = l.tl;
        this.phatAnh();
        return {};
      }
      case 'datTrangThai': {
        if (Array.isArray(l.so) && l.so.length > 1) {
          // đổi cả loạt TB đã tích: TB nào không đổi được thì báo lý do, TB khác vẫn đổi
          const loi = [];
          for (const so of l.so) await this.xuLyLenh({ lenh: 'datTrangThai', so, trangThai: l.trangThai }).catch((e) => loi.push(`TB ${so}: ${e.message}`));
          if (loi.length) throw new Error(`Đã đổi ${l.so.length - loi.length} / ${l.so.length} TB.\n\n${loi.slice(0, 12).join('\n')}${loi.length > 12 ? `\n… và ${loi.length - 12} TB nữa` : ''}`);
          return {};
        }
        const goc = l.trangThai; // [app] 04.12-15: để đổi sau (TB đang chạy)
        // b1…b5 = đặt TB đúng bước đó (b1 = tiếp nhận lại từ đầu)
        // [app] 04.12-15 (bạn: “2574 nó có lịch sử làm rồi nên tool không chạy – xoá cái lịch sử làm đi”): b4moi = Bước 4 mà xóa hết dấu bước 4
        // (Kết ISO, Không giải quyết, lỗi, lần xóa dòng…), giữ Số biên nhận + phần bước 1–3 → làm lại 5 tác vụ từ đầu
        const moi4 = l.trangThai === 'b4moi';
        if (moi4) l.trangThai = 'b4';
        // [app] 04.12-19 (bạn 04/12 09:2x: “Đưa về Bước 4” các TB đã ✓ vì “tìm 5 lần” khi app chưa nhận hồ sơ bước 1–2): b4dem = Bước 4, đếm lại số lần tìm
        // từ 0 mà KHÔNG ghi dấu dsNo (“bạn đã đổi lại ✓ → không tự ✓ nữa”) – tìm đủ 5 lần vẫn không thấy thì ✓ lại như luật 04.12-2. TB đã có dsNo từ trước giữ nguyên
        const dem4 = l.trangThai === 'b4dem';
        if (dem4) l.trangThai = 'b4';
        const n = +((/^b([2-5])$/.exec(l.trangThai) || [])[1] || 0);
        if (l.trangThai === 'b1') l.trangThai = 'chua';
        if (!n && !['chua', 'lam-tiep', 'xong', 'kiem-tay'].includes(l.trangThai)) throw new Error('trạng thái không hợp lệ');
        const so = String(l.so);
        const t = this.duLieu.tb.find((x) => x.so === so);
        if (!t) throw new Error('không có TB ' + so);
        if (n && (this.kieuLam(t) === 'vy' || n === 2 || n === 5) && !t.soBienNhan && !(this.ttTb(t.so).dau || {}).sbn) throw new Error('chưa có Số biên nhận – ghi số của hồ sơ trên VBDLIS vào file dữ liệu trước (chưa có hồ sơ thì để Bước 1).');
        const cuaL = this.luong.find((x) => (x.nhom || []).includes(so));
        // “Làm tiếp” một TB đang ⏸: bảng điền chỉ còn để số TB đó ở trên (đang tìm TB khác / chờ) → đổi được ngay, trừ lúc luồng còn đóng cửa sổ của TB
        const boHoan = !!(cuaL && cuaL.kho && l.trangThai === 'lam-tiep' && (this.ttTb(so).dau || {}).hoan && !/Đóng cửa sổ|Về Danh sách/.test(cuaL.buoc || ''));
        // [app] 04.12-15 (bạn: “tôi muốn đổi được trạng thái khi vẫn đang chạy”): TB đã giao cho luồng mà luồng không làm nó lúc này → đổi ngay (lượt kế tiếp
        // bộ máy lấy dấu mới của app). Luồng đang làm đúng TB này → ghi lại, báo bộ máy dừng TB này ở chỗ kiểm tra kế tiếp, đổi giữa hai lượt (_doiChoLuong)
        if (cuaL && !l[TRONG_LUONG] && String(cuaL.tb) === so && !boHoan) {
          cuaL.doiCho = { ...(cuaL.doiCho || {}), [so]: goc };
          cuaL.boTb = so;
          const ten0 = goc === 'b4moi' ? 'Bước 4 – làm lại (xóa lịch sử bước 4)' : { b1: 'Bước 1 – làm lại từ đầu', chua: 'Bước 1 – làm lại từ đầu', 'lam-tiep': 'làm tiếp', xong: 'Xong', 'kiem-tay': 'Tạm hoãn' }[goc] || `Bước ${n} – ${Buoc.TEN[n]}`;
          this.nk.tin(`Đổi tay trạng thái → ${ten0}: luồng ${cuaL.ten} đang làm TB này – dừng TB này ở chỗ kiểm tra kế tiếp (vài giây) rồi đổi`, { tb: so });
          this.phatAnh();
          return { cho: true };
        }
        const gt = { trangThai: l.trangThai, vanDe: l.trangThai === 'chua' ? '' : 'đổi tay', luc: thoiDiem() };
        const dau = { ...(this.ttTb(so).dau || {}) };
        const vy = this.kieuLam(t) === 'vy';
        if (l.trangThai === 'chua') {
          // ○: xóa hết lịch sử, làm lại từ tiếp nhận (như tiện ích)
          Object.assign(gt, { tien: {}, buoc: '', dau: {}, lamTuDau: true, fileLuc: Date.now(), daGui: {}, daLam: {}, kieu: undefined, coGt: undefined });
          const { soBienNhan, ...con } = this.ttTb(so).sua || {};
          if (!vy) {
            gt.sua = { ...con, soBienNhan: '' };
            t.soBienNhan = '';
            if (t.kieuFile === 'vy') setTimeout(() => this._henNapLai(), 0); // làm lại từ đầu → theo cách Việt Yên, đọc lại ô của file
          }
        } else if (n) {
          // app làm tiếp từ đúng bước này; màn hình VBDLIS cho biết khác thì theo VBDLIS
          const d = Buoc.datBuoc(moi4 ? Buoc.datBuoc(dau, 3, vy, 'tay', t.thua) : dau, n, vy, 'tay', t.thua);
          if (moi4 && !vy) d.bl4mo = Date.now(); // Bắc Lũng cách cũ: mở lại “Nhập đăng ký”, không bỏ qua vì “đơn đã lưu ở bước 2”
          if (dem4 && !dau.dsNo) delete d.dsNo; // [app] 04.12-19
          Object.assign(gt, this._ttHien(d, t), { dau: d, lamTuDau: false, fileLuc: Date.now(), daGui: {} });
        } else if (l.trangThai === 'lam-tiep') {
          // bỏ ⏸ / chờ file, giữ mọi dấu đã làm → luồng làm tiếp từ chỗ dở
          delete dau.hoan;
          delete dau.blWait;
          Object.assign(gt, { trangThai: 'chua', vanDe: '', dau, fileLuc: Date.now(), daGui: {} });
          // [app] 04.12-20 (trang thật 04/12, TB 11697): bảng điền nhớ “đã bấm Lưu thửa này 2 lần” của lượt trước → lượt làm tiếp ⏸ ngay, không bấm Lưu
          // lần nào. Làm tiếp = thử lại thật: bỏ bộ đếm điền lại (…|redo); dấu “đã mở / đã bấm Lưu” (…|pending) giữ để bảng xem đơn trước, không thêm trùng
          const dl = this.ttTb(so).daLam || {};
          if (Object.keys(dl).some((k) => /\|redo$/.test(k))) gt.daLam = Object.fromEntries(Object.entries(dl).filter(([k]) => !/\|redo$/.test(k)));
          if (vy) Object.assign(gt, this._ttHien(dau, t));
        } else if (l.trangThai === 'xong') gt.dau = { ...dau, xong: dau.xong || Date.now(), xongBy: dau.xongBy || 'tay' };
        else if (vy && !dau.hoan) gt.dau = { ...dau, hoan: { at: Date.now(), lyDo: 'bạn đổi sang Tạm hoãn', loi: '' } }; // bảng điền cũng thấy ⏸, không làm TB này
        if (vy && gt.dau && !n && l.trangThai !== 'chua') Object.assign(gt, this._ttHien(gt.dau, t));
        if (this.caiDat.donVi === 'bl' && l.trangThai !== 'chua') gt.kieu = vy ? 'vy' : 'cu'; // có dấu rồi thì cách làm tính theo ô này, không theo file
        this.datTt(so, gt);
        this._coTt(t);
        this.ghiTtNgay();
        const tenTt = moi4 ? 'Bước 4 – làm lại (đã xóa lịch sử bước 4)' : { chua: 'Bước 1 – làm lại từ đầu', 'lam-tiep': 'làm tiếp', xong: 'Xong', 'kiem-tay': 'Tạm hoãn' }[l.trangThai] || `Bước ${n} – ${Buoc.TEN[n]}`;
        if (cuaL) { if (cuaL.kho) cuaL.kho.capNhat(); this.nk.tin(`Đổi tay trạng thái → ${tenTt}`, { tb: so }); return {}; }
        if (this.dk.dangChay && CHAY_DUOC.has(gt.trangThai) && !t.loiCung && !this.hangCho.includes(so)) {
          if (this._duocChay(so)) this.hangCho.push(so);
          else this.nk.canh('Lượt này chỉ chạy TB đã chọn – TB này để lượt sau', { tb: so });
        }
        this.nk.tin(`Đổi tay trạng thái → ${tenTt}`, { tb: so });
        return {};
      }
      case 'xemTb': {
        const t = this.duLieu.tb.find((y) => y.so === String(l.so)) || null;
        return { tb: t, tt: this.tt[String(l.so)] || null, tai: t ? fileTai(t, (this.tt[String(l.so)] || {}).dau) : [] };
      }
      case 'dangBan': return {}; // bạn đang mở hộp / đang gõ trên bảng: chưa tự khởi động lại
      case 'capNhatNgay': await this.capNhatNgay(); return {};
      case 'kiemGithub': { // [app] 06.12-14 bạn bấm “Kiểm tra bản mới” (Cài đặt)
        const g = this.gh;
        await g.kiem(true);
        if (g.loi) throw new Error('Tự cập nhật từ GitHub: ' + g.loi);
        return { tin: g.san ? `Đã tải bản ${g.san.ban} từ GitHub – app rảnh thì tự khởi động lại sang bản đó` : g.ganNhat ? `Trên GitHub là bản ${g.ganNhat.ban}${g.ganNhat.ban === this.ban.ban ? ' – máy này đã mới nhất' : ''}` : 'Đã kiểm GitHub' };
      }
      case 'thoat': setTimeout(() => this.thoatApp('bạn bấm Thoát'), 100); return {};
      default: throw new Error('lệnh lạ: ' + l.lenh);
    }
  }

  thoatApp(lyDo, { moLai = false } = {}) {
    if (this.thoat) return;
    this.thoat = true; // nhịp 0,4 giây của mỗi luồng báo bộ máy trong trang dừng
    clearInterval(this._nhip);
    this.captcha.dong().catch(() => {});
    this.nk.tin((moLai ? 'Khởi động lại: ' : 'Thoát app: ') + lyDo);
    clearTimeout(this._luu);
    try { this.ghiTtNgay(); } catch {}
    for (const L of this.luong) { clearTimeout(L.henBao); clearTimeout(L.henGo); }
    if (this.luong.some((L) => L.daBao)) baoMay.boHet();
    if (!moLai) {
      this.may.phat('thoat', {});
      try { fs.unlinkSync(P.MAY_CHU); } catch {}
    }
    // không đóng cửa sổ Chrome của các luồng (giữ phiên đăng nhập); chờ bộ máy nhận lệnh dừng rồi ngắt kết nối điều khiển
    setTimeout(() => {
      try { this.ghiTtNgay(); } catch {}
      for (const L of this.luong) { try { L.dt.cdp && L.dt.cdp.close(); } catch {} }
      this.may.dung();
      if (moLai) capNhat.moBanMoi();
      setTimeout(() => process.exit(0), 200);
    }, this.dk.dangChay ? 2500 : 400);
  }

  // ---------------- ảnh trạng thái cho bảng điều khiển ----------------
  phatAnh() {
    if (this._henAnh || !this.may) return;
    this._henAnh = setTimeout(() => {
      this._henAnh = null;
      this.may.phat('anh', this.anh());
    }, 200);
  }

  anh() {
    const tb = this.duLieu.tb.map((t) => {
      const s = this.ttTb(t.so);
      return {
        so: t.so,
        soBienNhan: t.soBienNhan || (s.dau || {}).sbn || '',
        trangThai: t.loiCung ? 'bo-qua' : s.trangThai === 'chua' && Object.keys(s.dau || {}).some((k) => k !== 'giao') ? 'do-dang' : s.trangThai,
        buocSo: Buoc.buocTu(s.dau, t, this.kieuLam(t) === 'vy'),
        buoc: s.buoc || '',
        luong: s.luong || '',
        vanDe: t.loiCung ? t.loiCung : s.vanDe || (['chua', 'cho-file', 'cho-ld'].includes(s.trangThai) ? t.choFile || '' : ''),
        canhBao: (t.maKiemTra || []).join('; '),
        luc: s.luc || '',
        anh: !!s.anhLoi,
        nhom: s.trangThai === 'kiem-tay' && !t.loiCung ? this._nhomHoan(t, s) : '', // [app] 06.12-10
      };
    });
    const chiTiet = this.duLieu.tb.map((t) => ({
      so: t.so,
      soBienNhan: t.soBienNhan || (this.ttTb(t.so).dau || {}).sbn || '',
      nguoiNop: t.nguoiNop ? t.nguoiNop.hoTen || '' : '',
      soChu: (t.chu || []).length,
      soThua: (t.thua || []).length,
      soFile: (t.file || []).length,
      soDaTai: fileTai(t, (this.ttTb(t.so).dau || {})).filter((f) => f.da !== 'chua').length, // [app] 04.12-2
      kiemTra: (t.maKiemTra || []).join('; '),
    }));
    const dk = this.dk;
    return {
      cheDo: this.caiDat.cheDo,
      donVi: this.caiDat.donVi,
      tenDonVi: this.dv.ten,
      cacDonVi: Object.entries(DON_VI).map(([ma, d]) => ({ ma, ten: d.ten })),
      luongToiDa: LUONG_TOI_DA,
      ramTrong: Math.round(os.freemem() / 1073741824 * 10) / 10,
      caiDat: { soLuong: this.cd.soLuong, cheDo: this.caiDat.cheDo, nguongCauDao: this.caiDat.nguongCauDao, choToiDaGiay: this.caiDat.choToiDaGiay, baoMay: this.caiDat.baoMay ? '1' : '0', captchaTuDong: this.caiDat.captchaTuDong !== false ? '1' : '0', cv: this.cd.cv || '', ld: this.cd.ld || '' },
      xacNhan: !!this.caiDat.xacNhan,
      captchaTuDong: this.caiDat.captchaTuDong !== false,
      nghi: this.nghi,
      ban: this.ban.ban,
      banTin: this.ban.noiDung,
      banMo: this.moLuc,
      banMoi: this.cn.moi ? { ...this.cn.moi, ngay: this.cn.ngay } : this.gh.san ? { ban: this.gh.san.ban, noiDung: this.gh.san.noiDung, ngay: this.cn.ngay, github: true } : null,
      github: this.gh.anh(), // [app] 06.12-14
      chon: this.cd.chon || [],
      nhomHoan: NHOM_HOAN, // [app] 06.12-10
      khiXong: this.cd.khiXong || '',
      matKhau: { cv: !!(this.cd.mk || {}).cv, ld: !!(this.cd.mk || {}).ld, saiCv: (this.dnSai || {}).cv || '', saiLd: (this.dnSai || {}).ld || '', hongCv: ((this.dnHong || {}).cv || {}).n >= 3, hongLd: ((this.dnHong || {}).ld || {}).n >= 3 }, // [app] 06.12-11
      tatMay: this.tatMay ? this.tatMay.luc : 0,
      luong: this.luong.map(({ ten, vaiTro, chay, nghi, trangThai, cong, taiKhoan, tb: so, buoc, ghiChu, captcha, xacNhan: xn }) => ({ xacNhan: xn ? { id: xn.id, cau: xn.cau, tl: xn.tl } : null, ten, vaiTro, chay: !!chay, nghi: !!nghi, trangThai: dk.tamDung && trangThai === 'dang-chay' ? 'tam-dung' : trangThai, cong, taiKhoan, tb: so, buoc, ghiChu, captcha: captcha || null })),
      duLieu: { file: this.duLieu.file, thuMucFile: this.duLieu.thuMucFile, dot: thuMucDotCua(this.cd), kiemTra: this.duLieu.kiemTra, tongHop: this.duLieu.tongHop },
      tb,
      chiTiet,
      dieuKhien: {
        dangChay: dk.dangChay,
        tamDung: dk.tamDung,
        tuTiep: dk.tuTiep ? thoiDiem(new Date(dk.tuTiep)).slice(11, 16) : '', // đang nghỉ, tự chạy tiếp lúc…
        dungAnToan: dk.dungAnToan,
        dungNgay: !!dk.dungNgay,
        daChayMs: dk.batDau ? Date.now() - dk.batDau : 0,
        conLaiMs: this.uocTinhConLai(),
        luotNay: dk.luotNay,
        cauDao: dk.cauDao,
        sauDung: dk.sauDung || '', // [app] 06.12-10
        xongSau: dk.yenTu ? Math.max(0, YEN_PHUT * 60000 * TI_LE - (Date.now() - dk.yenTu)) : -1,
      },
      nhatKy: this.nk.dong.slice(-300),
      loi: this.nk.loi.slice(-100),
    };
  }
}

module.exports = { UngDung, Huy, thoiDiem, gomCum, timFileDuLieu, tenBaoCao };
