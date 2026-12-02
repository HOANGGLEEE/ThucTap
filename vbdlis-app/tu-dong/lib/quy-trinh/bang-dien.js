'use strict';
// Chạy NGUYÊN bảng điền của tiện ích (trang/bang-dien.js – tạo từ panel.js) trong cửa sổ Chrome của một luồng.
// Dùng cho: Phường Việt Yên (chuyên viên) và luồng Lãnh đạo của cả hai đơn vị.
// Bảng điền tự làm mọi màn hình như trong tiện ích (tab Trường, ⚡ Soát loạt, tạm hoãn, làm tiếp…). App thay phần “bộ nhớ tiện ích”
// (chrome.storage) bằng Kho: mỗi luồng chỉ thấy các TB giao cho nó, file quét đọc thẳng từ thư mục TB trên đĩa, tiến độ ghi vào app.
// Mẫu tab Trường, số hồ sơ lãnh đạo ký mỗi ngày, lựa chọn của bảng: dùng chung mọi luồng (bang-chung.json).
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { BoDien } = require('../bo-dien');
const { P, docJson, ghiJson } = require('../duong-dan');
const { sangX } = require('./bac-lung');

const THU_MUC_TRANG = path.join(__dirname, '..', '..', 'trang');
const HOST = 'vbdlis-dien-nhanh-host';
const DAU_HOI = '⁣'; // ký tự ẩn cuối câu: hộp hỏi của CHÍNH bảng điền → để bạn trả lời (hộp của trang VBDLIS thì app nhận như trước)
const PHAN = 3 * 1024 * 1024; // đưa file quét vào trang theo từng phần 3 MB (bội của 3 byte → nối base64 được)
const HET_TRANG = /mất kết nối trình duyệt|Session with given id not found|Target closed/i;
const THEM_O = 3; // luồng còn dưới số TB ○ này thì nhận thêm TB từ hàng chờ chung

// ---------------- phần dùng chung mọi luồng ----------------
class BangChung extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(0);
    this.file = path.join(P.TU_DONG, 'bang-chung.json');
    this.d = docJson(this.file, {}) || {};
  }

  doc(k) { return this.d[k]; }

  ghi(k, v, nguon) {
    const cu = this.d[k];
    if (JSON.stringify(cu) === JSON.stringify(v)) return;
    if (v === undefined) delete this.d[k];
    else this.d[k] = v;
    ghiJson(this.file, this.d);
    this.emit('doi', k, cu, v, nguon);
  }
}
let _chung = null;
const bangChung = () => _chung || (_chung = new BangChung());

const CHUNG = ['tbTpl', 'tbTplDel', 'tbLdDays', 'tbBox'];
const DON_VI_KHOA = new Set(['tbData', 'tbDeleted', 'tbCur', 'tbRecv', 'tbCurBy', 'tbResume', 'tbStage', 'tbDone']);
// ô của tbOpts do app đặt (không ghi vào phần dùng chung)
const OPTS_APP = ['tuDong', 'donVi', 'vaiTro', 'ctCV', 'ctLD', 'blCV', 'blLD', 'tuISO', 'autoAck', 'autoAckLd', 'autoAckBL', 'thongBao'];

// file quét của một TB → các mục hàng chờ của bảng điền ({ id, name, size, type, kind, pairs, at })
function mucFile(t) {
  return (t.file || []).filter((f) => f.kind && f.pairs && f.pairs.length).map((f) => ({
    id: 'a' + crypto.createHash('sha1').update(f.path + '|' + f.size).digest('hex').slice(0, 14),
    name: f.ten || path.basename(f.path),
    size: f.size,
    type: 'application/pdf',
    kind: f.kind,
    pairs: f.pairs,
    at: f.luc || 1,
    _path: f.path,
    _tb: t.so,
  }));
}

