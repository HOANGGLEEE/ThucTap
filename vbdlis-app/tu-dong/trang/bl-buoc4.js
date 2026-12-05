// BẢN SAO từ vbdlis-dien-nhanh/bl-buoc4.js (tiện ích 1.22.30) – bước 4 của bộ máy Xã Bắc Lũng (window.__vbdlisBL.buoc4), chạy trong "thế giới riêng"
// của khung trên cùng; app nạp SAU filler.js, TRƯỚC bo-may-bl.js (bo-may-bl.js đưa K, C). Chép nguyên văn – chỗ đổi cho app ghi “// [app]”.

// VBDLIS Điền Nhanh – (01/12 – Bắc Lũng) BƯỚC 4 (tài khoản chuyên viên): hoàn tất hồ sơ (Quy trình 5 tác vụ – lãnh đạo đã trả về).
// Thứ tự như video: (1) mở lại Nhập đăng ký (tích Đăng ký lần đầu, thửa đầu trên cây → Sửa → Lưu, Lưu thông tin đăng ký, nút đỏ “Đóng” –
// KHÔNG Hoàn tất) → (2) Cập nhật dữ liệu pháp lý → (3) Giấy tờ đính kèm (thêm dòng, tải file ĐÃ KÝ SỐ, tích “Giấy tờ gửi về một cửa”,
// Cập nhật) → (4) Lưu kho hồ sơ quét (“+” → Chọn tập tin → Chỉnh sửa Loại giấy tờ → Cập nhật) → (5) Kết ISO → (6) đủ 5 tích: Chuyển tiếp
// “5. Trả kết quả” (K.bl.forward). (1.22.20 – bạn 03/12) LÀM XONG tác vụ nào mới tích “Đã xử lý” tác vụ đó; Kết ISO trang tự tích.
// Dấu tiến độ trong S.stage[tb]: bl4don / bl4pl / bl4gt / bl4lk / bl4iso = việc đã xong; bl4P { k, at, n } ghi NGAY TRƯỚC nút quyết định
// (Lưu thông tin đăng ký, Thực hiện, Cập nhật) – chạy lại giữa chừng thì xem trang (câu báo, cửa sổ mở lại từ máy chủ, số hồ sơ quét…)
// rồi làm tiếp đúng việc, không bấm lại mù.
// (1.22.27) lỗi của chính hồ sơ, thử 3 lần không được → Kết ISO “Không giải quyết” + Ghi chú lỗi: xem khối “LOI_MAX”.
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
    const kieuVy = x.kieuFile === 'vy'; // [app]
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
      if (st().bl4L && st().bl4L.k === k) await K.setMark(id, 'bl4L', null); // (1.22.27) làm được rồi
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
    function firstParcel(w, bo) {
      // bo (1.22.17): các thửa vừa thử mà cửa sổ thửa không lưu được → lấy thửa kế tiếp của TB
      const tree = w && w.querySelector('#treeTaiSan');
      if (!tree || tree.querySelector('.jstree-loading')) return null;
      let as = [...tree.querySelectorAll('a.jstree-anchor')];
      if (!as.length) as = [...tree.querySelectorAll('a')];
      const ths = (x.thua || []).filter((t) => t && t.soThua && t.soTo && !(bo && bo.includes(t)));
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
      // (1.22.17 – trang thật 03/12: TB 8793, 8021 bấm “Lưu” mà cửa sổ không đóng) chờ trang đổ xong ô rồi mới bấm; không đóng → điền ô đang trống
      // theo dữ liệu TB, bấm lại (sửa đúng thửa đang mở, bấm lại không sinh gì mới), tới 3 lần. Vẫn không → lỗi ghi rõ trang đang báo gì
      const M2 = window.__vbdlisBL || {};
      if (M2.choO) await M2.choO(K, C);
      let hop = '';
      let hopAt = 0;
      const xemHop = () => {
        const d = K.pageDialog();
        if (d) {
          hop = dlgShow(d);
          hopAt = Date.now();
        }
      };
      // hộp “Thửa đất đã tồn tại” (không phải “… đã tồn tại trong lịch sử, tiếp tục?”): trang không lưu được thửa này – bấm lại cũng vậy
      const daCo = (t0) => hopAt >= t0 && /da ton tai/.test(norm(hop)) && !/lich su/.test(norm(hop));
      const oLoi = () => {
        const w = winOf(WIN.thua);
        const es = w ? [...w.querySelectorAll('input.error, select.error, textarea.error, [aria-invalid="true"]')] : [];
        return [...new Set(es.map((e) => {
          const l = (e.closest('.form-group, .input-group') || e.parentElement || e).querySelector('label');
          return clip((l && l.textContent) || e.getAttribute('name') || '', 40).replace(/[*:\s]+$/, '');
        }).filter(Boolean))];
      };
      const thieu = [];
      if (hanT) thieu.push(...(await hanDien(M2, mt, c))); // (1.22.35, 1.22.36)
      for (let lan = 1; ; lan++) {
        if (await dlgAny()) await dlgStep(AUTO_DLG, 'cửa sổ thửa đất');
        const t0 = Date.now();
        let tAct = t0;
        C.stopIf();
        const rs = await K.act('clickBtn', { texts: ['Lưu'], inModal: true, win: THUA_SRC });
        if (!rs.some((y) => y && y.ok)) {
          const w = rs.find((y) => y && y.why && !y.none) || rs.find((y) => y && y.why);
          throw new Error(`không bấm được “Lưu” của cửa sổ thửa (${(w && w.why) || 'không thấy nút'})`);
        }
        c.wait(`đã bấm “Lưu”${lan > 1 ? ` (lần ${lan})` : ''}, chờ cửa sổ thửa đóng…`);
        let dong = false;
        let bao = '';
        for (;;) {
          C.stopIf();
          const dl = await dlgAny();
          if (!dl && !winOf(WIN.thua) && winOf(WIN.don)) {
            dong = true;
            break;
          }
          const bad = K.toastsSince(t0).find(K.toastBad);
          if (bad) bao = clip(bad.raw);
          if (dl) {
            xemHop();
            await dlgStep(AUTO_DLG, 'sau khi Lưu thửa');
            tAct = Date.now();
            continue;
          }
          if (K.pageWorking() && Date.now() - t0 < 150000 * K.slowK()) tAct = Date.now();
          else if (Date.now() - tAct > (bao || daCo(t0) ? 3000 : lan < 3 ? 12000 : 20000) * K.slowK()) break;
          await K.sleep(400);
        }
        if (dong) break;
        const ten = oLoi();
        if (lan >= 3 || daCo(t0)) {
          const e = new Error(
            `cửa sổ thửa ${nums.thua} tờ ${nums.to} bấm “Lưu” ${lan} lần chưa đóng (${
              [hop ? `trang hiện hộp “${clip(hop, 90)}”` : '', bao && `trang báo “${bao}”`, ten.length && !daCo(t0) && `ô trang đòi: ${ten.slice(0, 5).join(', ')}`].filter(Boolean).join('; ') || 'trang không báo gì'
            }) – bạn xem`
          );
          e.thuaKhongLuu = mt;
          e.daTon = daCo(t0);
          throw e;
        }
        c.wait(`cửa sổ thửa chưa đóng${ten.length ? ` (ô trang đòi: ${ten.slice(0, 5).join(', ')})` : ''} – xem ô trống rồi bấm “Lưu” lại…`);
        if (M2.dienThieu) {
          try {
            thieu.push(...(await M2.dienThieu(K, C, x, mt, c)));
          } catch (e) {
            C.stopIf();
            thieu.push(`⚠ ${clip((e && e.message) || e, 100)}`);
          }
        }
        await K.sleep(700);
      }
      c.ok(`thửa ${nums.thua} tờ ${nums.to}${thieu.length ? ` (đã điền ô trống: ${thieu.join(', ')})` : ''}`);
    }
    // (1.22.17) cửa sổ thửa đầu không lưu được → đóng (không lưu), thử thửa kế tiếp của TB, tới 3 thửa
    // (1.22.19 – bạn 03/12: “Bỏ qua Lưu thửa”, TB 8159, 8793) trang báo “Thửa đất đã tồn tại” → đóng cửa sổ thửa (không lưu), làm tiếp Lưu thông
    // tin đăng ký. (1.22.22 – bạn 03/12: “Bỏ qua thửa đó”) TB nhiều thửa: thử thửa kế tiếp (tới 3 thửa), thửa nào cũng “đã tồn tại” thì cũng bỏ qua. true = đã bỏ qua
    async function boQuaThua(e) {
      if (!e || !e.daTon) return false;
      if (winOf(WIN.thua)) await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
      if (!(await K.waitUntil(() => !!winOf(WIN.don), 10000, alive))) throw e;
      C.step('Lưu thửa').skip('trang báo “Thửa đất đã tồn tại” – bỏ qua, làm tiếp “Lưu thông tin đăng ký”');
      await K.sleep(600);
      return true;
    }
    async function thuaEdit() {
      const bo = [];
      for (;;)
        try {
          return await thuaEdit1(bo);
        } catch (e) {
          if (!e || !e.thuaKhongLuu) throw e;
          bo.push(e.thuaKhongLuu);
          if (bo.length >= 3 || (x.thua || []).filter((t) => t && t.soThua && t.soTo && !bo.includes(t)).length < 1) {
            if (await boQuaThua(e)) return;
            throw e;
          }
          // (1.22.18 – trang thật) cửa sổ thửa đang mở thì trang ẨN cửa sổ đơn: đóng cửa sổ thửa (không lưu) rồi mới xem cây đơn còn thửa nào của TB
          note(`${clip(e.message, 200)} – thử thửa kế tiếp của TB`);
          await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
          if (!(await K.waitUntil(() => !!firstParcel(winOf(WIN.don), bo), 10000, alive))) {
            if (await boQuaThua(e)) return; // đơn không còn thửa nào khác của TB
            throw e;
          }
          await K.sleep(600);
        }
    }
    // (1.22.35 – trang thật 03/12, TB 9107, 9490) pháp lý bị từ chối: “Thửa đất số 633(63), …: không có thời hạn sử dụng” – đơn cũ nhập thiếu ô Thời hạn SD.
    // Mở lại đơn, “Sửa” từng thửa trang nêu tên, điền Thời hạn SD nếu đang TRỐNG (cùng giá trị bước 2 vẫn điền), “Lưu”. Ô khác giữ nguyên. Mỗi TB một lần
    let hanT = false;
    // (1.22.36 – trang thật 03/12, TB 9107, 9579: “Sửa” + “Lưu” đủ các thửa mà trang vẫn báo thiếu) thửa có nhiều MĐSD thì mỗi MĐSD một ô Thời hạn SD; trang đổ lại ô sau
    // khi danh mục tải xong (xóa chữ vừa điền). Đọc mọi ô trước / sau, điền ô trống (và “50 năm” ghi tắt), đọc lại sau 1,3 giây rồi mới “Lưu”. Ô có ngày / Lâu dài: giữ.
    // Ghi giá trị vào dấu bl4plL.doc (không có thông tin cá nhân) – vẫn bị từ chối thì câu ⏸ nói rõ trang đang có gì
    const hanO = () => {
      const w = winOf(WIN.thua);
      return w ? [...w.querySelectorAll('input[name="thoiHanSuDung"]')] : [];
    };
    const hanThieu = (v) => !String(v || '').replace(/[-\/\s]/g, '') || (/^50 nam\.?$/.test(norm(v)) && norm(v) !== norm(K.bl.C.THOI_HAN));
    async function hanDien(M2, mt, c) {
      const doc = () => hanO().map((e) => clip(String(e.value || '').trim(), 50));
      const cu = doc();
      const w = winOf(WIN.thua);
      const v1 = (n) => [...((w && w.querySelectorAll(`[name="${n}"]`)) || [])].map((e) => clip(String(e.value || '').trim(), 12)).filter(Boolean).join('+');
      const kem = { md: v1('loaiMucDichSuDungId'), den: v1('ngaySuDung') };
      const out = [];
      if (!cu.length) {
        if (M2.dienThieu) out.push(...(await M2.dienThieu(K, C, x, mt, c, ['thoiHan'])));
      } else
        for (let lan = 1; lan <= 3; lan++) {
          const l = hanO().filter((e) => hanThieu(e.value));
          if (!l.length) break;
          for (const e of l) {
            C.stopIf();
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, K.bl.C.THOI_HAN);
            for (const n of ['input', 'change', 'blur']) e.dispatchEvent(new Event(n, { bubbles: true }));
          }
          if (lan === 1) out.push(`Thời hạn SD${l.length > 1 ? ` (${l.length} ô)` : ''}`);
          await K.sleep(1300);
        }
      const moi = doc();
      const L = st().bl4plL || {};
      await K.setMark(id, 'bl4plL', { ...L, doc: { ...(L.doc || {}), [`${idN(mt.soTo)}_${idN(mt.soThua)}`]: { cu, moi, ...kem } } });
      return out;
    }
    // sau khi “Lưu” thửa: cây của đơn ghi “Thời hạn sử dụng: …” gì cho thửa đó (cây chưa mở nhánh → không có chữ, bỏ qua)
    async function hanCay(t) {
      await K.sleep(700);
      const f = firstParcel(winOf(WIN.don), (x.thua || []).filter((y) => y !== t));
      const li = f && f.a.closest('li');
      const cay = [...((li && li.querySelectorAll('a.jstree-anchor')) || [])].map((e) => /Thời hạn sử dụng:\s*(.*?)(?=\s+-\s|$)/.exec(String(e.textContent || ''))).filter(Boolean).map((m) => clip(m[1].trim(), 50));
      const L = st().bl4plL || {};
      const k = `${idN(t.soTo)}_${idN(t.soThua)}`;
      if (L.doc && L.doc[k]) await K.setMark(id, 'bl4plL', { ...L, doc: { ...L.doc, [k]: { ...L.doc[k], cay } } });
    }
    const hanCau = () => {
      const d = Object.values((st().bl4plL || {}).doc || {});
      if (!d.length) return '';
      const g = (k) => [...new Set(d.flatMap((y) => (Array.isArray(y[k]) && y[k].length ? y[k] : ['?'])).map((v) => v || 'trống'))].slice(0, 4).join(' / ');
      return ` (tiện ích đã mở ${d.length} thửa: ô Thời hạn SD lúc mở “${g('cu')}”, lúc Lưu “${g('moi')}”, cây đơn ghi “${g('cay')}”)`;
    };
    const plHan = () => {
      const p = st().bl4plL;
      if (!p || !(+p.sua > (+st().dat || 0)) || p.xong || !Array.isArray(p.th)) return null;
      const l = (x.thua || []).filter((t) => t && p.th.includes(`${idN(t.soTo)}_${idN(t.soThua)}`));
      return l.length ? l : null;
    };
    async function thuaHan(l) {
      let ok = 0;
      for (const t of l) {
        hanT = true;
        try {
          await thuaEdit1((x.thua || []).filter((y) => y !== t));
          ok++;
          await hanCay(t);
        } catch (e) {
          if (!e || !e.thuaKhongLuu) throw e;
          if (await boQuaThua(e)) continue;
          note(`${clip(e.message, 200)} – để lại, làm thửa kế tiếp`);
          await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
          if (!(await K.waitUntil(() => !!winOf(WIN.don), 10000, alive))) throw e;
          await K.sleep(600);
        } finally {
          hanT = false;
        }
      }
      C.step('Điền Thời hạn SD còn thiếu').ok(`đã mở và lưu ${ok}/${l.length} thửa trang nêu`);
    }
    // [app] pháp lý bị từ chối (chưa đáp ứng nhóm 1 / thiếu thời hạn) → đang mở lại đơn để bổ sung
    const plSua = () => {
      const p = st().bl4plL;
      return !!p && +p.sua > (+st().dat || 0) && !p.xong;
    };
    async function thuaEdit1(bo) {
      const c = C.step(bo.length ? 'Chọn thửa kế tiếp trên cây → “Sửa”' : 'Chọn thửa đầu trên cây → “Sửa”');
      let fp = null;
      await K.waitUntil(() => !!(fp = firstParcel(winOf(WIN.don), bo)), 10000, alive);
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
      await K.bl.xacNhan(C, x, 'Lưu thông tin đăng ký'); // [app]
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
        const bad = K.toastsSince(t0).find((y) => K.toastBad(y) || /vui long chon lai don/.test(y.text || '')); // [app] trang không biết đang sửa đơn nào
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
    // [app] 03/12 21:45 (mã trang thật, AddDonDangKy): mở từ “Xử lý tác vụ” thì “Lưu thông tin đăng ký” chỉ ghi vào trang (SaveLocal), CHỈ nút “Hoàn tất” mới gửi đơn lên
    // máy chủ (XuLyDuLieuCapLanDau → “Lưu đơn đăng ký thành công”); “Đóng” = bỏ hết phần vừa sửa (vì vậy tiện ích 1.22.35 bổ sung thời hạn mà trang vẫn báo thiếu).
    // Bước 4 có nhập / bổ sung gì vào đơn thì lưu bằng nút này. Cửa sổ không có nút → “Đóng” như cũ
    async function donHoan() {
      const c = C.step('Bấm “Hoàn tất” (gửi đơn lên máy chủ)');
      if (await dlgAny()) await dlgStep(AUTO_DLG, 'cửa sổ đơn');
      await mustCv2('Hoàn tất');
      C.stopIf();
      const t0 = Date.now();
      const rs = await K.act('clickBtn', { texts: ['Hoàn tất'], inModal: true, win: DON_SRC });
      if (!rs.some((y) => y && y.ok)) {
        c.skip('cửa sổ đơn không có nút “Hoàn tất”');
        return donClose();
      }
      c.wait('đã bấm, chờ trang lưu…');
      for (;;) {
        C.stopIf();
        if (((S.lastMsg && S.lastMsg.don) || 0) > t0 || K.toastsSince(t0).some((y) => /luu don dang ky thanh cong/.test(y.text || ''))) break;
        const bad = K.toastsSince(t0).find((y) => K.toastBad(y) || /vui long them don/.test(y.text || ''));
        if (bad) throw new Error(`bấm “Hoàn tất” đơn, trang báo “${clip(bad.raw)}”`);
        const d = K.pageDialog();
        if (d && /that bai|khong thanh cong|loi\b/.test(dlgAll(d))) {
          const cau = dlgShow(d);
          const b = soleOk(d);
          if (b) b.click();
          throw new Error(`bấm “Hoàn tất” đơn, trang báo “${cau}”`);
        }
        if (await dlgAny()) {
          await dlgStep(AUTO_DLG, 'sau khi bấm “Hoàn tất” đơn');
          continue;
        }
        if (Date.now() - t0 > 120000 * K.slowK()) throw new Error('đã bấm “Hoàn tất” đơn mà 2 phút chưa thấy “Lưu đơn đăng ký thành công” – xem lại trang');
        await K.sleep(400);
      }
      c.ok('trang báo “Lưu đơn đăng ký thành công”');
      await K.waitUntil(() => !winOf(WIN.don) && !!K.qtModal(), 8000 * K.slowK(), alive); // trang tự đóng cửa sổ đơn
      if (winOf(WIN.don)) await donClose();
      else await backToQt(() => !winOf(WIN.don), 'đã Hoàn tất đơn');
    }
    // [app] 03/12 21:37 (bạn: “khi cập nhật pháp lý thế này thì có nghĩa là chưa nhập thông tin bước 2 … bấm vào nhập đăng ký và nhập thông tin như bước 2”): dấu
    // bl4n2 { at, mo, lan, tr2, xong } – pháp lý báo “Không tìm thấy dữ liệu biến động của hồ sơ” → mở Nhập đăng ký, nhập đủ như bước 2, Lưu, Hoàn tất → pháp lý lại. Mỗi hồ sơ một lần
    const nhap2 = () => {
      const m = st().bl4n2;
      return m && typeof m === 'object' && !m.xong ? m : null;
    };
    async function donNhap2(where0, m) {
      const f = (window.__vbdlisBL || {}).nhapLai;
      if (typeof f !== 'function') throw new Error('thiếu phần nhập đơn như bước 2 (bl-buoc2.js)');
      if ((+m.lan || 0) >= 4) throw new Error(`hồ sơ chưa có dữ liệu biến động, đã nhập lại đơn như bước 2 ${m.lan} lần mà chưa xong – bạn xem`);
      if (where0 === 'qt') await openTask('nhap', 'Nhập đơn đăng ký', () => !!winOf(WIN.don));
      const m1 = { ...m, lan: (+m.lan || 0) + 1, mo: m.mo || Date.now(), tr2: m.tr2 || (st().bl2tr && st().bl2tr.n) || 0 };
      await K.setMark(id, 'bl4n2', m1);
      donKq = '';
      try {
        await f(K, C, x, !m.mo);
      } catch (e) {
        if (e && e.hetThua) {
          if (m1.tr2) {
            await K.setMark(id, 'bl2tr', { at: Date.now(), n: m1.tr2 });
            e.chac = 1;
          } else {
            // [app] 03.12-16 (bạn 03/12 23:06: “Mọi thửa đã tồn tại … thì kết iso không giải quyết và điền lý do”) → không ⏸ nữa: Kết ISO “Không giải quyết”,
            // Ghi chú = lý do, chuyển tiếp rồi Trả hồ sơ (như 1.22.27 / 1.22.28). Đơn không lưu (cửa sổ đóng bằng “Đóng”)
            await K.setMark(id, 'bl2tr', { at: Date.now(), n: e.hetThua });
            e.chac = 1;
            e.cauKG = `hồ sơ chưa có dữ liệu biến động (chưa nhập bước 2); nhập lại đơn như bước 2 thì hệ thống VBDLIS báo “Thửa đất đã tồn tại” với cả ${e.hetThua} thửa của hồ sơ`;
          }
        }
        throw e;
      }
      await donSave();
      await donHoan();
      for (const k of ['bl4tr', 'bl4bo', 'bl4add', 'bl4pl', 'bl4plL', 'bl4L']) if (st()[k] != null) await K.setMark(id, k, null);
      await K.setMark(id, 'bl4n2', { ...m1, xong: Date.now() });
      await markDone('don');
      C.step('Nhập đơn như bước 2').ok('đã nhập và Hoàn tất đơn – làm lại Cập nhật dữ liệu pháp lý');
    }
    async function addParcels() {
      const f = (window.__vbdlisBL || {}).themThua;
      if (typeof f !== 'function') throw new Error('thiếu phần thêm thửa (bl-buoc2.js) – tải lại tiện ích (chrome://extensions → ↻ Tải lại) rồi F5 trang');
      const c = C.step(`Đơn chưa có thửa – thêm ${(x.thua || []).length} thửa của TB ${id} vào đơn (như bước 2)`);
      const n = await f(K, C, x);
      c.ok(n ? `đã thêm ${n} thửa` : 'các thửa đã có trong đơn');
      return true;
    }
    // (1.22.16 – trang thật 03/12: TB đã biết số biên nhận, đơn mở ra trống) xem cây đơn TRƯỚC khi đụng vào đơn:
    //   'co'    – cây Thửa đất có thửa của TB → làm như thường
    //   'trong' – ~25 giây, 5 lần đọc liền không có chủ, không có thửa → đơn đã cập nhật pháp lý (luật 1.22.4): không lưu đơn, không “Thực hiện” pháp lý
    //   'thieu' – có đúng chủ của TB (CCCD) mà chưa có thửa → thêm thửa như bước 2
    //   ''      – không rõ → làm như cũ (thuaEdit báo lỗi)
    async function donXem() {
      const c = C.step('Xem cây đơn');
      const trong = (ns) => !(ns || []).some((n) => String((n && n.text) || '').trim() && !/khong co du lieu|loading|dang tai/.test(norm(n.text)));
      let same = 0;
      let sig0 = null;
      let t0 = Date.now();
      let dem = 0;
      donHop = ''; // [app]
      while (Date.now() - t0 < 45000 * K.slowK()) {
        C.stopIf();
        if ((await dlgAny()) && dem++ < 5) {
          const dh = K.pageDialog(); // [app]
          donHop = (dh && dlgShow(dh)) || 'có hộp thông báo'; // [app]
          note(`Hộp lúc mở đơn: ${donHop}`); // [app]
          await dlgStep(AUTO_DLG, 'cửa sổ đơn');
          t0 = Date.now();
          same = 0;
          continue;
        }
        if (firstParcel(winOf(WIN.don))) {
          c.ok('đơn có thửa của TB');
          return 'co';
        }
        const f = (await K.act('donRead')).find((y) => y && y.ok);
        if (!f || f.loading || K.pageWorking()) {
          same = 0;
          await K.sleep(700);
          continue;
        }
        const sig = JSON.stringify([(f.chu || []).map((n) => n.text), (f.thua || []).map((n) => n.text)]);
        same = sig === sig0 ? same + 1 : 0;
        sig0 = sig;
        if (!trong(f.thua) && same >= 5) {
          c.skip('cây Thửa đất không có thửa nào của TB');
          return '';
        }
        if (Date.now() - t0 >= 25000 && same >= 5) {
          if (trong(f.chu)) {
            c.skip('~25 giây đơn vẫn trống (không chủ, không thửa) – đơn đã cập nhật pháp lý');
            return 'trong';
          }
          const ccs = (x.chu || []).map((p) => String((p && p.soGiayTo) || '').replace(/\D/g, '')).filter((s) => s.length === 12);
          const chuT = (f.chu || []).map((n) => String(n.text || '')).join(' | ');
          if (ccs.some((s) => new RegExp(`(^|\\D)${s}(\\D|$)`).test(chuT))) {
            c.skip('đơn có đúng chủ (CCCD) nhưng chưa có thửa');
            return 'thieu';
          }
          c.skip('đơn chưa có thửa, chủ trên đơn không khớp CCCD của TB');
          return '';
        }
        await K.sleep(700);
      }
      c.skip('không đọc chắc được cây đơn');
      return '';
    }
    async function taskDon(where0) {
      if (isDone('don')) {
        if (winOf(WIN.thua)) await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
        if (winOf(WIN.don)) await donClose();
        return;
      }
      const m2 = nhap2(); // [app]
      if (m2) return donNhap2(where0, m2);
      // [app] 03/12 21:05 (bạn: “mọi bước giống Việt Yên mà”): hồ sơ 🤖 đã lưu đơn ở bước 2 → không mở lại “Nhập đăng ký”, làm thẳng pháp lý. Xem trang thật 21:12:
      // mở lại thì ô “Đăng ký lần đầu”, “Chưa đủ điều kiện cấp giấy” vẫn đúng như đã lưu. Chỉ bỏ khi đọc được đúng Số biên nhận (trước đây chặn nhầm hồ sơ bằng Mã đơn
      // của cửa sổ đơn). Pháp lý / Lưu kho mà vướng thì mở đơn làm như cũ một lần (donLai)
      if (where0 === 'qt' && donBo() && (await dungSo())) {
        await K.setMark(id, 'bl4bo', { at: Date.now() });
        await markDone('don');
        C.step('Nhập đăng ký').skip(`đơn đã lưu ở bước 2 lúc ${hhmm(st().bl2lt)} – không mở lại (như Việt Yên)`);
        return;
      }
      let coDoi = false; // [app]
      let thuaOk = false;
      let plTick = null; // (1.22.27) ô “Đã xử lý” của pháp lý trên trang trước khi mở đơn: 0 chưa tích, 1 đã tích / đã bấm Thực hiện
      donKq = '';
      if (where0 === 'qt') {
        const rp = rowOf(await qtNow(), 'pl');
        if (rp && rp.chk) plTick = rp.chk.checked || pend('pl') ? 1 : 0;
        await openTask('nhap', 'Nhập đơn đăng ký', () => !!winOf(WIN.don));
      }
      else if (where0 === 'thua') {
        // làm tiếp ở cửa sổ thửa đang mở (đã kiểm thửa của TB)
        try {
          await thuaSave(null);
        } catch (e) {
          if (!(await boQuaThua(e))) throw e;
        }
        thuaOk = true;
      }
      const p = pend('don');
      if (p && ((S.lastMsg && S.lastMsg.lt) || 0) > p.at) {
        C.step('Lưu thông tin đăng ký').skip(`trang đã báo “Cập nhật đơn đăng ký thành công” sau cú bấm lúc ${hhmm(p.at)} – không bấm lại`);
      } else {
        let kq = thuaOk || st().bl4add ? '' : await donXem();
        // [app] 03/12 20:41 (trang thật, TB 3621): lúc mở đơn trang báo hộp “Thông báo”, cây không nạp → tưởng đơn trống = pháp lý đã cập nhật, bỏ qua pháp lý,
        // tới Lưu kho không có đơn nào. Ô pháp lý chưa tích (hoặc không rõ) → đóng đơn (không lưu), mở lại; chỉ tin khi mở lại mà vẫn trống, không có hộp nào
        const tr0 = st().bl4tr; // làm lại từ Lưu kho (donLai): ô pháp lý là do 🤖 tích lúc tưởng đã xong → tính theo lần đầu
        if (tr0 && tr0.lai) plTick = tr0.pl;
        for (let lan = 2; kq === 'trong' && plTick !== 1 && lan <= 3; lan++) {
          if (lan === 3 && !donHop) break;
          C.step('Đơn mở ra trống').skip(`${donHop ? `trang báo “${clip(donHop, 120)}” – ` : ''}đóng (không lưu), mở lại xem lần ${lan}/3 cho chắc`);
          await donClose();
          if (plTick === null) {
            const rq = rowOf(await qtNow(), 'pl');
            if (rq && rq.chk) plTick = rq.chk.checked || pend('pl') ? 1 : 0;
            if (plTick === 1 && !donHop) break;
          }
          await openTask('nhap', 'Nhập đơn đăng ký', () => !!winOf(WIN.don));
          kq = await donXem();
        }
        donKq = thuaOk ? 'co' : kq;
        if (kq === 'trong' && plTick !== 1 && donHop) {
          const cau = clip(donHop, 160);
          await donClose();
          throw new Error(`mở đơn 3 lần đều không thấy chủ, thửa nào (trang báo “${cau}”) mà ô pháp lý chưa tích – app không coi là đã cập nhật pháp lý`);
        }
        if (kq === 'trong') {
          await K.setMark(id, 'bl4tr', { at: Date.now(), pl: plTick, ...(tr0 && tr0.lai ? { lai: tr0.lai, ...(tr0.bd ? { bd: tr0.bd } : {}) } : {}) }); // [app] giữ dấu đã làm lại (03.12-16: cả bd)
          // (1.22.28) đơn trống vì bước 2 mọi thửa “đã tồn tại” (bl2tr) chứ không phải vì pháp lý đã vào → lỗi của hồ sơ, không coi là đã cập nhật
          const tr2 = st().bl2tr;
          if (tr2 && plTick === 0)
            throw Object.assign(new Error(`bước 2 trang báo cả ${tr2.n} thửa “Thửa đất đã tồn tại”, đơn không có thửa nào`), { hetThua: tr2.n, chac: 1 });
          if (tr2) throw new Error('đơn trống từ bước 2 (mọi thửa đã tồn tại) mà ô pháp lý không rõ đã làm chưa – tiện ích không làm tiếp, bạn xem');
          // [app] 03/12 21:37: đơn trống chưa chắc là đã cập nhật pháp lý (TB 175, 3621) → mở cửa sổ pháp lý XEM: “Không tìm thấy dữ liệu biến động” = chưa nhập bước 2 → nhập;
          // không có hộp đó → như cũ (không bấm “Thực hiện”, coi là đã cập nhật). 🤖 đã thấy trang báo pháp lý xong (bl4plOk) → khỏi xem
          await donClose();
          await markDone('don');
          if (st().bl4plOk) await markDone('pl');
          else if (isDone('pl')) await K.setMark(id, 'bl4pl', null);
          C.step('Nhập đăng ký').skip(st().bl4plOk ? 'đơn trống (đã cập nhật pháp lý) – làm tiếp' : 'đơn trống – mở Cập nhật dữ liệu pháp lý xem hồ sơ đã có dữ liệu chưa');
          return;
        }
        if (kq === 'thieu') await K.setMark(id, 'bl4add', { at: Date.now(), n: (x.thua || []).length });
        if (kq === 'thieu' && st().bl2tr && st().bl2bo && !st().bl4L) await K.setMark(id, 'bl2bo', null); // (1.22.28) thử thêm lại từng thửa một lượt
        await donDK();
        await donMaCheck();
        // (1.22.2) hồ sơ nhận theo tên chủ mà đơn chưa có thửa (dấu bl4add) → thêm các thửa của TB như bước 2 (thửa đã có thì bỏ qua), không “Sửa” lại
        let added = false;
        if (st().bl4add && !thuaOk) added = await addParcels();
        if (added) coDoi = true;
        const han = plHan(); // (1.22.35)
        if (han) await thuaHan(han);
        else if (!thuaOk && !added) await thuaEdit();
        await donSave();
      }
      if (coDoi || plSua()) await donHoan(); // [app] có nhập / bổ sung → phải Hoàn tất mới lên máy chủ
      else await donClose();
      if (plSua()) await K.setMark(id, 'bl4plL', { ...st().bl4plL, xong: Date.now() });
      if (st().bl4tr) await K.setMark(id, 'bl4tr', null); // [app] đơn có thửa
      await markDone('don');
    }

    // =============== (2) Cập nhật dữ liệu pháp lý (01/12 – Bắc Lũng) ===============
    // Video: tích → Xử lý tác vụ → “Thực hiện” → hộp “CẬP NHẬT DỮ LIỆU PHÁP LÝ” Đồng ý → “Đang xử lý…” ~70 giây → cửa sổ tự đóng + câu báo.
    // Không dùng runTask2 của Việt Yên: nó chọn tab “Thông tin sau biến động” + dòng đơn theo mã KH (video BL không có), giới hạn 90 giây
    // cố định và chốt chống bấm lại theo số KH (số BL không đọc được) – ở đây chốt bằng dấu bl4P (lưu bền)
    const plToast = (t0) => (S.lastPl || 0) > t0 || K.toastsSince(t0).some((t) => K.toastOk(t) && /phap ly/.test(t.text || ''));
    async function plNothing(d, c) {
      const what = `trang báo “Không thể cập nhật dữ liệu pháp lý”${/chua dap ung|khong co thoi han/.test(dlgAll(d)) ? '' : ' (không có gì để cập nhật)'}`;
      if (!soleOk(d)) throw new Error('trang báo “Không thể cập nhật dữ liệu pháp lý” – hộp có câu hỏi / nhiều nút: tiện ích không tự bấm, bạn xem');
      c.wait(`${what} – tiện ích bấm “Đồng ý”, đóng cửa sổ, làm tiếp`);
      // (1.22.34, 1.22.35) giữ câu trang báo + các thửa trang nêu “không có thời hạn sử dụng”: “Thửa đất số <thửa>(<tờ>), …: không có …”
      const chu = String((dlgBodyEl(d) || {}).textContent || (d && d.text) || '').replace(/\s+/g, ' ');
      const cu = st().bl4plL || {};
      const th = [];
      for (const m of chu.matchAll(/thửa đất số ([^:;]*):([^;]*?)(?=\d+\. Đăng ký|;|$)/gi))
        if (/khong co thoi han/.test(norm(m[2]))) for (const n of m[1].matchAll(/(\d+)\s*\(\s*(\d+)\s*\)/g)) th.push(`${idN(n[2])}_${idN(n[1])}`);
      const cau = clip(chu.replace(/đăng ký của [^;:]*[;:]/gi, '').replace(/\d{9,}/g, '…').replace(/^.*?(?=thửa đất số)/i, '').replace(/^(thửa đất số [^:]*):\s*(.*)$/i, '$2 – $1'), 300);
      const L0 = { at: Date.now(), loi: cau, th, lai: +cu.lai || 0, sua: +cu.sua || 0, xong: +cu.xong || 0, doc: cu.doc || null };
      await K.setMark(id, 'bl4plL', L0);
      const did = await K.plNone(d, { stopIf: C.stopIf }, what);
      // [app] 03/12 21:42 (bạn: “nếu gặp trường hợp này thì hãy bấm vào nhập đăng ký kiểm tra điều kiện cấp giấy và đăng ký lần đầu, và nếu các thửa đấy thiếu thời hạn thì hãy
      // bổ sung luôn cái 50 năm …”): trang nói thông tin đăng ký chưa đáp ứng → mở lại Nhập đăng ký, kiểm hai ô đó, điền Thời hạn thửa còn thiếu, Lưu, Hoàn tất, pháp lý lại. Một lần
      const coTh = (x.thua || []).filter((t) => t && th.includes(`${idN(t.soTo)}_${idN(t.soThua)}`)).length;
      if ((coTh || /chua dap ung|khong co thoi han/.test(norm(chu))) && !st().bl4plOk && !st().bl2tr && !(L0.sua > (+st().dat || 0))) {
        await K.setMark(id, 'bl4plL', { ...L0, sua: Date.now(), xong: 0 });
        if (pend('pl')) await K.setMark(id, 'bl4P', null); // trang từ chối, chưa cập nhật gì
        await K.setMark(id, 'bl4don', null);
        c.skip(`trang từ chối: “${clip(cau, 160)}” – mở lại Nhập đăng ký kiểm Điều kiện cấp giấy, Đăng ký lần đầu${coTh ? `, điền Thời hạn cho ${coTh} thửa` : ''}, rồi làm lại pháp lý`);
        return;
      }
      await markDone('pl');
      c.skip(`${what}${did ? ' – ' + did : ''}`);
    }
    // [app] cửa sổ pháp lý đã nạp dữ liệu của hồ sơ: tên biến động, hoặc cây “Thông tin sau biến động” có dòng Đơn đăng ký (trang nạp bằng một lần gọi máy chủ lúc mở)
    const KHONG_BD = /khong tim thay du lieu bien dong/;
    const plCo = () => {
      const t = (q) => norm(((plWin() || document).querySelector(q) || {}).textContent || '');
      const l = t('#lbTenLoaiBienDong');
      return (!!l && !/khong co (thong tin|du lieu)/.test(l)) || /don dang ky/.test(t('#treeGiayChungNhanSBD'));
    };
    const hopBD = () => {
      const d = K.pageDialog();
      return d && KHONG_BD.test(dlgAll(d)) ? d : null;
    };
    async function dongPl() {
      for (let n = 0; n < 4 && K.pageDialog(); n++) {
        const b = soleOk(K.pageDialog());
        if (!b) break;
        b.click();
        await K.waitUntil(() => !K.pageDialog(), 4000, alive);
        await K.sleep(400);
      }
      if (K.pageDialog()) throw new Error(`trang còn hiện hộp “${clip(dlgShow(K.pageDialog()))}” ở cửa sổ pháp lý`);
      if (plWin()) await closeBox(plWin(), NAME.pl, () => !plWin());
      await backToQt(() => !plWin(), 'đóng cửa sổ Cập nhật dữ liệu pháp lý');
    }
    // hộp “Không tìm thấy dữ liệu biến động của hồ sơ” = bước 2 chưa nhập → đặt lại để vòng sau mở Nhập đăng ký, nhập như bước 2 (donNhap2)
    async function plChuaNhap(c) {
      c.wait('trang báo “Không tìm thấy dữ liệu biến động của hồ sơ” – bấm Đồng ý, đóng cửa sổ…');
      await dongPl();
      const L = st().bl4L;
      if (st().bl4plOk || (L && L.k === 'pl')) {
        // trang đã báo pháp lý xong, hoặc vừa báo “đã tồn tại” (có dữ liệu) mà giờ hết dữ liệu → pháp lý đã vào: không nhập lại
        if (!st().bl4plOk) await K.setMark(id, 'bl4plOk', Date.now());
        await markDone('pl');
        c.skip('pháp lý của hồ sơ này đã cập nhật từ trước (nay không còn dữ liệu biến động) – làm tiếp');
        return;
      }
      const m = st().bl4n2;
      if (m && m.xong) throw new Error('đã nhập lại đơn như bước 2 (Hoàn tất xong) mà trang vẫn báo “Không tìm thấy dữ liệu biến động của hồ sơ” – bạn xem');
      if (pend('pl')) await K.setMark(id, 'bl4P', null);
      await K.setMark(id, 'bl4n2', m || { at: Date.now() });
      await K.setMark(id, 'bl4don', null);
      await K.setMark(id, 'bl4pl', null);
      c.skip('trang báo “Không tìm thấy dữ liệu biến động của hồ sơ” = bước 2 chưa nhập – mở Nhập đăng ký, nhập như bước 2 rồi làm lại pháp lý');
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
          await K.setMark(id, 'bl4plOk', Date.now());
          await markDone('pl');
          C.step(NAME.pl).ok(`trang đã báo “Cập nhật dữ liệu pháp lý thành công” (bấm lúc ${hhmm(p.at)})`);
          return;
        }
        if (p && recent(p)) throw pendErr(p, WHAT);
        await openTask('pl', NAME.pl, () => !!plWin());
      }
      // [app] chờ trang nạp dữ liệu của hồ sơ (hoặc hiện hộp) rồi mới quyết; cửa sổ mở sẵn mà trống, không còn hộp → mở lại để xem trang báo gì
      const p1 = pend('pl');
      if (!p1) {
        await K.waitUntil(() => !!K.pageDialog() || plCo(), 6000 * K.slowK(), alive);
        if (where0 !== 'qt' && !K.pageDialog() && !plCo()) {
          C.step(NAME.pl).skip('cửa sổ mở sẵn chưa có dữ liệu – đóng, mở lại xem');
          await dongPl();
          return taskPl('qt');
        }
      }
      const c = C.step('Cập nhật dữ liệu pháp lý: “Thực hiện”, “Đồng ý”');
      let t0 = 0;
      if (hopBD()) return plChuaNhap(c);
      // [app] chỉ xem (đơn mở ra trống): không có hộp trên → như luật cũ, pháp lý đã cập nhật, không bấm “Thực hiện”
      // [app] 03.12-16 (trang thật 23:08, TB 175; bạn: “Lưu kho không có dữ liệu vì chưa cập nhật pháp lý – phải thoát ra cập nhật pháp lý”): lần làm lại sau
      // Lưu kho 0 đơn (bl4tr.lai) thì KHÔNG coi đơn trống = pháp lý xong nữa – bấm “Thực hiện” thật; trang báo gì thì theo luật đã dạy (biến động / thời hạn / không có gì)
      // [app] 04.12-39 (bạn 04/12 17:3x, TB 4072: “Nhập đăng ký mà không có gì thì nhập thông tin vào cho tôi … bất cứ tb nào mà cập nhật pháp lý gặp cái này”):
      // mã trang VBDLIS chỉ hiện hộp “Không tìm thấy dữ liệu biến động của hồ sơ” SAU khi bấm “Thực hiện” + “Đồng ý” (KiemTraCapNhatDuLieuPhapLy) – mở cửa sổ
      // ra xem thì không bao giờ có hộp → trước đây đơn trống là coi pháp lý đã xong, hồ sơ đi tiếp mà Nhập đăng ký trống (TB 4072 17:35). Nay chỉ bỏ qua khi
      // ô “Đã xử lý” của pháp lý đã tích trên trang lúc mở đơn (pl 1); chưa tích / không rõ → bấm “Thực hiện” thật: trang báo “Không tìm thấy dữ liệu biến
      // động” → mở Nhập đăng ký, nhập như bước 2, Lưu, Hoàn tất rồi pháp lý lại (plChuaNhap → donNhap2); trang báo thành công → xong như thường
      if (!p1 && st().bl4tr && !st().bl4tr.lai && st().bl4tr.pl === 1 && !K.pageDialog()) {
        await dongPl();
        await markDone('pl');
        return c.skip('đơn trống, ô pháp lý đã tích trên trang – đã cập nhật pháp lý, làm tiếp');
      }
      if (where0 !== 'qt' && p1) {
        // lần trước đã bấm “Thực hiện”: trang còn xử lý / đang hỏi (của chính cú bấm đó) → chờ tiếp, không bấm lại
        if (plToast(p1.at) || K.pageWorking() || K.pageDialog()) t0 = p1.at;
        else if (recent(p1)) throw pendErr(p1, WHAT);
      }
      if (!t0) {
        if (!K.pageDialog()) await K.bl.xacNhan(C, x, 'Thực hiện – Cập nhật dữ liệu pháp lý'); // [app]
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
          if (KHONG_BD.test(t)) return plChuaNhap(c); // [app]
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
      await K.setMark(id, 'bl4plOk', Date.now()); // (1.22.27) pháp lý đã vào → hồ sơ này không bao giờ “Không giải quyết”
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
      // (1.22.29 – mã trang thật 03/12) máy chủ chấm “đã ký số” lúc tải file lên: được = fa-check, KHÔNG được = fa-uncheck (trước đây đọc thành “không rõ”)
      if (r.ky.querySelector('.fa-uncheck, .fa-times')) return false;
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
      for (let lan = 1; ; lan++)
        try {
          await K.uploadScanRow(row, file, c, stop, () => [row]);
          break;
        } catch (e) {
          if (e === DONE) break;
          if (e && e.kySoDlg) await gtKySo(e.kySoDlg, item);
          // (1.22.16 – trang thật 03/12: Chrome bị che, tải 1 file hơn 2 phút) chờ tải quá lâu → tải lại dòng này MỘT lần nữa (dòng vẫn chỉ có 1 tập tin)
          if (lan > 1 || !/chưa thấy tải xong/.test(String((e && e.message) || '')) || K.pageDialog() || !live()) throw e;
          c.wait('tải quá lâu – tải lại dòng này một lần nữa…');
          await K.sleep(1500);
        }
      if (!row.uploaded()) throw new Error(`dòng “${it.name}” chưa hiện tập tin sau khi tải lên`);
      await ghiTai(item.name || file.name, it.name); // [app] 04.12-2
      c.ok(`→ dòng “${it.name}”`);
    }
    // [app] 04.12-2 (bạn 04/12: “tôi muốn xem file đã tải lên app hay chưa chứ không phải xem trên web”): ghi tên file vừa tải lên VBDLIS (dòng, giờ)
    // vào dấu blUp của TB → app hiện ở khung TB (mục File) và cột File của bảng dữ liệu. Lưu xong (Cập nhật / Lưu kho) app tính theo dấu bl4gt / bl4lk
    async function ghiTai(ten, dong) {
      try {
        if (!ten) return;
        const cu = st().blUp && typeof st().blUp === 'object' ? st().blUp : {};
        const o = cu[ten] || {};
        const ds = [...new Set([...(Array.isArray(o.dong) ? o.dong : []), String(dong || '')].filter(Boolean))].slice(-6);
        await K.setMark(id, 'blUp', { ...cu, [ten]: { at: Date.now(), dong: ds, b: 4 } });
      } catch (e) {}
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
      if (gtComplete(want)) await K.bl.xacNhan(C, x, 'Cập nhật – Giấy tờ đính kèm'); // [app] chờ xong vẫn kiểm lại đủ dòng ở dưới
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
    // (1.22.29) dòng giấy tờ của TB mà VBDLIS chưa chấm “Đã ký số” (tên dòng)
    const gtChuaKy = (want) =>
      want
        .filter((it) => {
          const r = one(gtNamed(it.name));
          return !!r && r.hasFile() && kyOf(r) === false;
        })
        .map((it) => it.name);
    let gtLaiKy = false;
    // [app] 04.12-12 (bạn 04/12 sáng: “Cho xóa cả dòng” – “bấm xoá xong ghi lại chứ không phải bấm xoá tệp tin”; trang thật 04/12: VBDLIS từ chối “Xóa tệp”
    // với bản có sẵn chưa ký số – “Xóa tập tin không thành công” – nên Lưu kho bị từ chối và Kết ISO “Không giải quyết” cũng bị chặn “CHƯA LƯU KHO HỒ SƠ QUÉT”).
    // Dòng có sẵn bản CHƯA ký số → bấm “Xóa” của CẢ DÒNG (mã trang: hỏi “Bạn có thật sự muốn xóa thành phần hồ sơ này hay không?” → Đồng ý →
    // DangKyAjax.DeleteGiayToDinhKem, máy chủ xóa ngay, báo “Xóa thành công!”), rồi ghi lại dòng cùng tên (gõ tên → “+”) và tải bản đã ký ở mục 2.
    // Không bấm “Xóa tệp”. Chỉ khi: đúng một dòng của TB, trang ghi chưa ký số, bản đã ký có trong thư mục TB; mỗi dòng một lần (dấu bl4xoaD)
    async function gtXoaCu(it, item) {
      const c = C.step(`Giấy tờ đính kèm: dòng “${it.name}” có sẵn bản CHƯA ký số – bấm “Xóa” cả dòng, ghi lại dòng`);
      const live = () => one(gtNamed(it.name));
      const r = live();
      if (!r || !r.hasFile() || kyOf(r) !== false) throw new Error(`dòng “${it.name}” vừa đổi – tiện ích không bấm “Xóa”`);
      const cu = +(st().bl4xoaD || {})[it.k] || 0;
      if (cu && !(+st().dat > cu)) {
        const L0 = st().bl4xoaL;
        throw new Error(`dòng “${it.name}” đã bấm “Xóa” cả dòng một lần (lúc ${hhmm(cu)})${L0 && L0.k === it.k && L0.d && L0.loi ? ` – ${L0.loi}` : ''}; tiện ích không xóa lần nữa – bạn xem dòng này trên VBDLIS rồi đổi TB sang Bước 4`);
      }
      const truoc = r.tr.querySelector('input[name="laGiayToHoSoKyTruoc"]');
      if (truoc && String(truoc.value || '').trim()) throw new Error(`dòng “${it.name}” là giấy tờ ký trước của VBDLIS – tiện ích không xóa`);
      if (!item || !/_signed|\.DDK|\.TBXN/i.test(item.name || '') || !(await K.bl.blob(item))) throw K.bl.wait(`không đọc được bản đã ký của dòng “${it.name}” trong thư mục TB`);
      const nut = one([...r.tr.querySelectorAll(BTN)].filter((b) => shown(b) && own(b) && (/^btnxoathanhphanhoso$/i.test(b.id || '') || btnText(b) === 'xoa')));
      if (!nut) throw new Error(`không thấy (đúng một) nút “Xóa” của cả dòng “${it.name}”`);
      if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “Xóa”');
      await mustCv2('Xóa');
      await K.setMark(id, 'bl4xoaD', { ...(st().bl4xoaD || {}), [it.k]: Date.now() });
      C.stopIf();
      K.clickPage(nut);
      // hộp “Bạn có thật sự muốn xóa thành phần hồ sơ này hay không?” (dòng chưa lưu: “Tập tin đã tải lên chưa được lưu. Bạn có muốn tiếp tục xóa?”) – đúng câu đó mới Đồng ý
      const hoiXoa = () => {
        const d = K.pageDialog();
        return d && /that su muon xoa thanh phan ho so nay|tap tin da tai len chua duoc luu.{0,40}tiep tuc xoa/.test(dlgAll(d)) ? d : null;
      };
      let daDongY = false;
      let hopKhac = '';
      const t0 = Date.now();
      const xoaHong = async (loi) => {
        await K.setMark(id, 'bl4xoaL', { k: it.k, at: Date.now(), loi, d: 1 });
        return new Error(`bấm “Xóa” cả dòng “${it.name}”: ${loi} – không thay được bản chưa ký số`);
      };
      for (;;) {
        C.stopIf();
        const bad = K.toastsSince(t0).find((y) => /xoa .{0,20}khong thanh cong|khong thanh cong|khong duoc phep|khong co quyen/.test(y.text || '') || K.toastBad(y));
        if (bad) throw await xoaHong(`VBDLIS báo “${clip(bad.raw || bad.text, 160)}”`);
        if (!gtNamed(it.name).length && gtRows() && !K.pageDialog()) break;
        const d = hoiXoa();
        if (d && !daDongY) {
          const ok = one(d.buttons.filter((b) => /^(dong y|co|ok)$/.test(btnText(b))));
          if (!ok) throw new Error('hộp hỏi xóa thành phần hồ sơ không có (đúng một) nút Đồng ý');
          daDongY = true;
          ok.click();
        } else if (!d && K.pageDialog()) {
          hopKhac = clip(dlgShow(K.pageDialog()), 160);
          await dlgOther('sau khi bấm “Xóa” cả dòng');
        }
        if (Date.now() - t0 > 30000 * K.slowK())
          throw await xoaHong(daDongY ? 'đã bấm “Đồng ý” ở hộp hỏi xóa mà 30 giây dòng vẫn còn (VBDLIS không xóa, không báo gì)' : hopKhac ? `trang hiện hộp “${hopKhac}”, dòng vẫn còn` : 'không thấy hộp hỏi “Bạn có thật sự muốn xóa thành phần hồ sơ này…”, dòng vẫn còn');
        await K.sleep(400);
      }
      c.ok('VBDLIS đã xóa dòng – ghi lại dòng, tải bản đã ký');
      await gtAdd(it);
      const r2 = live();
      if (!r2) throw new Error(`ghi lại dòng “${it.name}” xong mà không thấy (đúng một) dòng đó`);
      if (r2.hasFile()) throw new Error(`dòng “${it.name}” vừa ghi lại đã có tập tin – tiện ích không tải đè`);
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
      const coSan = want.filter((it) => {
        const r = one(gtNamed(it.name));
        return !!r && r.hasFile();
      }).length; // (1.22.29) dòng đã có tập tin từ trước khi tiện ích tải lên
      // [app] 04.12-5 (1.22.32) dòng có sẵn tập tin CHƯA ký số (bản trên máy chủ) → thay bản đã ký ở mục 2. Cửa sổ mở dở → đóng (không lưu), mở lại từ Quy trình mới kết luận
      const cuKy = coSan ? want.filter((it) => gtChuaKy([it]).length) : [];
      if (cuKy.length && !fresh && !p) {
        c.ok(`dòng ${cuKy.map((it) => `“${it.name}”`).join(', ')} chưa ký số – đóng (không lưu), mở lại để xem bản trên VBDLIS`);
        await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
        await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
        return;
      }
      if (cuKy.length && fresh && p) await K.setMark(id, 'bl4P', null); // lần “Cập nhật” trước đã lưu bản chưa ký → được bấm lại sau khi thay
      if (fresh && !cuKy.length && gtComplete(want)) {
        const chua = gtChuaKy(want);
        await K.setMark(id, 'bl4ky', { at: Date.now(), coSan, tai: 0, chua });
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
      const need = want.filter((it) => !one(gtNamed(it.name)).hasFile() || (fresh && cuKy.includes(it)));
      if (need.length) {
        let fs = await signedOf();
        let lack = need.filter((it) => !itemOf(fs, it.k));
        if (lack.length && typeof K.bl.requeue === 'function' && (await K.bl.requeue(x))) {
          fs = await signedOf(); // [app] 04.12-6: file của TB đã bị bỏ khỏi hàng chờ ở lần trước → đưa lại
          lack = need.filter((it) => !itemOf(fs, it.k));
        }
        if (lack.length) {
          await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
          await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
          throw lackErr(fs, lack);
        }
        const armed = await K.send({ type: 'vbdlis-arm-file' });
        if (!armed || !armed.ok || !armed.result || !armed.result.ok)
          throw new Error(`không cài được phần đưa file vào trang (${(armed && armed.error) || 'lỗi không rõ'}) – bạn tự bấm “Tải lên” chọn file đã ký số`);
        for (const it of need) if (one(gtNamed(it.name)).hasFile()) await gtXoaCu(it, itemOf(fs, it.k)); // [app] 04.12-5 (1.22.32)
        for (const it of need) await gtUpload(it, itemOf(fs, it.k));
        // (1.22.29 – trang thật 03/12, TB 11125: file có chữ ký số hợp lệ mà Lưu kho báo “chưa được ký số”) dòng VỪA tải mà trang chưa chấm “Đã ký số”
        // → đóng cửa sổ (không lưu), mở lại, tải lại MỘT lần
        const moi = gtChuaKy(need);
        if (moi.length && !gtLaiKy) {
          gtLaiKy = true;
          const ck = C.step('Giấy tờ đính kèm: cột “Đã ký số”');
          await closeBox(gtWin(), 'Danh sách giấy tờ đính kèm hồ sơ', () => !gtWin());
          await backToQt(() => !gtWin(), 'đóng cửa sổ Giấy tờ đính kèm');
          ck.skip(`trang chưa chấm ${moi.length} dòng (${moi.join(', ')}) – đã đóng (không lưu), tải lại một lần nữa`);
          return;
        }
      }
      {
        const chua = gtChuaKy(want);
        await K.setMark(id, 'bl4ky', { at: Date.now(), coSan, tai: need.length, chua });
        if (chua.length) note(`⚠ cột “Đã ký số” chưa tích ở dòng ${chua.map((n) => `“${n}”`).join(', ')} – Lưu kho có thể bị VBDLIS từ chối`);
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
    // [app] 03.12-17 (trang thật 23:13, TB 3700): Lưu kho có 2 đơn, chưa chọn đơn nào → “+” ẩn mãi. Mã trang VBDLIS (danhsachdangkyv2) chỉ tự chọn khi có
    // ĐÚNG 1 đơn; nhiều đơn thì phải bấm chọn một đơn, “+” mới hiện (theo đơn đó). 🤖 chọn: Mã đơn đúng số biên nhận của TB, không phải đơn lịch sử
    // (biểu tượng cam) / chuyển đổi thế chấp, rồi đơn trên cùng; đơn đó đã có hồ sơ quét thì thử đơn kế tiếp. Trả { plus, cau } hoặc null
    // [app] 04.12-39 tiep: đã lưu hồ sơ quét cho một đơn → chọn đơn KHÁC có Mã đơn đúng số biên nhận (không phải đơn lịch sử) chưa có hồ sơ quét; hết → null
    async function lkChonDon(c2, tiep) {
      const b0 = lkBoxAny() || lkWin() || document;
      const items = [...b0.querySelectorAll('#lstDonDangKy .dondangky-item')];
      if (items.length < 2 || (!tiep && items.some((it) => it.classList.contains('selected')))) return null;
      const want = K.bl.soKey(K.bl.soOf(x));
      const val = (it, re) => {
        for (const li of it.querySelectorAll('li')) {
          const nm = li.querySelector('.name');
          if (nm && re.test(norm(nm.textContent || ''))) return ((li.querySelector('.value') || li).textContent || '').replace(/\s+/g, ' ').trim();
        }
        return '';
      };
      const ngay = (s) => {
        const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D+(\d{1,2}):(\d{2}))?/.exec(s || '');
        return m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)).getTime() : 0;
      };
      const ds = items.map((it, i) => {
        const ma = val(it, /^ma don/);
        const so = ma.replace(/\D/g, '');
        const icc = [...it.querySelectorAll('i')].map((ic) => String(ic.className || '')).join(' ');
        return {
          it,
          i,
          ma,
          // [app] 04.12-39: số kiểu “KH 2959.07498.…” có khóa chữ (KH2959.…) – so theo khóa của Mã đơn, không chỉ chữ số
          khop: (so && want && so === want) || (ma && want && K.bl.soKey(ma) === want) ? 2 : want && String(it.textContent || '').replace(/\D/g, '').includes(want) ? 1 : 0,
          cu: /orange|fa-clone|green/.test(icc) || /\bcdtc\b/.test(norm(it.textContent || '')) ? 1 : 0,
          ngay: ngay(val(it, /^ngay dang ky/)),
        };
      });
      // (bạn 03/12 23:37, ảnh TB 3700: 2 đơn cùng Mã đơn, thửa nằm ở đơn trên – “bấm vào cái trên rồi nhập vào”) → ngang nhau thì đơn TRÊN CÙNG trước
      ds.sort((a, b) => b.khop - a.khop || a.cu - b.cu || a.i - b.i);
      const lb = (d) => `đơn ${d.i + 1}/${items.length}${d.ma ? ` (Mã đơn ${d.ma})` : ''}${d.cu ? ' – đơn lịch sử' : ''}`;
      const coHsq = [];
      for (const d of ds) {
        if (tiep && (d.khop !== 2 || d.cu)) continue; // [app] 04.12-39
        if (!d.khop && ds.some((y) => y.khop) && !st().bl4lkX) break; // 03.12-18: trang đã báo đơn chưa lưu kho → xét mọi đơn
        if (tiep && d.it.classList.contains('selected') && lkRecs()) {
          coHsq.push(`${lb(d)}: ${lkRecs()} hồ sơ quét`);
          continue;
        }
        c2.wait(tiep ? `Lưu kho có ${items.length} đơn cùng số biên nhận – 🤖 bấm chọn ${lb(d)} xem đã có hồ sơ quét chưa…` : `Lưu kho có ${items.length} đơn, chưa chọn đơn nào – 🤖 bấm chọn ${lb(d)}…`);
        // danh sách hồ sơ quét của đơn đang hiện trước cú bấm – phải chờ trang đổi sang đơn vừa chọn rồi mới đếm (giả lập 03.12-18 bắt được: đếm nhầm đơn cũ)
        const lsig = () => {
          const l = (lkBoxAny() || document).querySelector('#lstHoSoQuet');
          return l && l.querySelector('.empty, .hosoquet-item') ? `${l.querySelectorAll('.hosoquet-item').length}#${(l.textContent || '').length}` : '';
        };
        const sig0 = lsig();
        if (!d.it.classList.contains('selected')) K.clickPage(d.it);
        await K.waitUntil(() => d.it.isConnected && d.it.classList.contains('selected'), 8000 * K.slowK(), alive);
        if (!d.it.classList.contains('selected')) continue;
        const tc = Date.now();
        let plus = null;
        let prev = '';
        await K.waitUntil(
          () => {
            plus = visIn('#btnAddHoSoQuet', lkBoxAny() || document) || visIn('#btnAddHoSoQuet');
            const cur = plus && !K.pageWorking() ? lsig() : '';
            const ok = !!cur && cur === prev && (cur !== sig0 || Date.now() - tc > 2500);
            prev = cur;
            return ok;
          },
          20000 * K.slowK(),
          alive
        );
        if (!plus) continue;
        await K.sleep(400);
        const n = lkRecs();
        if (n) {
          coHsq.push(`${lb(d)}: ${n} hồ sơ quét`);
          continue;
        }
        return { plus, cau: tiep ? `Lưu kho có ${items.length} đơn cùng số biên nhận – ${lb(d)} chưa có hồ sơ quét, 🤖 thêm như đơn trước` : `Lưu kho có ${items.length} đơn, chưa đơn nào được chọn – 🤖 đã chọn ${lb(d)}, chưa có hồ sơ quét` };
      }
      if (tiep) return null;
      // [app] 04.12-39: đang thêm hồ sơ quét lần lượt cho các đơn cùng số biên nhận (dấu bl4lkN) mà đơn nào cũng có rồi → Lưu kho xong
      if (coHsq.length && st().bl4lkN) return { du: true, cau: `mọi đơn cùng số biên nhận đã có hồ sơ quét (${coHsq.join('; ')})` };
      if (coHsq.length)
        throw new Error(
          `Lưu kho có ${items.length} đơn, đơn khớp số biên nhận nào cũng đã có hồ sơ quét (${coHsq.join('; ')}) – tiện ích không thêm hồ sơ quét thứ hai; bạn xem`
        );
      return null;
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
    // (1.22.29) VBDLIS từ chối Lưu kho vì tập tin chưa được chấm “Đã ký số” (KHÔNG lưu gì): Đồng ý, bỏ dấu đã bấm, đóng cửa sổ, báo đúng chữ của trang + dòng nào.
    // Trước đây để hộp mở → 🤖 chạy lại, bấm “Cập nhật” lần 2 rồi báo “bấm 2 lần” – mất lý do thật
    async function lkKySo(d) {
      const cau = dlgShow(d);
      const ok = soleOk(d);
      const ky = st().bl4ky;
      const chua = ky && Array.isArray(ky.chua) ? ky.chua : [];
      const vi = `VBDLIS không nhận hồ sơ quét: “${cau}”${chua.length ? ` – dòng chưa có dấu “Đã ký số”: ${chua.join(', ')}` : ''}`;
      if (!ok) throw new Error(`${vi} – hộp có câu hỏi / nhiều nút, bạn xem (tiện ích không bấm lại)`);
      ok.click();
      await K.waitUntil(() => !kySoDlg(), 5000, alive);
      if (pend('lk')) await K.setMark(id, 'bl4P', null);
      try {
        await lkCloseAll();
      } catch (e) {
        C.stopIf();
      }
      // [app] 04.12-5 (1.22.32) đủ file đã ký của TB trong thư mục TB → làm lại Giấy tờ đính kèm MỘT lần (thay dòng chưa ký số), không ⏸. Đã lỡ chốt
      // “Không giải quyết” vì chính lỗi Lưu kho này (kgCuoi) → bỏ chốt đó: Kết ISO “Không giải quyết” cũng bị trang chặn khi chưa Lưu kho
      if (!kieuVy && !(+st().bl4gtL > (+st().dat || 0))) {
        let fs = await signedOf();
        // [app] 04.12-6: file của TB đã bị bỏ khỏi hàng chờ sau lần Giấy tờ đính kèm trước → đưa lại (file vẫn trong thư mục TB)
        if (!wantRows().every((it) => itemOf(fs, it.k)) && typeof K.bl.requeue === 'function') {
          await K.bl.requeue(x);
          fs = await signedOf();
        }
        if (wantRows().every((it) => itemOf(fs, it.k))) {
          await K.setMark(id, 'bl4gtL', Date.now());
          await K.setMark(id, 'bl4gt', null);
          const G = st().bl4KG;
          if (G && G.cuoi && G.k === 'lk' && !isDone('iso')) await K.setMark(id, 'bl4KG', null);
          if (st().bl4E) await K.setMark(id, 'bl4E', null);
          if (st().bl4lkX) await K.setMark(id, 'bl4lkX', null); // [app] 04.12-6: Kết ISO “chưa lưu kho” đếm lại sau khi thay file
          C.step('Lưu kho bị từ chối vì chưa ký số').skip('file đã ký của TB có trong thư mục TB – mở lại Giấy tờ đính kèm, thay dòng chưa ký số');
          const e = new Error(vi);
          e.gtLai = true;
          throw e;
        }
      }
      throw new Error(`${vi} – bạn mở Giấy tờ đính kèm, tải lại dòng thiếu ✓ “Đã ký số”, rồi đổi TB sang Bước 4`);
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
          if (KY_SO.test(t)) await lkKySo(d); // (1.22.29)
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
      await K.bl.xacNhan(C, x, 'Cập nhật – Hồ sơ quét'); // [app] chờ xong vẫn kiểm lại các dòng tập tin ở dưới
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
        await ghiTai(item.name || file.name, it.name); // [app] 04.12-2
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
    // [app] 04.12-39 (bạn 04/12 17:3x, TB 4072 – Lưu kho 3 đơn cùng Mã đơn: “hồ sơ quét cái này lại có 3 cái bạn hãy điền cả ba cái cho tôi”): lưu xong hồ sơ
    // quét cho một đơn → còn đơn nào Mã đơn đúng số biên nhận (không phải đơn lịch sử) chưa có hồ sơ quét thì chọn đơn đó, thêm hồ sơ quét y như đơn trước
    // (cùng file); hết thì đóng Lưu kho như cũ. Trước đây chỉ thêm cho một đơn, đợi Kết ISO báo “CHƯA LƯU KHO” mới quay lại đơn kế tiếp
    async function lkXong(want) {
      const fin = kieuVy ? vyFinish : lkFinish;
      for (let n = 0; n < 8; n++) {
        C.stopIf();
        if (hsqWin() && !K.pageDialog()) await closeBox(hsqWin(), 'Hồ sơ quét', () => !hsqWin());
        if (!lkWin() || hsqWin() || K.pageDialog()) break;
        const b = lkBoxAny() || lkWin();
        if (b.querySelectorAll('#lstDonDangKy .dondangky-item').length < 2) break;
        const c2 = C.step('Lưu kho: đơn khác cùng số biên nhận');
        const cd = await lkChonDon(c2, true);
        if (!cd) {
          c2.ok(n ? `đã thêm hồ sơ quét cho ${n} đơn nữa – mọi đơn cùng số biên nhận đã có hồ sơ quét` : 'không còn đơn nào cùng số biên nhận thiếu hồ sơ quét');
          break;
        }
        if (pend('lk')) await K.setMark(id, 'bl4P', null); // cú “Cập nhật” của đơn trước đã lưu xong
        await K.setMark(id, 'bl4lkN', { n: (+(st().bl4lkN || {}).n || 0) + 1, at: Date.now() });
        if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “+”');
        K.clickPage(cd.plus);
        if (!(await K.waitUntil(() => !!hsqWin(), 40000 * K.slowK(), alive))) throw new Error('bấm “+” rồi 40 giây chưa thấy cửa sổ “Hồ sơ quét”');
        c2.ok(cd.cau);
        await K.sleep(400);
        if (kieuVy) await vyHsq();
        else {
          if (ttWin()) await ttResume();
          await chonDo(want);
          for (const it of want) await hsqLoai(it);
          await lkSave(want);
        }
      }
      return fin();
    }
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
            return lkXong(want); // [app] 04.12-39
          }
          // [app] như Việt Yên: hồ sơ đã có đủ 2 loại → không thêm hồ sơ quét thứ hai, làm tiếp
          if (kieuVy && vyDu(info)) {
            c.ok('hồ sơ đã có hồ sơ quét (Đơn đăng ký + Thông báo xác nhận) – không thêm nữa');
            return lkXong(want); // [app] 04.12-39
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
        let chonCau = ''; // [app] 03.12-17: nhiều đơn mà chưa chọn đơn nào → 🤖 chọn đơn
        if (!plus) {
          const cd = await lkChonDon(c2);
          if (cd && cd.du) {
            c2.ok(cd.cau); // [app] 04.12-39
            return kieuVy ? vyFinish() : lkFinish();
          }
          if (cd) ({ plus, cau: chonCau } = cd);
        }
        if (!plus) {
          // (1.22.3 – trang thật 01/12, TB 23 thửa: “nút có mà đang ẩn”, Danh sách đơn đăng ký chưa có đơn) Lưu kho còn tải thông tin đăng ký → chờ nút
          // “+” hiện (tối đa 60 giây); TB 8699 / 9585 vướng đúng chỗ này, chạy lại thì qua
          c2.wait('chờ trang hiện nút “+” (Lưu kho đang tải thông tin đăng ký)…');
          await K.waitUntil(() => !!(plus = visIn('#btnAddHoSoQuet', lkBoxAny() || document) || visIn('#btnAddHoSoQuet')), 60000 * K.slowK(), alive);
        }
        if (!plus)
          throw Object.assign(
            new Error(
              `${Math.round(60 * K.slowK())} giây không thấy nút “+” của khung Thông tin hồ sơ quét (${donList()}${document.querySelector('#btnAddHoSoQuet') ? '; nút có mà đang ẩn' : ''})`
            ),
            { khongDon: !(lkBoxAny() || document).querySelector('#lstDonDangKy .dondangky-item') } // (1.22.27)
          );
        if (await dlgAny()) throw new Error('trang đang hiện hộp hỏi – tiện ích không bấm “+”');
        K.clickPage(plus);
        if (!(await K.waitUntil(() => !!hsqWin(), 40000 * K.slowK(), alive))) throw new Error(`bấm “+” rồi 40 giây chưa thấy cửa sổ “Hồ sơ quét” (${donList()})`);
        c2.ok(chonCau || undefined);
        await K.sleep(400);
      } else if (p && where0 !== 'qt') {
        // làm tiếp ở cửa sổ Hồ sơ quét sau cú “Cập nhật” lần trước: đã có hồ sơ quét mới → xong; trang còn xử lý / đang hỏi → chờ tiếp;
        // không thì lần trước chưa lưu được → làm lại bên dưới (markP: tối đa 2 lần)
        if (lkRecs() > (p.recs0 || 0)) {
          C.step('Hồ sơ quét').ok(`lần “Cập nhật” lúc ${hhmm(p.at)} đã lưu`);
          return lkXong(want); // [app] 04.12-39
        }
        if (K.pageWorking() || K.pageDialog()) {
          await lkWait(C.step('Hồ sơ quét: chờ trang lưu'), p.at, p.recs0 || 0);
          return lkXong(want); // [app] 04.12-39
        }
      }
      if (kieuVy) {
        await vyHsq();
        return lkXong(want); // [app] 04.12-39
      } // [app]
      if (ttWin()) await ttResume();
      await chonDo(want);
      for (const it of want) await hsqLoai(it);
      await lkSave(want);
      return lkXong(want); // [app] 04.12-39
    }

    // =============== (5) Kết ISO (01/12 – Bắc Lũng: luôn tự Kết ISO như video, không theo ô “Tự Kết ISO” của Việt Yên) ===============
    const isoToast = (t0) => K.toastsSince(t0).some((t) => K.toastOk(t) && /ket iso/.test(t.text || ''));
    // Trạng thái “Đã kết ISO thành công” (ô chọn / nút tròn); không có ô Trạng thái → để mặc định
    const isoLab = (w, inp) => {
      const l = (inp.id && w.querySelector(`label[for="${CSS.escape(inp.id)}"]`)) || inp.closest('label');
      if (l) return norm(l.textContent);
      const nx = inp.nextSibling;
      return norm((nx && nx.textContent) || '') || norm((inp.nextElementSibling && inp.nextElementSibling.textContent) || '');
    };
    function isoPick(w) {
      const WANT = 'da ket iso thanh cong';
      const labelOf = (inp) => isoLab(w, inp);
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
          // [app] 03.12-18 (trang thật 23:26, TB 3700 – hồ sơ 2 đơn, 🤖 mới lưu kho cho 1 đơn): Kết ISO báo “… Thửa đất số … CHƯA LƯU KHO HỒ SƠ QUÉT”
          // → Kết ISO chưa làm: Đồng ý, đóng cửa sổ Kết ISO, bỏ dấu “Lưu kho xong”, về Lưu kho chọn đơn còn thiếu hồ sơ quét (lkChonDon), rồi Kết ISO lại; tối đa 2 lần
          if (/chua luu kho ho so quet/.test(t)) {
            const cau = clip(String(d.text || d.title || '').replace(/\s+/g, ' ').replace(/^[×x]\s*/, ''), 200);
            const lx = st().bl4lkX || {};
            const okb = soleOk(d) || d.buttons.find((b) => b.isConnected && /^(dong y|ok|dong)$/.test(btnText(b)));
            if (okb) okb.click();
            await K.sleep(800);
            // [app] 04.12-6 (trang thật 01:09, TB 2776): Kết ISO “Không giải quyết” cũng bị chặn khi chưa Lưu kho → chốt KGQ vì chính lỗi Lưu kho (kgCuoi)
            // không làm được: bỏ chốt (mỗi hồ sơ một lần, dấu bl4kgLk), về Lưu kho – bị từ chối vì chưa ký số thì thay file (lkKySo)
            const G0 = st().bl4KG;
            const kgLk = !!(G0 && G0.cuoi && G0.k === 'lk' && !(+st().bl4kgLk > (+st().dat || 0)));
            if (kgLk) {
              await K.setMark(id, 'bl4kgLk', Date.now());
              await K.setMark(id, 'bl4KG', null);
              await K.setMark(id, 'bl4E', null);
              await K.setMark(id, 'bl4lkX', null);
            } else if (G0) {
              // [app] 04.12-7: mọi kiểu chốt “Không giải quyết” (cả “mọi thửa đã tồn tại” – dấu không có cuoi, TB 3609 lúc 02:06 vẫn ra câu “quay lại Lưu kho 2 lần”)
              // [app] 04.12-6 (trang thật 01:26, TB 3609 – mọi thửa “đã tồn tại”, TB 2789 – Lưu kho đã thử): đang Kết ISO “Không giải quyết” thì luồng đi thẳng
              // Kết ISO, không Lưu kho → “quay lại Lưu kho” chỉ là vòng lặp (và trước đây còn ghi nhầm “đã Kết ISO”) → báo rõ: VBDLIS chặn, bạn Lưu kho / Kết ISO tay
              if (pend('iso')) await K.setMark(id, 'bl4P', null);
              await K.waitUntil(() => !K.pageDialog(), 5000, alive);
              throw new Error(
                `VBDLIS không cho Kết ISO “Không giải quyết” khi hồ sơ chưa Lưu kho hồ sơ quét (trang báo “${cau}”) – lý do không giải quyết: ${clip(String(G0.loi || ''), 160)}; tiện ích không Lưu kho được – bạn Lưu kho hồ sơ quét (hoặc tự Kết ISO) trên VBDLIS rồi đổi TB sang Bước 4`
              );
            } else if ((+lx.n || 0) >= 2) {
              if (pend('iso')) await K.setMark(id, 'bl4P', null); // [app] 04.12-6: trang đã từ chối rõ – không giữ dấu “đã bấm” (tránh ⏸ “chưa rõ” 30 phút)
              throw new Error(`Kết ISO: trang báo “${cau}” – đã quay lại Lưu kho ${lx.n} lần mà trang vẫn báo; bạn xem`);
            }
            if (!kgLk) await K.setMark(id, 'bl4lkX', { n: (+lx.n || 0) + 1, at: Date.now(), cau });
            await K.setMark(id, 'bl4lk', null);
            if (pend('iso')) await K.setMark(id, 'bl4P', null); // trang đã từ chối rõ cú bấm này – được bấm lại sau khi lưu kho đủ
            await K.waitUntil(() => !K.pageDialog(), 5000, alive);
            if (isoWin()) await closeBox(isoWin(), NAME.iso, () => !isoWin());
            await backToQt(() => !isoWin(), 'đóng Kết ISO (chưa lưu kho đủ)');
            c.skip(`trang báo “${cau}” – chưa Kết ISO; 🤖 về Lưu kho thêm hồ sơ quét cho đơn còn thiếu rồi Kết ISO lại`);
            return 'lk';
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
        let p = pend('iso');
        // [app] 04.12-6 (trang thật 01:17, TB 2711, 2776, 2787, 2790): bản trước gặp hộp “CHƯA LƯU KHO HỒ SƠ QUÉT” lần thứ 3 rồi ⏸ mà còn giữ dấu đã bấm
        // → trang đã từ chối rõ cú bấm đó: bỏ dấu, làm tiếp (không chờ 30 phút)
        const lx0 = st().bl4lkX;
        if (p && lx0 && (+lx0.n || 0) >= 2 && +p.at >= (+lx0.at || 0) && +p.at - (+lx0.at || 0) < 15 * 60000) {
          await K.setMark(id, 'bl4P', null);
          p = null;
        }
        // Kết ISO KHÔNG tích trước: ô “Đã xử lý” đã tích = trang đã Kết ISO (trang tự tích khi xong) – trừ khi trang đã báo “chưa được KẾT ISO” (bl4isoX)
        if (r.chk.checked && !st().bl4isoX) {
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
        const g = kgq(); // (1.22.27)
        if (g && !kgSo) {
          // làm tiếp ở cửa sổ Kết ISO mở sẵn: chưa đọc số biên nhận của hồ sơ này → về Quy trình kiểm rồi mở lại
          await closeBox(w, NAME.iso, () => !isoWin());
          return backToQt(() => !isoWin(), 'đóng cửa sổ Kết ISO');
        }
        const ci = C.step(g ? 'Kết ISO: “Không giải quyết”' : 'Kết ISO: Trạng thái');
        ci.ok(g ? await isoKgq(g) : isoPick(w));
        await K.bl.xacNhan(C, x, g ? 'Thực hiện – Kết ISO “Không giải quyết”' : 'Thực hiện – Kết ISO'); // [app]
        if (isoWin() !== w || (await dlgAny())) throw new Error('cửa sổ “Kết ISO” vừa đổi / trang đang hiện hộp hỏi – tiện ích không bấm “Thực hiện” Kết ISO'); // [app]
        if (g) await isoKgq(g); // [app] “Chạy có xác nhận”: chờ bạn có thể lâu → đọc lại đủ ba ô
        const go = btn1(isoWin(), /^thuc hien$/);
        if (!go) throw new Error('không thấy (đúng một) nút “Thực hiện” của cửa sổ Kết ISO');
        await mustCv2('Thực hiện – Kết ISO');
        await markP('iso', WHAT);
        t0 = Date.now();
        C.stopIf();
        K.clickPage(go);
      }
      if ((await isoWait(t0)) === 'lk') return; // [app] 04.12-6: chưa Kết ISO (về Lưu kho) – không ghi “đã Kết ISO”
      if (kgq()) {
        try {
          K.setEvt(`⚠ TB <b>${K.esc(id)}</b>: đã Kết ISO <b>“Không giải quyết”</b> – ${K.esc(kgq().loi)}. 🤖 chuyển tiếp rồi Trả hồ sơ.`, true);
          K.log0(`⚠ TB ${id}: Kết ISO “Không giải quyết” – ${kgq().loi}`);
        } catch (e) {}
      }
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
      return fwd5();
    }
    // [app] 03.12-14 (trang thật 22:44, TB 4072 – hồ sơ nhận theo tên, ô “Đã xử lý” của Kết ISO đã tích sẵn): bấm “Thực thi” mà trang báo “Hồ sơ chưa được
    // KẾT ISO” → chưa chuyển: bỏ dấu “đã bấm Thực thi”, đóng cửa sổ chọn người, Kết ISO dù ô đã tích (dấu bl4isoX), rồi chuyển lại. Mỗi hồ sơ một lần
    async function fwd5() {
      try {
        return await K.bl.forward(C, x, { step: 5 });
      } catch (e) {
        if (st().bl4isoX || !/chua duoc ket iso/.test(norm(String((e && e.message) || e)))) throw e;
        await K.setMark(id, 'fwd', null);
        await K.setMark(id, 'bl4isoX', Date.now());
        await K.setMark(id, 'bl4iso', null);
        if (pend('iso')) await K.setMark(id, 'bl4P', null);
        throw new Error('trang báo “Hồ sơ chưa được KẾT ISO” khi chuyển bước 5 – chưa chuyển; 🤖 đóng cửa sổ chọn người, Kết ISO (dù ô “Đã xử lý” đã tích) rồi chuyển lại');
      }
    }

    // (1.22.20 – bạn 03/12: “chưa làm từng bước mà đã tích đã xử lý”) tích “Đã xử lý” các tác vụ ĐÃ LÀM XONG (có dấu) mà trang chưa tích; tác vụ chưa làm
    // không đụng. Trước đây tích pháp lý / giấy tờ / lưu kho trước rồi mới mở (như video) – dừng giữa chừng là hồ sơ trông như đã xong
    async function tichXong() {
      for (const [k, kind] of [
        ['don', 'nhap'],
        ['pl', 'pl'],
        ['gt', 'gt'],
        ['lk', 'lk'],
      ]) {
        if (!isDone(k)) continue;
        const r = rowOf(await qtNow(), kind);
        if (r && r.chk && !r.chk.checked) await tickRow(r, NAME[k]);
      }
    }

    // ===== (1.22.27 – bạn 03/12: “ở bước 4 mà làm mãi không được hãy tích hết vào rồi kết iso là không giải quyết và ghi rõ lỗi vào đó”) =====
    // CHỈ khi lỗi của CHÍNH hồ sơ (trang nói rõ: thửa / đơn đã tồn tại, bị trùng, thế chấp, tranh chấp…; mọi thửa đã tồn tại) và đã thử LOI_MAX lần:
    // tích 4 ô “Đã xử lý”, Kết ISO “Không giải quyết” + “Bỏ qua kiểm tra cập nhật pháp lý” + Ghi chú ghi lỗi → Chuyển tiếp → (bước 5) Trả hồ sơ.
    // Lỗi mạng, trang chậm, thiếu file, lỗi tiện ích, câu không rõ: như cũ (⏸). Kết ISO khó rút lại nên:
    //   • đã thấy pháp lý cập nhật xong (bl4plOk) hoặc đơn đã thành trống sau pháp lý → không bao giờ “Không giải quyết”
    //   • phải đọc được Số biên nhận của hồ sơ đang mở và đúng TB
    //   • 5 hồ sơ liền đều “Không giải quyết” (không hồ sơ nào xong bình thường, bạn không đổi tay TB nào ở giữa) → ⏸, có thể lỗi chung
    // Dấu: bl4L { k, n, loi, at } số lần; bl4KG { k, n, loi, ghi, at } đã chốt “Không giải quyết”; bl4tr { at, pl } đơn trống, pl = ô pháp lý lúc đó (0 = chưa tích)
    const LOI_MAX = 3;
    const KG_LIEN = 5;
    const KG_DON_TRONG = false; // đơn trống + Lưu kho 0 đơn: CHƯA thử được → để ⏸ (trang chậm cũng ra như vậy); thử xong mới đổi thành true
    let kgSo = false; // lượt này đã đọc đúng số biên nhận của hồ sơ
    let donKq = '';
    const donBo = () => {
      const s = st();
      // [app] 04.12-15 (bạn: “2574 nó không vào nhập đăng ký để nhập thông tin thì sao mà qua được”): bl4mo = bạn chọn “Bước 4 – làm lại” → mở lại “Nhập đăng ký”
      return !!s.bl2lt && !s.bl2tr && !s.bl4add && !s.bl4tr && !s.bl4L && !s.bl4mo && !pend('don') && !(s.bl4bo && s.bl4bo.lai) && !nhap2() && !plSua();
    }; // [app]
    let donHop = ''; // [app] câu của hộp trang hiện lúc mở đơn lần vừa rồi
    const kgq = () => (st().bl4KG && typeof st().bl4KG === 'object' ? st().bl4KG : null);
    // [app] 04.12-14 (bạn 04/12 07:2x: “không được kết iso (không giải quyết) khi đã có hướng giải quyết” – “giờ kết iso không giải quyết chỉ được cho thửa
    // đất đã tồn tại hết thôi, còn đâu cho vào tạm hoãn hết”; trang thật 07:10, TB 2574 bị Kết ISO “Không giải quyết” theo chốt cũ vì “Xóa tệp”). Chỉ còn
    // MỘT trường hợp Kết ISO “Không giải quyết”: mọi thửa của hồ sơ đều “Thửa đất đã tồn tại”. Lỗi khác (vướng 3 lần, pháp lý từ chối, thời hạn, giấy tờ…)
    // → ⏸ như mọi lỗi. Chốt cũ còn treo (chưa bấm Kết ISO) mà không phải lý do này → bỏ chốt, làm lại bình thường (lỗi thì ⏸)
    const kgHetThua = (G) => !!G && (G.het === 1 || /thửa đất đã tồn tại \(cả \d+ thửa/i.test(String(G.loi || '')));
    // câu trang báo “Thửa đất … đã tồn tại” có nói tới MỌI thửa của TB (hồ sơ một thửa: câu nói thửa đã tồn tại là đủ)
    const cauHetThua = (s) => {
      const t = norm(s);
      if (!/thua[^?]{0,120}da ton tai/.test(t)) return false;
      const ths = (x.thua || []).filter((y) => y && y.soThua);
      if (!ths.length) return false;
      if (ths.length === 1) return true;
      return ths.every((y) => new RegExp(`(^|[^0-9])0*${idN(y.soThua)}([^0-9]|$)`).test(t));
    };
    // câu trang báo nằm trong lỗi (hộp / thông báo của VBDLIS); lỗi do tiện ích tự nói → ''
    const cauTrang = (e) => {
      const m = String((e && e.message) || '');
      const g = /\(hộp ghi: ([\s\S]*)\)\s*$/.exec(m) || /trang (?:hiện hộp|hỏi \/ báo|báo) “([^”]+)”/.exec(m);
      return g ? clip(g[1].replace(/[×✕✖]/g, ' ').replace(/^\s*(thông báo|lỗi)\s*:?\s+/i, '').replace(/!(?=\S)/g, '! '), 200) : '';
    };
    const KY_THUAT =
      /he thong|may chu|ket noi|\bmang\b|phien (lam viec|dang nhap)|dang nhap|thu lai|qua thoi gian|\b(co|gap|xay ra|bi) loi\b|ky so|khong co quyen|chua duoc (phan|cap) quyen|captcha|nguoi may|vui long|chua (nhap|chon)|bat buoc|khong gian/;
    const laLoiHoSo = (s) => {
      const t = norm(s);
      if (!t || /lich su|tap tin|\bfile\b|\btep\b|giay to tuy than/.test(t)) return false;
      if (/\b(thua|don dang ky|giay chung nhan)\b[^?]{0,80}\bda ton tai\b/.test(t)) return true;
      return /\b(thua|to ban do|don dang ky|giay chung nhan|chu su dung|bien dong)\b/.test(t) && /\b(khong ton tai|bi trung|trung voi|the chap|tranh chap|ngan chan)\b/.test(t) && !KY_THUAT.test(t);
    };
    async function dungSo() {
      const want = K.bl.soKey(K.bl.soOf(x));
      let so = '';
      try {
        so = typeof K.bl.soHere === 'function' ? K.bl.soKey((await K.bl.soHere()) || '') : '';
      } catch (e) {}
      return !!want && so === want;
    }
    // đóng các cửa sổ tác vụ đang mở (KHÔNG lưu) → về Quy trình xử lý
    async function veQt() {
      for (let n = 0; n < 4 && (await dlgAny()); n++) {
        try {
          await dlgStep(AUTO_DLG, 'đóng cửa sổ');
        } catch (e) {
          C.stopIf();
        }
        await K.sleep(500);
      }
      if (await dlgAny()) throw new Error('trang còn hiện hộp hỏi / thông báo');
      if (ttWin() || chonWin() || hsqWin() || lkWin()) await lkCloseAll();
      if (gtWin()) await closeBox(gtWin(), NAME.gt, () => !gtWin());
      if (plWin()) await closeBox(plWin(), NAME.pl, () => !plWin());
      if (winOf(WIN.thua)) {
        await closeTop(THUA_SRC, () => !winOf(WIN.thua), 'thửa đất');
        await K.waitUntil(() => !!winOf(WIN.don) || !!K.qtModal(), 10000, alive);
      }
      if (winOf(WIN.don)) await donClose();
      await backToQt(() => !gtWin() && !plWin() && !winOf(WIN.don) && !winOf(WIN.thua), 'đóng cửa sổ tác vụ');
    }
    // 5 hồ sơ bước 4 gần nhất đều “Không giải quyết” (tính từ lần bạn đổi tay Trạng thái gần nhất, trong 6 giờ). (1.22.30 – trang thật 03/12: 7593, 7703, 7711
    // bị dừng oan) hồ sơ nào cập nhật pháp lý được (bl4plOk, kể cả đang chờ file) = trang không lỗi chung → đếm lại từ đó
    const kgLien = () => {
      const all = Object.values(S.stage || {}).filter((s) => s && typeof s === 'object');
      const moc = Math.max(Date.now() - 6 * 3600 * 1000, ...all.map((s) => Math.max(+s.dat || 0, +s.bl4plOk || 0)));
      const l = all.filter((s) => +s.bl4iso > moc).sort((a, b) => b.bl4iso - a.bl4iso).slice(0, KG_LIEN);
      return l.length === KG_LIEN && l.every((s) => s.bl4KG);
    };
    // [app] 03/12 20:43 (trang thật, TB 3621): Lưu kho không có đơn nào mà lúc nãy 🤖 bỏ qua đơn + pháp lý vì thấy đơn trống, ô pháp lý khi đó CHƯA tích →
    // đóng Lưu kho (chưa thêm gì), làm lại từ “Nhập đăng ký” MỘT lần. Vẫn vậy → như cũ (⏸)
    async function donLai(k, e) {
      const tr = st().bl4tr;
      const bo = st().bl4bo;
      if (!e || S.stopReq || e.captcha || e.blWait || st().bl4plOk || st().bl2tr || kgq()) return false;
      // đã bỏ mở lại đơn (bl4bo) mà trang từ chối cập nhật pháp lý, hoặc Lưu kho không có đơn → mở đơn, lưu lại rồi làm lại pháp lý, một lần
      const moDon = !!bo && !bo.lai && ((k === 'pl' && laLoiHoSo(cauTrang(e))) || (k === 'lk' && !!e.khongDon && !pend('lk')));
      if (moDon) {
        const c1 = typeof C.cur === 'function' ? C.cur() : null;
        if (c1 && c1.l && (c1.l.icon === '⏳' || c1.l.icon === '⏸')) c1.bad(clip(e.message, 220));
        const cm = C.step(k === 'pl' ? 'Trang chưa cho cập nhật pháp lý' : 'Lưu kho không có đơn nào');
        await veQt();
        await K.setMark(id, 'bl4bo', { ...bo, lai: Date.now() });
        await K.setMark(id, 'bl4don', null);
        await K.setMark(id, 'bl4pl', null);
        if (pend('pl')) await K.setMark(id, 'bl4P', null); // trang đã báo lỗi rõ cho cú bấm đó
        cm.skip('mở “Nhập đăng ký” xem và lưu lại đơn một lần, rồi làm lại pháp lý');
        return true;
      }
      // Lưu kho 0 đơn mà ô pháp lý chỉ được tích vì trang từ chối (bl4plL) → làm lại pháp lý một lần; vẫn vậy → lỗi kèm câu trang đòi
      const plL = st().bl4plL;
      if (k === 'lk' && e.khongDon && plL && !pend('lk')) {
        if (!plL.lai && !plL.sua) {
          const cl = C.step('Lưu kho không có đơn nào');
          await veQt();
          await K.setMark(id, 'bl4plL', { ...plL, lai: Date.now() });
          await K.setMark(id, 'bl4pl', null);
          cl.skip(`lúc cập nhật pháp lý trang báo “${clip(plL.loi, 140)}” – làm lại pháp lý một lần`);
          return true;
        }
        e.message = `pháp lý chưa cập nhật được nên Lưu kho không có đơn – VBDLIS đòi: “${plL.loi || '?'}”${hanCau()}`;
        return false;
      }
      // [app] 03.12-13: bỏ điều kiện “ô pháp lý lúc đó chưa tích” – ô có thể do chính 🤖 tích (TB 175); làm lại thì cửa sổ pháp lý quyết định
      if (k !== 'lk' || !e.khongDon || !tr || pend('lk')) return false;
      // [app] 03.12-15 (trang thật 23:01, TB 175): lần làm lại trước do bản cũ làm – bản đó coi đơn trống = pháp lý xong, không mở cửa sổ pháp lý nên không
      // thấy hộp “Không tìm thấy dữ liệu biến động” → cho thêm MỘT lần (dấu bd); lần làm lại của bản này đã xem cửa sổ pháp lý thì thôi
      if (tr.lai && (tr.bd || st().bl4n2)) return false;
      const c0 = typeof C.cur === 'function' ? C.cur() : null;
      if (c0 && c0.l && (c0.l.icon === '⏳' || c0.l.icon === '⏸')) c0.bad(clip(e.message, 220));
      const c = C.step('Lưu kho không có đơn nào');
      await lkCloseAll();
      await K.setMark(id, 'bl4tr', { ...tr, lai: Date.now(), bd: Date.now() });
      await K.setMark(id, 'bl4don', null);
      await K.setMark(id, 'bl4pl', null);
      if (pend('pl')) await K.setMark(id, 'bl4P', null);
      c.skip('lúc nãy đơn mở ra trống nên 🤖 bỏ qua Nhập đăng ký + pháp lý – đóng Lưu kho (chưa thêm gì), làm lại hai việc đó một lần (mở cửa sổ pháp lý xem hồ sơ đã có dữ liệu chưa)');
      return true;
    }
    // tác vụ k vừa lỗi: lỗi của hồ sơ → thử lại (true), đủ lần → chốt “Không giải quyết” (true); không phải → false (như cũ: ⏸)
    async function loiHoSo(k, e) {
      if (!e || e.blWait || e.captcha || S.stopReq || kgq() || st().bl4plOk || !['don', 'pl', 'lk'].includes(k)) return false;
      let loi = '';
      let them = 1;
      let cau = '';
      if (k === 'lk') {
        const tr = st().bl4tr;
        if (KG_DON_TRONG && e.khongDon && tr && tr.pl === 0) cau = loi = 'đơn đăng ký trống (không có chủ, không có thửa) nên không lưu kho hồ sơ quét được';
      } else if (e.chac) {
        loi = `Thửa đất đã tồn tại (cả ${e.hetThua} thửa của hồ sơ)`;
        cau = e.cauKG || `hệ thống VBDLIS báo “Thửa đất đã tồn tại” với cả ${e.hetThua} thửa của hồ sơ từ bước 2, đơn không có thửa nào`;
        them = LOI_MAX;
      } else if (k === 'don' && !st().bl4add && !['co', 'thieu'].includes(donKq)) return false;
      else if (e.hetThua) {
        loi = `Thửa đất đã tồn tại (cả ${e.hetThua} thửa của hồ sơ)`;
        them = e.hetThua; // mỗi thửa trang đã từ chối một lần
      } else {
        const s = cauTrang(e);
        if (laLoiHoSo(s) && cauHetThua(s)) loi = s; // [app] 04.12-14: chỉ “thửa đã tồn tại” với mọi thửa của TB; lỗi hồ sơ khác → ⏸
      }
      if (!loi) return false;
      const c0 = typeof C.cur === 'function' ? C.cur() : null;
      if (c0 && c0.l && (c0.l.icon === '⏳' || c0.l.icon === '⏸')) c0.bad(clip(e.message, 220));
      const L = st().bl4L;
      const n = (L && L.k === k ? L.n || 0 : 0) + them;
      await K.setMark(id, 'bl4L', { k, n, loi, at: Date.now() });
      if (pend(k)) await K.setMark(id, 'bl4P', null); // trang đã báo lỗi rõ cho cú bấm đó → lần sau được bấm lại
      const c = C.step(`Lỗi của hồ sơ ở “${NAME[k]}” – lần ${Math.min(n, LOI_MAX)}/${LOI_MAX}`);
      try {
        await veQt();
      } catch (e2) {
        C.stopIf();
        c.bad(`chưa về được Quy trình xử lý (${clip((e2 && e2.message) || e2, 100)})`);
        return false;
      }
      if (n < LOI_MAX) {
        if (e.hetThua) await K.setMark(id, 'bl2bo', null); // thử lại từng thửa
        c.skip(`“${loi}” – đóng cửa sổ (không lưu), làm lại`);
        await pause(3000);
        return true;
      }
      const het = (vi) => new Error(`“${loi}” (đã thử ${n} lần) – ${vi}, nên KHÔNG Kết ISO “Không giải quyết”; bạn xem`);
      if (!(await dungSo())) throw het('không đọc được đúng Số biên nhận của hồ sơ đang mở');
      if (k === 'pl') {
        // pháp lý cập nhật xong thì đơn thành trống (1.22.4): “đã tồn tại” có thể do chính hồ sơ này đã cập nhật ở lần trước → xem lại đơn rồi mới chốt
        c.skip(`“${loi}” – xem lại đơn trước khi chốt`);
        await openTask('nhap', 'Nhập đơn đăng ký', () => !!winOf(WIN.don));
        const kq = await donXem();
        await donClose();
        if (kq === 'trong') {
          await K.setMark(id, 'bl4plOk', Date.now());
          await markDone('pl');
          C.step(NAME.pl).skip('đơn đã trống = pháp lý của hồ sơ này đã cập nhật từ lần trước – không phải lỗi, làm tiếp');
          return true;
        }
        if (kq !== 'co') throw het('không thấy rõ thửa của TB trong đơn');
        if (!(await dungSo())) throw het('không đọc được đúng Số biên nhận của hồ sơ đang mở');
      }
      // [app] 04.12-29 (trang thật 04/12 13:05, TB 11778: cả 5 thửa đã tồn tại từ bước 2 + bước 4, bị dừng vì 5 hồ sơ trước cũng “Không giải quyết”; bạn: “hồ sơ
      // mà ... thửa đều trùng hết thì ... kết iso không giải quyết”): đợt này nhiều TB trùng hết thửa liền nhau là thật. Lỗi “Thửa đất đã tồn tại” với TỪNG
      // thửa của hồ sơ là bằng chứng của chính hồ sơ này → không xét bộ ngắt “5 hồ sơ liền”; bộ ngắt chỉ còn cho Lưu kho đơn trống
      if (k === 'lk' && kgLien()) throw het(`${KG_LIEN} hồ sơ vừa rồi đều đã “Không giải quyết”, có thể lỗi chung của trang (đúng là lỗi hồ sơ thì đổi Trạng thái TB này sang Bước 4, 🤖 làm tiếp)`);
      const ghi = `Không giải quyết: bước “${NAME[k]}” – ${cau || `hệ thống VBDLIS báo “${loi}”`}${e.chac ? '' : `; đã thử ${n} lần không được`}.`;
      await K.setMark(id, 'bl4KG', { k, n, loi, ghi, at: Date.now(), het: 1 });
      C.step('Mọi thửa đã tồn tại').ok(`Kết ISO “Không giải quyết” – ${loi}`);
      return true;
    }
    // [app] 04.12-2 (bạn 04/12 00:4x: “phải nghĩ cách fix các trường hợp tôi chưa bảo – nếu không được thì cứ kết iso không giải quyết và ghi lí do”):
    // lỗi khác (không phải lỗi hồ sơ đã dạy ở trên) ở một tác vụ bước 4: lần 1, 2 vẫn ném ra – 🤖 chạy lại ở đó như cũ; cùng tác vụ vướng lần thứ 3 →
    // thay cho ⏸: chốt Kết ISO “Không giải quyết”, Ghi chú = câu lỗi, rồi chuyển tiếp + Trả hồ sơ như 1.22.27. KHÔNG áp dụng: captcha, đang chờ file /
    // chờ bạn, bạn bấm dừng, lỗi mạng / phiên đăng nhập / trang tải lại / tab đóng (không phải lỗi của hồ sơ); không đọc được đúng Số biên nhận của hồ
    // sơ đang mở; 5 hồ sơ liền “Không giải quyết” (có thể lỗi chung) → vẫn ⏸ như cũ. Dấu bl4E { k, n, loi, at }
    const KG_CHI_HET_THUA = true; // [app] 04.12-14
    const KG_KHONG = /dang nhap|phien lam viec|mat ket noi|ket noi (may chu|mang)|khong phan hoi|tai lai trang|trang (da |vua )?(chuyen|tai lai)|da dung theo yeu cau|captcha|nguoi may|tab|chrome|het thoi gian cho ban/;
    async function kgCuoi(k, e) {
      if (KG_CHI_HET_THUA) return false; // [app] 04.12-14: vướng 3 lần → ⏸ như mọi lỗi (không Kết ISO “Không giải quyết”)
      if (!e || e.blWait || e.captcha || S.stopReq || kgq() || !['don', 'pl', 'gt', 'lk'].includes(k)) return false;
      const m = String((e && e.message) || e || '');
      if (!m || KG_KHONG.test(norm(m))) return false;
      const E = st().bl4E;
      const n = (E && E.k === k && Date.now() - (+E.at || 0) < 6 * 3600 * 1000 ? +E.n || 0 : 0) + 1;
      const cau = cauTrang(e);
      // [app] 04.12-4 (trang thật 00:47, TB 242, 338): Lưu kho 0 đơn vì pháp lý bị từ chối → Ghi chú nêu câu VBDLIS từ chối pháp lý, bỏ phần chẩn đoán
      // “(tiện ích đã mở … thửa …)” (chỉ để bạn đọc trong app)
      const plL0 = e.khongDon && st().bl4plL && st().bl4plL.loi ? st().bl4plL : null;
      const plCau = plL0 ? clip(String(plL0.loi).replace(/\s+/g, ' ').trim(), 200) : '';
      const loi =
        cau ||
        (plCau
          ? `pháp lý không cập nhật được – VBDLIS báo “${plCau}”`
          : clip(m.replace(/\s*\(tiện ích đã mở [^)]*\)/g, '').replace(/\s*[–-]\s*(bạn xem|bạn xem giúp|tiện ích dừng|app không đoán, bạn xem)[^–]*$/i, '').replace(/\s+/g, ' ').trim(), 220));
      await K.setMark(id, 'bl4E', { k, n, loi, at: Date.now() });
      // [app] 04.12-3 (trang thật 00:41, TB 242): bộ đếm “vướng 3 lần ở chỗ này thì ⏸” của bộ máy (sessionStorage, giữ qua lần cập nhật) đã có 2 lần từ bản
      // trước → lần ném này sẽ ⏸ dù bl4E mới 1 → lần nào bộ máy sắp ⏸ thì Kết ISO “Không giải quyết” luôn
      const ketN = () => {
        try {
          const o = JSON.parse(sessionStorage.getItem('vbdlis-app-ket') || '{}') || {};
          const t = o[id] || {};
          return Math.max(0, ...Object.values(t).filter((v) => v && Date.now() - (+v.at || 0) < 3600000).map((v) => +v.n || 0));
        } catch (e2) {
          return 0;
        }
      };
      if (n < LOI_MAX && ketN() + 1 < 3) return false; // lần 1, 2: như cũ (🤖 chạy lại ở đó)
      const c0 = typeof C.cur === 'function' ? C.cur() : null;
      if (c0 && c0.l && (c0.l.icon === '⏳' || c0.l.icon === '⏸')) c0.bad(clip(m, 220));
      const c = C.step(`“${NAME[k]}” vướng ${n} lần – Kết ISO “Không giải quyết”`);
      try {
        await veQt();
      } catch (e2) {
        C.stopIf();
        c.bad(`chưa về được Quy trình xử lý (${clip((e2 && e2.message) || e2, 100)}) – ⏸ như cũ`);
        return false;
      }
      if (!(await dungSo())) {
        c.bad('không đọc được đúng Số biên nhận của hồ sơ đang mở – không Kết ISO “Không giải quyết”, ⏸ như cũ');
        return false;
      }
      if (kgLien()) {
        c.bad(`${KG_LIEN} hồ sơ vừa rồi đều đã “Không giải quyết”, có thể lỗi chung của trang – ⏸ như cũ`);
        return false;
      }
      if (pend(k)) await K.setMark(id, 'bl4P', null);
      const nDoc = plL0 && plL0.doc ? Object.keys(plL0.doc).length : 0;
      const ghi = plCau
        ? `Không giải quyết: hệ thống VBDLIS không cho cập nhật dữ liệu pháp lý – báo “${plCau}”${nDoc && /thoi han/.test(norm(plCau)) ? `; đã mở lại đơn, ${nDoc} thửa của hồ sơ đã có Thời hạn sử dụng mà vẫn bị từ chối` : ''}; đã thử ${n} lần không được.`
        : `Không giải quyết: bước “${NAME[k]}” – ${cau ? `hệ thống VBDLIS báo “${cau}”` : loi}; đã thử ${n} lần không được.`;
      await K.setMark(id, 'bl4KG', { k, n, loi, ghi, at: Date.now(), cuoi: 1 });
      c.ok(`Ghi chú: ${clip(ghi, 200)}`);
      return true;
    }
    async function kgTich() {
      for (const r of (await qtNow()).rows) if (r.chk && !r.chk.checked && K.qtKindOf(r) !== 'iso') await tickRow(r, r.name);
    }
    // cửa sổ Kết ISO: “Không giải quyết”, tích “Bỏ qua kiểm tra cập nhật pháp lý”, Ghi chú = lỗi; đọc lại đủ cả ba mới trả về
    async function isoKgq(g) {
      let vuaTich = false; // [app]
      const oLab = (t, s) => [...((isoWin() || document.createElement('i')).querySelectorAll(`input[type="${t}"]`))].filter((r) => isoLab(isoWin(), r).includes(s));
      const bam = async (t, s, ten) => {
        const l = oLab(t, s);
        if (l.length !== 1) throw new Error(`cửa sổ Kết ISO có ${l.length} ô “${ten}” – tiện ích không bấm “Thực hiện”`);
        if (!l[0].checked) {
          l[0].click();
          vuaTich = true;
        }
        await K.sleep(400);
        const o = one(oLab(t, s));
        if (o && !o.checked) {
          const lb = (o.id && isoWin().querySelector(`label[for="${CSS.escape(o.id)}"]`)) || o.closest('label');
          if (lb) lb.click();
          await K.sleep(400);
        }
      };
      await bam('radio', 'khong giai quyet', 'Không giải quyết');
      await bam('checkbox', 'bo qua kiem tra cap nhat phap ly', 'Bỏ qua kiểm tra cập nhật pháp lý');
      // [app] 03/12 18:12 (trang thật, TB 117, 224): tích xong ô này trang hiện hộp “Thông báo xác nhận” → trả lời (“đồng ý hết”) rồi mới đọc lại đủ ba ô ở dưới
      if (vuaTich) await K.waitUntil(() => !!K.pageDialog(), 1500, alive);
      for (let n = 0; n < 3 && (await dlgAny()); n++) {
        const d = K.pageDialog();
        if (d) note(`Hộp lúc chọn “Không giải quyết”: ${clip(dlgShow(d), 200)}`);
        await dlgStep([], 'chọn “Không giải quyết” ở Kết ISO');
        await K.waitUntil(() => !K.pageDialog(), 3000, alive);
      }
      const oGhi = () => {
        const w = isoWin();
        const ts = w ? [...w.querySelectorAll('textarea')].filter(shown) : [];
        return one(ts) || (w && fieldIn(w, 'ghi chu')) || null;
      };
      const ta = oGhi();
      if (!ta) throw new Error('không thấy ô “Ghi chú” của cửa sổ Kết ISO – tiện ích không bấm “Thực hiện”');
      const cu = String(ta.value || '').trim();
      let v = !cu ? g.ghi : cu.includes(g.ghi) ? cu : `${cu}\n${g.ghi}`;
      if (ta.maxLength > 0) v = v.slice(0, ta.maxLength);
      if (ta.value !== v) K.setNative(ta, v);
      await K.sleep(500);
      const r = one(oLab('radio', 'khong giai quyet'));
      const b = one(oLab('checkbox', 'bo qua kiem tra cap nhat phap ly'));
      const t = oGhi();
      const sai = [!(r && r.checked) && 'Trạng thái “Không giải quyết”', !(b && b.checked) && '“Bỏ qua kiểm tra cập nhật pháp lý”', !(t && norm(t.value) === norm(v)) && 'Ghi chú'].filter(Boolean);
      if (sai.length) throw new Error(`cửa sổ Kết ISO chưa nhận ${sai.join(', ')} – tiện ích không bấm “Thực hiện”`);
      return `“Không giải quyết”, tích “Bỏ qua kiểm tra cập nhật pháp lý”, Ghi chú: ${v}`;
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
    // (1.22.25 – trang thật 03/12, TB 9709) 🤖 bật lúc cửa sổ Lưu kho đang mở mà đơn / pháp lý / giấy tờ chưa xong (chưa có dấu) → trước đây làm Lưu kho
    // luôn, “Chọn file hồ sơ quét” thiếu dòng GIẤY TỜ. Giờ đóng (không lưu) về Quy trình, làm đúng thứ tự. Đã bấm “Cập nhật” Lưu kho (bl4P lk) → làm tiếp như cũ
    let lkVe = false;
    const lkSom = () => !lkVe && !isDone('lk') && !pend('lk') && ['don', 'pl', 'gt'].find((k) => !isDone(k));
    const VIEC = { thua: 'don', don: 'don', cndlpl: 'pl', gtdk: 'gt', luukho: 'lk', hsq: 'lk', chonfile: 'lk', tthsq: 'lk' };
    // (1.22.27) làm tác vụ k ở màn hình w; lỗi của chính hồ sơ → thử lại / chốt “Không giải quyết” (vòng sau làm tiếp), lỗi khác → ném như cũ
    const lam = async (k, w) => {
      try {
        await RUN[k](w);
      } catch (e) {
        if (e && e.gtLai) return; // [app] 04.12-5 (1.22.32) vòng sau làm lại Giấy tờ đính kèm
        if (!(await donLai(k, e)) && !(await loiHoSo(k, e)) && !(await kgCuoi(k, e))) throw e; // [app] donLai, kgCuoi (04.12-2)
      }
    };
    {
      // [app] 04.12-14: chốt “Không giải quyết” còn treo (chưa bấm Kết ISO) mà lý do không phải “mọi thửa đã tồn tại” → bỏ chốt, làm lại bình thường
      const G = kgq();
      if (G && !isDone('iso') && !pend('iso') && !kgHetThua(G)) {
        await K.setMark(id, 'bl4KG', null);
        await K.setMark(id, 'bl4E', null);
        await K.setMark(id, 'bl4L', null);
        try {
          const o = JSON.parse(sessionStorage.getItem('vbdlis-app-ket') || '{}') || {};
          delete o[id];
          sessionStorage.setItem('vbdlis-app-ket', JSON.stringify(o));
        } catch (e) {}
        C.step('Bỏ chốt “Không giải quyết” cũ').skip(`lý do “${clip(String(G.loi || ''), 120)}” không phải mọi thửa đã tồn tại – nay chỉ Kết ISO “Không giải quyết” khi mọi thửa đã tồn tại (bạn dặn 04/12); làm lại bình thường, vướng thì ⏸`);
      }
      // [app] 04.12-15 (TB 2574): bạn đổi tay sang Bước 4 / “Bước 4 – làm lại” → bộ đếm “vướng 3 lần ở chỗ này” của lần trước (sessionStorage) cũng đếm lại
      try {
        const dat = +st().dat || 0;
        const o = JSON.parse(sessionStorage.getItem('vbdlis-app-ket') || '{}') || {};
        if (dat && o[id] && Object.values(o[id]).some((v) => v && +v.at < dat)) {
          delete o[id];
          sessionStorage.setItem('vbdlis-app-ket', JSON.stringify(o));
        }
      } catch (e) {}
    }
    for (let i = 0; i < 24; i++) {
      C.stopIf();
      let w = where();
      if (!w) {
        await K.waitUntil(() => !!where(), 5000, alive);
        w = where();
      }
      if ((!w || w === 'thua') && nhap2() && typeof (window.__vbdlisBL || {}).donDep === 'function') {
        await window.__vbdlisBL.donDep(K, C, x); // [app] đang nhập lại như bước 2 mà còn cửa sổ con (hộ, cá nhân, thửa) → đóng không lưu
        w = where();
      }
      if (!w) throw new Error(`không thấy cửa sổ Quy trình xử lý / cửa sổ tác vụ bước 4 của hồ sơ${sig ? ` (${String(sig).split(':')[0]})` : ''} – tiện ích dừng`);
      if (kgq() && !isDone('iso') && VIEC[w]) {
        // (1.22.27) đã chốt “Không giải quyết” mà cửa sổ tác vụ còn mở → đóng (không lưu), về Quy trình Kết ISO
        await veQt();
      } else if (w === 'thua' || w === 'don') await lam('don', w);
      else if (w === 'cndlpl') await lam('pl', w);
      else if (w === 'gtdk') await lam('gt', w);
      else if (w === 'iso') await taskIso(w);
      else if (w === 'luukho' || w === 'hsq' || w === 'chonfile' || w === 'tthsq') {
        const som = lkSom();
        if (som) {
          lkVe = true;
          const c = C.step(`Lưu kho đang mở mà chưa xong “${NAME[som]}”`);
          await lkCloseAll();
          c.ok('đóng (không lưu), về Quy trình làm từ việc còn thiếu');
        } else await lam('lk', w);
      }
      else if (w === 'cho') {
        if (st().bl4isoX && !isDone('iso')) {
          // [app] trang vừa báo “chưa được KẾT ISO” → đóng cửa sổ chọn người (chưa chuyển), về Quy trình Kết ISO
          const c = C.step('Đóng cửa sổ chọn người (chưa Kết ISO)');
          await closeBox(winOf(WIN.cho), 'chọn người xử lý', () => !winOf(WIN.cho));
          await backToQt(() => !winOf(WIN.cho), 'đóng cửa sổ chọn người');
          c.ok('về Quy trình, Kết ISO rồi chuyển lại');
          continue;
        }
        if (!TASKS.every(isDone) && !(kgq() && isDone('iso'))) throw new Error('cửa sổ chọn người đang mở mà bước 4 chưa xong đủ 5 việc – tiện ích không chuyển tiếp; bạn đóng cửa sổ đó');
        return fwd5();
      } else {
        if (await dlgAny()) {
          await dlgStep(AUTO_DLG, 'Quy trình xử lý');
          continue;
        }
        await soCheck();
        // (1.22.18 – bạn 03/12: “các hồ sơ đang ở trạng thái kết iso thì hãy tích hết rồi chuyển tiếp rồi bấm lại trả hồ sơ”) Kết ISO đã tích trên trang →
        // không làm lại đơn / pháp lý / giấy tờ / lưu kho: tích nốt các ô rồi Chuyển tiếp (Kết ISO là việc cuối – 🤖 chỉ làm khi 4 việc kia đã xong)
        const isoQ = rowOf(await qtNow(), 'iso');
        if (isoQ && isoQ.chk && isoQ.chk.checked) {
          if (st().bl4isoX && !isDone('iso')) {
            await taskIso('qt'); // [app] ô đã tích mà trang báo chưa Kết ISO → Kết ISO thật, không làm lại đơn / giấy tờ / lưu kho
            continue;
          }
          if (kgq() && !isDone('iso')) {
            if (pend('iso')) await markDone('iso'); // 🤖 vừa Kết ISO “Không giải quyết”, trang đã tích
            else await K.setMark(id, 'bl4KG', null); // bạn đã tự Kết ISO → bỏ dấu
          }
          C.step('Kết ISO đã tích').ok('tích nốt các ô còn lại, Chuyển tiếp');
          return forward();
        }
        if (kgq()) {
          if (isDone('iso')) return forward();
          if (!(await dungSo())) throw new Error('không đọc được đúng Số biên nhận của hồ sơ đang mở – tiện ích không Kết ISO “Không giải quyết”; bạn xem');
          kgSo = true;
          await kgTich();
          await taskIso('qt');
          continue;
        }
        await tichXong();
        const k = TASKS.find((y) => !isDone(y));
        if (!k) return forward();
        await lam(k, 'qt');
      }
    }
    throw new Error('bước 4 chạy quá nhiều vòng mà chưa xong – tiện ích dừng, bạn xem màn hình');
  };
})();
