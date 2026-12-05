'use strict';
// Chống đứng (02/12 – bạn: “tôi muốn tự động không dừng lại chỗ nào”): trang / bộ máy đứng chờ người mà không ai trả lời → app tự tải lại trang (F5)
// rồi làm tiếp từ dấu tiến độ. F5 không trả lời hộp hỏi nào và không lưu gì; việc đã bấm thì đã có dấu từ trước cú bấm nên không bấm lại.
// Cùng một TB đứng đủ 3 lần → ⏸ tạm hoãn TB đó, làm TB khác. Không có TB nào để hoãn → F5 thưa dần (tới 10 phút một lần).
// Người gọi KHÔNG đưa vào đây: captcha, trang đăng nhập, câu hỏi “Chạy có xác nhận”, 🤖 bạn tự tắt, lỗi cài đặt của luồng Lãnh đạo.

// thử trên trang giả lập: rút ngắn mọi ngưỡng (vd. 0.2)
const TI_LE = Number(process.env.VBDLIS_APP_TI_LE_CHO) || 1;
const CHO = {
  dung: 45000 * TI_LE,      // lần chạy đã dừng, trang còn chờ người (trong lần chạy đã chờ 60 giây)
  trong: 120000 * TI_LE,    // lần chạy còn dở mà cứ chờ người
  nghi: 4 * 60000 * TI_LE,  // còn TB phải làm mà đứng yên
  dau: 15000 * TI_LE,       // mới bấm Chạy mà chưa làm được việc nào (trang còn cửa sổ của TB không thuộc lượt này) – chỉ lần đầu
  lau: 25 * 60000 * TI_LE,  // một bước không nhúc nhích
  treo: 90000 * TI_LE,      // trang không trả lời
  mang: 20000 * TI_LE,      // trang báo lỗi mạng của Chrome
};
const KET = 3; // kẹt cùng một TB bấy nhiêu lần thì ⏸, làm TB khác (02/12 – bạn)
const THUA_DAN_TOI_DA = 10 * 60000;
const NHO = 60 * 60000; // đếm số lần F5 của cùng một chỗ trong 1 giờ

const LA_NGUOI = /ng[ưu][ờo]i m[áa]y|captcha|x[áa]c th[ựu]c|[đd][ăa]ng nh[ậa]p/i; // việc phải có bạn

class ChongDung {
  constructor() {
    this.khoa = '';
    this.tu = 0;
    this.lan = new Map(); // TB / chỗ đứng → { n, luc }
  }

  daNghi() { return this.lan.has('nghi'); }

  // có tiến độ thật (TB vừa thêm dấu) → đếm lại các lần “đứng yên”
  coTien() { this.lan.delete('nghi'); }

  // Gọi mỗi nhịp. dem: tên để đếm số lần (không có = khoa). khoa: '' = không đứng (đếm lại từ đầu); cho: ngưỡng; so: TB được phép ⏸ (đứng đúng TB đó); nguoi: lúc bạn bấm / gõ trên trang gần nhất
  // → '' chưa làm gì | 'tai-lai' | 'hoan' (⏸ TB so rồi tải lại)
  xet({ khoa, dem = '', cho = CHO.dung, so = '', nguoi = 0 }) {
    const now = Date.now();
    if (!khoa) { this.khoa = ''; return ''; }
    if (khoa !== this.khoa) { this.khoa = khoa; this.tu = now; }
    const id = so ? 'tb ' + so : dem || khoa;
    const cu = this.lan.get(id);
    const n = cu && now - cu.luc < NHO ? cu.n : 0;
    const nguong = so ? cho : Math.max(cho, Math.min(THUA_DAN_TOI_DA * TI_LE, cho * 2 ** Math.max(0, n - 1)));
    if (now - this.tu < nguong || now - nguoi < 60000 * TI_LE) return ''; // bạn vừa bấm / gõ trên trang → để bạn làm, 1 phút sau mới xét
    this.khoa = '';
    this.lan.set(id, { n: n + 1, luc: now });
    if (so && n >= KET - 1) { this.lan.delete(id); return 'hoan'; }
    return 'tai-lai';
  }
}

// vướng ở một bước (chưa đủ KET lần) mà trang chưa tự chạy lại → cần tải lại trang cho sạch rồi làm lại? Ở màn hình Tiếp nhận form đang điền dở nên tải
// lại luôn; màn hình khác trang tự chạy lại sau khoảng 15 giây. cho: { at, tn } trang báo; hoi: hộp đang mở; nguoi: lúc bạn bấm / gõ gần nhất
const canTaiLai = ({ cho, hoi, chay, nguoi }) => !!cho && !chay && !hoi && Date.now() - cho.at > (cho.tn ? 4000 : 35000) && Date.now() - (nguoi || 0) > 8000;

// tải lại trang; trang treo cứng không nhận lệnh → mở tab mới thay tab này (phiên đăng nhập nằm trong hồ sơ Chrome nên còn nguyên).
// true = trang đã tải lại; false = đã bỏ tab cũ, luồng phải vào lại từ đầu
async function taiLaiTrang(trang, url, treo = false) {
  const song = () => trang.send('Runtime.evaluate', { expression: 'document.readyState', returnByValue: true }, 6000).then(() => true, () => false);
  for (const ms of treo ? [12000] : [30000, 20000]) {
    if (trang.dong) return false;
    let xong = false;
    await Promise.race([trang.taiLai(ms).then(() => { xong = true; }, () => {}), new Promise((ok) => setTimeout(ok, ms + 1000))]);
    if ((xong || !treo) && (await song())) return true;
  }
  if (trang.dong) return false;
  await trang.cdp.send('Target.createTarget', { url: url || 'about:blank' }).catch(() => {});
  await trang.cdp.send('Target.closeTarget', { targetId: trang.targetId }, undefined, 5000).catch(() => {});
  return false;
}

module.exports = { KET, canTaiLai, ChongDung, taiLaiTrang, CHO, LA_NGUOI, TI_LE };
