'use strict';
// Lõi app VBDLIS Tự Động: cài đặt, dữ liệu TB + trạng thái từng TB (lưu lại → mở lại app vẫn chạy tiếp), các luồng Chrome,
// lệnh từ bảng điều khiển, vòng chạy song song: hàng chờ TB dùng chung – luồng nào rảnh thì nhận TB tiếp theo;
// tạm dừng / dừng an toàn (làm xong TB đang dở) / cầu dao (quá N lỗi liên tiếp thì tự tạm dừng); ước tính giờ còn lại.
// Đăng nhập, captcha, mật khẩu: KHÔNG tự làm – luồng gặp thì chờ bạn làm trong cửa sổ Chrome của luồng đó rồi chạy tiếp.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const os = require('node:os');
const { P, damBaoThuMuc, docJson, ghiJson } = require('./duong-dan');
const { NhatKy } = require('./nhat-ky');
const { MayChu } = require('./may-chu');
const { Luong, timTrinhDuyet } = require('./trinh-duyet');
const { ngu } = require('./trang');
const hopThoai = require('./hop-thoai');
const duLieuMod = require('./du-lieu');

const duLieuVy = require('./du-lieu-vy');
const { chayBang, kiemPhienChung, bangChung } = require('./quy-trinh/bang-dien');

// mỗi đơn vị: quy trình, cách đọc dữ liệu, tệp tiến độ, hồ sơ Chrome riêng (đăng nhập tài khoản riêng, không lẫn nhau)
const DON_VI = {
  vy: { ten: 'Phường Việt Yên', quyTrinh: () => require('./quy-trinh/viet-yen'), nap: duLieuVy.nap, trangThai: path.join(P.TU_DONG, 'trang-thai-vy.json'), hoSo: (ten) => 'VY-' + ten, luu: 'luu-vy-' },
  bl: { ten: 'Xã Bắc Lũng', quyTrinh: () => require('./quy-trinh/bac-lung'), nap: duLieuMod.nap, trangThai: P.TRANG_THAI, hoSo: (ten) => ten, luu: 'luu-' },
};
const LUONG_TOI_DA = 20;
const URL_THAT = 'https://bgi.mplis.gov.vn/';
const CHAY_DUOC = new Set(['chua', 'loi', 'cho-ld', 'cho-ban', 'dang', 'cho-file']); // TB còn phải làm khi bấm Chạy

