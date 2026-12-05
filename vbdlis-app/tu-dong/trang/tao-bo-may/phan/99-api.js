  // =====================================================================================================================================
  // [app] API cho app: window.__vtBL – batDau / tick / trangThai / batTuDong (xem phần đầu tệp)
  // =====================================================================================================================================
  // khởi động như panel.js (18442–18628), chỉ phần bộ máy Bắc Lũng cần: tạm giữ của tab (sessionStorage – còn sau F5), TB đang làm, ■ Dừng
  function vtBoot() {
    S.unitLoaded = true;
    S.tabId = null; // [app] một tab của luồng: AUTO() không hỏi số tab (S.tabId === null → đúng tab)
    try {
      const su = sessionStorage.getItem(UNIT_SS);
      if (su && su !== UNIT) [HOLD_KEY, 'vbdlis-dien-nhanh-chain'].forEach((k) => sessionStorage.removeItem(k));
      sessionStorage.setItem(UNIT_SS, UNIT);
    } catch (e) {}
    // tạm giữ của tab này (trang vừa tải lại). Đang chờ bạn bấm Thực thi / Thực hiện (Chạy thử): không biết bạn đã bấm chưa →
    // ghi “đang chuyển (chưa rõ)” để bước sau kiểm lại trên Quy trình, KHÔNG tự bấm lại; dừng trước Lưu thông tin đăng ký → giữ như dừng lỗi
    try {
      const hs = JSON.parse(sessionStorage.getItem(HOLD_KEY) || '[]');
      if (Array.isArray(hs))
        hs.forEach((e) => {
          if (!Array.isArray(e) || !e[1]) return;
          const id = String(e[0]);
          const h = e[1];
          if (h.kind === 'tt') {
            const st = S.stage[id] || {};
            if (h.k && !st[h.k] && !st.fwd) setMark(id, 'fwd', { k: h.k, at: Date.now(), tt: true }); // trang tải lại ngay sau khi bạn bấm → mốc là lúc này
            return;
          }
          S.autoHold.set(id, h.kind === 'don' ? { ...h, kind: 'err', stop: 1 } : h);
        });
      saveHold();
    } catch (e) {}
    try {
      S.userStopAt = +sessionStorage.getItem('vbdlis-dien-nhanh-ustop') || 0;
      const c = JSON.parse(sessionStorage.getItem('vbdlis-dien-nhanh-chain') || 'null');
      S.chainTb = c && c.tb ? c : null;
    } catch (e) {}
    S.sweepPause = false;
    S.initDone = true;
  }
  // như bấm bật 🤖 ở tiện ích (panel.js 8961–8996, phần Bắc Lũng): bỏ tạm giữ, lỗi chữ ký, đếm tự làm tiếp, dấu ■ Dừng
  function batTuDong() {
    S.opts = { ...S.opts, tuDong: true, autoAckBL: true };
    VT_MEM.tbOpts = vtClone(S.opts);
    S.autoSig = '';
    S.autoFail.clear();
    S.resumeN = {};
    S.stk = null;
    userStopSet(false);
    dropHold();
    S.cvLeave = null;
    S.blSeen = {}; // (01/12) Bắc Lũng: tìm lại ngay các hồ sơ đã tìm mà chưa thấy
    S.nsRun = 0;
    S.autoOnAt = Date.now();
    log0('🤖 Tự động hết: BẬT – bộ máy Bắc Lũng chạy màn hình đang mở.');
    return { ok: true };
  }
  // ■ Dừng (__vtDk.dung) như nút ■ Dừng của tiện ích; hết dừng = bật lại 🤖
  function vtDk() {
    const dk = window.__vtDk || {};
    if (dk.dung && !VT.dungTruoc) {
      if (S.running) S.stopReq = true;
      userStopSet(true);
      log0('■ App dừng – bộ máy dừng ở chỗ kiểm tra kế tiếp, không tự làm tiếp');
    } else if (!dk.dung && (VT.dungTruoc || (!VT.nap && S.userStopAt))) batTuDong();
    VT.dungTruoc = !!dk.dung;
  }
  // dữ liệu + dấu của app → S.data / S.stage. Lần đầu ở trang: lấy hết. Các lần sau: TB app gửi y như bản trong trang, hoặc y như bản bộ máy
  // đã gửi app (app chưa kịp lưu bản mới hơn) → giữ bản trong trang; khác → app đổi (bạn sửa / bỏ ⏸ ở app) → lấy bản của app
  function vtNhanDuLieu(data, dau, lan1) {
    const inData = (Array.isArray(data) ? data : []).filter((x) => x && x.tb != null && String(x.tb) !== '').map((x) => fixGiayTo(vtClone(x)));
    dau = dau && typeof dau === 'object' ? dau : {};
    if (lan1) {
      S.data = inData.sort(byTb);
      S.stage = {};
      for (const [id, v] of Object.entries(dau)) if (v && typeof v === 'object' && Object.keys(v).length) S.stage[String(id)] = vtClone(v);
      for (const id of Object.keys(S.stage)) VT.dauApp[id] = vtJson(S.stage[id]);
      for (const x of S.data) VT.dataApp[String(x.tb)] = vtJson(x);
    } else {
      const cur = new Map(S.data.map((x) => [String(x.tb), x]));
      const next = [];
      for (const x of inData) {
        const id = String(x.tb);
        const c = cur.get(id);
        const jx = vtJson(x);
        // giữ bản trong trang: giống hệt / là bản bộ máy đã gửi app / là bản app đã gửi lần trước (app chưa kịp lưu thay đổi mới)
        next.push(c && (vtJson(c) === jx || (vtSent.data[id] || []).includes(jx) || VT.dataApp[id] === jx) ? c : x);
        VT.dataApp[id] = jx;
      }
      for (const [id, c] of cur) if (S.running && String(S.runTb) === id && !next.some((x) => String(x.tb) === id)) next.push(c); // đang chạy TB này
      S.data = next.sort(byTb);
      const ids = new Set(S.data.map((x) => String(x.tb)));
      for (const [id0, v] of Object.entries(dau)) {
        const id = String(id0);
        const jv = vtJson(v && typeof v === 'object' && Object.keys(v).length ? v : null);
        const jc = vtJson(S.stage[id] || null);
        if (jv === jc || (vtSent.dau[id] || []).includes(jv) || VT.dauApp[id] === jv) {
          VT.dauApp[id] = jv;
          continue;
        }
        if (jv === 'null') delete S.stage[id];
        else S.stage[id] = vtClone(v);
        VT.dauApp[id] = jv;
        if (S.autoHold.has(id) && !(S.stage[id] || {}).hoan) dropHold(id); // app bỏ ⏸ / về ○ → thôi tạm giữ
      }
      // TB app không còn gửi dấu (app xóa hết dấu) mà dấu trong trang vẫn là bản app gửi lần trước → xóa
      for (const id of Object.keys(VT.dauApp))
        if (ids.has(id) && !(id in dau) && vtJson(S.stage[id] || null) === VT.dauApp[id]) {
          delete S.stage[id];
          delete VT.dauApp[id];
        }
    }
    VT_MEM[VT_K_STAGE] = vtClone(S.stage);
    VT_MEM[VT_K_DATA] = vtClone(S.data);
    // (01/12) Bắc Lũng: TB ghi “Bước 4 – đã có trên VBDLIS” → ◐ ngay (đã chuyển lãnh đạo): 🤖 KHÔNG tiếp nhận lại, nhận hồ sơ ở bước 4 (panel.js 7997–8006).
    // [app] dấu ld (do app ghi) mà thiếu tn / cv → bổ sung như markStage(ld,'csv') – thiếu thì blRecvOk coi TB là chưa tiếp nhận (tiếp nhận trùng)
    for (const x of S.data) {
      const id = String(x.tb);
      const s = S.stage[id] || {};
      if (x.buoc4 && !s.tn && !s.ld && !s.sbn && !s.tnClick) markStage(x.tb, 'ld', 'csv');
      // (1.22.16) “Bước 2 – đã tiếp nhận (nhập đơn)” → mốc đã chuyển chuyên viên do file: không tiếp nhận lại, tìm hồ sơ theo Số biên nhận, làm từ nhập đơn
      else if (x.buoc2 && !s.cv && !s.ld && !s.trk && !s.tra && !s.xong && !s.hoan) markStage(x.tb, 'cv', 'csv');
      else if (s.ld && (!s.tn || !s.cv)) {
        const s2 = { ...s };
        if (!s2.tn) {
          s2.tn = s.ld;
          s2.tnBy = s.ldBy || 'csv';
        }
        if (!s2.cv) {
          s2.cv = s.ld;
          s2.cvBy = 'suy';
        }
        S.stage[id] = s2;
        saveStage(id);
      }
    }
  }
  // mô tả file của app → hàng chờ file của tiện ích (S.scanQ, mục Bắc Lũng bl: 1)
  function vtNhanFile(file) {
    if (file && typeof file === 'object') VT_MEM.fileRaw = file; // [app] 04.12-6 – blRequeue đưa lại file của một TB
    const bo = VT_MEM.vtFileBo || {};
    const q = [];
    const seen = new Set();
    for (const [tb, list] of Object.entries(file && typeof file === 'object' ? file : {}))
      for (const f of Array.isArray(list) ? list : []) {
        if (!f || f.id == null || seen.has(String(f.id))) continue;
        const id = String(f.id);
        const at = +f.luc || 0;
        if (bo[id] && !(at > bo[id])) continue; // bộ máy đã bỏ file này (đính xong / trang báo chưa ký số) – file mới hơn thì nhận lại
        const kind = f.kind === 'don' ? 'bldon' : f.kind === 'tb' ? 'bltb' : f.kind === 'tbxn' ? 'bltbxn' : ''; // 'tbxn': KH….TBXN.pdf (TB kieuFile 'vy')
        if (!kind || f.to == null || f.thua == null || String(f.to) === '' || String(f.thua) === '') continue;
        seen.add(id);
        q.push({ id, name: String(f.ten || ''), size: +f.size || 0, type: 'application/pdf', kind, pairs: [idNorm(f.to) + '|' + idNorm(f.thua)], at, bl: 1, signed: !!f.signed, alt: !!f.banSao, tb: String(tb) });
      }
    S.scanQ = q;
    VT_MEM.scanQ = vtClone(q);
  }
  async function batDau(cfg) {
    try {
      cfg = cfg || {};
      const ch = cfg.cauHinh || {};
      const lan1 = !VT.nap;
      if (lan1) {
        // kênh nối app phải có TRƯỚC khi bộ máy chạy (không lưu được dấu ghi trước cú bấm = nguy cơ bấm lại / tiếp nhận trùng sau F5)
        const ping = await vtGui('vt-luu-doc', { khoa: 'tbRecv@bl' });
        if (!ping || ping.ok === false) return { ok: false, why: `chưa nối được app (vt-luu-doc: ${(ping && (ping.why || ping.error)) || 'không trả lời'}) – bộ máy chưa chạy` };
        vtBoot();
      }
      const o = { ...S.opts };
      if (lan1) Object.assign(o, { tuDong: true, autoAckBL: true, donVi: 'bl', amBao: false, thongBao: false });
      if (typeof ch.blCV === 'string') o.blCV = ch.blCV.replace(/\s+/g, '');
      if (typeof ch.blLD === 'string') o.blLD = ch.blLD.replace(/\s+/g, '');
      if (typeof ch.tocDo === 'number' && ch.tocDo > 0) {
        SPEEDS.app = ch.tocDo;
        o.tocDo = 'app';
      } else if (typeof ch.tocDo === 'string' && SPEEDS[ch.tocDo]) o.tocDo = ch.tocDo;
      S.opts = o;
      VT_MEM.tbOpts = vtClone(o);
      vtNhanDuLieu(cfg.data, cfg.dau, lan1);
      if (lan1) {
        // con trỏ tiếp nhận, danh sách hồ sơ bước 4 không nhận, file đã bỏ – đọc từ app (vt-luu-doc) một lần mỗi trang
        const r = await rawStore.get(['tbRecv@bl', 'tbBlSkip', 'vtFileBo']);
        S.recv = r['tbRecv@bl'] != null ? String(r['tbRecv@bl']) : S.data.length ? String(S.data[0].tb) : null;
        S.cur = S.recv;
        S.curBy = '';
        S.blSkip = r.tbBlSkip || {};
      }
      if (S.recv != null && !S.data.some((x) => String(x.tb) === String(S.recv)) && S.data.length) S.recv = String(S.data[0].tb);
      vtNhanFile(cfg.file);
      vtDk();
      VT.nap = true;
      return { ok: true, ver: VT_VER, soTb: S.data.length, soFile: S.scanQ.length, tuDong: AUTO() };
    } catch (e) {
      return { ok: false, why: String((e && e.message) || e) };
    }
  }
  // trang đăng nhập (hết phiên): báo người dùng một lần (app không gõ mật khẩu), hết thì vt-het-cho
  function vtDangNhap() {
    let pw = false;
    try {
      pw = [...document.querySelectorAll('input[type="password"]')].some((el) => shownEl(el));
    } catch (e) {}
    if (pw && !blWho()) {
      if (!VT.choDN) {
        VT.choDN = true;
        vtGui('vt-cho-ban', { tb: '', thongDiep: 'Trang đăng nhập VBDLIS (hết phiên?) – bạn đăng nhập lại tài khoản chuyên viên; app không gõ mật khẩu', loai: 'dang-nhap' });
      }
      return { kq: 'cho-ban', thongDiep: 'trang đăng nhập – chờ bạn đăng nhập' };
    }
    if (VT.choDN) {
      VT.choDN = false;
      vtGui('vt-het-cho', { tb: '' });
    }
    return null;
  }
  const vtLastStep = (run) => {
    const l = ((run && run.log) || []).filter((y) => y && y.text !== undefined);
    const z = l[l.length - 1];
    return z ? vtText(`${z.icon} ${z.html}`) : '';
  };
  async function tick() {
    if (!VT.nap) return { kq: 'loi', thongDiep: 'chưa gọi __vtBL.batDau' };
    let tb = '';
    try {
      vtDk();
      const dk = window.__vtDk || {};
      if (dk.dung) return { kq: 'nghi', thongDiep: 'app đã dừng (■)' };
      if (dk.tamDung) return { kq: 'nghi', thongDiep: 'app tạm dừng' };
      const dn = vtDangNhap();
      if (dn) return dn;
      let r = null;
      // chữ ký đi trang / màn hình Tiếp nhận mới phải thấy 2 nhịp cách ≥ 0,9 giây (như tiện ích) – chờ ngay trong lần gọi này
      for (let i = 0; i < 4; i++) {
        r = await autoTick();
        if (!r || r.kq !== 'cho') break;
        await new Promise((ok) => setTimeout(ok, 1000));
      }
      r = r || { kq: 'nghi' };
      const tat = S.opts.tuDong === false ? { tatTuDong: true } : {};
      if (r.kq === 'cho') return { kq: 'nghi', sig: r.sig, thongDiep: 'chờ màn hình đứng yên', ...tat };
      if (r.kq !== 'chay') return { sig: r.sig || '', tb: r.tb || sigTb(r.sig || '') || '', kq: r.kq, thongDiep: r.thongDiep || '', ...tat };
      const run = VT.run || {};
      tb = String(run.tb || sigTb(r.sig) || '');
      const s = tb ? S.stage[tb] || {} : {};
      const t0 = run.at || 0;
      const out = { sig: r.sig, tb, kq: 'lam', thongDiep: '' };
      if (s.blWait && (s.blWait.at || 0) >= t0) {
        out.kq = 'cho-file';
        out.thongDiep = s.blWait.why || 'thiếu file';
      } else if (run.failMsg) {
        out.kq = 'loi';
        out.thongDiep = run.failMsg;
        if (run.thu) out.thu = run.thu;
      } else if (s.hoan && (s.hoan.at || 0) >= t0) {
        out.kq = run.hoanNhe ? 'lam' : 'loi'; // [app] 03/12: ⏸ vì thửa đã tồn tại không phải lỗi → không đếm vào cầu dao của app
        out.thongDiep = `⏸ tạm hoãn TB ${tb}: ${s.hoan.lyDo || ''}${s.hoan.loi ? ` – ${s.hoan.loi}` : ''}`;
      } else out.thongDiep = run.tail || vtLastStep(run);
      if (S.opts.tuDong === false) out.tatTuDong = true;
      if (VT.loiGhi) {
        out.loiGhi = VT.loiGhi; // app không lưu được dấu / dữ liệu (vt-dau / vt-du-lieu / vt-luu-ghi trả lỗi) – báo một lần
        VT.loiGhi = '';
      }
      return out;
    } catch (e) {
      return { kq: 'loi', tb: tb || vtTbNow(), thongDiep: String((e && e.message) || e) };
    }
  }
  // tình trạng từng TB (chữ) – cho bảng điều khiển của app
  const VT_B4 = { bl4don: 'Nhập đăng ký', bl4pl: 'pháp lý', bl4gt: 'giấy tờ', bl4lk: 'lưu kho', bl4iso: 'Kết ISO' };
  function vtBuoc(x) {
    const s = blSt(x);
    const so = blSoOf(x);
    if (s.hoan) return `⏸ Tạm hoãn – ${s.hoan.lyDo || ''}${s.hoan.loi ? ` (${s.hoan.loi})` : ''}`;
    if (s.xong || s.tra) return '✓ Xong – đã chuyển bước 5 (Trả kết quả)';
    if (s.blWait) return `Chờ file – ${s.blWait.why || ''}`;
    if (s.trk) return '✓ Đã chuyển bước 5';
    const b4 = Object.keys(VT_B4).filter((k) => s[k]);
    if (b4.length || s.bl4P || s.bl4add) return `Bước 4 – đã xong: ${b4.map((k) => VT_B4[k]).join(', ') || '(chưa việc nào)'}${s.bl4P ? ` · đang: ${s.bl4P.k}` : ''}`;
    if (s.ld) return so ? '◐ Đã chuyển lãnh đạo – chờ trả về bước 4' : '◐ Bước 4 – hồ sơ đã có trên VBDLIS (chưa nhận số)';
    if (s.don || s.htClick) return 'Bước 2 – đã nhập đơn, chưa chuyển lãnh đạo';
    if (s.cv) return 'Bước 2 – Nhập đăng ký';
    if (so || s.tn) return `Bước 1 – đã lưu hồ sơ${so ? ' ' + blSoDisp(so) : ''}`;
    if (s.tnClick) return 'Bước 1 – đã bấm Lưu hồ sơ, chưa đọc được số';
    return '○ Chưa tiếp nhận';
  }
  function trangThai() {
    const run = VT.run;
    return {
      ver: VT_VER,
      nap: VT.nap,
      tuDong: AUTO(),
      dangChay: !!S.running,
      sig: VT.sig || S.autoSig || '',
      tbDangLam: String((S.running && S.runTb) || chainTbId() || ''),
      ghiChu: S.blWhy || '',
      loiGhi: VT.loiGhi || '',
      tbs: S.data.map((x) => {
        const id = String(x.tb);
        const h = S.autoHold.get(id);
        return { tb: id, so: blSoDisp(blSoOf(x)), trangThai: STAGE_TEXT[showStage(x)] || '', buoc: vtBuoc(x), giu: h ? vtClone(h) : null, dau: vtClone(S.stage[id] || {}) };
      }),
      lanChay: run ? { sig: run.sig, tb: run.tb, at: run.at, endAt: run.endAt || 0, failMsg: run.failMsg || '' } : null,
      nhatKy: run ? run.log.slice(-40).map((l) => vtText(`${l.icon || ''} ${l.html || ''}`)) : [],
    };
  }
  // [app] nhịp tim cho phần chống đứng của app (lib/quy-trinh/chong-dung.js): gọi được cả lúc tick đang chạy
  function nhip() {
    const run = VT.run;
    const d = pageDialog();
    return { cho: S.running ? (S.vtCho = null) : S.vtCho || null, hoi: d ? (/người máy|captcha|xác thực|đăng nhập/i.test(d.text) ? 'xác thực / đăng nhập' : (d.title || 'hộp hỏi của trang').slice(0, 60)) : '', cua: shownModals().length > 0, chay: !!S.running, tb: String((S.running && S.runTb) || ''), dong: run ? run.log.length : 0, nguoi: USER.at, cap: [...S.autoHold.values()].some((h) => h.cap), giu: [...S.autoHold.keys()].map(String) };
  }
  window.__vtBL = { ver: VT_VER, batDau, tick, trangThai, batTuDong, nhip };
})();