// ---------------- Kho: bộ nhớ của bảng điền trong một luồng ----------------
class Kho {
  constructor(ctx, { donVi, vaiTro, tabId, day }) {
    this.ctx = ctx;
    this.donVi = donVi;
    this.vaiTro = vaiTro;
    this.tabId = tabId;
    this.day = day; // (changes) → đưa thay đổi vào trang (như chrome.storage.onChanged)
    this.tuDong = false;
    this.chung = bangChung();
    this.file = path.join(P.TU_DONG, `kho-${donVi}-${ctx.luong}.json`);
    this.r = docJson(this.file, {}) || {}; // { khoa: giá trị } riêng của luồng + them: file bạn thả tay vào bảng
    this.r.them = (this.r.them || []).filter((x) => x && x.id && fs.existsSync(this._duongThem(x.id)));
    this._dua = {}; // khóa → các TB / mục đã đưa cho bảng ở lần đọc gần nhất (biết bảng XÓA hay chỉ chưa thấy)
    this._anh = {}; // khóa → bản JSON đã đưa vào trang (để biết app vừa đổi gì)
    this._nghe = (k, cu, moi, nguon) => {
      if (nguon === this) return;
      if (k === 'opts') this.day({ tbOpts: { newValue: this._opts() } });
      else if (CHUNG.includes(k)) this.day({ [k]: { oldValue: cu, newValue: moi } });
    };
    this.chung.on('doi', this._nghe);
  }

  dong() { this.chung.off('doi', this._nghe); this._luuNgay(); }

  _duongThem(id) { return path.join(P.TU_DONG, 'file-them', this.donVi + '-' + this.ctx.luong, String(id).replace(/[^\w-]/g, '') + '.json'); }

  _luu() {
    if (this._hen) return;
    this._hen = setTimeout(() => this._luuNgay(), 300);
  }

  _luuNgay() {
    clearTimeout(this._hen);
    this._hen = null;
    try { ghiJson(this.file, this.r); } catch {}
  }

  _hau() { return this.donVi === 'vy' ? '' : '@' + this.donVi; }

  // tên khóa có hậu tố đơn vị (“tbData@bl”) → tên gốc; khóa của đơn vị khác → null
  _goc(k) {
    const m = /^(.+)@([a-z]+)$/.exec(k);
    if (m) return m[2] === this.donVi && DON_VI_KHOA.has(m[1]) ? m[1] : null;
    return this._hau() && DON_VI_KHOA.has(k) ? null : k;
  }

  _ten(k) { return DON_VI_KHOA.has(k) ? k + this._hau() : k; }

  _opts() {
    const o = { ...(this.chung.doc('opts') || {}) };
    const tk = this.ctx.taiKhoan();
    Object.assign(o, { tuDong: this.tuDong, donVi: this.donVi, vaiTro: this.vaiTro, autoAck: true, autoAckLd: true, autoAckBL: true, thongBao: false, tuISO: !!tk.tuISO });
    if (this.donVi === 'bl') Object.assign(o, { blCV: tk.cv, blLD: tk.ld });
    else Object.assign(o, { ctCV: tk.cv, ctLD: tk.ld });
    return o;
  }

  _hangCho() {
    const out = [];
    for (const t of this.ctx.nhom()) {
      const gui = this.ctx.tt(t.so).daGui || {};
      for (const m of mucFile(t)) if (!gui[m.id]) out.push(m);
    }
    return [...out, ...this.r.them];
  }

  _doc(k0) {
    const k = this._goc(k0);
    if (k == null) return undefined;
    const ds = () => this.ctx.nhom();
    switch (k) {
      case 'tbOpts': return this._opts();
      case 'tbAutoTab': return this.tabId;
      case 'tbShownTabs': return { [this.tabId]: true };
      case 'tbData': return ds().map(sangX);
      case 'tbStage': {
        const o = {};
        for (const t of ds()) { const d = this.ctx.dau(t.so); if (d && Object.keys(d).length) o[t.so] = d; }
        return o;
      }
      case 'tbDone': return Object.assign({}, ...ds().map((t) => this.ctx.tt(t.so).daLam || {}));
      case 'tbDeleted': return undefined;
      case 'scanQ': return this._hangCho().map(({ _path, _tb, ...x }) => x);
      // con trỏ TB: chưa có / trỏ vào TB của luồng khác → TB chưa làm đầu tiên của luồng (để trống thì bảng nhảy qua TB đầu)
      case 'tbCur': case 'tbRecv': {
        const v = this.r[k];
        if (v != null && ds().some((t) => t.so === String(v))) return v;
        const t = ds().find((x) => ['chua', 'dang'].includes(this.ctx.tt(x.so).trangThai)) || ds()[0];
        return t ? t.so : v;
      }
      default:
        if (CHUNG.includes(k)) return this.chung.doc(k);
        return this.r[k];
    }
  }

