'use strict';
// File tiến độ của từng đơn vị (trang-thai.json / trang-thai-vy.json) + bản sao. Mất file này thì app tưởng chưa làm TB nào và tiếp nhận
// lại hồ sơ đã có trên VBDLIS → phải giữ bằng được:
//   – mỗi lần lưu ghi HAI nơi: file chính, rồi sao-luu\<tên>.gan-nhat.json (đẩy hẳn xuống ổ đĩa từng cái – mất điện hỏng nhiều nhất một);
//   – thêm bản theo giờ sao-luu\<tên>.<ngày>_<giờ>.json: 10 phút một bản khi có thay đổi; giữ 20 bản mới nhất + bản cuối mỗi ngày trong 14 ngày;
//   – đọc: file chính hỏng / mất → bản gần nhất (không mất gì); chỉ còn bản theo giờ hoặc không còn bản nào → app KHÔNG cho chạy tới khi bạn xác nhận.
const fs = require('node:fs');
const path = require('node:path');
const { P, ghiJson } = require('./duong-dan');

const THU_MUC = path.join(P.TU_DONG, 'sao-luu');
const CACH_PHUT = 10;
const GIU_MOI = 20;
const GIU_NGAY = 14;
const pad = (n) => String(n).padStart(2, '0');
const nhan = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
const hienLuc = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };

// { d } đọc được · { khong: true } không có file · { hong: lý do } có file mà đọc không ra
function doc(file, donVi) {
  let txt;
  for (let i = 0; ; i++) {
    try { txt = fs.readFileSync(file, 'utf8'); break; } catch (e) {
      if (e.code === 'ENOENT') return { khong: true };
      if (i >= 8) return { hong: 'không mở được file (' + e.code + ')', khoa: true }; // phần mềm khác đang giữ file
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1));
    }
  }
  try {
    const d = JSON.parse(txt.replace(/^﻿/, ''));
    if (!d || typeof d !== 'object' || !d.tb || typeof d.tb !== 'object' || Array.isArray(d.tb)) return { hong: 'nội dung file không đúng' };
    if (d.donVi !== donVi) return { hong: 'file của đơn vị khác' };
    return { d };
  } catch { return { hong: 'nội dung file hỏng' }; }
}

class TienDo {
  constructor(file, donVi) {
    this.file = file;
    this.donVi = donVi;
    this.ten = path.basename(file, '.json');
    this.ganNhat = path.join(THU_MUC, this.ten + '.gan-nhat.json');
    this.lan = 0;       // số thứ tự lần lưu: hai bản cùng đọc được thì lấy bản lưu sau
    this.gioCuoi = 0;   // lúc ghi bản theo giờ gần nhất
    this.loiSao = '';   // lỗi ghi bản sao lần gần nhất
    this.sig = '';      // nội dung TB ở bản theo giờ gần nhất (không đổi thì không chép thêm)
  }

