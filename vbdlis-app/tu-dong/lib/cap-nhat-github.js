'use strict';
// [app] 06.12-14 Tự cập nhật qua GitHub (06/12 – bạn: “thế tôi cập nhật máy họ cũng cập nhật thì cần cái gì” → “qua GitHub”).
// Máy khác (giải nén gói app): 10 phút một lần đọc tu-dong/phien-ban.json trên GitHub (kho công khai HOANGGLEEE/ThucTap, nhánh main).
// GitHub có bản MỚI HƠN máy này → hỏi GitHub danh sách tệp của lần commit mới nhất (3 lần gọi API), tải tệp nào khác máy (so mã git
// từng tệp), kiểm mã từng tệp tải về, chép cả bản vào thư mục thử rồi chạy thử nạp mã (--kiem-ma). Được thì lúc app rảnh mới thay tệp
// (cất bản cũ ở VBDLIS-App\cap-nhat\cu-<bản>), phien-ban.json ghi sau cùng → phần tự cập nhật sẵn có (cap-nhat.js) khởi động lại app.
// Thay giữa chừng mà hỏng → trả lại các tệp đã thay. Tệp đang chạy (exe, dll) → đổi tên bản cũ thành …cu-<giờ> rồi đặt bản mới (lần mở
// sau xoá). Máy nguồn (thư mục cha có .git – máy bạn sửa mã) không tải gì. Chỉ đọc tệp công khai, không gửi dữ liệu nào lên mạng.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile } = require('node:child_process');
const { P } = require('./duong-dan');

const KHO = 'HOANGGLEEE/ThucTap';
const NHANH = 'main';
const THU_MUC = 'vbdlis-app';
// biến môi trường VBDLIS_GH_*: chỉ dùng khi thử (GitHub giả trên máy)
const RAW = (process.env.VBDLIS_GH_RAW || 'https://raw.githubusercontent.com').replace(/\/+$/, '');
const API = (process.env.VBDLIS_GH_API || 'https://api.github.com').replace(/\/+$/, '');
const GOC_APP = path.resolve(__dirname, '..', '..'); // thư mục vbdlis-app (có exe + tu-dong)
const TU_DONG = path.join(GOC_APP, 'tu-dong');
const CHO = path.join(P.GOC, 'cap-nhat');
const THU = path.join(CHO, 'thu');
const PB = 'tu-dong/phien-ban.json';
const MOI = 10 * 60000; // kiểm 10 phút một lần
const DAU = 60000; // lần đầu: 1 phút sau khi mở app