  // nội dung một file quét: { t, n } – bảng điền lấy từng phần (đọc thẳng từ thư mục TB)
  _fileQuet(id) {
    const m = this._hangCho().find((x) => x.id === id);
    if (!m) return null;
    if (m._path) return fs.existsSync(m._path) ? { t: m.type, n: fs.statSync(m._path).size, duong: m._path } : null;
    const j = docJson(this._duongThem(id), null);
    return j ? { t: j.t, b: j.b } : null;
  }

  doc(keys) {
    let ds;
    let mac = null;
    if (keys == null) ds = this.cacKhoa();
    else if (typeof keys === 'string') ds = [keys];
    else if (Array.isArray(keys)) ds = keys;
    else { ds = Object.keys(keys); mac = keys; }
    const out = {};
    for (const k of ds) {
      let v;
      if (String(k).startsWith('scanF:')) {
        const f = this._fileQuet(k.slice(6));
        v = !f ? undefined : f.duong ? { __vtFile: k.slice(6), t: f.t, n: f.n } : { t: f.t, b: f.b };
      } else {
        v = this._doc(k);
        const g = this._goc(k);
        if (g === 'tbStage' || g === 'tbDone') this._dua[g] = new Set(Object.keys(v || {}));
        if (g === 'scanQ') this._dua.scanQ = new Set((v || []).map((x) => x.id));
      }
      if (v === undefined && mac) v = mac[k];
      if (v !== undefined) out[k] = v;
    }
    return out;
  }

  phan(id, tu) {
    const f = this._fileQuet(id);
    if (!f || !f.duong) return null;
    const h = fs.openSync(f.duong, 'r');
    try {
      const buf = Buffer.alloc(Math.max(0, Math.min(PHAN, f.n - tu)));
      const n = buf.length ? fs.readSync(h, buf, 0, buf.length, tu) : 0;
      return buf.subarray(0, n).toString('base64');
    } finally { fs.closeSync(h); }
  }

  cacKhoa() {
    const s = new Set(['tbOpts', 'tbAutoTab', 'tbData', 'tbStage', 'tbDone'].map((k) => this._ten(k)));
    for (const k of Object.keys(this.r)) if (k !== 'them') s.add(this._ten(k));
    for (const k of CHUNG) if (this.chung.doc(k) !== undefined) s.add(k);
    s.add('scanQ');
    for (const x of this._hangCho()) s.add('scanF:' + x.id);
    return [...s];
  }