class Huy extends Error {}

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
      { cheDo: 'that', nguongCauDao: 5, choToiDaGiay: 90, donVi: 'bl' },
      docJson(P.CAI_DAT, {})
    );
    this._chuyenCaiDat();
    this._docTt();
    this.luongDv = {}; // đơn vị → các luồng (đổi đơn vị rồi quay lại: cửa sổ Chrome vẫn còn)
    this.luong = [];
    this.dk = this._dkMoi();
    this.hangCho = [];
    this.thoat = false;
    this.cum = new Map(); // số TB → cụm cùng người
    this.chuCum = new Map(); // cụm → luồng đang giữ (trong một lượt chạy)
    this.nk.on('dong', () => this.phatAnh());
  }

  // cài đặt riêng từng đơn vị: caiDat.dv.vy / .bl (bản cũ chỉ có Bắc Lũng, ghi thẳng ở ngoài → chuyển vào)
  _chuyenCaiDat() {
    const c = this.caiDat;
    if (!DON_VI[c.donVi]) c.donVi = 'bl';
    const moi = !c.dv;
    c.dv = c.dv || {};
    if (moi && (c.fileDuLieu || c.thuMucFile || c.blCV || c.blLD || c.soLuong)) c.dv.bl = { soLuong: c.soLuong, fileDuLieu: c.fileDuLieu, thuMucFile: c.thuMucFile, cv: c.blCV, ld: c.blLD };
    for (const k of ['soLuong', 'fileDuLieu', 'thuMucFile', 'blCV', 'blLD']) delete c[k];
    for (const k of Object.keys(DON_VI)) c.dv[k] = Object.assign({ soLuong: 2, fileDuLieu: '', thuMucFile: '', cv: '', ld: '', vaiTro: {} }, JSON.parse(JSON.stringify(c.dv[k] || {})));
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
    const tt = docJson(this.dv.trangThai, {}) || {};
    this.tt = (tt.donVi === this.caiDat.donVi && tt.tb) || {}; // số TB → { trangThai, buoc, luong, vanDe, luc, ms, tien }
    // app tắt ngang lúc đang chạy: TB “đang làm” → làm dở (giữ dấu tiến độ, lần chạy sau làm tiếp)
    for (const t of Object.values(this.tt)) if (['dang', 'cho-ban'].includes(t.trangThai)) t.trangThai = 'chua';
    this.lichSuMs = Array.isArray(tt.lichSuMs) ? tt.lichSuMs : [];
    this.duLieu = { file: '', thuMucFile: '', tb: [], kiemTra: [], tongHop: {} };
  }

  _dkMoi() {
    return { dangChay: false, tamDung: false, dungAnToan: false, batDau: 0, luotNay: { tong: 0, xong: 0 }, cauDao: { loiLienTiep: 0, nguong: Number(this.caiDat.nguongCauDao) || 5 } };
  }

  quyTrinh() { return this.dv.quyTrinh(); }

  urlLamViec() {
    if (this.caiDat.cheDo === 'thu') return `http://127.0.0.1:${this.may.cong}/gia-lap/${this.quyTrinh().TRANG_GIA_LAP || ''}`;
    return URL_THAT;
  }

  _taoLuong() {
    const n = Math.max(1, Math.min(LUONG_TOI_DA, parseInt(this.cd.soLuong, 10) || 1));
    const kho = this.luongDv[this.caiDat.donVi] || (this.luongDv[this.caiDat.donVi] = new Map());
    this.luong = Array.from({ length: n }, (_, i) => {
      const ten = 'L' + (i + 1);
      const l = kho.get(ten) || { ten, trangThai: 'chua-mo', cong: '', taiKhoan: '', tb: '', buoc: '', ghiChu: '', dangNhap: false };
      kho.set(ten, l);
      l.dt = l.dt || new Luong(ten, { hoSo: this.dv.hoSo(ten) });
      l.dt.url = this.urlLamViec();
      l.bo = false;
      l.vaiTro = (this.cd.vaiTro || {})[ten] === 'ld' ? 'ld' : 'cv';
      return l;
    });
  }

  // ---------------- khởi động ----------------
  async khoiDong({ moBang = true } = {}) {
    this.may = new MayChu({
      thuMucGiaoDien: P.GIAO_DIEN,
      thuMucGiaLap: path.join(P.REPO, 'vbdlis-dien-nhanh', 'test'),
      xuLyLenh: (l) => this.xuLyLenh(l),
      layAnh: () => this.anh(),
    });
    await this.may.batDau(parseInt(process.env.VBDLIS_APP_CONG, 10) || 0); // biến môi trường: chỉ dùng khi thử
    ghiJson(P.MAY_CHU, { cong: this.may.cong, ma: this.may.ma, pid: process.pid, luc: new Date().toISOString() });
    this._donAnhLoi();
    this._taoLuong();
    this.nk.tin(`App mở (đơn vị ${this.dv.ten}, chế độ ${this.caiDat.cheDo === 'that' ? 'Thật' : 'Thử'}, ${this.luong.length} luồng)`);
    if (this.cd.fileDuLieu) await this.napDuLieu().catch((e) => this.nk.baoLoi('Nạp dữ liệu lỗi: ' + e.message));
    this.kiemPhien().catch(() => {});
    if (moBang) this.moBang();
    // kiểm phiên định kỳ khi đang rảnh (bạn vừa đăng nhập thì bảng tự cập nhật); cập nhật giờ khi đang chạy
    this._nhip = setInterval(() => {
      if (this.dk.dangChay) this.phatAnh();
      // đang chạy: luồng chưa chạy (vừa mở / vừa đăng nhập) cũng được kiểm → vào làm cùng
      if (Date.now() - (this._kiemCuoi || 0) > (this.dk.dangChay ? 6000 : 15000)) this.kiemPhien().then(() => this._luongVaoMuon()).catch(() => {});
      this._tuThoatNeuRanh();
    }, 1000);
  }

  _tuThoatNeuRanh() {
    if (this.may.soKhach() > 0 || this.dk.dangChay) { this._ranhTu = 0; return; }
    if (!this._ranhTu) this._ranhTu = Date.now();
    if (Date.now() - this._ranhTu > 5 * 60 * 1000) this.thoatApp('không còn cửa sổ bảng điều khiển nào mở, không chạy gì');
  }

  moBang() {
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
    const kq = await this.dv.nap({ file: cd.fileDuLieu, thuMucFile: cd.thuMucFile, sua, tbMoi });
    if (dvNap !== this.caiDat.donVi) return; // vừa đổi đơn vị trong lúc đọc file
    for (const t of kq.tb) { this._coTt(t); this._dauTuFile(t); }
    this._datChe(kq.tb);
    if (kq.trang) this.nk.tin(`File Excel: đọc trang tính “${kq.trang}”`);
    this.duLieu = { file: cd.fileDuLieu, thuMucFile: cd.thuMucFile, ...kq };
    for (const L of this.luong) if (L.kho) L.kho.capNhat();
    const th = kq.tongHop || {};
    this.nk.tin(`Nạp dữ liệu: ${kq.tb.length} TB · lỗi cứng ${th.loiCung || 0} · chuẩn hoá ${th.chuanHoa || 0} · cảnh báo ${th.canhBao || 0}`);
    this.phatAnh();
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

  // kết quả các TB → CSV cạnh file dữ liệu (không ghi tên người, số giấy tờ)
  xuatKetQua() {
    if (!this.duLieu.tb.length) throw new Error('Chưa có dữ liệu.');
    const TEN = { chua: 'Chưa chạy', 'do-dang': 'Đang dở', dang: 'Đang làm', xong: 'Xong', 'cho-ld': 'Chờ lãnh đạo', 'kiem-tay': 'Cần kiểm tra tay', loi: 'Lỗi lúc chạy', 'bo-qua': 'Lỗi dữ liệu', 'cho-ban': 'Chờ bạn', 'cho-file': 'Chờ file' };
    const o = (v) => {
      let s = String(v == null ? '' : v).replace(/\s*[\r\n]+\s*/g, ' ');
      if (/^[=+@]/.test(s)) s = "'" + s;
      return /[",;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const dong = [['Số TB', 'Số biên nhận', 'Trạng thái', 'Bước', 'Luồng', 'Vấn đề / Lỗi', 'Cảnh báo dữ liệu', 'Thời điểm'],
      ...this.anh().tb.map((t) => [t.so, t.soBienNhan, TEN[t.trangThai] || t.trangThai, t.buoc, t.luong, this.nk.che(t.vanDe), t.canhBao, t.luc])];
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const file = path.join(path.dirname(this.duLieu.file), `ket-qua-chay ${p2(d.getDate())}.${p2(d.getMonth() + 1)} ${p2(d.getHours())}h${p2(d.getMinutes())}.csv`);
    fs.writeFileSync(file, '\ufeff' + dong.map((h) => h.map(o).join(',')).join('\r\n') + '\r\n', 'utf8');
    this.nk.tin('Đã xuất kết quả: ' + file);
    return file;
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

  // Việt Yên: cột Tiến độ trong file do tiện ích xuất → dấu ban đầu (chỉ khi app chưa có dấu nào, bạn chưa đặt lại ○)
  _dauTuFile(t) {
    if (!t.dauFile || t.lamTuDau) return;
    const s = this.ttTb(t.so);
    if (Object.keys(s.dau || {}).length || s.trangThai !== 'chua') return;
    s.dau = t.dauFile;
    Object.assign(s, this._ttHien(s.dau));
  }

  // dấu tiến độ → { trangThai, buoc, vanDe } để hiện lúc không chạy (“đang làm” → chưa xong, hiện là ◐ Đang dở)
  _ttHien(dau) {
    const x = this.quyTrinh().trangThaiTuDau(dau);
    return { trangThai: x.trangThai === 'dang' ? 'chua' : x.trangThai, buoc: x.buoc || '', vanDe: x.vanDe || '' };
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

  ghiTtNgay() { ghiJson(this.dv.trangThai, { donVi: this.caiDat.donVi, tb: this.tt, lichSuMs: this.lichSuMs.slice(-50) }); }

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

  async _dongLuong(L) {
    await L.dt.dong();
    Object.assign(L, { trangThai: 'chua-mo', cong: '', taiKhoan: '', dangNhap: false, ghiChu: '' });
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
    if (!this.duLieu.tb.length && !this.luong.some((L) => L.vaiTro === 'ld')) throw new Error('Chưa có dữ liệu – chọn file dữ liệu trước.');
    const tk = [this.cd.cv, this.cd.ld].map((x) => String(x || '').trim().toLowerCase());
    if (!tk[0] || !tk[1]) throw new Error(`Chưa đặt đủ tài khoản chuyên viên và lãnh đạo ${this.dv.ten} – xem tab Cài đặt.`);
    if (tk[0] === tk[1]) throw new Error('Tài khoản chuyên viên và lãnh đạo đang là cùng một tên – sửa ở tab Cài đặt.');
    if (this._dangBatDau) return;
    this._dangBatDau = true;
    try { await this._batDau(); } finally { this._dangBatDau = false; }
  }

  async _batDau() {
    for (const L of this.luong) { L.loiDung = false; L.ngan = 0; }
    await this.kiemPhien();
    if (this.caiDat.cheDo === 'thu') {
      // trang giả lập ở cổng của lần mở app trước → mở lại ở cổng này
      for (const L of this.luong) if (L.dt.dangNoi()) await L.dt.veTrangLamViec().catch(() => {});
      await this.kiemPhien();
    }
    const tatCa = this.luong.filter((L) => L.trangThai === 'san-sang');
    const san = tatCa.filter((L) => L.vaiTro !== 'ld');
    if (!tatCa.length) throw new Error('Chưa luồng nào đăng nhập – bấm “Mở Chrome các luồng”, đăng nhập VBDLIS trong từng cửa sổ rồi bấm “Kiểm phiên”.');
    const ds = this.duLieu.tb.filter((t) => !t.loiCung && CHAY_DUOC.has(this.ttTb(t.so).trangThai));
    // TB chưa làm trước, TB lỗi lần trước làm sau
    this.hangCho = [...ds.filter((t) => this.ttTb(t.so).trangThai !== 'loi'), ...ds.filter((t) => this.ttTb(t.so).trangThai === 'loi')].map((t) => t.so);
    if (!this.hangCho.length && tatCa.length === san.length) throw new Error('Không còn TB nào cần chạy.');
    if (!san.length && this.hangCho.length) this.nk.canh('Chưa luồng chuyên viên nào sẵn sàng – chỉ luồng Lãnh đạo chạy; đăng nhập luồng chuyên viên thì luồng đó tự vào làm');
    this.dk = this._dkMoi();
    Object.assign(this.dk, { dangChay: true, dungNgay: false, batDau: Date.now(), luotNay: { tong: this.hangCho.length, xong: 0 }, daDem: new Set() });
    // TB đã ở ◐ trước lượt này: chỉ tính là xong khi ✓; TB ○: tính khi đã chuyển lãnh đạo
    const daLd = (t) => { const d = this.ttTb(t.so).dau; return !!(d && d.ld) || (t.tienDo === 'buoc4' && !t.lamTuDau); };
    this.dk.daLd = new Set(ds.filter(daLd).map((t) => t.so));
    // Việt Yên: số 033205007296 dùng chung cho chủ chỉ có CMND – không phải cùng một người
    this.cum = gomCum(this.duLieu.tb, this.caiDat.donVi === 'vy' ? new Set([duLieuMod.CMND_THAY]) : undefined);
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
    this.nk.tin(`Bắt đầu chạy ${this.hangCho.length} TB trên ${tatCa.length} luồng (${tatCa.map((l) => l.ten + (l.vaiTro === 'ld' ? ' Lãnh đạo' : '')).join(', ')})`);
    this.phatAnh();
    this.soChay = 0;
    for (const L of tatCa) this._chayMot(L);
  }

  // một luồng vào chạy; luồng cuối cùng dừng = hết lượt
  _chayMot(L) {
    if (L.chay) return;
    L.chay = true;
    L.batDau = Date.now();
    this.soChay++;
    const qt = this.quyTrinh();
    (qt.chayLuong ? this.chayLuongQT(L) : this.chayLuong(L)).catch((e) => this.nk.baoLoi(e.message, { luong: L.ten })).then(() => {
      L.chay = false;
      L.ngan = Date.now() - L.batDau < 15000 ? (L.ngan || 0) + 1 : 0; // vào rồi ra ngay: quá 3 lần thì thôi tự vào lại
      if (--this.soChay > 0) {
        if (this.soChay === this.luong.filter((x) => x.chay && x.vaiTro === 'ld').length && !this.dk.dungAnToan) this.nk.tin('Luồng chuyên viên đã hết việc – luồng Lãnh đạo vẫn chạy (bấm “Dừng an toàn” để tắt)');
        return;
      }
      const lyDo = this.dk.dungNgay ? 'dừng ngay' : this.dk.dungAnToan ? 'dừng an toàn' : this.hangCho.length ? 'dừng' : 'hết TB trong lượt';
      this.dk.dangChay = false;
      this.dk.tamDung = false;
      this.dk.dungAnToan = false;
      this.nk.tin(`Đã dừng (${lyDo}): xong ${this.dk.luotNay.xong} / ${this.dk.luotNay.tong} TB lượt này`);
      this.luuTt();
      this.phatAnh();
    });
  }

  // đang chạy mà luồng khác vừa sẵn sàng (mới mở thêm Chrome, vừa đăng nhập, mở lại cửa sổ đã đóng) → vào làm cùng
  _luongVaoMuon() {
    if (!this.dk.dangChay || this.dk.tamDung || this.dk.dungAnToan || this.thoat) return;
    for (const L of this.luong) {
      if (L.chay || L.trangThai !== 'san-sang' || L.loiDung || L.ngan >= 3) continue;
      const con = this.hangCho.some((s) => { const c = this.chuCum.get(this.cum.get(s) || s); return !c || c === L.ten; });
      if (L.vaiTro !== 'ld' && !con) continue;
      this.nk.tin('Luồng vào làm cùng', { luong: L.ten });
      this._chayMot(L);
    }
  }

  async chayLuong(L) {
    try {
      while (this.dk.dangChay && !this.dk.dungAnToan && !this.thoat) {
        while (this.dk.tamDung && !this.thoat && !this.dk.dungAnToan) {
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
    const tim = (so) => app.duLieu.tb.find((t) => t.so === so);
    const nhanNeu = (dk, n) => {
      const moi = [];
      for (let i = 0; i < app.hangCho.length && moi.length < n; ) {
        const so = app.hangCho[i];
        const c = app.cum.get(so) || so;
        const chu = app.chuCum.get(c);
        if ((chu && chu !== L.ten) || !dk(so, c)) { i++; continue; }
        app.chuCum.set(c, L.ten);
        // cả cụm cùng người đi cùng luồng
        const ca = app.hangCho.filter((s) => (app.cum.get(s) || s) === c);
        app.hangCho = app.hangCho.filter((s) => !ca.includes(s));
        i = 0;
        for (const s of ca) if (tim(s)) { app.datTt(s, { luong: L.ten }); moi.push(s); }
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
      // bảng điền (Việt Yên / Lãnh đạo): tài khoản theo Cài đặt của đơn vị; bạn sửa trong bảng điền thì ghi ngược lại
      taiKhoan: () => ({ cv: app.cd.cv || '', ld: app.cd.ld || '', tuISO: !!app.cd.tuISO }),
      datTaiKhoan(o) {
        for (const [k, v] of Object.entries(o)) app.cd[k] = k === 'tuISO' ? !!v : String(v).replace(/\s+/g, '');
        app.luuCaiDat();
        app.phatAnh();
      },
      ganKho(kho) { L.kho = kho; },
      luu() { app.luuTt(); },
      thoat: () => app.thoat,
      // dấu tiến độ bảng điền vừa ghi → trạng thái TB trên bảng điều khiển
      dauDoi(so, dau) {
        const x = app.quyTrinh().trangThaiTuDau(dau);
        const cu = app.ttTb(so);
        const gt = { trangThai: x.trangThai, buoc: x.buoc || '', vanDe: x.vanDe || '' };
        if (x.trangThai === 'chua' && cu.trangThai === 'dang') delete gt.trangThai;
        if (Object.keys(gt).every((k) => (cu[k] || '') === gt[k])) return;
        app.datTt(so, { ...gt, luc: thoiDiem() });
        if (x.trangThai === 'kiem-tay' && cu.vanDeBao !== x.vanDe) { cu.vanDeBao = x.vanDe; app.nk.canh('⏸ tạm hoãn: ' + (x.vanDe || ''), { ...ng, tb: so }); }
        if (x.trangThai === 'cho-ld' || x.trangThai === 'xong') ctx.xongTb(so, x.trangThai);
      },
      // bước đang làm của luồng (chỉ hiện, không lưu – có thể có tên người)
      buocLuong(ten, so) {
        if (L.buoc === ten && L.tb === so) return;
        L.buoc = ten;
        if (L.tb !== so) { L.tb = so; if (so && L.nhom.includes(so) && app.ttTb(so).trangThai === 'chua') app.datTt(so, { trangThai: 'dang' }); }
        app.phatAnh();
      },
      // nhận thêm khoảng n TB từ hàng chờ chung (nguyên cụm cùng người)
      // – không quá phần chia đều cho các luồng đang chạy (đợt ít TB thì luồng nào cũng có việc)
      nhanThem: (n) => nhanNeu(() => true, Math.min(n, Math.ceil(app.hangCho.length / Math.max(1, app.luong.filter((x) => x.vaiTro !== 'ld' && ['san-sang', 'dang-chay', 'cho-ban', 'tam-dung'].includes(x.trangThai)).length)))),
      // đầu lượt: mọi TB ◐ đã chia cho luồng này
      nhanDau: () => nhanNeu((so, c) => app.chuCum.get(c) === L.ten, Infinity),
      boKhoiNhom(so) { L.nhom = L.nhom.filter((s) => s !== so); },
      nhanLai(so) { if (!L.nhom.includes(so)) L.nhom.push(so); },
      nhom: () => L.nhom.map(tim).filter(Boolean),
      tatCa: () => app.duLieu.tb,
      // TB lạ (bộ máy vừa tách, app chưa kịp nhận) cũng là của luồng này
      cuaToi: (so) => L.nhom.includes(so) || !tim(so),
      con: () => app.hangCho.filter((s) => { const c = app.chuCum.get(app.cum.get(s) || s); return !c || c === L.ten; }).length,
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
        if (!tim(so)) app.duLieu.tb.push({ ...t.moi, so, hang: [], file: [], maKiemTra: [], loiCung: '', choFile: '' });
        if (!L.nhom.includes(so)) L.nhom.push(so);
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
      buoc(ten, so) { L.buoc = ten; if (so) { L.tb = so; app.datTt(so, { buoc: ten, ...(app.ttTb(so).trangThai === 'chua' && L.nhom.includes(so) ? { trangThai: 'dang' } : {}) }); } else app.phatAnh(); },
      log: (m, so) => app.nk.tin(m, { ...ng, tb: so || '' }),
      canh: (m, so) => app.nk.canh(m, { ...ng, tb: so || '' }),
      baoLoi: (m, so) => app.nk.baoLoi(m, { ...ng, tb: so || '' }),
      ghiChu(m) { if (L.trangThai !== 'cho-ban') { L.ghiChu = m; app.phatAnh(); } },
      tamDungTatCa(m) {
        app.dk.tamDung = true;
        app.nk.baoLoi(`Tạm dừng mọi luồng: ${m} – xem các TB ▲ rồi bấm “Tiếp tục”.`, ng);
        app.phatAnh();
      },
      loi(m, so) {
        app.nk.baoLoi(m, { ...ng, tb: so || '' });
        app.dk.cauDao.loiLienTiep++;
        if (app.dk.cauDao.loiLienTiep >= app.dk.cauDao.nguong && !app.dk.tamDung) {
          app.dk.tamDung = true;
          app.nk.baoLoi(`Cầu dao: ${app.dk.cauDao.loiLienTiep} lỗi liên tiếp – tạm dừng mọi luồng. Kiểm tra rồi bấm “Tiếp tục”.`);
        }
      },
      tot() { app.dk.cauDao.loiLienTiep = 0; },
      // đếm tiến độ lượt này – mỗi TB một lần
      xongTb(so, trangThai) {
        const d = app.dk;
        if (!d.daDem || d.daDem.has(so) || (trangThai === 'cho-ld' && d.daLd.has(so))) return;
        d.daDem.add(so);
        d.luotNay.xong = d.daDem.size;
        d.luotNay.tong = Math.max(d.luotNay.tong, d.daDem.size);
        app.phatAnh();
      },
      dk: () => ({ dung: app.thoat || !!app.dk.dungNgay, tamDung: app.dk.tamDung }),
      dung: () => app.thoat || !app.dk.dangChay || !!app.dk.dungNgay,
      dungAnToan: () => app.dk.dungAnToan,
      async diemDung() {
        while (app.dk.tamDung && !app.thoat && !app.dk.dungAnToan) {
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
        app.hienLuong(L.ten).catch(() => {}); // đưa cửa sổ cần bạn ra trước
      },
      hetChoBan(so) {
        if (L.trangThai === 'cho-ban') { L.trangThai = 'dang-chay'; L.ghiChu = ''; }
        for (const s of new Set([so, L.tbChoBan])) if (s && app.ttTb(s).trangThai === 'cho-ban') app.datTt(s, { trangThai: 'dang' });
        L.tbChoBan = '';
        app.phatAnh();
      },
      ngu,
    };
    L.trangThai = 'dang-chay';
    this.phatAnh();
    try {
      const trang = await L.dt.layTrang();
      ctx.trang = trang;
      await trang.send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {}); // cửa sổ bị che vẫn chạy như đang xem
      if (L.vaiTro === 'ld') await chayBang(ctx, { donVi: this.caiDat.donVi, vaiTro: 'ld' });
      else await this.quyTrinh().chayLuong(ctx);
    } catch (e) {
      if (!(e instanceof Huy)) {
        L.loiDung = true; // không tự vào lại – bạn bấm “Mở” ở luồng này / ▶ Chạy
        L.trangThai = 'loi';
        L.ghiChu = e.message;
        this.nk.baoLoi(`Luồng dừng vì lỗi: ${e.message}`, ng);
      }
    } finally {
      // TB đã giao mà chưa làm xong trong lượt → trả lại hàng chờ cho lượt sau
      for (const s of L.nhom) if (['dang', 'cho-ban'].includes(this.ttTb(s).trangThai)) this.datTt(s, { trangThai: 'chua' });
      // luồng này hỏng mà luồng khác còn chạy → trả TB chưa xong về hàng chờ cho luồng khác
      if (L.trangThai === 'loi' && this.dk.dangChay && !this.dk.dungAnToan) {
        for (const [c, ten] of [...this.chuCum]) if (ten === L.ten) this.chuCum.delete(c);
        this.hangCho.push(...L.nhom.filter((s) => CHAY_DUOC.has(this.ttTb(s).trangThai)));
      }
      L.nhom = [];
      Object.assign(L, { tb: '', buoc: '' });
      if (!['loi', 'chua-mo'].includes(L.trangThai)) { L.trangThai = L.dangNhap ? 'san-sang' : 'chua-dang-nhap'; L.ghiChu = ''; }
      this.phatAnh();
    }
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
        while (app.dk.tamDung && !app.thoat) await ngu(300);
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
      if (this.dk.cauDao.loiLienTiep >= this.dk.cauDao.nguong && !this.dk.tamDung) {
        this.dk.tamDung = true;
        this.nk.baoLoi(`Cầu dao: ${this.dk.cauDao.loiLienTiep} lỗi liên tiếp – tạm dừng mọi luồng. Kiểm tra rồi bấm “Tiếp tục”.`);
      }
    } else {
      this.dk.cauDao.loiLienTiep = 0;
      if (kq.trangThai === 'xong' || kq.trangThai === 'cho-ld') {
        this.lichSuMs.push(ms);
        if (this.lichSuMs.length > 50) this.lichSuMs.shift();
      }
      const ten = { xong: '✓ Xong', 'cho-ld': '● Chờ lãnh đạo', 'kiem-tay': '▲ Cần kiểm tra tay' }[kq.trangThai] || kq.trangThai;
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
    if (this.dk.dangChay && ['chonFile', 'chonThuMuc', 'datDuLieu', 'napTienDo'].includes(l.lenh)) throw new Error('Đang chạy – dừng trước rồi đổi dữ liệu.');
    switch (l.lenh) {
      case 'moBang': this.moBang(); return {};
      case 'moLuong': await this.moLuong(l.ten); return {};
      case 'doiDonVi': await this.doiDonVi(String(l.donVi)); return {};
      case 'soLuong': await this.datSoLuong(l.n, { mo: !!l.mo, them: Number(l.them) || 0 }); return {};
      case 'vaiTroLuong': await this.datVaiTro(String(l.ten), l.vaiTro); return {};
      case 'napTienDo': {
        const f = l.file || (await hopThoai.chonFile({ tieuDe: 'Chọn file tien-do-vbdlis-….json (tiện ích: ☰ Tiến độ → Lưu tiến độ)', loc: 'Tiến độ / cấu hình của tiện ích (*.json)|*.json', thuMucDau: path.join(os.homedir(), 'Downloads') }));
        if (!f) return { huy: true };
        return this.napTienDo(f);
      }
      case 'xepCuaSo': await this.xepCuaSo(); return {};
      case 'xuatKetQua': return { file: this.xuatKetQua() };
      case 'xemAnh': {
        const f = (this.tt[String(l.so)] || {}).anhLoi;
        if (!f || !fs.existsSync(f)) throw new Error('TB này chưa có ảnh lúc lỗi.');
        spawn('explorer.exe', [f], { detached: true, stdio: 'ignore' }).unref();
        return {};
      }
      case 'hienLuong': await this.hienLuong(l.ten); return {};
      case 'kiemPhien': await this.kiemPhien(); return {};
      case 'chonFile': {
        const f = await hopThoai.chonFile({ thuMucDau: this.cd.fileDuLieu ? path.dirname(this.cd.fileDuLieu) : '' });
        if (!f) return { huy: true };
        this.cd.fileDuLieu = f;
        this.luuCaiDat();
        await this.napDuLieu();
        return {};
      }
      case 'chonThuMuc': {
        const d = await hopThoai.chonThuMuc({ tieuDe: 'Chọn thư mục TB (file ĐĐK / TBXN)', thuMucDau: this.cd.thuMucFile });
        if (!d) return { huy: true };
        this.cd.thuMucFile = d;
        this.luuCaiDat();
        if (this.cd.fileDuLieu) await this.napDuLieu();
        else this.phatAnh();
        return {};
      }
      case 'datDuLieu': // đặt thẳng đường dẫn (khi thử / tự động)
        if (l.file != null) this.cd.fileDuLieu = String(l.file);
        if (l.thuMuc != null) this.cd.thuMucFile = String(l.thuMuc);
        this.luuCaiDat();
        await this.napDuLieu();
        return {};
      case 'napLai':
        if (!this.cd.fileDuLieu) throw new Error('Chưa chọn file dữ liệu.');
        await this.napDuLieu();
        return {};
      case 'chay': await this.batDauChay(); return {};
      case 'tamDung':
        if (this.dk.dangChay) { this.dk.tamDung = true; this.nk.tin('Tạm dừng – các luồng dừng ở thao tác kế tiếp'); }
        return {};
      case 'tiepTuc':
        this.dk.tamDung = false;
        this.dk.cauDao.loiLienTiep = 0;
        this.nk.tin('Tiếp tục');
        return {};
      case 'dungAnToan':
        if (this.dk.dangChay) {
          if (this.dk.dungAnToan) { this.dk.dungNgay = true; this.nk.tin('Dừng ngay – các luồng dừng ở thao tác kế tiếp'); }
          else { this.dk.dungAnToan = true; this.nk.tin('Dừng an toàn – các luồng làm xong bước đang dở rồi dừng (bấm lần nữa: dừng ngay)'); }
          this.dk.tamDung = false;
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
        if (c.tuISO != null) this.cd.tuISO = c.tuISO === true || c.tuISO === '1' || c.tuISO === 'on';
        if (c.cheDo === 'that' || c.cheDo === 'thu') this.caiDat.cheDo = c.cheDo;
        if (c.nguongCauDao != null) this.caiDat.nguongCauDao = Math.max(1, parseInt(c.nguongCauDao, 10) || 5);
        if (c.choToiDaGiay != null) this.caiDat.choToiDaGiay = Math.max(10, parseInt(c.choToiDaGiay, 10) || 90);
        this.luuCaiDat();
        this.dk.cauDao.nguong = this.caiDat.nguongCauDao;
        if (c.soLuong != null) await this.datSoLuong(c.soLuong);
        this._taoLuong();
        this.nk.tin(`Cài đặt: ${this.cd.soLuong} luồng, chế độ ${this.caiDat.cheDo === 'that' ? 'Thật' : 'Thử'}, cầu dao ${this.caiDat.nguongCauDao}`);
        this.phatAnh();
        return {};
      }
      case 'datTrangThai': {
        if (!['chua', 'lam-tiep', 'xong', 'kiem-tay'].includes(l.trangThai)) throw new Error('trạng thái không hợp lệ');
        const so = String(l.so);
        const t = this.duLieu.tb.find((x) => x.so === so);
        if (!t) throw new Error('không có TB ' + so);
        const cuaL = this.luong.find((x) => (x.nhom || []).includes(so));
        if (cuaL && !(cuaL.kho && String(cuaL.tb) !== so)) throw new Error(cuaL.kho ? `Luồng ${cuaL.ten} đang làm đúng TB này – tạm dừng trước rồi đổi.` : 'TB đang được giao cho một luồng – dừng trước rồi đổi.');
        const gt = { trangThai: l.trangThai, vanDe: l.trangThai === 'chua' ? '' : 'đổi tay', luc: thoiDiem() };
        const dau = { ...(this.ttTb(so).dau || {}) };
        if (l.trangThai === 'chua') {
          // ○: xóa hết lịch sử, làm lại từ tiếp nhận (như tiện ích)
          Object.assign(gt, { tien: {}, buoc: '', dau: {}, lamTuDau: true, fileLuc: Date.now(), daGui: {}, daLam: {} });
          const { soBienNhan, ...con } = this.ttTb(so).sua || {};
          if (this.caiDat.donVi === 'bl') {
            gt.sua = { ...con, soBienNhan: '' };
            t.soBienNhan = '';
          }
        } else if (l.trangThai === 'lam-tiep') {
          // bỏ ⏸ / chờ file, giữ mọi dấu đã làm → luồng làm tiếp từ chỗ dở
          delete dau.hoan;
          delete dau.blWait;
          Object.assign(gt, { trangThai: 'chua', vanDe: '', dau, fileLuc: Date.now(), daGui: {} });
          if (this.caiDat.donVi === 'vy') Object.assign(gt, this._ttHien(dau));
        } else if (l.trangThai === 'xong') gt.dau = { ...dau, xong: dau.xong || Date.now(), xongBy: dau.xongBy || 'tay' };
        else if (this.caiDat.donVi === 'vy' && !dau.hoan) gt.dau = { ...dau, hoan: { at: Date.now(), lyDo: 'bạn đánh dấu cần kiểm tra tay', loi: '' } }; // bảng điền cũng thấy ⏸, không làm TB này
        if (this.caiDat.donVi === 'vy' && gt.dau && l.trangThai !== 'chua') Object.assign(gt, this._ttHien(gt.dau));
        this.datTt(so, gt);
        this._coTt(t);
        this.ghiTtNgay();
        if (cuaL) { cuaL.kho.capNhat(); this.nk.tin(`Đổi tay trạng thái → ${l.trangThai}`, { tb: so }); return {}; }
        if (this.dk.dangChay && gt.trangThai === 'chua' && !t.loiCung && !this.hangCho.includes(so)) this.hangCho.push(so);
        this.nk.tin(`Đổi tay trạng thái → ${l.trangThai}`, { tb: so });
        return {};
      }
      case 'xemTb': return { tb: this.duLieu.tb.find((t) => t.so === String(l.so)) || null, tt: this.tt[String(l.so)] || null };
      case 'thoat': setTimeout(() => this.thoatApp('bạn bấm Thoát'), 100); return {};
      default: throw new Error('lệnh lạ: ' + l.lenh);
    }
  }

  thoatApp(lyDo) {
    if (this.thoat) return;
    this.thoat = true; // nhịp 0,4 giây của mỗi luồng báo bộ máy trong trang dừng
    this.nk.tin('Thoát app: ' + lyDo);
    clearTimeout(this._luu);
    try { this.ghiTtNgay(); } catch {}
    this.may.phat('thoat', {});
    try { fs.unlinkSync(P.MAY_CHU); } catch {}
    // không đóng cửa sổ Chrome của các luồng (giữ phiên đăng nhập); chờ bộ máy nhận lệnh dừng rồi ngắt kết nối điều khiển
    setTimeout(() => {
      try { this.ghiTtNgay(); } catch {}
      for (const L of this.luong) { try { L.dt.cdp && L.dt.cdp.close(); } catch {} }
      this.may.dung();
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
        soBienNhan: t.soBienNhan || '',
        trangThai: t.loiCung ? 'bo-qua' : s.trangThai === 'chua' && Object.keys(s.dau || {}).some((k) => k !== 'giao') ? 'do-dang' : s.trangThai,
        buoc: s.buoc || '',
        luong: s.luong || '',
        vanDe: t.loiCung ? t.loiCung : s.vanDe || (s.trangThai === 'chua' || s.trangThai === 'cho-file' ? t.choFile || '' : ''),
        canhBao: (t.maKiemTra || []).join('; '),
        luc: s.luc || '',
        anh: !!s.anhLoi,
      };
    });
    const chiTiet = this.duLieu.tb.map((t) => ({
      so: t.so,
      soBienNhan: t.soBienNhan || '',
      nguoiNop: t.nguoiNop ? t.nguoiNop.hoTen || '' : '',
      soChu: (t.chu || []).length,
      soThua: (t.thua || []).length,
      soFile: (t.file || []).length,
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
      caiDat: { soLuong: this.cd.soLuong, cheDo: this.caiDat.cheDo, nguongCauDao: this.caiDat.nguongCauDao, choToiDaGiay: this.caiDat.choToiDaGiay, cv: this.cd.cv || '', ld: this.cd.ld || '', tuISO: !!this.cd.tuISO },
      luong: this.luong.map(({ ten, vaiTro, chay, trangThai, cong, taiKhoan, tb: so, buoc, ghiChu }) => ({ ten, vaiTro, chay: !!chay, trangThai: dk.tamDung && trangThai === 'dang-chay' ? 'tam-dung' : trangThai, cong, taiKhoan, tb: so, buoc, ghiChu })),
      duLieu: { file: this.duLieu.file, thuMucFile: this.duLieu.thuMucFile, kiemTra: this.duLieu.kiemTra, tongHop: this.duLieu.tongHop },
      tb,
      chiTiet,
      dieuKhien: {
        dangChay: dk.dangChay,
        tamDung: dk.tamDung,
        dungAnToan: dk.dungAnToan,
        dungNgay: !!dk.dungNgay,
        daChayMs: dk.batDau ? Date.now() - dk.batDau : 0,
        conLaiMs: this.uocTinhConLai(),
        luotNay: dk.luotNay,
        cauDao: dk.cauDao,
      },
      nhatKy: this.nk.dong.slice(-300),
      loi: this.nk.loi.slice(-100),
    };
  }
}

module.exports = { UngDung, Huy, thoiDiem, gomCum };
