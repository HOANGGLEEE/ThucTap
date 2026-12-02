// BẢN SAO từ vbdlis-dien-nhanh/bl-buoc4.js (tiện ích 1.22.8) – bước 4 của bộ máy Xã Bắc Lũng (window.__vbdlisBL.buoc4), chạy trong "thế giới riêng"
// của khung trên cùng; app nạp SAU filler.js, TRƯỚC bo-may-bl.js (bo-may-bl.js đưa K, C). Chép nguyên văn – chỗ đổi cho app ghi “// [app]”.

// VBDLIS Điền Nhanh – (01/12 – Bắc Lũng) BƯỚC 4 (tài khoản chuyên viên): hoàn tất hồ sơ (Quy trình 5 tác vụ – lãnh đạo đã trả về).
// Thứ tự như video: (1) mở lại Nhập đăng ký (tích Đăng ký lần đầu, thửa đầu trên cây → Sửa → Lưu, Lưu thông tin đăng ký, nút đỏ “Đóng” –
// KHÔNG Hoàn tất) → (2) Cập nhật dữ liệu pháp lý → (3) Giấy tờ đính kèm (thêm dòng, tải file ĐÃ KÝ SỐ, tích “Giấy tờ gửi về một cửa”,
// Cập nhật) → (4) Lưu kho hồ sơ quét (“+” → Chọn tập tin → Chỉnh sửa Loại giấy tờ → Cập nhật) → (5) Kết ISO → (6) đủ 5 tích: Chuyển tiếp
// “5. Trả kết quả” (K.bl.forward). Tác vụ 2–4: tích “Đã xử lý” TRƯỚC rồi mới “Xử lý tác vụ”; Kết ISO không tích trước (trang tự tích).
// Dấu tiến độ trong S.stage[tb]: bl4don / bl4pl / bl4gt / bl4lk / bl4iso = việc đã xong; bl4P { k, at, n } ghi NGAY TRƯỚC nút quyết định
// (Lưu thông tin đăng ký, Thực hiện, Cập nhật) – chạy lại giữa chừng thì xem trang (câu báo, cửa sổ mở lại từ máy chủ, số hồ sơ quét…)
// rồi làm tiếp đúng việc, không bấm lại mù.
// Nạp TRƯỚC panel.js (cùng thế giới content script); panel.js gọi window.__vbdlisBL.buoc4(K, C, x, sig):
//   K – hàm của panel (K.bl: hàm riêng Bắc Lũng), C – ngữ cảnh lần chạy (step, stopIf, alive, setTb, dlgNow, tickQt…), x – TB Bắc Lũng,
//   sig – chữ ký màn hình (blkq / bldon / blres) – chỉ cho biết lần chạy đến từ đâu: module tự xem màn hình thật.
(() => {
  const M = (window.__vbdlisBL = window.__vbdlisBL || {});
  const HOST = 'vbdlis-dien-nhanh-host';
  const PEND_MS = 30 * 60 * 1000; // dấu “đã bấm nút quyết định” còn hiệu lực 30 phút (như dấu fwd của Việt Yên)
  const TASKS = ['don', 'pl', 'gt', 'lk', 'iso'];
  const NAME = { don: 'Nhập đăng ký', pl: 'Cập nhật dữ liệu pháp lý', gt: 'Giấy tờ đính kèm', lk: 'Lưu kho hồ sơ quét', iso: 'Kết ISO' };
  // tiêu đề cửa sổ (chữ đã bỏ dấu)
  const WIN = {
    don: /^nhap don dang ky\b/,
    thua: /^((them|moi|thong tin|chi tiet|cap nhat|sua) )*thua dat\b/,
    pl: /^cap nhat du lieu phap ly\b/,
    gt: /^danh sach giay to dinh kem\b/,
    lk: /^luu kho ho so quet\b/,
    hsq: /^ho so quet\b/,
    chon: /^chon file ho so quet\b/,
    tt: /^thong tin ho so quet\b/,
    iso: /^ket iso\b/,
    cho: /^chon nguoi xu ly\b/,
  };
  const DON_SRC = '^nhap don dang ky\\b';
  const THUA_SRC = '^((them|moi|thong tin|chi tiet|cap nhat|sua) )*thua dat\\b';
  const ERR_W = /(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi)/;
  const ASK_W = /\?|co muon|co chac|ban muon|that su muon|hay khong|xac nhan/;
  const KY_SO = /chua duoc ky so|ky so tap tin/;
  const CAP_TXT = /xac (thuc|nhan) nguoi dung|khong phai (la )?nguoi may|not a robot|captcha/;
  const CAP_SEL = 'textarea[name="g-recaptcha-response"], textarea.g-recaptcha-response, textarea[name="h-captcha-response"], input[name="cf-turnstile-response"]';
  // bản dự phòng khi K không đưa các luật hộp của Việt Yên (PL_HOAN, LK3_DIALOGS, ISO_DIALOGS) – cùng chữ với panel.js
  const PL_HOAN0 = /khong the cap nhat du lieu phap ly|chua dap ung nhom \d|khong co .{0,40}(de|can) cap nhat/;
  const LK3_0 = [{ re: 'lien ket 3 khoi.*tiep tuc', btn: ['Đồng ý', 'Có', 'OK'] }];
  const ISO_Q0 = [
    {
      re: '^(?!.*(vui long|khong the|khong duoc|that bai|khong thanh cong|(co|bi|gap|xay ra) loi|chua nhap|chua chon|bat buoc|khong co quyen|xoa)).*(xac nhan|ban co|co chac|chac chan|that su|co muon).*(ket iso|thuc hien)',
      btn: ['Đồng ý', 'Có', 'OK', 'Xác nhận'],
    },
  ];
  const LOAI0 = { don: 'Đơn đăng ký', gt: 'Giấy tờ hồ sơ', tb: 'Thông báo xác nhận kết quả đăng ký' };
  // nút của dòng giấy tờ đã có tập tin (video: “Xóa tệp”, “Xem lại”; bảng Hồ sơ quét: “Xem tập tin”, “Xóa tập tin”)
  const UP_DONE = /^(xoa tep|xem lai|xem tep|xem tap tin|xoa tap tin|xem file|xoa file|tai xuong)\b/;
  const BTN = 'a, button, input[type="button"], input[type="submit"], [role="button"]';
  const DLG_BOX = '.jconfirm, .jconfirm-box, .bootbox, .swal2-container, .swal2-popup';

  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const own = (el) => !el.closest('#' + HOST);
  const one = (a) => (a && a.length === 1 ? a[0] : null);
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const idN = (s) => {
    const t = String(s ?? '').replace(/\s+/g, '');
    return /^\d+$/.test(t) ? String(parseInt(t, 10)) : t.toLowerCase();
  };
  const hhmm = (ts) => {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  // chữ hộp / thông báo để hiện cho bạn: gọn, bỏ dãy số dài (số giấy tờ…)
  const clip = (s, n = 150) =>
    String(s ?? '')
      .replace(/\s+/g, ' ')
      .replace(/\d{9,}/g, '…')
      .trim()
      .slice(0, n);
  // ô của một dòng theo cột (tính colspan)
  const cellsOf = (tr) => {
    const out = [];
    for (const td of tr.children) for (let k = 0; k < Math.max(1, td.colSpan || 1); k++) out.push(td);
    return out;
  };
  // chữ của ô (ô có ô nhập chữ: giá trị ô đó)
  const cellVal = (td) => {
    if (!td) return '';
    const i = td.querySelector('input[type="text"], input:not([type]), textarea');
    const v = i ? String(i.value || '').trim() : '';
    return (v || String(td.textContent || '')).replace(/\s+/g, ' ').trim();
  };
  // cửa sổ “ma” (Bootstrap đang đóng dần / trong suốt)
  const phantom = (m) => {
    if (m.classList.contains('modal') && m.classList.contains('fade') && !m.classList.contains('in') && !m.classList.contains('show')) return true;
    let op = 1;
    for (let e = m.querySelector('.modal-dialog, .modal-content') || m; e && e !== document.documentElement; e = e.parentElement) {
      const v = parseFloat(getComputedStyle(e).opacity);
      if (!isNaN(v)) op *= v;
    }
    return op < 0.1;
  };

  // ---------- (01/12 – Bắc Lũng) bước 4: điều phối theo màn hình thật ----------
  M.buoc4 = async function (K, C, x, sig) {
    if (!K || !K.bl || !C || !x) throw new Error('bước 4 Bắc Lũng: thiếu bộ hàm của bảng điền (K.bl) – tải lại trang (F5)');
    const { norm, S } = K;
    const B = K.bl.C || {};
    const LOAI = { ...LOAI0, ...(B.LOAI_HSQ || {}) };
    const PL_HOAN = K.PL_HOAN || PL_HOAN0;
    const LK3 = K.LK3_DIALOGS || LK3_0;
    const ISO_Q = K.ISO_DIALOGS || ISO_Q0;
    const AUTO_DLG = K.AUTO_DIALOGS || [];
    const id = String(x.tb);
    // [app] 02/12 “Làm y Việt Yên” (chỉ phần đính file): TB có file KH 2959.07498.….DDK / .TBXN.pdf → Giấy tờ đính kèm chỉ tích “Đã xử lý”,
    // Lưu kho: Thêm tập tin 2 dòng (Đơn đăng ký, Thông báo xác nhận kết quả đăng ký) rồi tải DDK, TBXN lên
    const kieuVy = x.kieuFile === 'vy';
    const alive =
      typeof C.alive === 'function'
        ? C.alive
        : () => {
            C.stopIf();
            return true;
          };
    const note = (t) => {
      try {
        if (typeof C.log === 'function') C.log('•', 'muted', K.esc(t));
      } catch (e) {}
    };

    // ----- DOM: nút, cửa sổ, bảng (đọc thẳng khung chính như các tác vụ Việt Yên) -----
    // chữ của nút (nút chỉ có biểu tượng: theo chú thích title / aria-label)
    const btnText = (b) => {
      if (!b) return '';
      const f = (s) => norm(s || '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
      return f(b.value || b.textContent) || f(b.title || b.getAttribute('aria-label'));
    };
    const visIn = (sel, scope = document) => [...(scope || document).querySelectorAll(sel)].find((el) => shown(el) && own(el)) || null;
    const btns = (box, re) => {
      if (!box) return [];
      const cs = [...box.querySelectorAll(BTN)].filter((b) => shown(b) && own(b) && !b.disabled && re.test(btnText(b)));
      return cs.filter((b) => !cs.some((o) => o !== b && b.contains(o)));
    };
    // đúng MỘT nút (trùng chữ thì lấy nút ở chân cửa sổ, vẫn phải một)
    const btn1 = (box, re) => {
      const cs = btns(box, re);
      if (cs.length <= 1) return cs[0] || null;
      return one(cs.filter((b) => b.closest('.modal-footer, .panel-footer')));
    };
    const titleOf = (m) => {
      for (const sel of ['.modal-title', '.ui-dialog-title', '.k-window-title', '.modal-header h4', '.modal-header h3', '.panel-heading .panel-title']) {
        const t = m.querySelector(sel);
        if (t) return norm(t.textContent).replace(/^[^a-z0-9]+/, '');
      }
      const h = m.querySelector('.modal-header, .panel-heading');
      if (!h) return '';
      const c = h.cloneNode(true);
      c.querySelectorAll('button, .close, .sr-only, [aria-hidden="true"]').forEach((y) => y.remove());
      return norm(c.textContent).replace(/^[^a-z0-9]+/, '');
    };
    // cửa sổ đang hiện có tiêu đề khớp re (không tính hộp hỏi jconfirm / bootbox / swal)
    const winOf = (re) => {
      const ms = [...document.querySelectorAll('.modal, [role="dialog"], .ui-dialog, .k-window')].filter(
        (m) => shown(m) && own(m) && !m.closest(DLG_BOX) && !phantom(m) && re.test(titleOf(m))
      );
      const out = ms.filter((m) => !ms.some((o) => o !== m && o.contains(m)));
      return out[out.length - 1] || null;
    };
    const boxOf = (el) => (el && (el.closest('.modal, [role="dialog"], .ui-dialog') || el.closest('[vmodule-name]'))) || null;
    // ô theo nhãn trong khung box (nhãn “Số thửa*:” → ô cạnh nhãn)
    function fieldIn(box, lab) {
      if (!box) return null;
      for (const l of box.querySelectorAll('label, span, td, th, b, strong, div')) {
        if (String(l.textContent || '').length > 60 || !shown(l)) continue;
        if (norm(l.textContent).replace(/[*:?]/g, '').trim() !== lab) continue;
        const f = l.htmlFor && document.getElementById(l.htmlFor);
        if (f && box.contains(f)) return f;
        for (let p = l, k = 0; p && p !== box && k < 4; p = p.parentElement, k++) {
          const c = p.querySelector('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]), select, textarea');
          if (c) return c;
        }
      }
      return null;
    }
    // bảng trong khung box có hàng tiêu đề chứa cột headRe: { hc, heads, col(re), rows } (DataTables có thể tách tiêu đề / thân thành 2 bảng)
    function grid(box, headRe) {
      if (!box) return null;
      const head = [...box.querySelectorAll('tr')].find((tr) => cellsOf(tr).some((h) => headRe.test(norm(h.textContent))));
      if (!head) return null;
      const hc = cellsOf(head);
      const heads = hc.map((h) => norm(h.textContent));
      const n = hc.length;
      const t0 = head.closest('table');
      const bodyOf = (t) => (t ? [...t.querySelectorAll('tbody > tr')].filter((tr) => tr !== head && !tr.querySelector('th') && tr.children.length > 1) : []);
      let body = bodyOf(t0).filter((tr) => cellsOf(tr).length === n);
      if (!body.length) {
        const t1 = [...box.querySelectorAll('table')].find((t) => t !== t0 && bodyOf(t).some((tr) => cellsOf(tr).length === n));
        body = bodyOf(t1).filter((tr) => cellsOf(tr).length === n);
      }
      return { hc, heads, col: (re) => heads.findIndex((h) => re.test(h)), rows: body.filter(shown) };
    }
    // đọc tới khi 2 lần liền (cách 0,7 giây) giống nhau và trang không “Đang xử lý…”
    async function settle(read, keyOf, what, ms = 20000) {
      const t0 = Date.now();
      let prev = null;
      for (;;) {
        C.stopIf();
        const rs = read();
        const sg = rs ? rs.map(keyOf).join('|') + '#' + rs.length : null;
        if (sg !== null && sg === prev && !K.pageWorking()) return rs;
        prev = sg;
        if (Date.now() - t0 > ms * K.slowK()) {
          if (rs) return rs;
          throw new Error(`cửa sổ “${what}” chưa hiện bảng – chờ trang tải xong rồi 🤖 làm tiếp`);
        }
        await K.sleep(700);
      }
    }

    // ----- các cửa sổ của bước 4 -----
    const plWin = () => boxOf(visIn('#btnCapNhatDuLieuPhapLy')) || winOf(WIN.pl);
    const lkWin = () => boxOf(visIn('#btnAddHoSoQuet')) || winOf(WIN.lk);
    const hsqWin = () => boxOf(visIn('#btnAddFileHoSoQuet') || visIn('#tbDanhSachFile') || visIn('#btnCapNhatHoSoQuet')) || winOf(WIN.hsq);
    const ttWin = () => {
      const s = visIn('select[name="loaiHoSoQuet"]');
      return (s && visIn('#btnLuuHoSoQuet') ? boxOf(s) || document.body : null) || winOf(WIN.tt);
    };
    const gtWin = () => winOf(WIN.gt);
    const chonWin = () => winOf(WIN.chon);
    const isoWin = () => winOf(WIN.iso);
    // màn hình đang mở (cửa sổ con trước)
    function where() {
      if (ttWin()) return 'tthsq';
      if (chonWin()) return 'chonfile';
      if (gtWin()) return 'gtdk';
      if (hsqWin()) return 'hsq';
      if (lkWin()) return 'luukho';
      if (plWin()) return 'cndlpl';
      if (isoWin()) return 'iso';
      if (winOf(WIN.thua)) return 'thua';
      if (winOf(WIN.don)) return 'don';
      if (winOf(WIN.cho)) return 'cho';
      if (K.qtModal()) return 'qt';
      return '';
    }

    // ----- hộp hỏi / thông báo của trang -----
    const dlgBodyEl = (d) => d && d.box && d.box.querySelector('.jconfirm-content, .bootbox-body, .modal-body, .swal2-html-container, .swal2-content');
    const dlgAll = (d) => norm(`${(d && d.title) || ''} ${(d && d.text) || ''}`);
    const dlgShow = (d) => clip(`${d && d.title ? d.title + ': ' : ''}${((dlgBodyEl(d) || {}).textContent || (d && d.text) || '').trim()}`);
    // hộp CHỈ BÁO một nút (Đồng ý / OK / Đóng), không có câu hỏi (như plSole của Việt Yên) → nút đó
    const soleOk = (d) => {
      const bs = d.buttons.filter((b) => {
        const s = norm(b.value || b.textContent || '');
        return s && !/^[×x]$/.test(s);
      });
      const body = norm(String((dlgBodyEl(d) || {}).textContent || d.text || ''));
      return bs.length === 1 && /^(dong y|ok|dong)$/.test(btnText(bs[0])) && !ASK_W.test(norm(`${d.title || ''} ${body}`)) ? bs[0] : null;
    };
    const kySoDlg = () => {
      const d = K.pageDialog();
      return d && KY_SO.test(dlgAll(d)) ? d : null;
    };
    const ansRule = async (rules) => (await K.act('answerDialog', { rules, learned: [] })).find((y) => y && y.ok) || null;
    // hộp hỏi THẬT đang mở (mọi khung) – bộ điền coi cửa sổ không có ô nhập chữ (Lưu kho, Hồ sơ quét…) là “hộp” → bỏ các cửa sổ tác vụ
    // của bước 4 (như realDlgIdx của Việt Yên)
    const TASK_WIN = [WIN.lk, WIN.hsq, WIN.chon, WIN.tt, WIN.gt, WIN.pl, WIN.iso, WIN.don, WIN.thua, WIN.cho, /^quy trinh xu ly\b/];
    const dlgAny = async () =>
      !!K.pageDialog() ||
      (await K.act('dialogState')).some(
        (y) => y && y.open && (y.titles || []).some((t) => !TASK_WIN.some((re) => re.test(norm(t).replace(/^[^a-z0-9]+/, ''))))
      );
    // hộp chưa có luật ở chỗ này: hộp bạn đã dạy / “đồng ý hết” (🤖); không trả lời được → dừng (không đoán)
    async function dlgOther(what) {
      const d = typeof C.dlgNow === 'function' ? await C.dlgNow([]) : null;
      if (d && d.answered) return d;
      const pd = K.pageDialog();
      const st = (await K.act('dialogState')).find((y) => y && y.open);
      const said = (d && (d.text || d.title)) || (pd && dlgShow(pd)) || (st && ((st.texts && st.texts[0]) || (st.titles && st.titles[0]))) || '';
      throw new Error(`${what}: trang hỏi / báo “${clip(said)}” – tiện ích dừng, bạn xem`);
    }
    // hộp đang mở (mọi khung): theo luật rules → hộp báo thành công một nút → hộp đã dạy / đồng ý hết; không thì dừng
    async function dlgStep(rules, what) {
      if (!(await dlgAny())) return false;
      if (rules && rules.length) {
        const r = await ansRule(rules);
        if (r) {
          note(`Trang hỏi “${clip(r.title, 80)}” – tiện ích bấm “${r.btn}”`);
          await K.sleep(900);
          return true;
        }
      }
      const pd = K.pageDialog();
      const ok = pd && soleOk(pd);
      if (ok && /thanh cong/.test(dlgAll(pd)) && !ERR_W.test(dlgAll(pd))) {
        ok.click();
        await K.sleep(600);
        return true;
      }
      await dlgOther(what);
      await K.sleep(600);
      return true;
    }
    // ô / hộp “Tôi không phải là người máy” (tiện ích KHÔNG tự giải – chờ bạn, như Việt Yên 25/11)
    const capWidgets = (scope) => (scope ? [...scope.querySelectorAll(CAP_SEL)].filter((t) => own(t) && (shown(t) || shown(t.parentElement))) : []);
    const capUnsolved = (scope) => {
      if (!scope) return false;
      const resp = capWidgets(scope);
      const frames = [...scope.querySelectorAll('iframe')].filter((f) => /recaptcha|hcaptcha|turnstile|captcha/i.test(`${f.getAttribute('src') || ''} ${f.title || ''}`) && shown(f));
      if (!resp.length && !frames.length) return false;
      return !resp.some((t) => String(t.value || '').trim().length > 20);
    };
    const capDlg = () => {
      const d = K.pageDialog();
      return d && CAP_TXT.test(dlgAll(d)) ? d : null;
    };
    async function capUser(c, scopeFn, what) {
      try {
        K.needYou(`Cần bạn xác nhận “không phải người máy” (${what}) – xác nhận xong 🤖 tự làm tiếp`, 'bad', {
          os: true,
          sticky: true,
          title: 'VBDLIS – cần bạn xác nhận không phải người máy',
        });
      } catch (e) {}
      c.wait(`cửa sổ ${what} cần xác nhận “Tôi không phải là người máy” – bạn tích ô đó (tiện ích không tự giải); xong 🤖 tự làm tiếp`);
      const tw = Date.now();
      let quiet = 0;
      for (;;) {
        C.stopIf();
        if (Date.now() - tw > 10 * 60 * 1000) {
          const e = new Error('chờ bạn xác nhận “không phải người máy” quá 10 phút – xác nhận xong 🤖 tự làm tiếp');
          e.captcha = true;
          throw e;
        }
        const sc = scopeFn();
        if (!capDlg() && !capUnsolved(sc)) {
          if (capWidgets(sc).length) break; // ô xác thực đã có mã
          if (!quiet) quiet = Date.now();
          if (Date.now() - quiet > 5000) break; // không có ô nhận ra được: hộp báo đã đóng 5 giây
        } else quiet = 0;
        await pause(500);
      }
      try {
        if (typeof K.stopNeed === 'function') K.stopNeed();
      } catch (e) {}
    }

    // ----- dấu tiến độ -----
    const st = () => S.stage[id] || {};
    const isDone = (k) => !!st()['bl4' + k];
    const pend = (k) => {
      const p = st().bl4P;
      return p && typeof p === 'object' && (!k || p.k === k) ? p : null;
    };
    const recent = (p) => !!p && Date.now() - (p.at || 0) < PEND_MS;
    // ghi “đang làm” NGAY TRƯỚC nút quyết định (trang có thể tải lại ngay); quá 2 lần cho cùng việc → dừng hỏi bạn
    async function markP(k, what, extra) {
      const p0 = pend(k);
      const n = p0 ? (p0.n || 1) + 1 : 1;
      if (n > 2) throw new Error(`đã bấm “${what}” 2 lần (lần cuối ${hhmm(p0.at)}) mà chưa thấy xong – tiện ích không bấm lần nữa; bạn xem trên VBDLIS`);
      await K.setMark(id, 'bl4P', { k, at: Date.now(), n, ...(extra || {}) });
    }
    async function markDone(k) {
      await K.setMark(id, 'bl4' + k, Date.now());
      if (pend(k)) await K.setMark(id, 'bl4P', null);
    }
    const pendErr = (p, what) =>
      new Error(
        `đã bấm “${what}” lúc ${hhmm(p.at)} mà chưa thấy trang báo xong – 🤖 không bấm lại (tránh làm 2 lần); bạn xem trên VBDLIS, quá 30 phút sau cú bấm 🤖 mới làm lại`
      );
    // trước cú bấm không làm lại được: tài khoản đang đăng nhập phải là tài khoản chuyên viên Bắc Lũng (lỗi “tài khoản đang đăng nhập” → 🤖 không tự chạy lại)
    async function mustCv2(what) {
      let who = '';
      try {
        who = await K.bl.who();
      } catch (e) {}
      if (who !== 'cv') throw new Error(`tài khoản đang đăng nhập không phải tài khoản chuyên viên của Xã Bắc Lũng – tiện ích không bấm “${what}”`);
    }

    // ----- Quy trình xử lý -----
    async function qtNow() {
      const q = await K.qtSettled(alive);
      if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi)');
      if (q.v !== 'kq')
        throw new Error(`Quy trình xử lý không phải bước 4 (5 tác vụ): ${q.rows.map((r) => `“${r.name}”`).join(', ') || '(trống)'} – tiện ích không làm bước 4`);
      return q;
    }
    const rowOf = (q, k) => q.rows.find((r) => K.qtKindOf(r) === k) || null;
    async function tickRow(r, name) {
      const c = C.step(`Tích “Đã xử lý” – ${name}`);
      if (!r || !r.chk) throw new Error(`không thấy ô “Đã xử lý” của ${name}`);
      if (r.chk.checked) return c.skip('đã tích sẵn');
      if (typeof C.tickQt === 'function') return c.ok(await C.tickQt(r));
      const said = await K.tickTask(r.code, alive);
      const now = r.code ? K.qtTaskCheck(r.code) : null;
      if (!now || !now.checked) throw new Error(`chưa tích được “Đã xử lý” – ${name} (${said})`);
      c.ok(said);
    }
    // “Xử lý tác vụ” của tác vụ k (đọc lại Quy trình ngay trước khi bấm) → chờ cửa sổ của tác vụ
    async function openTask(k, name, isOpen) {
      const r = rowOf(await qtNow(), k);
      const c = C.step(`Mở “${name}” (Xử lý tác vụ)`);
      if (!r || !r.link) throw new Error(`không thấy “Xử lý tác vụ” của ${name}`);
      if (await dlgAny()) throw new Error(`trang đang hiện hộp hỏi / thông báo – tiện ích không mở ${name}`);
      C.stopIf();
      K.clickPage(r.link);
      if (!(await K.waitUntil(isOpen, 20000, alive))) throw new Error(`bấm “Xử lý tác vụ” rồi mà chưa thấy cửa sổ “${name}”`);
      c.ok();
      await K.sleep(500);
    }
    // bấm “Đóng” / “Thoát” của một cửa sổ tác vụ (không lưu) → chờ cửa sổ đó đóng
    async function closeBox(box, what, gone) {
      if (!box || gone()) return;
      const b = btn1(box, /^dong$/) || btn1(box, /^thoat$/);
      if (!b) throw new Error(`không thấy (đúng một) nút “Đóng” của cửa sổ “${what}” – bạn đóng giúp rồi 🤖 làm tiếp`);
      K.clickPage(b);
      if (!(await K.waitUntil(gone, 10000, alive))) throw new Error(`đã bấm “Đóng” mà cửa sổ “${what}” chưa đóng – bạn xem`);
    }
    // cửa sổ trên cùng có ô nhập (đơn, thửa): đóng bằng bộ điền (Hủy / Đóng / ×)
    async function closeTop(src, gone, what) {
      const rs = await K.act('closeTop', { win: src });
      if (!rs.some((y) => y && y.ok) || !(await K.waitUntil(gone, 8000, alive))) throw new Error(`chưa đóng được cửa sổ ${what} – bạn đóng giúp rồi 🤖 làm tiếp`);
    }
    async function backToQt(gone, what) {
      if (!(await K.waitUntil(() => gone() && !!K.qtModal(), 20000, alive))) throw new Error(`${what} – chưa thấy cửa sổ “Quy trình xử lý” hiện lại`);
      await K.sleep(600);
    }
    // số biên nhận của hồ sơ đang mở phải là số của TB (đọc được thì so; không đọc được → làm theo TB bộ theo dõi đã nhận)
    let soChecked = false;
    async function soCheck() {
      if (soChecked) return;
      const want = K.bl.soKey(K.bl.soOf(x));
      if (!want) throw new Error(`TB ${id} chưa có số biên nhận (VBDLIS cấp ở bước 1) – tiện ích không làm bước 4`);
      let so = '';
      try {
        so = K.bl.soKey((await K.bl.readSo()) || '');
      } catch (e) {}
      if (so && so !== want) throw new Error(`hồ sơ đang mở có số biên nhận ${so}, không phải của TB ${id} (${want}) – tiện ích không làm bước 4`);
      soChecked = true;
      C.step('Hồ sơ của Quy trình (bước 4)').ok(`${want} – TB ${id}${so ? '' : ' (trang chưa hiện số – làm theo hồ sơ bộ theo dõi đã mở)'}`);
    }

    // ----- giấy tờ bước 4 (K.bl.C.GT_ROWS) và file đã ký số -----
    const kindKey = (k) => (k.startsWith('tb:') || k === 'tbxn' ? 'tb' : k); // [app] 'tbxn'
    // [app] kieuVy: 2 dòng của Danh sách tập tin; loại của dòng theo chữ (Loại hồ sơ quét / Mô tả)
    const VY_ROWS = [
      { name: LOAI.don, k: 'don' },
      { name: LOAI.tb, k: 'tbxn' },
    ];
    const vyKind = (s) => {
      const t = norm(s);
      return /\bdon dang ky\b/.test(t) ? 'don' : /\bthong bao xac nhan\b/.test(t) ? 'tbxn' : '';
    };
    // loại giấy tờ theo tên dòng / tên file: 'don' | 'gt' | 'tb:<tờ>_<thửa>' | ''
    const kindOf = (s) => {
      const t = norm(s);
      if (!t) return '';
      if (t === 'don dang ky' || /^don dang ky_\d+(_signed)?(\.pdf)?$/.test(t)) return 'don';
      if (t === 'giay to' || /^giay to_\d+(_signed)?(\.pdf)?$/.test(t)) return 'gt';
      const m = /^thong bao thua (\S+?)_(\S+)$/.exec(t) || /^chuacogiay_\d+_(\d+)_(\d+)-tb(?:_signed)?(?:\.pdf)?$/.exec(t);
      return m ? `tb:${idN(m[1])}_${idN(m[2])}` : '';
    };
    // như kindOf nhưng tìm tên file / tên dòng ở GIỮA đoạn chữ (chữ cả dòng bảng)
    const kindIn = (s) => {
      const t = norm(s);
      const m = /chuacogiay_\d+_(\d+)_(\d+)-tb/.exec(t) || /thong bao thua (\d+)_(\d+)/.exec(t);
      if (m) return `tb:${idN(m[1])}_${idN(m[2])}`;
      if (/(^|[^a-z])don dang ky_\d+/.test(t)) return 'don';
      if (/(^|[^a-z])giay to_\d+/.test(t)) return 'gt';
      return '';
    };
    const sameName = (a, b) => norm(a).replace(/[\s*]+$/, '') === norm(b);
    // [{ name, k }]: ĐƠN ĐĂNG KÝ, GIẤY TỜ, THÔNG BÁO THỬA <tờ>_<thửa> (theo thứ tự thửa)
    const wantRows = () => {
      const out = (typeof B.GT_ROWS === 'function' ? B.GT_ROWS(x) || [] : []).map((name) => ({ name: String(name), k: kindOf(name) }));
      if (!out.length || out.some((it) => !it.k)) throw new Error('danh sách giấy tờ bước 4 (K.bl.C.GT_ROWS) không đúng dạng – báo người hỗ trợ');
      return out;
    };
    async function signedOf() {
      let fs = null;
      try {
        fs = await K.bl.filesSigned(x);
      } catch (e) {
        throw new Error(`không đọc được hàng chờ file đã ký số (${clip((e && e.message) || e, 80)})`);
      }
      return fs || { tb: {}, missing: [] };
    }
    const itemOf = (fs, k) => {
      if (k === 'don') return fs.don || null;
      if (k === 'gt') return fs.gt || null;
      const want = k.slice(3);
      const tb = fs.tb || {};
      const hit = Object.keys(tb).find((kk) => {
        const m = /^(.+?)_(.+)$/.exec(String(kk));
        return !!m && `${idN(m[1])}_${idN(m[2])}` === want;
      });
      return hit ? tb[hit] : null;
    };
    // thiếu file đã ký số → TB chờ file (KHÔNG ⏸): lõi làm TB khác, thả đủ file là làm lại
    const lackErr = (fs, lack) =>
      K.bl.wait(
        `chưa có file đã ký số cho ${lack.map((it) => `“${it.name}”`).join(', ')}${fs.missing && fs.missing.length ? ` (${fs.missing.join('; ')})` : ''} – thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra”`
      );
    // trang đã lưu giấy tờ đính kèm → bỏ các file đã ký số của TB khỏi hàng chờ (lỗi thì thôi – không chặn bước)
    async function unqueueAll() {
      try {
        const fs = await signedOf();
        const items = [fs.don, fs.gt, fs.tbxn, ...Object.values(fs.tb || {})].filter(Boolean); // [app] tbxn
        if (items.length) await K.bl.unqueue(items);
      } catch (e) {}
    }
    const capSeen = (t0) =>
      ((S.lastMsg && S.lastMsg.quet) || 0) > t0 || K.toastsSince(t0).some((t) => K.toastOk(t) && /cap nhat thanh cong/.test(t.text || ''));

    // =============== (1) Mở lại Nhập đăng ký (01/12 – Bắc Lũng) ===============
    // ô Mã đơn của cửa sổ đơn
    const donMa = () => {
      const w = winOf(WIN.don);
      const i = w && (w.querySelector('input[name="maDon"]') || fieldIn(w, 'ma don'));
      return i ? String(i.value || '') : '';
    };
    const numRe = (v) => {
      const t = String(v ?? '').trim();
      return /^\d+$/.test(t) ? `0*${parseInt(t, 10)}` : t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    };
    // thửa ĐẦU trên cây “Thửa đất và tài sản” (nút cây “… <thửa> (<tờ>) - Diện tích…”) – phải là thửa của TB
    function firstParcel(w) {
      const tree = w && w.querySelector('#treeTaiSan');
      if (!tree || tree.querySelector('.jstree-loading')) return null;
      let as = [...tree.querySelectorAll('a.jstree-anchor')];
      if (!as.length) as = [...tree.querySelectorAll('a')];
      const ths = (x.thua || []).filter((t) => t && t.soThua && t.soTo);
      for (const a of as.filter(shown)) {
        const s = norm(a.textContent);
        const t = ths.find((y) => new RegExp(`(^|[^\\d])${numRe(y.soThua)}\\s*\\(\\s*${numRe(y.soTo)}\\s*\\)`).test(s));
        if (t) return { a, t };
      }
      return null;
    }
    const picked = (a) => a.classList.contains('jstree-clicked') || a.getAttribute('aria-selected') === 'true' || (!!a.closest('li') && a.closest('li').getAttribute('aria-selected') === 'true');
    const suaBtn = (w) => {
      const b = visIn('#btnSuaTaiSan', w);
      if (b) return b;
      const tree = w.querySelector('#treeTaiSan');
      return btn1((tree && tree.closest('fieldset, .panel, .box, .card')) || w, /^sua$/);
    };
    const thuaNums = (w) => {
      const a = fieldIn(w, 'so thua');
      const b = fieldIn(w, 'so to');
      return { thua: a ? String(a.value || '').trim() : '', to: b ? String(b.value || '').trim() : '' };
    };
    async function donDK() {
      const c = C.step('Điều kiện cấp giấy, Đăng ký lần đầu');
      const f = K.mustFill(await K.fillSec('donDK', { dieuKienCapGiay: B.DK_CAP_GIAY || 'Chưa đủ điều kiện cấp giấy', dangKyLanDau: true }, true));
      c.ok(f.results.map((y) => `${y.name}: ${y.value}`).join(', '));
      if (f.results.some((y) => y.changed)) await K.sleep(800); // trang có thể điền lại Mã đơn sau khi tích Đăng ký lần đầu
    }
    async function donMaCheck() {
      const c = C.step('Mã đơn = số biên nhận của TB');
      const want = K.bl.soKey(K.bl.soOf(x));
      if (!want) throw new Error(`TB ${id} chưa có số biên nhận (VBDLIS cấp ở bước 1) – tiện ích không lưu đơn`);
      let ma = '';
      await K.waitUntil(() => !!(ma = K.bl.soKey(donMa())), 5000, alive);
      if (ma !== want)
        throw new Error(ma ? `Mã đơn ${ma} khác số biên nhận của TB ${id} (${want}) – tiện ích không lưu đơn` : 'không đọc được Mã đơn của cửa sổ đơn – tiện ích không lưu đơn');
      c.ok(`${ma} – TB ${id}`);
    }
    // cửa sổ thửa (mở bằng “Sửa”) → “Lưu” không đổi gì. t: thửa vừa chọn (null = làm tiếp ở cửa sổ thửa đang mở sẵn)
    async function thuaSave(t) {
      const c = C.step('Cửa sổ thửa đất → “Lưu” (không đổi gì)');
      let nums = null;
      await K.waitUntil(() => {
        const w = winOf(WIN.thua);
        nums = w && thuaNums(w);
        return !!nums && !!nums.thua && !!nums.to;
      }, 10000, alive);
      if (!nums || !nums.thua || !nums.to) throw new Error('cửa sổ thửa đất chưa hiện Số thửa / Số tờ (cửa sổ thêm mới?) – tiện ích không bấm Lưu');
      const mt = (x.thua || []).find((y) => idN(y.soThua) === idN(nums.thua) && idN(y.soTo) === idN(nums.to));
      if (!mt || (t && mt !== t))
        throw new Error(`cửa sổ thửa đang mở là thửa ${nums.thua} tờ ${nums.to} – ${mt ? 'không phải thửa vừa chọn' : `không có trong TB ${id}`}: tiện ích không bấm Lưu`);
      if (await dlgAny()) await dlgStep(AUTO_DLG, 'cửa sổ thửa đất');
      const t0 = Date.now();
      C.stopIf();
      const rs = await K.act('clickBtn', { texts: ['Lưu'], inModal: true, win: THUA_SRC });
      if (!rs.some((y) => y && y.ok)) {
        const w = rs.find((y) => y && y.why && !y.none) || rs.find((y) => y && y.why);
        throw new Error(`không bấm được “Lưu” của cửa sổ thửa (${(w && w.why) || 'không thấy nút'})`);
      }
      c.wait('đã bấm “Lưu”, chờ cửa sổ thửa đóng…');
      for (;;) {
        C.stopIf();
        const dl = await dlgAny();
        if (!dl && !winOf(WIN.thua) && winOf(WIN.don)) break;
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “Lưu” cửa sổ thửa, trang báo “${clip(bad.raw)}”`);
        if (dl) {
          await dlgStep(AUTO_DLG, 'sau khi Lưu thửa');
          continue;
        }
        if (Date.now() - t0 > 30000 * K.slowK()) throw new Error('30 giây cửa sổ thửa đất chưa đóng sau khi bấm “Lưu” (trang báo thiếu ô?) – bạn xem');
        await K.sleep(400);
      }
      c.ok(`thửa ${nums.thua} tờ ${nums.to}`);
    }
    async function thuaEdit() {
      const c = C.step('Chọn thửa đầu trên cây → “Sửa”');
      let fp = null;
      await K.waitUntil(() => !!(fp = firstParcel(winOf(WIN.don))), 10000, alive);
      if (!fp) throw new Error(`cây “Thửa đất và tài sản” của đơn chưa có thửa của TB ${id} – tiện ích không sửa thửa`);
      if (!picked(fp.a)) {
        K.clickPage(fp.a);
        if (!(await K.waitUntil(() => picked(fp.a), 3000, alive))) {
          K.clickPage(fp.a);
          await K.waitUntil(() => picked(fp.a), 3000, alive);
        }
      }
      const w = winOf(WIN.don);
      const sua = w && suaBtn(w);
      if (!sua) throw new Error('không thấy (đúng một) nút “Sửa” của khối Thửa đất');
      if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “Sửa”');
      K.clickPage(sua);
      if (!(await K.waitUntil(() => !!winOf(WIN.thua) || !!K.pageDialog(), 15000, alive)) || !winOf(WIN.thua)) {
        const d = K.pageDialog();
        throw new Error(d ? `bấm “Sửa” thửa, trang báo “${dlgShow(d)}”` : 'bấm “Sửa” rồi mà chưa thấy cửa sổ thửa đất');
      }
      c.ok(`thửa ${fp.t.soThua} tờ ${fp.t.soTo}${picked(fp.a) ? '' : ' (cây không hiện dấu chọn – kiểm theo số thửa của cửa sổ)'}`);
      await thuaSave(fp.t);
    }
    async function donSave() {
      const c = C.step('Bấm “Lưu thông tin đăng ký”');
      if (await dlgAny()) await dlgStep(AUTO_DLG, 'cửa sổ đơn');
      await mustCv2('Lưu thông tin đăng ký');
      await markP('don', 'Lưu thông tin đăng ký');
      const t0 = Date.now();
      C.stopIf();
      const rs = await K.act('clickBtn', { texts: ['Lưu thông tin đăng ký'], inModal: true, win: DON_SRC });
      if (!rs.some((y) => y && y.ok)) {
        await K.setMark(id, 'bl4P', null); // chưa bấm được → bỏ dấu
        const w = rs.find((y) => y && y.why && !y.none) || rs.find((y) => y && y.why);
        throw new Error(`không bấm được “Lưu thông tin đăng ký” (${(w && w.why) || 'không thấy nút'})`);
      }
      c.wait('đã bấm, chờ trang lưu…');
      for (;;) {
        C.stopIf();
        if (((S.lastMsg && S.lastMsg.lt) || 0) > t0) break;
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “Lưu thông tin đăng ký”, trang báo “${clip(bad.raw)}”`);
        if (await dlgAny()) {
          await dlgStep(AUTO_DLG, 'sau khi bấm “Lưu thông tin đăng ký”');
          continue;
        }
        if (Date.now() - t0 > 90000 * K.slowK()) throw new Error('đã bấm “Lưu thông tin đăng ký” mà 90 giây chưa thấy “Cập nhật đơn đăng ký thành công” – xem lại trang');
        await K.sleep(500);
      }
      c.ok('trang báo “Cập nhật đơn đăng ký thành công”');
    }
    // nút đỏ “Đóng” của cửa sổ đơn (KHÔNG bấm Hoàn tất) → về Quy trình xử lý
    async function donClose() {
      const c = C.step('Bấm “Đóng” cửa sổ đơn (không Hoàn tất)');
      const t0 = Date.now();
      if (winOf(WIN.don)) {
        if (await dlgAny()) await dlgStep(AUTO_DLG, 'cửa sổ đơn');
        const rs = await K.act('clickBtn', { texts: ['Đóng'], inModal: true, win: DON_SRC });
        if (!rs.some((y) => y && y.ok)) {
          const w = rs.find((y) => y && y.why && !y.none) || rs.find((y) => y && y.why);
          throw new Error(`không bấm được “Đóng” của cửa sổ đơn (${(w && w.why) || 'không thấy nút'}) – bạn tự bấm Đóng rồi 🤖 làm tiếp`);
        }
      }
      for (;;) {
        C.stopIf();
        const dl = await dlgAny();
        if (!dl && !winOf(WIN.don) && K.qtModal()) break;
        if (dl) {
          await dlgStep(AUTO_DLG, 'sau khi bấm “Đóng” cửa sổ đơn');
          continue;
        }
        if (Date.now() - t0 > 20000 * K.slowK()) throw new Error('đã bấm “Đóng” cửa sổ đơn mà chưa về cửa sổ Quy trình xử lý');
        await K.sleep(500);
      }
      c.ok(`về cửa sổ Quy trình xử lý${((S.lastMsg && S.lastMsg.don) || 0) > t0 ? ' – trang báo “Lưu đơn đăng ký thành công”' : ''}`);
      await K.sleep(600);
    }
    async function addParcels() {
      const f = (window.__vbdlisBL || {}).themThua;
      if (typeof f !== 'function') throw new Error('thiếu phần thêm thửa (bl-buoc2.js) – tải lại tiện ích (chrome://extensions → ↻ Tải lại) rồi F5 trang');
      const c = C.step(`Đơn chưa có thửa – thêm ${(x.thua || []).length} thửa của TB ${id} vào đơn (như bước 2)`);
      const n = await f(K, C, x);
      c.ok(n ? `đã thêm ${n} thửa` : 'các thửa đã có trong đơn');
      return true;
    }
    async function taskDon(where0) {
      if (isDone('don')) {
        if (winOf(WIN.thua)) await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
        if (winOf(WIN.don)) await donClose();
        return;
      }
      let thuaOk = false;
      if (where0 === 'qt') await openTask('nhap', 'Nhập đơn đăng ký', () => !!winOf(WIN.don));
      else if (where0 === 'thua') {
        await thuaSave(null); // làm tiếp ở cửa sổ thửa đang mở (đã kiểm thửa của TB)
        thuaOk = true;
      }
      const p = pend('don');
      if (p && ((S.lastMsg && S.lastMsg.lt) || 0) > p.at) {
        C.step('Lưu thông tin đăng ký').skip(`trang đã báo “Cập nhật đơn đăng ký thành công” sau cú bấm lúc ${hhmm(p.at)} – không bấm lại`);
      } else {
        await donDK();
        await donMaCheck();
        // (1.22.2) hồ sơ nhận theo tên chủ mà đơn chưa có thửa (dấu bl4add) → thêm các thửa của TB như bước 2 (thửa đã có thì bỏ qua), không “Sửa” lại
        let added = false;
        if (st().bl4add && !thuaOk) added = await addParcels();
        if (!thuaOk && !added) await thuaEdit();
        await donSave();
      }
      await donClose();
      await markDone('don');
    }

    // =============== (2) Cập nhật dữ liệu pháp lý (01/12 – Bắc Lũng) ===============
    // Video: tích → Xử lý tác vụ → “Thực hiện” → hộp “CẬP NHẬT DỮ LIỆU PHÁP LÝ” Đồng ý → “Đang xử lý…” ~70 giây → cửa sổ tự đóng + câu báo.
    // Không dùng runTask2 của Việt Yên: nó chọn tab “Thông tin sau biến động” + dòng đơn theo mã KH (video BL không có), giới hạn 90 giây
    // cố định và chốt chống bấm lại theo số KH (số BL không đọc được) – ở đây chốt bằng dấu bl4P (lưu bền)
    const plToast = (t0) => (S.lastPl || 0) > t0 || K.toastsSince(t0).some((t) => K.toastOk(t) && /phap ly/.test(t.text || ''));
    async function plNothing(d, c) {
      const what = 'trang báo “Không thể cập nhật dữ liệu pháp lý” (không có gì để cập nhật)';
      if (!soleOk(d)) throw new Error('trang báo “Không thể cập nhật dữ liệu pháp lý” – hộp có câu hỏi / nhiều nút: tiện ích không tự bấm, bạn xem');
      c.wait(`${what} – tiện ích bấm “Đồng ý”, đóng cửa sổ, làm tiếp`);
      const did = await K.plNone(d, { stopIf: C.stopIf }, what);
      await markDone('pl');
      c.skip(`${what}${did ? ' – ' + did : ''}`);
    }
    async function taskPl(where0) {
      if (isDone('pl')) {
        if (plWin()) await closeBox(plWin(), NAME.pl, () => !plWin());
        return;
      }
      const WHAT = 'Thực hiện – Cập nhật dữ liệu pháp lý';
      if (where0 === 'qt') {
        const p = pend('pl');
        if (p && plToast(p.at)) {
          await markDone('pl');
          C.step(NAME.pl).ok(`trang đã báo “Cập nhật dữ liệu pháp lý thành công” (bấm lúc ${hhmm(p.at)})`);
          return;
        }
        if (p && recent(p)) throw pendErr(p, WHAT);
        await tickRow(rowOf(await qtNow(), 'pl'), NAME.pl);
        await openTask('pl', NAME.pl, () => !!plWin());
      }
      const c = C.step('Cập nhật dữ liệu pháp lý: “Thực hiện”, “Đồng ý”');
      let t0 = 0;
      const p1 = pend('pl');
      if (where0 !== 'qt' && p1) {
        // lần trước đã bấm “Thực hiện”: trang còn xử lý / đang hỏi (của chính cú bấm đó) → chờ tiếp, không bấm lại
        if (plToast(p1.at) || K.pageWorking() || K.pageDialog()) t0 = p1.at;
        else if (recent(p1)) throw pendErr(p1, WHAT);
      }
      if (!t0) {
        const d0 = K.pageDialog();
        if (d0) {
          if (PL_HOAN.test(dlgAll(d0))) return plNothing(d0, c);
          throw new Error('trang đang hiện hộp hỏi / thông báo – tiện ích không bấm “Thực hiện”');
        }
        const w = plWin();
        const go = visIn('#btnCapNhatDuLieuPhapLy', w || document) || btn1(w, /^thuc hien$/);
        if (!go) throw new Error('không thấy nút “Thực hiện” của cửa sổ Cập nhật dữ liệu pháp lý');
        await mustCv2('Thực hiện');
        await markP('pl', WHAT);
        t0 = Date.now();
        C.stopIf();
        K.clickPage(go);
      }
      const tw = Date.now();
      let answered = false;
      for (;;) {
        C.stopIf();
        const d = K.pageDialog();
        if (d) {
          const t = dlgAll(d);
          const bad = /loi|khong thanh cong|that bai|vui long|chua chon|khong the|khong duoc|khong co/.test(t);
          if (bad && PL_HOAN.test(t)) return plNothing(d, c);
          const yes = d.buttons.find((b) => b.isConnected && btnText(b) === 'dong y');
          const okOne = soleOk(d);
          if (!answered && yes && !bad && (/phap ly|cap nhat/.test(t) || String(d.text || '').includes('?'))) {
            c.wait('trang hỏi xác nhận – tiện ích bấm “Đồng ý”, chờ trang cập nhật (≈ 1 phút)…');
            yes.click();
            answered = true;
            await K.sleep(800);
            continue;
          }
          if (okOne && !bad && /thanh cong/.test(t)) {
            okOne.click();
            await K.sleep(600);
            break;
          }
          if (answered && !bad) {
            await K.sleep(500); // hộp vừa trả lời còn đang đóng
          } else {
            await dlgOther('sau khi bấm “Thực hiện” Cập nhật dữ liệu pháp lý');
            if (bad) throw new Error('trang báo lỗi sau khi bấm “Thực hiện” Cập nhật dữ liệu pháp lý – đã bấm theo hộp bạn dạy; bước này chưa xong');
          }
        } else {
          if (plToast(t0)) break;
          const bad = K.toastsSince(t0).find(K.toastBad);
          if (bad) throw new Error(`bấm “Thực hiện” Cập nhật dữ liệu pháp lý, trang báo “${clip(bad.raw)}” (tiện ích không bấm lại)`);
          if (!plWin() && K.qtModal() && !K.pageWorking() && Date.now() - t0 > 1500) break; // cửa sổ đã đóng, Quy trình hiện lại
        }
        if (Date.now() - tw > 180000 * K.slowK())
          throw new Error(`${Math.round(180 * K.slowK())} giây chưa thấy “Cập nhật dữ liệu pháp lý thành công” – xem lại trang (tiện ích không bấm lại)`);
        await K.sleep(400);
      }
      if (!(await K.waitUntil(() => !plWin() && !!K.qtModal(), 20000, alive))) {
        await closeBox(plWin(), NAME.pl, () => !plWin());
        await backToQt(() => !plWin(), 'đóng cửa sổ Cập nhật dữ liệu pháp lý');
      }
      await markDone('pl');
      c.ok(plToast(t0) ? 'trang báo “Cập nhật dữ liệu pháp lý thành công”' : 'đã xong (cửa sổ đóng, Quy trình hiện lại)');
    }

    // =============== (3) Giấy tờ đính kèm (01/12 – Bắc Lũng) ===============
    // cửa sổ “Danh sách giấy tờ đính kèm hồ sơ”: { tr, name, mot (ô “Giấy tờ gửi về một cửa”), motCol, ky (ô Đã ký số), input, upBtn, hasFile() }
    function gtRows() {
      const g = grid(gtWin(), /^ten (giay to|tai lieu)\b/);
      if (!g) return null;
      const iName = g.col(/^ten (giay to|tai lieu)\b/);
      const iMot = g.col(/gui ve mot cua/);
      const iFile = g.col(/(tap tin|tep) dinh kem/);
      const iKy = g.col(/^da ky so\b/);
      return g.rows.map((tr) => {
        const cs = cellsOf(tr);
        const fileBox = (iFile >= 0 && cs[iFile]) || tr;
        const bs = () => [...fileBox.querySelectorAll(BTN)].filter((b) => shown(b) && own(b));
        return {
          tr,
          name: cellVal(cs[iName]),
          motCol: iMot >= 0,
          mot: iMot >= 0 && cs[iMot] ? cs[iMot].querySelector('input[type="checkbox"]') : null,
          ky: iKy >= 0 ? cs[iKy] : null,
          input: fileBox.querySelector('input[type="file"]') || tr.querySelector('input[type="file"]'),
          upBtn: bs().find((b) => /^tai len\b/.test(btnText(b)) || /^btnuploadfile$/i.test(b.id || '')) || null,
          hasFile: () => bs().some((b) => UP_DONE.test(btnText(b)) || /^btn(reviewfile|deletefile)/i.test(b.id || '')),
        };
      });
    }
    const gtNamed = (name) => (gtRows() || []).filter((r) => sameName(r.name, name));
    // đủ dòng (mỗi tên đúng 1 dòng), dòng có tập tin, đã tích “Giấy tờ gửi về một cửa”
    const gtComplete = (want) =>
      want.every((it) => {
        const r = one(gtNamed(it.name));
        return !!r && r.hasFile() && (!r.motCol || (!!r.mot && r.mot.checked));
      });
    // ô “Đã ký số” của dòng: true / false / null (không đọc được)
    const kyOf = (r) => {
      if (!r.ky) return null;
      const ch = r.ky.querySelector('input[type="checkbox"]');
      if (ch) return ch.checked;
      if (r.ky.querySelector('.fa-check, .glyphicon-ok, .fa-check-square-o') || /✓|✔/.test(r.ky.textContent || '')) return true;
      return null;
    };
    const nameInput = (w) =>
      [...w.querySelectorAll('input[type="text"], input:not([type])')].find(
        (i) => shown(i) && /^ten tai lieu/.test(norm(i.placeholder || i.getAttribute('aria-label') || i.title || ''))
      ) ||
      fieldIn(w, 'ten tai lieu muon them') ||
      null;
    // dự phòng khi bộ điền chưa có lệnh blClickNear: nút “+” ngay cạnh ô (cùng nhóm ô, đúng 1 nút)
    const plusNear = (inp) => {
      for (let p = inp.parentElement, k = 0; p && k < 3; p = p.parentElement, k++) {
        const bs = [...p.querySelectorAll(BTN)].filter(
          (b) => shown(b) && own(b) && (String(b.value || b.textContent || '').replace(/\s+/g, '') === '+' || !!b.querySelector('.fa-plus, .glyphicon-plus'))
        );
        if (bs.length) return bs.length === 1 ? bs[0] : null;
      }
      return null;
    };
    async function gtAdd(it) {
      const c = C.step(`Giấy tờ đính kèm: thêm dòng “${it.name}”`);
      const w = gtWin();
      const inp = w && nameInput(w);
      if (!inp) throw new Error('không thấy ô “Tên tài liệu muốn thêm” của cửa sổ Giấy tờ đính kèm');
      K.typeInto(inp, it.name);
      await K.sleep(300);
      if (!sameName(inp.value, it.name)) throw new Error('chưa gõ được tên giấy tờ vào ô “Tên tài liệu muốn thêm”');
      if (gtNamed(it.name).length) return c.skip('dòng đã có'); // đọc lại ngay trước khi bấm “+” (mỗi lần bấm thêm 1 dòng)
      const t0 = Date.now();
      C.stopIf();
      const rs = await K.act('blClickNear', { scope: 'modal', win: '^danh sach giay to dinh kem', label: 'Tên tài liệu muốn thêm', sym: ['+'], icon: ['fa-plus'] });
      if (!rs.some((y) => y && y.ok)) {
        const why = [...new Set(rs.filter((y) => y && y.why).map((y) => y.why))].join('; ');
        if (why) throw new Error(`không bấm được nút “+” cạnh ô “Tên tài liệu muốn thêm” (${why})`);
        const b = plusNear(inp);
        if (!b) throw new Error('không thấy (đúng một) nút “+” cạnh ô “Tên tài liệu muốn thêm”');
        K.clickPage(b);
      }
      for (;;) {
        C.stopIf();
        if (gtNamed(it.name).length) break;
        const d = K.pageDialog();
        if (d) throw new Error(`bấm “+” thêm dòng “${it.name}”, trang báo “${dlgShow(d)}”`);
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “+” thêm dòng “${it.name}”, trang báo “${clip(bad.raw)}”`);
        if (Date.now() - t0 > 10000 * K.slowK()) throw new Error(`bấm “+” rồi mà chưa thấy dòng “${it.name}” – tiện ích không bấm lại (tránh thêm trùng)`);
        await K.sleep(300);
      }
      c.ok();
    }
    // trang báo file chưa ký số khi tải lên: Đồng ý → bỏ file khỏi hàng chờ → đóng cửa sổ (không lưu) → TB chờ bản đã ký số
    async function gtKySo(d, item) {
      const ok = soleOk(d);
      if (!ok) throw new Error('trang báo tập tin chưa được ký số – hộp có câu hỏi / nhiều nút: tiện ích không tự bấm, bạn xem');
      ok.click();
      await K.waitUntil(() => !kySoDlg(), 5000, alive);
      try {
        await K.bl.unqueue([item]);
      } catch (e) {}
      try {
        await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
      } catch (e) {}
      throw K.bl.wait(`file ${item.name} chưa được ký số (trang báo) – thay bằng bản đã ký số trong thư mục TB rồi bấm “Nạp lại + kiểm tra”`);
    }
    // tải 1 file đã ký số lên dòng `it` bằng K.uploadScanRow (file đặt sẵn + móc “Tải lên” trong trang)
    async function gtUpload(it, item) {
      const c = C.step(`Giấy tờ đính kèm: tải lên ${item.name || it.name}`);
      const live = () => one(gtNamed(it.name));
      const r0 = live();
      if (!r0) throw new Error(`không thấy lại dòng “${it.name}” trong bảng giấy tờ`);
      if (!r0.upBtn) throw new Error(`không thấy nút “Tải lên” của dòng “${it.name}”`);
      // ô file: của dòng; dòng không có thì ô file DUY NHẤT của cửa sổ (trang dùng chung một ô)
      let input = r0.input;
      if (!input) {
        const all = [...(gtWin() || document).querySelectorAll('input[type="file"]')].filter(own);
        if (all.length === 1) input = all[0];
      }
      // khóa của file đặt sẵn = data-id mà móc trong trang đọc được (ô file / dòng / nút vừa bấm); không có → uploadScanRow đánh dấu ô file
      const did = (el) => (el && el.getAttribute('data-id')) || '';
      const holder = r0.upBtn.closest('[data-id]');
      const key = did(input) || did(r0.tr) || (holder && r0.tr.contains(holder) ? did(holder) : '');
      if (!key && !input) throw new Error(`dòng “${it.name}” không có ô chọn file – tiện ích không tự đưa file vào được; bạn tự bấm “Tải lên” chọn file đã ký số rồi 🤖 làm tiếp`);
      let file = await K.bl.blob(item);
      if (!file) throw K.bl.wait(`không đọc được file ${item.name} trong hàng chờ – thả lại file đó`);
      if (!(file instanceof File)) file = new File([file], item.name || `${it.name}.pdf`, { type: file.type || 'application/pdf' });
      const row = {
        tr: r0.tr,
        input,
        id: key,
        get upBtn() {
          const r = live();
          return r ? r.upBtn : null;
        },
        uploaded: () => {
          const r = live();
          return !!r && r.hasFile();
        },
      };
      // uploadScanRow có thể đọc lại dòng theo bảng Hồ sơ quét (scanRows – nút khác chữ) → dừng nó ngay khi CHÍNH dòng này hiện tập tin
      // (qua stopIf nó gọi trong mỗi vòng chờ); tham số thứ 5 = bộ đọc lại dòng nếu lõi có hỗ trợ
      const DONE = { blUp: true };
      const stop = () => {
        C.stopIf();
        if (row.uploaded() && !kySoDlg()) throw DONE;
      };
      try {
        await K.uploadScanRow(row, file, c, stop, () => [row]);
      } catch (e) {
        if (e !== DONE) {
          if (e && e.kySoDlg) await gtKySo(e.kySoDlg, item);
          throw e;
        }
      }
      if (!row.uploaded()) throw new Error(`dòng “${it.name}” chưa hiện tập tin sau khi tải lên`);
      c.ok(`→ dòng “${it.name}”`);
    }
    async function gtMotCua(it) {
      const r = one(gtNamed(it.name));
      if (!r) throw new Error(`không thấy (đúng một) dòng “${it.name}”`);
      if (!r.motCol) throw new Error('không thấy cột “Giấy tờ gửi về một cửa” của bảng giấy tờ');
      if (!r.mot) throw new Error(`dòng “${it.name}” không có ô “Giấy tờ gửi về một cửa”`);
      if (r.mot.checked) return false;
      if (r.mot.disabled) throw new Error(`ô “Giấy tờ gửi về một cửa” của dòng “${it.name}” đang bị khóa`);
      r.mot.click();
      if (
        !(await K.waitUntil(() => {
          const y = one(gtNamed(it.name));
          return !!y && !!y.mot && y.mot.checked;
        }, 3000, alive))
      )
        throw new Error(`chưa tích được “Giấy tờ gửi về một cửa” ở dòng “${it.name}”`);
      return true;
    }
    // “Cập nhật” bị trang từ chối vì tập tin chưa ký số (hộp một nút, trang KHÔNG lưu): Đồng ý → dòng có ô “Đã ký số” chưa tích → bỏ file đó
    // khỏi hàng chờ, đóng cửa sổ (không lưu), bỏ dấu đang làm → TB chờ bản đã ký số (không ⏸)
    async function gtKySoSave(d) {
      const ok = soleOk(d);
      if (!ok) throw new Error('trang báo tập tin chưa được ký số khi Cập nhật – hộp có câu hỏi / nhiều nút: tiện ích không tự bấm, bạn xem');
      ok.click();
      await K.waitUntil(() => !kySoDlg(), 5000, alive);
      const bad = wantRows().filter((it) => {
        const r = one(gtNamed(it.name));
        return !!r && kyOf(r) === false;
      });
      await K.setMark(id, 'bl4P', null);
      try {
        await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
        await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
      } catch (e) {}
      if (!bad.length) throw new Error('trang báo tập tin chưa được ký số khi Cập nhật giấy tờ đính kèm – tiện ích không biết file nào (cột “Đã ký số”); bạn xem');
      try {
        const fs = await signedOf();
        const items = bad.map((it) => itemOf(fs, it.k)).filter(Boolean);
        if (items.length) await K.bl.unqueue(items);
      } catch (e) {}
      throw K.bl.wait(`file của dòng ${bad.map((it) => `“${it.name}”`).join(', ')} chưa được ký số (trang báo) – thay bằng bản đã ký số trong thư mục TB rồi bấm “Nạp lại + kiểm tra”`);
    }
    // (1.22.2 – trang thật 01/12: TB 23 thửa hết 2 phút chưa xong “Cập nhật”) giờ chờ lưu theo số dòng giấy tờ: ít nhất 2 phút, 12 giây mỗi dòng
    const waitLim = () => {
      let n = 0;
      try {
        n = wantRows().length;
      } catch (e) {}
      return Math.max(120000, 12000 * n) * K.slowK();
    };
    async function gtWait(c, t0) {
      c.wait(`đã bấm “Cập nhật”, chờ trang lưu (≈ 30 giây; chờ tối đa ${Math.round(waitLim() / 60000)} phút)…`);
      let tw = Date.now();
      let capN = 0;
      for (;;) {
        C.stopIf();
        const d = K.pageDialog();
        if (d) {
          const t = dlgAll(d);
          if (CAP_TXT.test(t)) {
            // trang đòi xác thực người dùng → chờ BẠN xác nhận rồi bấm “Cập nhật” lại (lần trước trang không nhận)
            if (++capN > 3) throw new Error('trang hỏi xác thực “không phải người máy” nhiều lần – tiện ích dừng, bạn xem');
            await capUser(c, gtWin, 'Giấy tờ đính kèm');
            const again = btn1(gtWin(), /^cap nhat$/);
            if (again) {
              c.wait('đã xác nhận – bấm “Cập nhật” lại, chờ trang lưu…');
              K.clickPage(again);
            }
            tw = Date.now();
            continue;
          }
          if (KY_SO.test(t)) return gtKySoSave(d);
          const ok = soleOk(d);
          if (ok && /thanh cong/.test(t) && !ERR_W.test(t)) {
            ok.click();
            break;
          }
          await dlgOther('sau khi bấm “Cập nhật” Giấy tờ đính kèm');
          continue;
        }
        if (capSeen(t0)) break;
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “Cập nhật” Giấy tờ đính kèm, trang báo “${clip(bad.raw)}” (tiện ích không bấm lại)`);
        if (!gtWin() && !K.pageWorking()) throw new Error('cửa sổ Giấy tờ đính kèm đã đóng mà chưa thấy “Cập nhật thành công!” – lần sau 🤖 mở lại tác vụ để kiểm tra');
        if (Date.now() - tw > waitLim()) throw new Error(`${Math.round(waitLim() / 60000)} phút chưa thấy “Cập nhật thành công!” – xem lại trang (tiện ích không bấm lại)`);
        await K.sleep(500);
      }
      c.ok('trang báo “Cập nhật thành công!”');
    }
    async function gtSave(want) {
      const c = C.step('Giấy tờ đính kèm: bấm “Cập nhật”');
      if (!gtComplete(want)) throw new Error('bảng giấy tờ chưa đủ dòng / tập tin / ô “Giấy tờ gửi về một cửa” – tiện ích không bấm “Cập nhật”');
      if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “Cập nhật”');
      if (capUnsolved(gtWin())) await capUser(c, gtWin, 'Giấy tờ đính kèm');
      const cap = btn1(gtWin(), /^cap nhat$/);
      if (!cap) throw new Error('không thấy (đúng một) nút “Cập nhật” của cửa sổ Giấy tờ đính kèm');
      await mustCv2('Cập nhật');
      await markP('gt', 'Cập nhật – Giấy tờ đính kèm');
      const t0 = Date.now();
      C.stopIf();
      K.clickPage(cap);
      await gtWait(c, t0);
    }
    async function gtFinish() {
      await unqueueAll();
      const c = C.step('Giấy tờ đính kèm: “Đóng”');
      await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
      await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
      await markDone('gt');
      c.ok('xong tác vụ Giấy tờ đính kèm');
    }
    async function taskGt(where0) {
      // [app] kieuVy: không thêm dòng giấy tờ, không tải file – chỉ tích “Đã xử lý” (chuyển bước 5 cần đủ 5 tích)
      if (kieuVy) {
        if (gtWin()) {
          await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
          await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
        }
        if (isDone('gt')) return;
        await tickRow(rowOf(await qtNow(), 'gt'), NAME.gt);
        return markDone('gt');
      }
      const want = wantRows();
      if (isDone('gt')) {
        if (gtWin()) await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
        return;
      }
      let fresh = false; // cửa sổ vừa mở từ Quy trình (nội dung đọc từ máy chủ)
      if (where0 === 'qt') {
        if (!pend('gt')) {
          // file đã ký số phải đủ TRƯỚC khi đụng vào tác vụ (thiếu → TB chờ file, không ⏸)
          const fs = await signedOf();
          const lack = want.filter((it) => !itemOf(fs, it.k));
          if (lack.length) throw lackErr(fs, lack);
        }
        await tickRow(rowOf(await qtNow(), 'gt'), NAME.gt);
        await openTask('gt', 'Danh sách giấy tờ đính kèm hồ sơ', () => !!gtWin());
        fresh = true;
      }
      const c = C.step('Giấy tờ đính kèm: đọc bảng giấy tờ');
      const rows0 = await settle(
        gtRows,
        (r) => `${norm(r.name)}:${r.hasFile() ? 1 : 0}:${r.mot ? (r.mot.checked ? 1 : 0) : '-'}`,
        'Danh sách giấy tờ đính kèm hồ sơ'
      );
      const p = pend('gt');
      if (fresh && gtComplete(want)) {
        c.ok(p ? 'mở lại thấy đủ dòng, đủ tập tin, đã tích một cửa – lần “Cập nhật” trước đã lưu' : 'đủ dòng, đủ tập tin, đã tích một cửa – đã lưu từ trước');
        return gtFinish();
      }
      if (!fresh && p) {
        if (capSeen(p.at)) {
          c.ok('lần “Cập nhật” trước trang đã báo thành công');
          return gtFinish();
        }
        if (K.pageWorking() || K.pageDialog()) {
          c.ok('lần trước đã bấm “Cập nhật” – chờ trang lưu');
          await gtWait(C.step('Giấy tờ đính kèm: chờ trang lưu'), p.at);
          return gtFinish();
        }
        // chưa rõ lần “Cập nhật” trước đã lưu chưa (cửa sổ còn mở) → đóng (không lưu), mở lại từ Quy trình để xem bản trên máy chủ
        c.ok('lần trước đã bấm “Cập nhật” mà chưa rõ đã lưu – đóng cửa sổ, mở lại để kiểm tra');
        await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
        await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
        return;
      }
      c.ok(`${rows0.length} dòng`);
      // 1. thêm dòng còn thiếu (gõ tên → “+”)
      for (const it of want) if (!gtNamed(it.name).length) await gtAdd(it);
      for (const it of want) {
        const n = gtNamed(it.name).length;
        if (n !== 1) throw new Error(n ? `bảng giấy tờ có ${n} dòng “${it.name}” – bạn xóa bớt dòng thừa (tiện ích không đoán)` : `không thấy dòng “${it.name}” sau khi thêm`);
      }
      // 2. tải file ĐÃ KÝ SỐ lên dòng chưa có tập tin
      const need = want.filter((it) => !one(gtNamed(it.name)).hasFile());
      if (need.length) {
        const fs = await signedOf();
        const lack = need.filter((it) => !itemOf(fs, it.k));
        if (lack.length) {
          await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
          await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
          throw lackErr(fs, lack);
        }
        const armed = await K.send({ type: 'vbdlis-arm-file' });
        if (!armed || !armed.ok || !armed.result || !armed.result.ok)
          throw new Error(`không cài được phần đưa file vào trang (${(armed && armed.error) || 'lỗi không rõ'}) – bạn tự bấm “Tải lên” chọn file đã ký số`);
        for (const it of need) await gtUpload(it, itemOf(fs, it.k));
        const unsigned = want.filter((it) => {
          const r = one(gtNamed(it.name));
          return !!r && kyOf(r) === false;
        });
        if (unsigned.length) note(`⚠ cột “Đã ký số” chưa tích ở dòng ${unsigned.map((it) => `“${it.name}”`).join(', ')} – bạn xem file đã ký số chưa`);
      }
      // 3. tích “Giấy tờ gửi về một cửa” các dòng MỚI (không đụng dòng có sẵn)
      {
        const c3 = C.step('Giấy tờ đính kèm: tích “Giấy tờ gửi về một cửa”');
        let n = 0;
        for (const it of want) if (await gtMotCua(it)) n++;
        c3.ok(n ? `đã tích ${n} dòng` : 'các dòng đã tích sẵn');
      }
      // 4. Cập nhật → “Cập nhật thành công!” → bỏ file khỏi hàng chờ → Đóng
      await gtSave(want);
      return gtFinish();
    }

    // =============== (4) Lưu kho hồ sơ quét (01/12 – Bắc Lũng) ===============
    // khung Lưu kho (cả khi đang nằm dưới cửa sổ Hồ sơ quét) và số hồ sơ quét đã có
    const lkBoxAny = () => boxOf([...document.querySelectorAll('#btnAddHoSoQuet')].filter(own).pop() || null) || winOf(WIN.lk);
    const lkRecs = () => {
      const b = lkBoxAny();
      return b ? b.querySelectorAll('.hosoquet-item').length : 0;
    };
    // chờ Lưu kho tải xong danh sách hồ sơ quét (2 lần đọc giống nhau)
    async function lkSettled() {
      const t0 = Date.now();
      let prev = '';
      for (;;) {
        C.stopIf();
        const b = lkWin();
        const list = b && b.querySelector('#lstHoSoQuet');
        const tree = b && b.querySelector('#treeThongTinDangKy');
        const ready = !!list && !!list.querySelector('.empty, .hosoquet-item') && !(tree && tree.querySelector('.jstree-loading')) && !K.pageWorking();
        const sg = ready ? `${list.querySelectorAll('.hosoquet-item').length}#${(list.textContent || '').length}` : '';
        if (sg && sg === prev) return { box: b, recs: list.querySelectorAll('.hosoquet-item').length };
        prev = sg;
        if (Date.now() - t0 > 30000 * K.slowK()) throw new Error('cửa sổ “Lưu kho hồ sơ quét” chưa tải xong danh sách hồ sơ quét – chờ trang tải xong rồi 🤖 làm tiếp');
        await K.sleep(500);
      }
    }
    // bảng “Danh sách tập tin” của cửa sổ Hồ sơ quét: { tr, k (loại giấy tờ), loai (chữ cột Loại hồ sơ quét | null), edit (“Chỉnh sửa”) }
    function hsqRows() {
      const w = hsqWin();
      if (!w) return null;
      const g = grid(w, /^loai ho so quet\b/) || grid(w, /^(mo ta|ten giay to)\b/);
      if (!g) return [];
      const iLoai = g.col(/^loai ho so quet\b/);
      const iFn = g.col(/^chuc nang\b/);
      return g.rows.map((tr) => {
        const cs = cellsOf(tr);
        let k = '';
        cs.forEach((td, i) => {
          if (!k && i !== iLoai && i !== iFn) k = kindOf(cellVal(td));
        });
        if (!k) k = kindIn(cs.filter((_, i) => i !== iLoai).map((td) => td.textContent).join(' '));
        const lc = iLoai >= 0 ? cs[iLoai] : null;
        const sel = lc && lc.querySelector('select');
        const loai = !lc ? null : sel ? (sel.options[sel.selectedIndex] || {}).text || '' : cellVal(lc);
        if (kieuVy) k = vyKind(loai) || vyKind(cs.filter((_, i) => i !== iFn).map((td) => td.textContent).join(' ')); // [app]
        return { tr, k, loai, edit: btn1(tr, /^chinh sua$/) };
      });
    }
    // cửa sổ “Chọn file hồ sơ quét”: { tr, name (Tên giấy tờ), chk (ô chọn của dòng) }
    function chonRows() {
      const g = grid(chonWin(), /^ten (giay to|tai lieu)\b/);
      if (!g) return null;
      const iName = g.col(/^ten (giay to|tai lieu)\b/);
      const iKy = g.col(/^da ky so\b/);
      const iSel = g.hc.findIndex((h) => !!h.querySelector('input[type="checkbox"]'));
      return g.rows.map((tr) => {
        const cs = cellsOf(tr);
        let chk = iSel >= 0 && cs[iSel] ? cs[iSel].querySelector('input[type="checkbox"]') : null;
        if (!chk) chk = cs.map((td, i) => (i !== iKy && i !== iName ? td.querySelector('input[type="checkbox"]') : null)).find(Boolean) || null;
        return { tr, name: cellVal(cs[iName]), chk };
      });
    }
    // “Chọn tập tin” → tích ĐÚNG các dòng giấy tờ bước 4 còn thiếu trong Danh sách tập tin (bỏ tích dòng có sẵn) → “Chọn”
    async function chonDo(want) {
      const have = hsqRows() || [];
      const miss = want.filter((it) => !have.some((r) => r.k === it.k));
      if (!miss.length) {
        // Danh sách tập tin đã đủ dòng: cửa sổ chọn file đang mở thì đóng (không chọn thêm)
        if (chonWin()) await closeBox(chonWin(), 'Chọn file hồ sơ quét', () => !chonWin());
        return;
      }
      if (!chonWin()) {
        const c0 = C.step('Hồ sơ quét: bấm “Chọn tập tin”');
        const w = hsqWin();
        const b = (w && visIn('#btnOpenFormChonFileHoSoQuet', w)) || btn1(w, /^chon tap tin$/);
        if (!b) throw new Error('không thấy nút “Chọn tập tin” của cửa sổ Hồ sơ quét');
        K.clickPage(b);
        if (!(await K.waitUntil(() => !!chonWin(), 20000, alive))) throw new Error('bấm “Chọn tập tin” rồi mà chưa thấy cửa sổ “Chọn file hồ sơ quét”');
        c0.ok();
      }
      const c = C.step(`Chọn file hồ sơ quét: tích ${miss.length} dòng giấy tờ của TB`);
      const rows = await settle(chonRows, (r) => `${norm(r.name)}:${r.chk ? (r.chk.checked ? 1 : 0) : '-'}`, 'Chọn file hồ sơ quét');
      for (const it of miss) {
        const n = rows.filter((r) => sameName(r.name, it.name)).length;
        if (n !== 1)
          throw new Error(
            n
              ? `cửa sổ “Chọn file hồ sơ quét” có ${n} dòng “${it.name}” – tiện ích không đoán, bạn xem`
              : `cửa sổ “Chọn file hồ sơ quét” không có dòng “${it.name}” (Giấy tờ đính kèm chưa có dòng này?) – bạn xem`
          );
      }
      const on = (r) => miss.some((it) => sameName(r.name, it.name));
      for (const r of rows) {
        if (!r.chk) {
          if (on(r)) throw new Error(`dòng “${r.name}” của cửa sổ “Chọn file hồ sơ quét” không có ô chọn`);
          continue;
        }
        if (r.chk.checked === on(r)) continue;
        if (r.chk.disabled) {
          if (on(r)) throw new Error(`ô chọn của dòng “${r.name}” đang bị khóa`);
          continue;
        }
        r.chk.click();
      }
      await K.sleep(400);
      const wrong = (chonRows() || []).filter((r) => r.chk && !r.chk.disabled && r.chk.checked !== on(r));
      if (wrong.length) throw new Error('chưa tích / bỏ tích được đúng các dòng ở cửa sổ “Chọn file hồ sơ quét”');
      c.ok(miss.map((it) => it.name).join(' · '));
      const c2 = C.step('Chọn file hồ sơ quét: bấm “Chọn”');
      const go = btn1(chonWin(), /^chon$/);
      if (!go) throw new Error('không thấy (đúng một) nút “Chọn” của cửa sổ “Chọn file hồ sơ quét”');
      K.clickPage(go);
      if (!(await K.waitUntil(() => !chonWin() && miss.every((it) => (hsqRows() || []).some((r) => r.k === it.k)), 15000, alive))) {
        const d = K.pageDialog();
        throw new Error(d ? `bấm “Chọn”, trang báo “${dlgShow(d)}”` : 'bấm “Chọn” rồi mà Danh sách tập tin chưa có đủ dòng');
      }
      c2.ok();
    }
    // cửa sổ “Thông tin hồ sơ quét”: CHỈ đặt Loại giấy tờ (không ghi đè Mô tả / Tên giấy tờ – giữ “THÔNG BÁO THỬA tờ_thửa”) → Lưu
    async function ttSave(loai, ten) {
      const w = ttWin();
      if (!w) throw new Error('cửa sổ “Thông tin hồ sơ quét” không còn mở');
      const sel = visIn('select[name="loaiHoSoQuet"]', w) || [...w.querySelectorAll('select')].find((s) => [...s.options].some((o) => sameName(o.text, loai)));
      if (!sel) throw new Error('không thấy ô “Loại giấy tờ” của cửa sổ “Thông tin hồ sơ quét”');
      const opt = [...sel.options].find((o) => sameName(o.text, loai));
      if (!opt) throw new Error(`ô “Loại giấy tờ” không có lựa chọn “${loai}”`);
      if (sel.value !== opt.value) {
        sel.value = opt.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      await K.sleep(300);
      if (sel.value !== opt.value) throw new Error(`chưa chọn được Loại giấy tờ “${loai}”`);
      // [app] kieuVy – dòng mới: Mô tả, Tên giấy tờ = ten (như fillTthsq của Việt Yên)
      if (ten) {
        const o = ['moTa', 'tenGiayTo'].map((n) => visIn(`input[name="${n}"], textarea[name="${n}"]`, w)).filter(Boolean);
        for (const el of o)
          if (el.value !== ten) {
            Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ten);
            for (const ev of ['input', 'change']) el.dispatchEvent(new Event(ev, { bubbles: true }));
          }
        await K.sleep(250);
        if (sel.value !== opt.value || o.some((el) => el.value !== ten)) throw new Error('chưa điền được Loại giấy tờ / Mô tả / Tên giấy tờ của cửa sổ “Thông tin hồ sơ quét”');
      }
      const save = visIn('#btnLuuHoSoQuet', w) || btn1(w, /^luu$/);
      if (!save) throw new Error('không thấy nút “Lưu” của cửa sổ “Thông tin hồ sơ quét”');
      C.stopIf();
      K.clickPage(save);
      if (!(await K.waitUntil(() => !ttWin() || !!K.pageDialog(), 15000, alive)) || ttWin()) {
        const d = K.pageDialog();
        throw new Error(
          d ? `bấm “Lưu” cửa sổ Thông tin hồ sơ quét, trang báo “${dlgShow(d)}”` : 'đã bấm “Lưu” mà cửa sổ “Thông tin hồ sơ quét” chưa đóng (trang báo thiếu ô?) – bạn xem'
        );
      }
    }
    // mỗi dòng: “Chỉnh sửa” → Loại giấy tờ theo K.bl.C.LOAI_HSQ (đúng rồi thì bỏ qua)
    async function hsqLoai(it) {
      const loai = LOAI[kindKey(it.k)];
      const rs = (hsqRows() || []).filter((r) => r.k === it.k);
      if (rs.length !== 1)
        throw new Error(rs.length ? `Danh sách tập tin có ${rs.length} dòng “${it.name}” – tiện ích không đoán, bạn xem` : `Danh sách tập tin chưa có dòng “${it.name}”`);
      if (rs[0].loai !== null && sameName(rs[0].loai, loai)) return;
      const c = C.step(`Hồ sơ quét: “Chỉnh sửa” ${it.name} → ${loai}`);
      if (!rs[0].edit) throw new Error(`không thấy (đúng một) nút “Chỉnh sửa” ở dòng “${it.name}”`);
      K.clickPage(rs[0].edit);
      if (!(await K.waitUntil(() => !!ttWin(), 15000, alive))) throw new Error('bấm “Chỉnh sửa” rồi mà chưa thấy cửa sổ “Thông tin hồ sơ quét”');
      await K.sleep(400);
      await ttSave(loai);
      if (
        !(await K.waitUntil(() => {
          const r = (hsqRows() || []).find((y) => y.k === it.k);
          return !!r && (r.loai === null || sameName(r.loai, loai));
        }, 10000, alive))
      )
        throw new Error(`đã Lưu mà dòng “${it.name}” chưa đổi Loại giấy tờ thành “${loai}”`);
      c.ok();
    }
    // làm tiếp khi cửa sổ “Thông tin hồ sơ quét” đang mở sẵn: biết dòng nào (Tên giấy tờ / Mô tả) thì đặt Loại + Lưu; không thì đóng (không lưu)
    async function ttResume() {
      const w = ttWin();
      const vals = [fieldIn(w, 'ten giay to'), fieldIn(w, 'mo ta'), w.querySelector('input[name="tenGiayTo"]'), w.querySelector('input[name="moTa"]')]
        .filter(Boolean)
        .map((i) => String(i.value || ''));
      const k = vals.map(kindOf).find(Boolean) || vals.map(kindIn).find(Boolean) || '';
      const c = C.step('Cửa sổ “Thông tin hồ sơ quét” đang mở');
      if (k) {
        await ttSave(LOAI[kindKey(k)]);
        return c.ok(`Loại giấy tờ “${LOAI[kindKey(k)]}”, Lưu`);
      }
      await closeBox(w, 'Thông tin hồ sơ quét', () => !ttWin());
      c.skip('không biết của dòng nào – đã đóng (không lưu), làm theo bảng');
    }
    async function lkWait(c, t0, recs0) {
      c.wait('đã bấm “Cập nhật”, chờ trang lưu (≈ 1 phút)…');
      let tw = Date.now();
      let capN = 0;
      let okAt = 0;
      let goneAt = 0;
      for (;;) {
        C.stopIf();
        const d = K.pageDialog();
        if (d) {
          const t = dlgAll(d);
          if (CAP_TXT.test(t)) {
            if (++capN > 3) throw new Error('trang hỏi xác thực “không phải người máy” nhiều lần – tiện ích dừng, bạn xem');
            await capUser(c, hsqWin, 'Hồ sơ quét');
            const h = hsqWin();
            const again = h && (visIn('#btnCapNhatHoSoQuet', h) || btn1(h, /^cap nhat$/));
            if (again) {
              c.wait('đã xác nhận – bấm “Cập nhật” lại, chờ trang lưu…');
              K.clickPage(again);
            }
            tw = Date.now();
            continue;
          }
          if (kieuVy && KY_SO.test(t)) await vyKySo(d, null); // [app]
          if (KY_SO.test(t)) throw new Error('trang báo tập tin chưa được ký số khi Cập nhật hồ sơ quét – bạn xem (tiện ích không bấm lại)');
          const ok = soleOk(d);
          if (ok && /thanh cong/.test(t) && !ERR_W.test(t)) {
            ok.click();
            okAt = okAt || Date.now();
            await K.sleep(500);
            continue;
          }
          await dlgOther('sau khi bấm “Cập nhật” Hồ sơ quét');
          continue;
        }
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “Cập nhật” hồ sơ quét, trang báo “${clip(bad.raw)}” (tiện ích không bấm lại)`);
        if (!okAt && capSeen(t0)) okAt = Date.now();
        const open = !!hsqWin();
        if (!open && (lkRecs() > recs0 || okAt)) break;
        if (open && okAt && Date.now() - okAt > 5000) {
          // trang báo thành công mà cửa sổ Hồ sơ quét chưa tự đóng → Thoát
          await closeBox(hsqWin(), 'Hồ sơ quét', () => !hsqWin());
          continue;
        }
        if (!open && !K.pageWorking()) {
          if (!goneAt) goneAt = Date.now();
          if (Date.now() - goneAt > 10000 * K.slowK())
            throw new Error('cửa sổ Hồ sơ quét đã đóng mà chưa thấy hồ sơ quét mới trong Lưu kho – xem lại trang (tiện ích không bấm lại)');
        } else goneAt = 0;
        if (Date.now() - tw > waitLim()) throw new Error(`${Math.round(waitLim() / 60000)} phút chưa thấy hồ sơ quét được lưu – xem lại trang (tiện ích không bấm lại)`);
        await K.sleep(500);
      }
      c.ok(`trang đã lưu hồ sơ quét${okAt ? ' – “Cập nhật thành công!”' : ''}`);
    }
    async function lkSave(want) {
      const c = C.step('Hồ sơ quét: bấm “Cập nhật”');
      const rows = hsqRows() || [];
      const lack = want.filter((it) => rows.filter((r) => r.k === it.k).length !== 1);
      if (lack.length) throw new Error(`Danh sách tập tin chưa đúng (${lack.map((it) => it.name).join(', ')}) – tiện ích không bấm “Cập nhật”`);
      const odd = rows.filter((r) => !want.some((it) => it.k === r.k));
      if (odd.length) throw new Error(`Danh sách tập tin có ${odd.length} dòng không phải giấy tờ bước 4 của TB ${id} – tiện ích không bấm “Cập nhật”, bạn xem`);
      if (rows.some((r) => r.loai !== null && !sameName(r.loai, LOAI[kindKey(r.k)]))) throw new Error('còn dòng chưa đúng Loại giấy tờ – tiện ích không bấm “Cập nhật”');
      if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “Cập nhật”');
      if (capUnsolved(hsqWin())) await capUser(c, hsqWin, 'Hồ sơ quét');
      const h = hsqWin();
      const cap = h && (visIn('#btnCapNhatHoSoQuet', h) || btn1(h, /^cap nhat$/));
      if (!cap) throw new Error('không thấy nút “Cập nhật” của cửa sổ Hồ sơ quét');
      await mustCv2('Cập nhật');
      const recs0 = lkRecs();
      await markP('lk', 'Cập nhật – Hồ sơ quét', { recs0 });
      const t0 = Date.now();
      C.stopIf();
      K.clickPage(cap);
      await lkWait(c, t0, recs0);
    }
    // đóng các cửa sổ của Lưu kho (con trước) → về Quy trình
    async function lkCloseAll() {
      for (const [fn, what] of [
        [ttWin, 'Thông tin hồ sơ quét'],
        [chonWin, 'Chọn file hồ sơ quét'],
        [hsqWin, 'Hồ sơ quét'],
        [lkWin, 'Lưu kho hồ sơ quét'],
      ])
        if (fn()) await closeBox(fn(), what, () => !fn());
      await backToQt(() => !lkWin() && !hsqWin(), 'đóng cửa sổ Lưu kho hồ sơ quét');
    }
    async function lkFinish() {
      const c = C.step('Lưu kho hồ sơ quét: “Đóng”');
      await lkCloseAll();
      await markDone('lk');
      c.ok('xong tác vụ Lưu kho hồ sơ quét');
    }
    // ----- [app] kieuVy: Lưu kho như Việt Yên (runScan của panel.js) -----
    const vyLack = (what) => K.bl.wait(`${what} – thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra”`);
    // trang báo tập tin chưa ký số: Đồng ý → bỏ file đó khỏi hàng chờ → đóng cửa sổ (không lưu) → TB chờ bản đã ký (không ⏸). item null: theo tên trong hộp
    async function vyKySo(d, item) {
      const ok = soleOk(d);
      if (!ok) throw new Error('trang báo tập tin chưa được ký số – hộp có câu hỏi / nhiều nút: app không tự bấm, bạn xem');
      const t = dlgAll(d);
      const fs = await signedOf();
      const it = item || (/\bddk\b/.test(t) ? fs.don : /tbxn/.test(t) ? fs.tbxn : null);
      ok.click();
      await K.waitUntil(() => !kySoDlg(), 5000, alive);
      if (pend('lk')) await K.setMark(id, 'bl4P', null);
      await lkCloseAll();
      if (!it) throw new Error('trang báo tập tin hồ sơ quét chưa được ký số – không biết file nào, bạn xem');
      await K.bl.unqueue([it]);
      throw vyLack(`file ${it.name} chưa được ký số (trang báo) – thay bằng bản đã ký số`);
    }
    // cửa sổ Hồ sơ quét: Thêm tập tin 2 dòng (dòng có rồi thì bỏ qua) → Tải lên DDK, TBXN → Cập nhật
    async function vyHsq() {
      if (ttWin()) await closeBox(ttWin(), 'Thông tin hồ sơ quét', () => !ttWin()); // không rõ điền tới đâu → đóng (không lưu), thêm lại
      if (chonWin()) await closeBox(chonWin(), 'Chọn file hồ sơ quét', () => !chonWin());
      const rowsOf = (k) => (K.bl.scanRows() || []).filter((y) => y.kind === k);
      const fs = await signedOf();
      const itemVy = (k) => (k === 'don' ? fs.don : fs.tbxn);
      if (VY_ROWS.some((it) => !itemVy(it.k) && !rowsOf(it.k).some((y) => y.uploaded()))) {
        await lkCloseAll();
        throw vyLack(`thiếu ${fs.missing.join('; ')}`);
      }
      for (const it of VY_ROWS) {
        C.stopIf();
        if (rowsOf(it.k).length) continue;
        const c = C.step(`Hồ sơ quét: thêm dòng “${it.name}”`);
        const add = visIn('#btnAddFileHoSoQuet', hsqWin()) || btn1(hsqWin(), /^them tap tin$/);
        if (!add) throw new Error('không thấy nút “Thêm tập tin” của cửa sổ Hồ sơ quét');
        K.clickPage(add);
        if (!(await K.waitUntil(() => !!ttWin(), 15000, alive))) throw new Error('bấm “Thêm tập tin” rồi mà chưa thấy cửa sổ “Thông tin hồ sơ quét”');
        await K.sleep(300);
        await ttSave(it.name, it.name);
        if (!(await K.waitUntil(() => rowsOf(it.k).length > 0, 20000, alive))) throw new Error(`đã Lưu mà chưa thấy dòng “${it.name}” trong Danh sách tập tin`);
        c.ok();
      }
      for (const it of VY_ROWS) {
        C.stopIf();
        const rs = rowsOf(it.k);
        if (rs.length !== 1) throw new Error(`Danh sách tập tin có ${rs.length} dòng “${it.name}” – app không đoán, bạn xem`);
        const c = C.step(`Hồ sơ quét: tải lên ${it.k === 'don' ? 'DDK' : 'TBXN'}`);
        if (rs[0].uploaded()) {
          c.skip('dòng đã có tập tin');
          continue;
        }
        const item = itemVy(it.k);
        const file = item && (await K.bl.blob(item));
        if (!file) throw new Error(`không đọc được file của dòng “${it.name}”`);
        try {
          await K.uploadScanRow(rs[0], file, c, C.stopIf);
        } catch (e) {
          if (e && e.kySoDlg) await vyKySo(e.kySoDlg, item);
          throw e;
        }
        c.ok(`${item.name} → dòng “${it.name}”`);
      }
      const trong = VY_ROWS.filter((it) => !rowsOf(it.k).every((y) => y.uploaded()));
      if (trong.length) throw new Error(`dòng ${trong.map((it) => `“${it.name}”`).join(', ')} chưa có tập tin – app không bấm “Cập nhật”`);
      await lkSave(VY_ROWS);
    }
    // Lưu kho đã có hồ sơ quét đủ Đơn đăng ký + Thông báo xác nhận
    const vyDu = (info) => {
      const ks = [...info.box.querySelectorAll('.hosoquet-item .filehosoquet')].map((f) => vyKind(f.textContent));
      return VY_ROWS.every((it) => ks.includes(it.k));
    };
    const vyFinish = async () => {
      await unqueueAll();
      return lkFinish();
    };
    async function taskLk(where0) {
      const want = kieuVy ? VY_ROWS : wantRows(); // [app]
      if (isDone('lk')) return lkCloseAll();
      let where = where0;
      if (where === 'qt') {
        // [app] kieuVy: đủ DDK + TBXN mới tích / mở tác vụ (thiếu → TB chờ file, không ⏸)
        if (kieuVy && !pend('lk')) {
          const fs = await signedOf();
          if (fs.missing.length) throw vyLack(`thiếu ${fs.missing.join('; ')}`);
        }
        await tickRow(rowOf(await qtNow(), 'lk'), NAME.lk);
        await openTask('lk', NAME.lk, () => !!lkWin() || !!hsqWin());
        where = hsqWin() ? 'hsq' : 'luukho';
      }
      const p = pend('lk');
      if (where === 'luukho') {
        const c = C.step('Lưu kho hồ sơ quét: hồ sơ quét đã có');
        const info = await lkSettled();
        const base = p ? p.recs0 || 0 : 0;
        if (info.recs > base) {
          if (p) {
            c.ok(`có hồ sơ quét mới – lần “Cập nhật” lúc ${hhmm(p.at)} đã lưu`);
            return kieuVy ? vyFinish() : lkFinish(); // [app]
          }
          // [app] như Việt Yên: hồ sơ đã có đủ 2 loại → không thêm hồ sơ quét thứ hai, làm tiếp
          if (kieuVy && vyDu(info)) {
            c.ok('hồ sơ đã có hồ sơ quét (Đơn đăng ký + Thông báo xác nhận) – không thêm nữa');
            return vyFinish();
          }
          throw new Error(
            `Lưu kho đã có ${info.recs} hồ sơ quét (không do 🤖 bước 4 thêm) – tiện ích không thêm hồ sơ quét thứ hai; bạn xem: đúng hồ sơ quét của TB thì tự làm tiếp`
          );
        }
        c.ok(info.recs ? `${info.recs} hồ sơ quét có từ trước lần bấm` : 'chưa có hồ sơ quét');
        const c2 = C.step('Lưu kho: bấm “+” (thêm hồ sơ quét)');
        // (1.22.2) câu lỗi kèm tình trạng “Danh sách đơn đăng ký” của Lưu kho (để biết vì sao không có / không bấm được “+”)
        const donList = () => {
          const items = [...((info.box || document).querySelectorAll('#lstDonDangKy .dondangky-item') || [])];
          const want = K.bl.soKey(K.bl.soOf(x));
          const mine = items.filter((it) => String(it.textContent || '').replace(/\D/g, '').includes(want));
          const sel = items.filter((it) => it.classList.contains('selected'));
          return `Danh sách đơn đăng ký: ${items.length} đơn, ${sel.length} đang chọn, ${mine.length} đơn có số hồ sơ`;
        };
        let plus = visIn('#btnAddHoSoQuet', info.box) || visIn('#btnAddHoSoQuet');
        if (!plus) {
          // (1.22.3 – trang thật 01/12, TB 23 thửa: “nút có mà đang ẩn”, Danh sách đơn đăng ký chưa có đơn) Lưu kho còn tải thông tin đăng ký → chờ nút
          // “+” hiện (tối đa 60 giây); TB 8699 / 9585 vướng đúng chỗ này, chạy lại thì qua
          c2.wait('chờ trang hiện nút “+” (Lưu kho đang tải thông tin đăng ký)…');
          await K.waitUntil(() => !!(plus = visIn('#btnAddHoSoQuet', lkBoxAny() || document) || visIn('#btnAddHoSoQuet')), 60000 * K.slowK(), alive);
        }
        if (!plus)
          throw new Error(
            `${Math.round(60 * K.slowK())} giây không thấy nút “+” của khung Thông tin hồ sơ quét (${donList()}${document.querySelector('#btnAddHoSoQuet') ? '; nút có mà đang ẩn' : ''})`
          );
        if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “+”');
        K.clickPage(plus);
        if (!(await K.waitUntil(() => !!hsqWin(), 40000 * K.slowK(), alive))) throw new Error(`bấm “+” rồi 40 giây chưa thấy cửa sổ “Hồ sơ quét” (${donList()})`);
        c2.ok();
        await K.sleep(400);
      } else if (p && where0 !== 'qt') {
        // làm tiếp ở cửa sổ Hồ sơ quét sau cú “Cập nhật” lần trước: đã có hồ sơ quét mới → xong; trang còn xử lý / đang hỏi → chờ tiếp;
        // không thì lần trước chưa lưu được → làm lại bên dưới (markP: tối đa 2 lần)
        if (lkRecs() > (p.recs0 || 0)) {
          C.step('Hồ sơ quét').ok(`lần “Cập nhật” lúc ${hhmm(p.at)} đã lưu`);
          return kieuVy ? vyFinish() : lkFinish(); // [app]
        }
        if (K.pageWorking() || K.pageDialog()) {
          await lkWait(C.step('Hồ sơ quét: chờ trang lưu'), p.at, p.recs0 || 0);
          return kieuVy ? vyFinish() : lkFinish(); // [app]
        }
      }
      if (kieuVy) {
        await vyHsq();
        return vyFinish();
      } // [app]
      if (ttWin()) await ttResume();
      await chonDo(want);
      for (const it of want) await hsqLoai(it);
      await lkSave(want);
      return lkFinish();
    }

    // =============== (5) Kết ISO (01/12 – Bắc Lũng: luôn tự Kết ISO như video, không theo ô “Tự Kết ISO” của Việt Yên) ===============
    const isoToast = (t0) => K.toastsSince(t0).some((t) => K.toastOk(t) && /ket iso/.test(t.text || ''));
    // Trạng thái “Đã kết ISO thành công” (ô chọn / nút tròn); không có ô Trạng thái → để mặc định
    function isoPick(w) {
      const WANT = 'da ket iso thanh cong';
      const labelOf = (inp) => {
        const l = (inp.id && w.querySelector(`label[for="${CSS.escape(inp.id)}"]`)) || inp.closest('label');
        if (l) return norm(l.textContent);
        const nx = inp.nextSibling;
        return norm((nx && nx.textContent) || '');
      };
      const rads = [...w.querySelectorAll('input[type="radio"]')].filter((r) => labelOf(r).includes(WANT));
      if (rads.length === 1) {
        if (!rads[0].checked) rads[0].click();
        if (!rads[0].checked) throw new Error('chưa chọn được Trạng thái “Đã kết ISO thành công”');
        return '“Đã kết ISO thành công”';
      }
      for (const sel of w.querySelectorAll('select')) {
        const o = [...sel.options].find((op) => norm(op.text) === WANT);
        if (!o) continue;
        if (sel.value !== o.value) {
          sel.value = o.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (sel.value !== o.value) throw new Error('chưa chọn được Trạng thái “Đã kết ISO thành công”');
        return '“Đã kết ISO thành công”';
      }
      return 'cửa sổ không có ô Trạng thái – để mặc định';
    }
    // sau “Thực hiện”: hộp “XÁC NHẬN KẾT ISO” → Đồng ý; hộp “CẢNH BÁO … LIÊN KẾT 3 KHỐI … tiếp tục” → Đồng ý (thứ tự nào cũng được, mỗi hộp 1 lần)
    // → “Kết ISO thành công”, cửa sổ tự đóng, Kết ISO tự tích “Đã xử lý”
    async function isoWait(t0) {
      const c = C.step('Kết ISO: “Thực hiện”, “Đồng ý”');
      const tw = Date.now();
      let confirmed = false;
      let lk3 = false;
      let good = null;
      let taught = false;
      let closedAt = 0;
      for (;;) {
        C.stopIf();
        const bad = K.toastsSince(t0).find(K.toastBad);
        if (bad) throw new Error(`bấm “Thực hiện” Kết ISO, trang báo “${clip(bad.raw)}” (tiện ích không bấm lại)`);
        const d = K.pageDialog();
        if (d) {
          const t = dlgAll(d);
          if (!lk3 && /lien ket 3 khoi/.test(t) && /tiep tuc/.test(t) && (await ansRule(LK3))) {
            lk3 = true;
            c.wait('cảnh báo “chưa đáp ứng liên kết 3 khối” – tiện ích bấm “Đồng ý”, làm tiếp');
            await K.sleep(800);
            continue;
          }
          if (!confirmed && ISO_Q.some((q) => new RegExp(q.re).test(t)) && (await ansRule(ISO_Q))) {
            confirmed = true;
            c.wait('xác nhận Kết ISO – tiện ích bấm “Đồng ý”');
            await K.sleep(800);
            continue;
          }
          const okOne = soleOk(d);
          if (okOne && /thanh cong|da ket iso/.test(t) && !ERR_W.test(t)) {
            okOne.click();
            good = good || { raw: d.title || 'Kết ISO thành công' };
            await K.sleep(600);
            continue;
          }
          const tl = await dlgOther('sau khi bấm “Thực hiện” Kết ISO');
          const tt = norm(`${tl.title || ''} ${tl.text || ''}`);
          if (/thanh cong/.test(tt) && !/(khong|chua) thanh cong/.test(tt)) good = good || { raw: tl.title || 'thành công' };
          else taught = true;
          continue;
        }
        good = good || K.toastsSince(t0).find(K.toastOk) || null;
        if (!isoWin()) {
          if (!closedAt) closedAt = Date.now();
          if (good || Date.now() - closedAt > 2500) break;
        }
        if (Date.now() - tw > 90000 * K.slowK()) throw new Error('90 giây cửa sổ Kết ISO chưa đóng – xem lại trang (tiện ích không bấm lại)');
        await K.sleep(300);
      }
      if (!good && taught) throw new Error('sau khi bấm Thực hiện Kết ISO trang hiện hộp (đã bấm theo hộp bạn dạy) mà chưa thấy báo thành công – bạn xem');
      c.ok(good ? `trang báo “${clip(good.raw, 80)}”` : 'cửa sổ Kết ISO đã đóng, không có câu báo lỗi');
      await backToQt(() => !isoWin(), 'Kết ISO xong');
      // trang TỰ tích “Đã xử lý” của Kết ISO (video) – tiện ích không tích ô này; chưa tự tích thì bước chuyển tiếp dừng hỏi bạn
      const ticked = await K.waitUntil(() => {
        const ch = K.qtTaskCheck('KetISO');
        return !!ch && ch.checked;
      }, 20000, alive);
      await markDone('iso');
      if (!ticked) note('⚠ Kết ISO xong mà ô “Đã xử lý” của Kết ISO chưa tự tích – bạn xem trên VBDLIS');
    }
    async function taskIso(where0) {
      if (isDone('iso')) {
        if (isoWin()) await closeBox(isoWin(), NAME.iso, () => !isoWin());
        return;
      }
      const WHAT = 'Thực hiện – Kết ISO';
      if (where0 === 'qt') {
        const r = rowOf(await qtNow(), 'iso');
        if (!r || !r.chk) throw new Error('không thấy tác vụ “Kết ISO” trong Quy trình');
        const p = pend('iso');
        // Kết ISO KHÔNG tích trước: ô “Đã xử lý” đã tích = trang đã Kết ISO (trang tự tích khi xong)
        if (r.chk.checked) {
          await markDone('iso');
          C.step(NAME.iso).ok(p ? 'trang đã tích “Đã xử lý” sau khi Kết ISO' : 'ô “Đã xử lý” của Kết ISO đã tích – đã Kết ISO');
          return;
        }
        if (p && recent(p)) {
          if (!isoToast(p.at)) throw pendErr(p, WHAT);
          await markDone('iso'); // trang đã báo “Kết ISO thành công” – ô “Đã xử lý” để trang tự tích
          C.step(NAME.iso).ok(`trang đã báo Kết ISO thành công (bấm lúc ${hhmm(p.at)})`);
          return;
        }
        await openTask('iso', NAME.iso, () => !!isoWin());
      }
      let t0 = 0;
      const p1 = pend('iso');
      if (where0 !== 'qt' && p1) {
        // lần trước đã bấm “Thực hiện”: trang đang hỏi (XÁC NHẬN / CẢNH BÁO) / đang xử lý → làm tiếp, không bấm lại
        if (K.pageDialog() || K.pageWorking() || isoToast(p1.at)) t0 = p1.at;
        else if (recent(p1)) throw pendErr(p1, WHAT);
      }
      if (!t0) {
        if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “Thực hiện” Kết ISO');
        const w = isoWin();
        if (!w) throw new Error('cửa sổ “Kết ISO” không còn mở');
        C.step('Kết ISO: Trạng thái').ok(isoPick(w));
        const go = btn1(w, /^thuc hien$/);
        if (!go) throw new Error('không thấy (đúng một) nút “Thực hiện” của cửa sổ Kết ISO');
        await mustCv2('Thực hiện – Kết ISO');
        await markP('iso', WHAT);
        t0 = Date.now();
        C.stopIf();
        K.clickPage(go);
      }
      await isoWait(t0);
    }

    // =============== (6) đủ 5 tích → Chuyển tiếp “5. Trả kết quả” (bảng có 1 người → chọn người đó) ===============
    async function forward() {
      const q = await qtNow();
      // tác vụ 1–4 chưa tích (hiếm) thì tích; Kết ISO KHÔNG tích (trang tự tích khi Kết ISO xong)
      for (const r of q.rows) if (r.chk && !r.chk.checked && K.qtKindOf(r) !== 'iso') await tickRow(r, r.name);
      const left = (await qtNow()).rows.filter((r) => !r.chk || !r.chk.checked);
      if (left.length)
        throw new Error(
          `còn tác vụ chưa tích “Đã xử lý”: ${left.map((r) => r.name).join(', ')}${
            left.some((r) => K.qtKindOf(r) === 'iso') ? ' (Kết ISO: trang chưa tự tích – bạn xem; đã Kết ISO thật thì tích tay rồi 🤖 làm tiếp)' : ''
          } – tiện ích không chuyển tiếp`
        );
      C.step('Bước 4: đủ 5 tác vụ').ok('Chuyển tiếp “5. Trả kết quả”');
      await K.bl.forward(C, x, { step: 5 });
    }

    // ---------- điều phối: xem màn hình thật, làm tiếp từ đúng chỗ ----------
    C.setTb(x);
    if (typeof C.setTitle === 'function') C.setTitle(`TB ${id} – bước 4: hoàn tất hồ sơ (Xã Bắc Lũng)`);
    {
      const s = st();
      if (s.hoan) throw new Error(`TB ${id} đang tạm hoãn – tiện ích không làm bước 4 (bỏ tạm hoãn rồi 🤖 làm tiếp)`);
      if (s.trk || s.xong) throw new Error(`TB ${id} đã ghi chuyển “5. Trả kết quả” / ✓ Xong mà trang vẫn hiện việc bước 4 – bạn kiểm tra trên VBDLIS`);
    }
    const RUN = { don: taskDon, pl: taskPl, gt: taskGt, lk: taskLk, iso: taskIso };
    for (let i = 0; i < 16; i++) {
      C.stopIf();
      let w = where();
      if (!w) {
        await K.waitUntil(() => !!where(), 5000, alive);
        w = where();
      }
      if (!w) throw new Error(`không thấy cửa sổ Quy trình xử lý / cửa sổ tác vụ bước 4 của hồ sơ${sig ? ` (${String(sig).split(':')[0]})` : ''} – tiện ích dừng`);
      if (w === 'thua' || w === 'don') await taskDon(w);
      else if (w === 'cndlpl') await taskPl(w);
      else if (w === 'gtdk') await taskGt(w);
      else if (w === 'iso') await taskIso(w);
      else if (w === 'luukho' || w === 'hsq' || w === 'chonfile' || w === 'tthsq') await taskLk(w);
      else if (w === 'cho') {
        if (!TASKS.every(isDone)) throw new Error('cửa sổ chọn người đang mở mà bước 4 chưa xong đủ 5 việc – tiện ích không chuyển tiếp; bạn đóng cửa sổ đó');
        return K.bl.forward(C, x, { step: 5 });
      } else {
        if (await dlgAny()) {
          await dlgStep(AUTO_DLG, 'Quy trình xử lý');
          continue;
        }
        await soCheck();
        const k = TASKS.find((y) => !isDone(y));
        if (!k) return forward();
        await RUN[k]('qt');
      }
    }
    throw new Error('bước 4 chạy quá nhiều vòng mà chưa xong – tiện ích dừng, bạn xem màn hình');
  };
})();