  // bảng điền ghi → { khoa: { oldValue, newValue } } (chỉ phần đổi thật)
  ghi(obj) {
    const doi = {};
    for (const [k, v] of Object.entries(obj || {})) {
      if (k.startsWith('scanF:')) {
        // file bạn thả tay vào bảng điền: giữ trên đĩa tới khi tải lên xong (mục hàng chờ ghi sau)
        const f = this._duongThem(k.slice(6));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, JSON.stringify(v), 'utf8');
        continue;
      }
      const g = this._goc(k);
      if (g == null) continue;
      const cu = this._doc(k);
      this._ghi(g, v);
      const moi = this._doc(k);
      const jm = JSON.stringify(moi);
      if (JSON.stringify(cu) !== jm) doi[k] = { oldValue: cu, newValue: moi };
      this._anh[k] = jm;
    }
    return doi;
  }

  xoa(keys) {
    const doi = {};
    for (const k of Array.isArray(keys) ? keys : [keys]) {
      if (String(k).startsWith('scanF:')) { try { fs.unlinkSync(this._duongThem(k.slice(6))); } catch {} continue; }
      const g = this._goc(k);
      if (g == null || DON_VI_KHOA.has(g) && ['tbData', 'tbStage', 'tbDone'].includes(g)) continue; // dữ liệu / tiến độ: chỉ xóa theo từng TB
      const cu = this._doc(k);
      if (CHUNG.includes(g)) this.chung.ghi(g, undefined, this);
      else if (g in this.r) { delete this.r[g]; this._luu(); }
      if (cu !== undefined && this._doc(k) === undefined) doi[k] = { oldValue: cu };
    }
    return doi;
  }

  _ghi(k, v) {
    const ctx = this.ctx;
    switch (k) {
      case 'tbOpts': {
        this.tuDong = !!(v && v.tuDong);
        const tk = ctx.taiKhoan();
        const [cv, ld] = this.donVi === 'bl' ? [v.blCV, v.blLD] : [v.ctCV, v.ctLD];
        const sua = {};
        if (cv != null && cv !== tk.cv) sua.cv = String(cv);
        if (ld != null && ld !== tk.ld) sua.ld = String(ld);
        if (!!v.tuISO !== !!tk.tuISO) sua.tuISO = !!v.tuISO;
        if (Object.keys(sua).length) ctx.datTaiKhoan(sua); // bạn sửa ngay trong bảng điền → vào Cài đặt của app
        this.chung.ghi('opts', Object.fromEntries(Object.entries(v || {}).filter(([x]) => !OPTS_APP.includes(x))), this);
        return;
      }
      case 'tbAutoTab': case 'tbShownTabs': case 'tbDeleted': return;
      case 'tbData':
        for (const x of v || []) {
          const so = String(x.tb);
          const t = ctx.nhom().find((y) => y.so === so);
          if (!t) continue; // TB bạn thêm tay trong bảng: app không nhận (thêm ở file dữ liệu)
          const cu = sangX(t);
          const sua = {};
          for (const g of Object.keys({ ...cu, ...x })) if (g !== 'tb' && JSON.stringify(cu[g]) !== JSON.stringify(x[g])) sua[g] = x[g] === undefined ? '' : x[g];
          if (Object.keys(sua).length) ctx.suaDuLieu(so, sua);
        }
        return;
      case 'tbStage': {
        const dua = this._dua.tbStage || new Set();
        for (const t of ctx.nhom()) {
          const so = t.so;
          const cu = ctx.dau(so);
          const moi = (v || {})[so];
          if (moi) { if (JSON.stringify(cu) !== JSON.stringify(moi)) ctx.luuDau(so, moi), ctx.dauDoi(so, moi); }
          else if (cu && Object.keys(cu).length && dua.has(so)) { ctx.luuDau(so, {}); ctx.dauDoi(so, {}); } // bảng vừa xóa lịch sử TB này
        }
        return;
      }
      case 'tbDone': {
        const dua = this._dua.tbDone || new Set();
        for (const t of ctx.nhom()) {
          const tt = ctx.tt(t.so);
          const o = { ...(tt.daLam || {}) };
          const pre = t.so + '|';
          for (const g of Object.keys(o)) if (!(g in (v || {})) && dua.has(g)) delete o[g];
          for (const [g, x] of Object.entries(v || {})) if (g.startsWith(pre)) o[g] = x;
          tt.daLam = o;
        }
        ctx.luu();
        return;
      }
      case 'scanQ': {
        const dua = this._dua.scanQ || new Set();
        const con = new Set((v || []).map((x) => x.id));
        const hang = this._hangCho();
        for (const m of hang) {
          if (con.has(m.id) || !dua.has(m.id)) continue;
          if (m._path) { const tt = ctx.tt(m._tb); tt.daGui = { ...(tt.daGui || {}), [m.id]: Date.now() }; } // đã tải lên VBDLIS (file gốc trên đĩa giữ nguyên)
          else { this.r.them = this.r.them.filter((x) => x.id !== m.id); try { fs.unlinkSync(this._duongThem(m.id)); } catch {} }
        }
        const co = new Set(hang.map((x) => x.id));
        for (const x of v || []) if (x && x.id && !co.has(x.id) && fs.existsSync(this._duongThem(x.id))) this.r.them.push(x);
        ctx.luu();
        this._luu();
        return;
      }
      default:
        if (CHUNG.includes(k)) return this.chung.ghi(k, v, this);
        this.r[k] = v;
        this._luu();
    }
  }

  // app vừa đổi (giao thêm TB, đọc lại file, bạn đổi trạng thái trên bảng điều khiển) → báo bảng điền phần đổi
  capNhat() {
    const doi = {};
    for (const g of ['tbStage', 'tbData', 'tbDone', 'scanQ', 'tbOpts']) {
      const k = this._ten(g);
      const v = this._doc(k);
      const j = JSON.stringify(v);
      if (this._anh[k] === j) continue;
      const co = this._anh[k] !== undefined;
      this._anh[k] = j;
      if (co) doi[k] = { newValue: v };
    }
    if (Object.keys(doi).length) this.day(doi);
    return Object.keys(doi).length;
  }
}