  _banGio() {
    const re = new RegExp('^' + this.ten.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.(\\d{4}-\\d\\d-\\d\\d)_\\d{6}\\.json$');
    let ds = [];
    try { ds = fs.readdirSync(THU_MUC); } catch {}
    return ds.map((f) => ({ f, ngay: (re.exec(f) || [])[1] })).filter((x) => x.ngay).sort((a, b) => (a.f < b.f ? 1 : -1)); // mới nhất trước
  }

  // → { d, baoLoi: câu báo (nếu có), nghi: lý do phải xác nhận trước khi chạy (nếu có) }
  docLai() {
    const rong = { donVi: this.donVi, tb: {}, lichSuMs: [] };
    const chinh = doc(this.file, this.donVi);
    const gan = doc(this.ganNhat, this.donVi);
    const xong = (d, o = {}) => { this.lan = Math.max(Number(d.lan) || 0, this.lan); return { d, ...o }; };
    if (chinh.d) {
      // bản sao lưu sau file chính: file chính vừa bị thay bằng bản cũ hơn (vd. ổ đĩa lỗi)
      if (gan.d && (Number(gan.d.lan) || 0) > (Number(chinh.d.lan) || 0)) return xong(gan.d, { baoLoi: 'File tiến độ cũ hơn bản sao – đã dùng bản sao mới hơn' });
      return xong(chinh.d);
    }
    if (chinh.hong && !chinh.khoa) {
      // giữ lại file hỏng để xem sau, không ghi đè
      try { fs.mkdirSync(THU_MUC, { recursive: true }); fs.renameSync(this.file, path.join(THU_MUC, `${this.ten}.hong-${nhan()}.json`)); } catch {}
    }
    const vi = chinh.khong ? 'mất file tiến độ' : 'file tiến độ: ' + chinh.hong;
    if (gan.d) return xong(gan.d, { baoLoi: `${vi} – đã lấy lại từ bản sao lưu gần nhất` });
    const gio = this._banGio();
    if (chinh.khong && gan.khong && !gio.length) return xong(rong); // app mới dùng lần đầu
    for (const x of gio) {
      const f = path.join(THU_MUC, x.f);
      const r = doc(f, this.donVi);
      if (!r.d) continue;
      const luc = hienLuc(Number(r.d.luc) || fs.statSync(f).mtimeMs);
      return xong(r.d, { nghi: `${vi}, bản sao gần nhất cũng hỏng – đang dùng bản lúc ${luc}. Việc làm SAU lúc đó app không nhớ` });
    }
    return xong(rong, { nghi: `${vi}, không còn bản sao nào đọc được – app coi như chưa làm TB nào` });
  }

  // ghi file chính rồi bản sao; khongTia: đang chờ bạn xác nhận → chưa chép, chưa xóa bản theo giờ nào
  luu(d, { khongTia = false } = {}) {
    const o = { ...d, lan: ++this.lan, luc: Date.now() };
    ghiJson(this.file, o);
    try { this._luuSao(d, o, khongTia); this.loiSao = ''; } catch (e) { this.loiSao = e.message; } // file chính đã ghi xong – bản sao lỗi thì chỉ báo
  }

  _luuSao(d, o, khongTia) {
    fs.mkdirSync(THU_MUC, { recursive: true });
    ghiJson(this.ganNhat, o);
    if (khongTia || Date.now() - this.gioCuoi < CACH_PHUT * 60000) return;
    const sig = JSON.stringify(d.tb);
    if (sig === this.sig || sig === '{}') return;
    this.gioCuoi = Date.now();
    this.sig = sig;
    ghiJson(path.join(THU_MUC, `${this.ten}.${nhan()}.json`), o);
    this._tia();
  }

  _tia() {
    const cu = Date.now() - GIU_NGAY * 864e5;
    const ngayDaGiu = new Set();
    this._banGio().forEach((x, i) => {
      const cuoiNgay = !ngayDaGiu.has(x.ngay);
      ngayDaGiu.add(x.ngay);
      if (i < GIU_MOI || (cuoiNgay && new Date(x.ngay + 'T23:59:59').getTime() > cu)) return;
      try { fs.unlinkSync(path.join(THU_MUC, x.f)); } catch {}
    });
  }

  // ---- nút “Khôi phục tiến độ từ bản sao lưu” (bạn 03/12) ----
  // mọi bản đọc được của đơn vị này, mới nhất trước: bản 10 phút, bản giữ riêng (tên khác), bản “trước khôi phục”.
  // Bỏ bản gần nhất (= file chính), bản hỏng, bản của đơn vị khác. loai: 'gio' | 'truoc' | 'giu'
  dsBan(toiDa = 40) {
    let ds = [];
    try { ds = fs.readdirSync(THU_MUC); } catch {}
    const out = [];
    for (const f of ds) {
      if (!/\.json$/i.test(f) || f === path.basename(this.ganNhat) || /\.hong-/.test(f)) continue;
      const p = path.join(THU_MUC, f);
      const r = doc(p, this.donVi);
      if (!r.d) continue;
      let mt = 0;
      try { mt = fs.statSync(p).mtimeMs; } catch {}
      const loai = !f.startsWith(this.ten + '.') ? 'giu' : f.includes('.truoc-khoi-phuc-') ? 'truoc' : 'gio';
      out.push({ ten: f, luc: Number(r.d.luc) || mt, loai, d: r.d });
    }
    return out.sort((a, b) => b.luc - a.luc).slice(0, toiDa);
  }

  // đọc một bản theo tên (chỉ tên file trong thư mục sao-luu, không nhận đường dẫn)
  docBan(ten) {
    if (typeof ten !== 'string' || !ten || path.basename(ten) !== ten || !/\.json$/i.test(ten)) throw new Error('tên bản sao lưu không hợp lệ');
    const r = doc(path.join(THU_MUC, ten), this.donVi);
    if (r.khong) throw new Error('không còn bản sao lưu này (app đã dọn bớt) – mở lại danh sách');
    if (!r.d) throw new Error('bản sao lưu này đọc không được: ' + r.hong);
    return r.d;
  }

  // giữ tiến độ đang có trước khi khôi phục: tên riêng, không bị dọn theo lượt 20 bản → muốn quay lại thì chọn bản này
  giuTruoc(d) {
    fs.mkdirSync(THU_MUC, { recursive: true });
    const ten = `${this.ten}.truoc-khoi-phuc-${nhan()}.json`;
    ghiJson(path.join(THU_MUC, ten), { ...d, lan: this.lan, luc: Date.now() });
    return ten;
  }
}

module.exports = { TienDo, SAO_LUU: THU_MUC, hienLuc };