const maGit = (b) => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
// mã git của tệp trên máy (nguyên tệp + bản đổi CRLF → LF, vì git trên máy bạn có thể lưu LF mà tệp trên máy là CRLF); null = chưa có
function maTep(f) {
  let b;
  try { b = fs.readFileSync(f); } catch { return null; }
  const m = [maGit(b)];
  if (b.includes(13) && !b.includes(0)) m.push(maGit(Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1')));
  return m;
}

// số bản dạng “ngày.tháng-số” (06.12-14): > 0 khi a mới hơn b. Qua năm (01.01 sau 31.12) vẫn đúng: lệch hơn nửa năm thì coi là năm khác
function soBan(a, b) {
  const t = (s) => { const m = /^(\d{1,2})\.(\d{1,2})-(\d+)$/.exec(String(s || '').trim()); return m ? { n: +m[2] * 31 + +m[1], k: +m[3] } : null; };
  const x = t(a), y = t(b);
  if (!x || !y) return a === b ? 0 : 1; // không đọc được số: khác là coi như mới
  let d = x.n - y.n;
  if (d > 186) d -= 372;
  if (d < -186) d += 372;
  return d || x.k - y.k;
}

const duongRaw = (ref, rel) => `${RAW}/${KHO}/${ref}/${THU_MUC}/${rel.split('/').map(encodeURIComponent).join('/')}`;

async function hoi(url, json, giay) {
  let r;
  try {
    r = await fetch(url, { headers: { 'User-Agent': 'vbdlis-tu-dong', Accept: json ? 'application/vnd.github+json' : '*/*' }, cache: 'no-store', signal: AbortSignal.timeout(giay * 1000) });
  } catch (e) {
    const ma = (e.cause && (e.cause.code || e.cause.name)) || e.name || '';
    throw new Error(/Timeout|Abort/i.test(ma) ? 'GitHub không trả lời kịp (mạng chậm?)' : `không kết nối được GitHub (mạng / tường lửa${ma ? ': ' + ma : ''})`);
  }
  if (!r.ok) {
    const e = new Error(r.status === 404 ? `GitHub không có ${url.replace(/^https?:\/\/[^/]+/, '')} (kho đổi tên / chuyển riêng tư?)` : `GitHub trả lỗi ${r.status}`);
    if ((r.status === 403 || r.status === 429) && r.headers.get('x-ratelimit-remaining') === '0') {
      e.cho = (Number(r.headers.get('x-ratelimit-reset')) || 0) * 1000 || Date.now() + 30 * 60000;
      e.message = 'GitHub tạm chặn vì hỏi nhiều quá (60 lần / giờ cho mỗi mạng) – tự thử lại sau';
    }
    throw e;
  }
  return json ? r.json() : Buffer.from(await r.arrayBuffer());
}

function relHop(rel) {
  return typeof rel === 'string' && rel.length < 400 && !/[\\:*?"<>|\0]/.test(rel) && rel.split('/').every((s) => s && s !== '.' && s !== '..');
}

class CapNhatGithub {
  // banDangChay(): số bản app đang chạy · doi(): báo bảng điều khiển vẽ lại
  constructor({ nk, banDangChay, doi }) {
    this.nk = nk;
    this.banDangChay = banDangChay;
    this.doi = doi || (() => {});
    this.lyDo = process.env.VBDLIS_GH_TAT ? 'tat' : !process.env.VBDLIS_GH_BAT && fs.existsSync(path.join(GOC_APP, '..', '.git')) ? 'nguon' : '';
    this.bat = !this.lyDo;
    this.henLuc = Date.now() + DAU;
    this.kiemLuc = 0;
    this.dang = false;
    this.dangThay = false;
    this.ganNhat = null; // { ban, noiDung } GitHub lần kiểm gần nhất
    this.san = null; // { ban, noiDung, commit, tep: [{ rel, buf }] } đã tải + chạy thử được, chờ app rảnh để thay
    this.hong = null; // { ban, thuLai } bản tải / chạy thử lỗi: 30 phút sau mới thử lại (bấm Kiểm tra thì thử ngay)
    this.loi = '';
    this.loiDaGhi = '';
    this._donCu(); // cả máy nguồn: exe cũ đổi tên lúc phát hành (06.12-15) cũng được dọn
  }

  // tệp exe / dll cũ đã đổi tên lúc thay (đang chạy nên không xoá được): mở lại app thì xoá
  _donCu() {
    const di = (d, sau) => {
      if (sau > 3) return;
      let ds = [];
      try { ds = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
      for (const x of ds) {
        const f = path.join(d, x.name);
        if (x.isDirectory()) di(f, sau + 1);
        else if (/\.(cu-\d{10,}|tai-moi)$/.test(x.name)) try { fs.unlinkSync(f); } catch {}
      }
    };
    di(GOC_APP, 0);
  }

  // nhịp 1 giây của app gọi: tới giờ thì kiểm (không chờ). Đã tải sẵn một bản mà app chưa rảnh để thay vẫn kiểm: GitHub có bản mới hơn thì tải bản đó
  nhip() {
    if (!this.bat || this.dang || this.dangThay || Date.now() < this.henLuc) return;
    this.kiem(false).catch(() => {});
  }

  _loi(s, ban) {
    this.loi = s;
    if (ban) this.hong = { ban, thuLai: Date.now() + 30 * 60000 };
    if (this.loiDaGhi !== s) { this.loiDaGhi = s; this.nk.canh(`Tự cập nhật từ GitHub: ${s}`); } // cùng một lỗi chỉ ghi nhật ký một lần
  }

  // tay = bạn bấm “Kiểm tra bản mới” (thử ngay cả bản vừa lỗi)
  async kiem(tay) {
    if (!this.bat) throw new Error(this.lyDo === 'nguon' ? 'Máy này là máy nguồn (có thư mục .git) – không tải bản từ GitHub' : 'Tự cập nhật từ GitHub đang tắt');
    if (this.dang || this.dangThay) return;
    this.dang = true;
    this.doi();
    let banMoi = '';
    try {
      const pb = JSON.parse((await hoi(duongRaw(NHANH, PB), false, 20)).toString('utf8').replace(/^﻿/, ''));
      const gh = { ban: String(pb.ban || ''), noiDung: String(pb.noiDung || '') };
      if (!gh.ban) throw new Error('phien-ban.json trên GitHub không có số bản');
      this.ganNhat = gh;
      const dang = this.banDangChay();
      if (soBan(gh.ban, dang) <= 0 || (this.san && this.san.ban === gh.ban)) { this.loi = ''; return; } // GitHub không mới hơn máy này
      if (!tay && this.hong && this.hong.ban === gh.ban && Date.now() < this.hong.thuLai) return;
      banMoi = gh.ban;
      const s = await this._tai(gh, dang);
      if (!s) { this.loi = ''; return; }
      this.san = s;
      this.loi = '';
      this.loiDaGhi = '';
      this.hong = null;
      this.nk.tin(`Đã tải bản app ${s.ban} từ GitHub (${s.tep.length} tệp đổi, đã kiểm mã từng tệp + chạy thử được) – app rảnh thì thay tệp rồi tự khởi động lại`);
    } catch (e) {
      this._loi(e.message || String(e), banMoi);
      if (e.cho) this.henLuc = e.cho + 5000;
    } finally {
      this.dang = false;
      this.kiemLuc = Date.now();
      this.henLuc = Math.max(this.henLuc, Date.now() + MOI);
      this.doi();
    }
  }

  // danh sách tệp của lần commit mới nhất → tải tệp khác máy → kiểm mã → chạy thử. null = máy đã giống GitHub
  async _tai(gh, dang) {
    const c = await hoi(`${API}/repos/${KHO}/commits/${NHANH}`, true, 20);
    const commit = c && c.sha;
    const cay = c && c.commit && c.commit.tree && c.commit.tree.sha;
    if (!commit || !cay) throw new Error('GitHub trả danh sách commit lạ');
    const goc = await hoi(`${API}/repos/${KHO}/git/trees/${cay}`, true, 20);
    const nut = (goc.tree || []).find((x) => x.path === THU_MUC && x.type === 'tree');
    if (!nut) throw new Error(`GitHub không có thư mục ${THU_MUC}`);
    const ds = await hoi(`${API}/repos/${KHO}/git/trees/${nut.sha}?recursive=1`, true, 30);
    if (ds.truncated) throw new Error('danh sách tệp trên GitHub bị cắt bớt (quá nhiều tệp)');
    const can = [];
    let tong = 0;
    for (const x of ds.tree || []) {
      if (x.type !== 'blob' || x.mode === '120000' || !relHop(x.path)) continue;
      const m = maTep(path.join(GOC_APP, ...x.path.split('/')));
      if (m && m.includes(x.sha)) continue;
      can.push(x);
      tong += x.size || 0;
    }
    if (!can.some((x) => x.path === PB)) return null;
    if (tong > 300 * 1048576) throw new Error(`bản mới nặng quá (${Math.round(tong / 1048576)} MB)`);
    this.nk.tin(`GitHub có bản app ${gh.ban} (máy này ${dang || 'chưa rõ'}) – tải ${can.length} tệp đã đổi`);
    const tep = [];
    for (let i = 0; i < can.length; i += 4) {
      await Promise.all(can.slice(i, i + 4).map(async (x) => {
        const buf = await hoi(duongRaw(commit, x.path), false, 120);
        if (maGit(buf) !== x.sha) throw new Error(`tệp ${x.path} tải về sai mã – thử lại sau`);
        tep.push({ rel: x.path, buf });
      }));
    }
    const pb = JSON.parse(tep.find((x) => x.rel === PB).buf.toString('utf8').replace(/^﻿/, ''));
    const s = { ban: String(pb.ban || ''), noiDung: String(pb.noiDung || ''), commit, tep };
    if (!s.ban || soBan(s.ban, dang) <= 0) return null; // tệp trên GitHub vừa đổi lại
    await this._chayThu(s);
    return s;
  }

  // chép bản trên máy + tệp mới vào VBDLIS-App\cap-nhat\thu rồi chạy thử nạp mã như lúc tự cập nhật (main.js --kiem-ma)
  async _chayThu(s) {
    const td = path.join(THU, THU_MUC, 'tu-dong');
    try {
      fs.rmSync(THU, { recursive: true, force: true });
      fs.cpSync(TU_DONG, td, { recursive: true, filter: (f) => !/^(webview2|kiem-thu|captcha-src|node_modules)([\\/]|$)/i.test(path.relative(TU_DONG, f)) });
      for (const x of s.tep) {
        if (!x.rel.startsWith('tu-dong/') || /^tu-dong\/(webview2|kiem-thu|captcha-src|node_modules)\//i.test(x.rel)) continue;
        const f = path.join(THU, THU_MUC, ...x.rel.split('/'));
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, x.buf);
      }
    } catch (e) {
      throw new Error(`chưa chép được bản ${s.ban} ra thư mục chạy thử ${THU} (${e.code || e.message})`);
    }
    const loi = await new Promise((ok) => {
      execFile(process.execPath, [path.join(td, 'main.js'), '--kiem-ma'], { cwd: td, windowsHide: true, timeout: 60000, env: { ...process.env, VBDLIS_GH_TAT: '1' } }, (e, ra, err) => {
        if (!e) return ok('');
        const d = String(err || '').split(/\r?\n/).filter((x) => /Error/.test(x))[0];
        ok((d || e.message || 'không rõ').trim().slice(0, 200));
      });
    });
    try { fs.rmSync(THU, { recursive: true, force: true }); } catch {}
    if (loi) throw new Error(`bản ${s.ban} trên GitHub chạy thử lỗi (${loi}) – giữ bản đang dùng`);
  }

  // thay tệp (app gọi lúc rảnh). true = đã thay, phien-ban.json mới đã ghi → phần tự cập nhật sẵn có khởi động lại app
  thay() {
    const s = this.san;
    if (!s || this.dangThay) return false;
    this.dangThay = true;
    const cu = path.join(CHO, 'cu-' + String(this.banDangChay() || 'truoc').replace(/[^\w.-]/g, '_'));
    const ds = [...s.tep.filter((x) => x.rel !== PB), ...s.tep.filter((x) => x.rel === PB)]; // phien-ban.json sau cùng
    const xong = [];
    try {
      for (const x of ds) {
        const dich = path.join(GOC_APP, ...x.rel.split('/'));
        let coCu = false;
        if (fs.existsSync(dich)) {
          const bk = path.join(cu, ...x.rel.split('/'));
          fs.mkdirSync(path.dirname(bk), { recursive: true });
          fs.copyFileSync(dich, bk);
          coCu = true;
        }
        fs.mkdirSync(path.dirname(dich), { recursive: true });
        const tam = dich + '.tai-moi';
        fs.writeFileSync(tam, x.buf);
        try {
          fs.renameSync(tam, dich);
        } catch {
          // tệp đang chạy (exe, dll): Windows cho đổi tên tệp đang chạy → đổi tên bản cũ, đặt bản mới vào chỗ nó
          fs.renameSync(dich, `${dich}.cu-${Date.now()}`);
          fs.renameSync(tam, dich);
        }
        xong.push({ dich, bk: coCu ? path.join(cu, ...x.rel.split('/')) : '' });
      }
    } catch (e) {
      // trả lại các tệp đã thay → máy vẫn là bản cũ nguyên vẹn
      for (const x of xong.reverse()) {
        try {
          if (x.bk) {
            try { fs.copyFileSync(x.bk, x.dich); } catch { fs.renameSync(x.dich, `${x.dich}.cu-${Date.now()}`); fs.copyFileSync(x.bk, x.dich); }
          } else fs.unlinkSync(x.dich);
        } catch {}
      }
      const dang = ds[xong.length];
      if (dang) try { fs.unlinkSync(path.join(GOC_APP, ...dang.rel.split('/')) + '.tai-moi'); } catch {}
      this.san = null;
      this.dangThay = false;
      this._loi(`chưa thay được tệp bản ${s.ban} (${e.code || e.message}) – đã trả lại bản cũ`, s.ban);
      this.doi();
      return false;
    }
    this.san = null;
    this.dangThay = false;
    this.henLuc = Date.now() + MOI;
    this.nk.tin(`Đã thay ${ds.length} tệp bằng bản ${s.ban} từ GitHub (bản cũ cất ở ${cu})`);
    // giữ 3 bản cũ gần nhất
    try {
      const cac = fs.readdirSync(CHO).filter((x) => x.startsWith('cu-')).map((x) => ({ x, t: fs.statSync(path.join(CHO, x)).mtimeMs })).sort((a, b) => b.t - a.t);
      for (const { x } of cac.slice(3)) fs.rmSync(path.join(CHO, x), { recursive: true, force: true });
    } catch {}
    this.doi();
    return true;
  }

  anh() {
    return {
      bat: this.bat,
      lyDo: this.lyDo,
      dang: this.dang || this.dangThay,
      kiemLuc: this.kiemLuc,
      henLuc: this.henLuc,
      ganNhat: this.ganNhat,
      cuHon: !!(this.ganNhat && soBan(this.ganNhat.ban, this.banDangChay()) < 0), // GitHub cũ hơn máy này (chưa push bản mới): giữ bản trên máy
      san: this.san ? { ban: this.san.ban, noiDung: this.san.noiDung, soTep: this.san.tep.length } : null,
      loi: this.loi,
    };
  }
}

module.exports = { CapNhatGithub, soBan, maGit, maTep };