// ---------------- mã nạp vào trang ----------------
const tienDe = (phien) => `(() => {
  const cu = document.getElementById(${JSON.stringify(HOST)});
  if (cu) cu.remove();
  window.__vtBangPhien = ${JSON.stringify(phien)};
  window.__vtNeed = null;
  window.__vtDungSau = false;
  window.__vtBang = null;
  const gui = async (m) => {
    const r = await chrome.runtime.sendMessage({ type: 'vt-kho', ...m });
    if (!r || !r.ok) throw new Error((r && r.error) || 'mất kênh nối app');
    return r;
  };
  const nghe = [];
  window.__vtKhoDoi = (ch) => { for (const f of nghe.slice()) { try { f(ch, 'local'); } catch (e) {} } };
  const bao = (r) => { if (r.doi && Object.keys(r.doi).length) setTimeout(() => window.__vtKhoDoi(r.doi), 0); };
  chrome.storage = {
    local: {
      async get(k) {
        const r = (await gui({ viec: 'doc', khoa: k === undefined ? null : k })).gia;
        for (const v of Object.values(r)) {
          if (!v || !v.__vtFile) continue;
          let b = '';
          for (let tu = 0; tu < v.n; tu += ${PHAN}) b += (await gui({ viec: 'phan', id: v.__vtFile, tu })).b || '';
          v.b = b;
          delete v.__vtFile;
          delete v.n;
        }
        return r;
      },
      async set(o) { bao(await gui({ viec: 'ghi', gia: o })); },
      async remove(k) { bao(await gui({ viec: 'xoa', khoa: k })); },
      async getKeys() { return (await gui({ viec: 'khoa' })).khoa; },
    },
    onChanged: { addListener: (f) => nghe.push(f), removeListener: (f) => { const i = nghe.indexOf(f); if (i >= 0) nghe.splice(i, 1); } },
  };
  if (!window.__vtHop) {
    window.__vtHop = 1;
    for (const k of ['confirm', 'alert', 'prompt']) {
      const goc = window[k];
      window[k] = (m, ...a) => goc.call(window, String(m == null ? '' : m) + ${JSON.stringify(DAU_HOI)}, ...a);
    }
  }
})();
`;

let _ma = {};
function maBang(donVi) {
  if (!_ma[donVi]) {
    const tep = [...(donVi === 'bl' ? ['bl-buoc1.js', 'bl-buoc2.js', 'bl-buoc4.js'] : []), 'bang-dien.js'];
    for (const f of tep) if (!fs.existsSync(path.join(THU_MUC_TRANG, f))) throw new Error('thiếu tệp tu-dong/trang/' + f + ' – bản app này chưa chạy được');
    _ma[donVi] = tep.map((f) => fs.readFileSync(path.join(THU_MUC_TRANG, f), 'utf8')).join('\n;\n');
  }
  return _ma[donVi];
}

const LA_TRANG = (u) => /^https:\/\/bgi\.mplis\.gov\.vn\//i.test(u) || /^http:\/\/127\.0\.0\.1:\d+\/gia-lap\//.test(u);
const LA_DANG_NHAP = (u) => /authen\.mplis\.gov\.vn|\/account\/login/i.test(u);

