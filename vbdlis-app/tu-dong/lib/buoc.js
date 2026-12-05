'use strict';
// Trạng thái TB = bước của hồ sơ trên VBDLIS (03/12 – bạn: “trạng thái … bước 1 bước 2 bước 3 bước 4 bước 5 để dễ bề quản lí, tb đang ở trạng thái nào
// thì làm ở trạng thái ấy”). Bước không lưu riêng: tính từ dấu tiến độ (tbStage của bộ máy), nên màn hình VBDLIS đổi dấu là trạng thái đổi theo.
const TEN = { 1: 'Tiếp nhận', 2: 'Nhập đơn', 3: 'Chờ lãnh đạo', 4: 'Hoàn tất hồ sơ', 5: 'Trả kết quả' };
const rong = (d) => !d || !Object.keys(d).some((k) => k !== 'giao'); // chưa có dấu nào (khóa giao = lần giao TB cho luồng)

// dấu → bước 1…5 (cu: như blBuoc của tiện ích; vy: như syncTo của bảng Việt Yên)
function buocTu(d, t = {}, vy = false) {
  d = d || {};
  const k = (d.fwd && !d.fwd.bad && !d.fwd.tt && d.fwd.k) || '';
  if (d.trk || d.tra || k === 'tra') return 5;
  if (vy) {
    if (d.kq || d.quet || k === 'trk') return 4;
    if (d.ld || d.kd || d.daDung || d.sot || k === 'ld') return 3;
    return d.cv || d.don ? 2 : 1;
  }
  if (d.ld || d.kd || d.kq) {
    if (d.b3 && d.b3 >= (+d.b4 || 0)) return 3;
    return d.b4 || d.kq || d.ldBy === 'csv' || (t.tienDo === 'buoc4' && d.ldBy !== 'auto') || Object.keys(d).some((x) => /^bl4/.test(x)) ? 4 : 3;
  }
  if (d.cv) return 2;
  return t.soBienNhan && !d.tn && !t.lamTuDau && t.tienDo !== 'lamTuDau' ? 2 : 1; // có số mà chưa có dấu nào: hồ sơ đã có trên VBDLIS, trang sẽ cho biết đúng bước
}

// đặt TB đúng bước n (2…5): ghi dấu còn thiếu, bỏ dấu của bước sau, bỏ ⏸ / ✓. by: 'tay' = bạn đổi, 'csv' = cột Tiến độ của file
function datBuoc(d0, n, vy, by = 'tay', thua = []) {
  const now = Date.now();
  const d = { ...(d0 || {}) };
  const bo = (re) => Object.keys(d).forEach((k) => re.test(k) && delete d[k]);
  if (d.traBy === 'ds' || d.xongBy === 'ds' || d.xongBy === 'tim') d.dsNo = now; // ✓ do app suy ra mà bạn đổi lại → không tự ✓ lại ([app] 04.12-2: cả ✓ “tìm 5 lần không thấy”)
  bo(/^(b4tim|xong|xongBy|tra|traBy|traMiss|ldUnk|sot|sotN|chk|chkN|chkTry|hoan|tnClick|rd|fwd|bl5miss|blLa|blWait|daDung|kd|kdBy)$/);
  if (n < 5) bo(/^trk/);
  if (n < 4) bo(/^(bl4.*|b4|kq|kqBy|quet|quetBy)$/);
  if (n === 4 && by === 'tay' && d.bl4P && d.bl4P.k === 'lk' && !d.bl4lk) d.bl4P = { ...d.bl4P, n: 0 }; // (1.22.29) bạn đã xem → được bấm “Cập nhật” Lưu kho lại (giữ recs0: đã có hồ sơ quét mới thì không thêm nữa)
  if (n === 4 && by === 'tay' && !d.bl4iso) bo(/^bl4(L|KG|E|xoaL)$/); // [app] 04.12-12: cả bl4xoaL (lần xóa trước hỏng – bạn đã xem) // [app] 04.12-2: cả bl4E (lỗi khác vướng 3 lần → Không giải quyết) // bạn đổi tay sang Bước 4 → đếm lại, không “Không giải quyết” theo lần trước
  if (n < 3) bo(/^(ld|ldBy|b3)$/);
  // về bước 2: làm lại từ nhập đơn (mục đã có trong đơn thì bỏ qua); giữ số thứ tự hồ sơ đã lấy
  if (n === 2) bo(/^(don|donBy|lech|htClick|bl2(sttN|ca|ho|hoN|th|bo|lt|htR|tr))$/);
  // (1.22.23) TB ⏸ vì mọi thửa đều “đã tồn tại” mà bạn đổi tay sang Bước 4 → thử thêm lại từng thửa (Bước 2 đã bỏ dấu ở trên)
  if (by === 'tay' && n === 4 && d.bl2bo && thua.length && thua.every((t) => d.bl2bo[`${String(t.soTo).trim()}_${String(t.soThua).trim()}`])) delete d.bl2bo;
  for (const [k, m] of [['tn', 1], ['cv', 2], ['ld', 3], ['trk', 5]]) {
    if (n < m || d[k]) continue;
    d[k] = now;
    d[k + 'By'] = vy && by === 'tay' ? 'suy' : by; // bảng Việt Yên coi mốc “tay” mới ghi là chắc chắn 10 phút; “suy” thì màn hình VBDLIS luôn đúng hơn
  }
  delete d.b3;
  delete d.dat;
  if (vy) {
    if (n >= 3 && !d.don) { d.don = now; d.donBy = 'suy'; }
    if (n >= 4 && !d.kq) d.kq = now;
    return d;
  }
  if (n === 3) d.b3 = now;
  if (n === 4) d.b4 = now;
  if (by === 'tay') d.dat = now;
  return d;
}

// cột Tiến độ của file (chữ đã bỏ dấu) → 'buoc2'…'buoc5' | 'lamTuDau' | 'xong' | 'hoan' | 'buoc1' (không nói gì thêm) | ''
function tuTienDo(goc, boDau) {
  const t = String(goc || '').trim();
  const s = boDau(t);
  if (/^[✓✔]/.test(t) || /^xong\b/.test(s)) return 'xong';
  if (/^⏸/.test(t) || /^tam hoan/.test(s)) return 'hoan';
  if (/chua xong.*buoc 1|lam tu buoc 1|chua co tren vbdlis/.test(s)) return 'lamTuDau';
  const m = /\bbuoc\s*([1-5])\b/.exec(s);
  return m ? 'buoc' + m[1] : /da co tren vbdlis/.test(s) ? 'buoc4' : '';
}

// dấu ban đầu theo cột Tiến độ; {} = file không nói gì / làm từ đầu
function dauTuFile(tienDo, vy) {
  const now = Date.now();
  if (tienDo === 'xong') return { xong: now, xongBy: 'csv' };
  if (tienDo === 'hoan') return { hoan: { at: now, lyDo: 'tạm hoãn theo cột Tiến độ của file', loi: '' } };
  const n = +((/^buoc([2-5])$/.exec(tienDo || '') || [])[1] || 0);
  return n ? datBuoc({}, n, vy, 'csv') : {};
}

module.exports = { TEN, rong, buocTu, datBuoc, tuTienDo, dauTuFile };