// ---------------- vòng chạy của một luồng ----------------
async function chayBang(ctx, { donVi, vaiTro = 'cv' }) {
  const trang = ctx.trang;
  const laLd = vaiTro === 'ld';
  const phien = crypto.randomBytes(8).toString('hex');
  maBang(donVi); // thiếu tệp thì báo ngay
  const bd = new BoDien(trang, { tocDo: 1 });
  trang.thuVienKhungChinh = '';
  const day = (doi) => { trang.chay((ch) => { if (window.__vtKhoDoi) window.__vtKhoDoi(ch); }, [doi], { thoiGian: 5000 }).catch(() => {}); };
  const kho = new Kho(ctx, { donVi, vaiTro, tabId: trang.targetId, day });
  ctx.ganKho(kho);
  bd.xuLyKhac = async (m) => {
    switch (m.type) {
      case 'vt-kho':
        if (m.viec === 'doc') return { ok: true, gia: kho.doc(m.khoa) };
        if (m.viec === 'ghi') return { ok: true, doi: kho.ghi(m.gia) };
        if (m.viec === 'xoa') return { ok: true, doi: kho.xoa(m.khoa) };
        if (m.viec === 'khoa') return { ok: true, khoa: kho.cacKhoa() };
        if (m.viec === 'phan') { const b = kho.phan(String(m.id), Number(m.tu) || 0); return b == null ? { ok: false, error: 'file quét đã bị xoá / chuyển' } : { ok: true, b }; }
        return { ok: false, error: 'lệnh kho lạ' };
      case 'vbdlis-arm-file': return { ok: true, result: await bd.mocFile() };
      case 'vbdlis-config': return { ok: true, config: {} }; // tài khoản lấy từ Cài đặt của app (tbOpts)
      case 'vbdlis-notify': ctx.canh(`${m.title || 'Cần bạn'}: ${m.text || ''}`); return { ok: true };
      case 'vbdlis-bl-inject': return { ok: true };
      default: return { ok: false, error: 'lệnh lạ: ' + m.type };
    }
  };
  // hộp hỏi của bảng điền (có ký tự ẩn) → để bạn trả lời trong cửa sổ
  let hop = '';
  trang.xuLyHopThoai = (tt) => (String(tt.noiDung || '').endsWith(DAU_HOI) ? ((hop = String(tt.noiDung).slice(0, -1)), { deBan: true }) : { accept: true });
  const dongHop = (p, sid) => { if (sid === trang.sessionId) hop = ''; };
  trang.cdp.on('Page.javascriptDialogClosed', dongHop);

  let choBan = ''; // đang báo “chờ bạn” với câu này
  const bat = (cau, so) => { if (choBan !== cau) { if (choBan) ctx.hetChoBan(''); choBan = cau; ctx.batChoBan(cau, so); } };
  const tha = () => { if (choBan) { choBan = ''; ctx.hetChoBan(''); } };
  const doc = () => trang.chay((p) => (window.__vtBangPhien === p && window.__vtBang && document.getElementById('vbdlis-dien-nhanh-host') ? window.__vtBang.tt() : { chua: 1, u: location.href, san0: document.readyState !== 'loading' && !!document.body, cu: !!window.__vtBL || (window.__vtBangPhien && window.__vtBangPhien !== p && !!document.getElementById('vbdlis-dien-nhanh-host')) }), [phien], { thoiGian: 6000 });

  let batLai = true;    // cần bật 🤖 (mới vào / vừa hết tạm dừng)
  let daBat = false;    // 🤖 đã bật ít nhất một lần trong lượt này
  let tatTu = 0;        // 🤖 bị tắt ngoài ý app từ lúc
  let xongTu = 0;
  let tinCu = '';
  let loiNap = 0;
  let hongTu = 0;
  let nhip = 0;
  try {
    await bd._damBaoKenh();
    if (!laLd) ctx.nhanDau();
    while (!ctx.dung()) {
      if (trang.dong) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở” ở luồng này để chạy tiếp');
      // ‖ Tạm dừng: tắt 🤖 (bảng dừng ở thao tác kế tiếp, nhớ TB đang làm), chờ bạn bấm Tiếp tục
      if (ctx.dk().tamDung && !ctx.dungAnToan()) {
        kho.tuDong = false;
        await trang.chay(() => window.__vtBang && window.__vtBang.tat(), [], { thoiGian: 6000 }).catch(() => {});
        tha();
        await ctx.diemDung();
        batLai = true;
        tatTu = 0;
        continue;
      }
      // nhận thêm TB: luồng sắp hết TB ○ / đang dở thì lấy thêm từ hàng chờ chung (không để lượt tìm TB ◐ chen vào khi còn TB ○)
      if (!laLd && !ctx.dungAnToan()) {
        const conO = ctx.nhom().filter((t) => !['cho-ld', 'xong', 'kiem-tay', 'bo-qua'].includes(ctx.tt(t.so).trangThai)).length;
        if (conO < THEM_O && ctx.con()) ctx.nhanThem(THEM_O);
        if (!ctx.nhom().length && !ctx.con()) break;
      }
      if (++nhip % 2 === 0) kho.capNhat();
      let tt = null;
      try {
        tt = await doc();
        hongTu = 0;
      } catch (e) {
        const m = (e && e.message) || String(e);
        if (trang.dong || HET_TRANG.test(m)) throw new Error('cửa sổ / tab Chrome của luồng đã đóng – bấm “Mở” ở luồng này để chạy tiếp');
        if (hop) bat('bảng điền đang hỏi bạn trong cửa sổ này: ' + hop.split('\n')[0], '');
        else if (!hongTu) hongTu = Date.now();
        else if (Date.now() - hongTu > 60000) bat('trang không trả lời hơn 1 phút – xem cửa sổ này (trang treo / mất mạng?), cần thì bấm F5', '');
        await ctx.ngu(700);
        continue;
      }
      if (tt && tt.chua) {
        // trang vừa chuyển / tải lại → nạp lại bảng điền
        if (LA_DANG_NHAP(tt.u)) bat('hết phiên VBDLIS – đăng nhập lại trong cửa sổ này, app tự chạy tiếp', '');
        else if (!LA_TRANG(tt.u)) bat('cửa sổ này không ở trang VBDLIS – mở lại trang VBDLIS, app tự chạy tiếp', '');
        else if (tt.cu) await trang.taiLai(); // bộ máy / bảng của lần trước còn trong trang → tải lại cho sạch
        else if (tt.san0) {
          const contextId = await trang._ctxRieng(trang.mainFrameId).catch(() => 0);
          const r = contextId ? await trang.send('Runtime.evaluate', { expression: tienDe(phien) + maBang(donVi), contextId, returnByValue: false }, 20000).catch((e) => ({ loi: e.message })) : { loi: 'chưa có khung' };
          if (r.exceptionDetails && ++loiNap >= 6) throw new Error('không nạp được bảng điền: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text));
        }
        await ctx.ngu(350);
        continue;
      }
      if (!tt || !tt.san) { await ctx.ngu(300); continue; }
      loiNap = 0;
      const so = tt.tb && ctx.cuaToi(tt.tb) ? tt.tb : '';
      if (ctx.dungAnToan()) {
        await trang.chay(() => { window.__vtDungSau = true; }, [], { thoiGian: 5000 }).catch(() => {});
        if (!tt.chay) break;
        await ctx.ngu(400);
        continue;
      }
      if (batLai) {
        kho.tuDong = true; // ghi trước khi bật: luồng khác vừa đổi lựa chọn chung → phát lại tbOpts, không được tắt nhầm 🤖 của luồng này
        await trang.chay(() => window.__vtBang.bat(), [], { thoiGian: 6000 }).catch(() => {});
        batLai = false;
        daBat = true;
        tatTu = 0;
        await ctx.ngu(500);
        continue;
      }
      // 🤖 tắt mà không phải app tắt: bộ ngắt 5 TB liên tiếp vướng / lỗi chung, hoặc bạn tắt trong cửa sổ
      if (daBat && !tt.auto) {
        if (!tatTu) tatTu = Date.now();
        else if (Date.now() - tatTu > 1500) {
          const cau = [tt.nhac, tt.tin, tt.buoc].find((x) => /TẮT 🤖|liên tiếp/i.test(x));
          if (cau) { ctx.tamDungTatCa(cau); continue; }
          bat('🤖 đang TẮT trong cửa sổ này – bấm nút 🤖 ở bảng điền (hoặc ‖ Tạm dừng rồi ▶ Tiếp tục) để chạy tiếp', so);
        }
        await ctx.ngu(700);
        continue;
      }
      if (tatTu) { tatTu = 0; tha(); }
      // bảng điền báo cần bạn (captcha, hộp hỏi lạ, lỗi chung…): đang chạy thì báo ngay việc phải có bạn; đã dừng thì chờ 25 giây (🤖 hay tự làm lại)
      const can = tt.can;
      if (laLd && tt.ld && tt.ld.chan) bat(tt.ld.chan, '');
      else if (can && (can.ngay || (!tt.chay && Date.now() - can.at > 25000))) bat(can.text || 'bảng điền cần bạn xem', so);
      else if (choBan && (!can || tt.chay)) tha();
      // tiến độ trên bảng điều khiển
      ctx.buocLuong(tt.chay ? tt.buoc : '', so);
      if (!choBan) ctx.ghiChu(tt.chay ? '' : laLd && tt.ld ? `hôm nay đã ký ${tt.ld.homNay} hồ sơ${tt.ld.loi ? ` · ${tt.ld.loi} hồ sơ lỗi` : ''}` : tt.nhac);
      if (tt.tin && tt.tin !== tinCu) ctx.log((tinCu = tt.tin), so);
      if (tt.chay) ctx.tot();
      // hết việc: mọi TB của luồng ✓ / ⏸, hàng chờ trống, bảng nghỉ 45 giây
      if (!laLd) {
        const het = !tt.chay && !ctx.con() && ctx.nhom().every((t) => ['xong', 'kiem-tay', 'bo-qua'].includes(ctx.tt(t.so).trangThai));
        if (!het) xongTu = 0;
        else if (!xongTu) xongTu = Date.now();
        else if (Date.now() - xongTu > (ctx.cheDo === 'thu' ? 5000 : 45000)) break;
      }
      await ctx.ngu(500);
    }
  } finally {
    ctx.ganKho(null);
    trang.cdp.off('Page.javascriptDialogClosed', dongHop);
    kho.tuDong = false;
    if (!trang.dong) {
      // tắt 🤖, chờ thao tác đang dở dừng hẳn rồi mới bỏ bảng
      for (let i = 0; i < 40; i++) {
        const xong = await trang.chay(() => { if (!window.__vtBang) return true; return window.__vtBang.tat(); }, [], { thoiGian: 3000 }).catch(() => trang.dong || !!hop);
        if (xong || ctx.thoat()) break;
        await ctx.ngu(300);
      }
      await trang.chay((h) => { const x = document.getElementById(h); if (x) x.remove(); document.documentElement.classList.remove('vbdlis-docked'); window.__vtBang = null; }, [HOST], { thoiGian: 3000 }).catch(() => {});
    }
    trang.xuLyHopThoai = null;
    kho.dong();
    bd.dong();
  }
}

// ---------------- kiểm phiên (dùng chung) ----------------
async function kiemPhienChung(trang, { cheDo, cv = '', ld = '', vaiTro = 'cv' }) {
  const r = await trang.chay((a, b) => {
    const norm = (s) => String(s || '').normalize('NFC').replace(/[​-‍﻿]/g, '').replace(/\s+/g, '').toLowerCase();
    const la = [];
    for (const el of document.querySelectorAll('header *, nav *, .navbar *, .main-header *, .page-header *, .top-menu *, .user-info *, .dropdown-user *')) {
      if (el.children.length || el.closest('.modal, [role=dialog], table, .dropdown-menu')) continue;
      const t = (el.textContent || '').trim();
      if (t && t.length < 60 && el.getClientRects().length) la.push(t);
    }
    const toks = new Set(la.flatMap((t) => [norm(t), ...t.split(/[\s,;:()[\]|]+/).map(norm)]).filter(Boolean));
    return {
      url: location.href,
      ai: a && toks.has(norm(a)) ? 'cv' : b && toks.has(norm(b)) ? 'ld' : '',
      ten: la.find((t) => /^bgi\.[\w.]+$/i.test(t)) || '',
      dangNhapForm: !!document.querySelector('input[type=password]'),
    };
  }, [cv, ld]);
  if (LA_DANG_NHAP(r.url) || r.dangNhapForm) return { dangNhap: false, ghiChu: 'đang ở trang đăng nhập – bạn đăng nhập trong cửa sổ này' };
  if (cheDo === 'thu' && !/gia-lap\//.test(r.url)) return { dangNhap: false, ghiChu: 'chưa mở trang giả lập' };
  if (cheDo !== 'thu' && !/bgi\.mplis\.gov\.vn/i.test(r.url)) return { dangNhap: false, ghiChu: 'chưa mở trang VBDLIS' };
  const taiKhoan = r.ai === 'cv' ? cv : r.ai === 'ld' ? ld : r.ten;
  const TEN = { cv: 'chuyên viên', ld: 'lãnh đạo' };
  if (r.ai && r.ai !== vaiTro) return { dangNhap: false, taiKhoan, ghiChu: `đang đăng nhập tài khoản ${TEN[r.ai].toUpperCase()} – luồng này cần tài khoản ${TEN[vaiTro]} (hoặc đổi vai trò của luồng)` };
  const can = vaiTro === 'ld' ? ld : cv;
  let ghiChu = '';
  if (!can) ghiChu = `chưa đặt tài khoản ${TEN[vaiTro]} trong Cài đặt`;
  else if (!r.ai) {
    // thấy rõ một tài khoản khác → không chạy nhầm; trang không ghi tên tài khoản thì cho chạy (bảng điền tự kiểm lại)
    if (r.ten) return { dangNhap: false, taiKhoan, ghiChu: `đang đăng nhập tài khoản khác với tài khoản ${TEN[vaiTro]} trong Cài đặt` };
    ghiChu = `không thấy tên tài khoản ${TEN[vaiTro]} trên trang`;
  }
  return { dangNhap: true, taiKhoan, ghiChu };
}

module.exports = { chayBang, kiemPhienChung, bangChung, Kho, mucFile };
