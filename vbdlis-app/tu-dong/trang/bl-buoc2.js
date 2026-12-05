// BẢN SAO từ vbdlis-dien-nhanh/bl-buoc2.js (tiện ích 1.22.30; 1.22.31 chưa đưa vào) – bước 2 của bộ máy Xã Bắc Lũng (window.__vbdlisBL.buoc2), chạy trong "thế giới riêng"
// của khung trên cùng; app nạp SAU filler.js, TRƯỚC bo-may-bl.js (bo-may-bl.js đưa K, C). Chép nguyên văn – chỗ đổi cho app ghi “// [app]”.

// VBDLIS Điền Nhanh – (01/12 – Bắc Lũng) BƯỚC 2 (tài khoản chuyên viên): Quy trình “Nhập đăng ký + Giấy tờ đính kèm” → Xử lý tác vụ Nhập đăng ký →
// cửa sổ “Nhập đơn đăng ký”: Mã đơn = số biên nhận của TB → nút “…” lấy số thứ tự hồ sơ → Điều kiện cấp giấy + Đăng ký lần đầu →
// Chủ sử dụng = Hộ gia đình (chỉ Chủ hộ) → từng thửa → Lưu thông tin đăng ký → Hoàn tất → Quy trình (Nhập đăng ký tự tích) → chuyển lãnh đạo.
// Nạp TRƯỚC panel.js, cùng thế giới content script; panel.js gọi window.__vbdlisBL.buoc2(K, C, x, sig):
//   K – hàm của panel (K.bl: hàm riêng Bắc Lũng), C – ngữ cảnh lần chạy (step, stopIf, alive, waitDialogs, topNow, tickQt, setTb…),
//   x – TB Bắc Lũng chưa chuyển lãnh đạo, sig – chữ ký màn hình (blqt2: Quy trình bước 2 · bldon: cửa sổ đơn · blres: cửa sổ con còn mở).
// Luôn xem màn hình THẬT: cây đơn (hộ theo số CCCD, thửa theo “thửa (tờ)”) + dấu S.stage[tb].bl2* → chạy lại không thêm trùng hộ / thửa;
// nút “…” (mỗi lần bấm VBDLIS cấp một số mới) không bao giờ bấm lại; cửa sổ con còn mở dở → đóng không lưu rồi làm lại theo cây đơn.
// Dấu (ghi TRƯỚC cú bấm): bl2stt “…” số thứ tự · bl2ca Lưu cá nhân · bl2ho Lưu hộ (bl2hoN số lần làm lại) · bl2th {‘tờ_thửa’: {at, n}} Lưu thửa ·
// bl2lt Lưu thông tin đăng ký · htClick Hoàn tất (bl2htR đã bấm lại 1 lần) – mọi dấu thuộc hồ sơ có số bl2so.
(() => {
  const M = (window.__vbdlisBL = window.__vbdlisBL || {});
  const HOST = 'vbdlis-dien-nhanh-host';
  // tên cửa sổ (đã bỏ dấu – như khóa của lệnh modalState)
  const DON_RE = /^nhap don dang ky\b/;
  const HO_RE = /^((thong tin|them|moi|cap nhat|sua|chi tiet) )*ho gia dinh\b/;
  const CA_RE = /^((thong tin|them|moi|cap nhat|sua|chi tiet) )*(ca nhan|chu su dung|nguoi su dung|chu so huu)\b/;
  const THUA_RE = /^((them|moi|thong tin|chi tiet|cap nhat|sua) )*thua dat\b/;
  const QT_RE = /^quy trinh xu ly\b/;
  const STT = 'Số thứ tự hồ sơ thủ tục đăng ký';
  // hộp “THÔNG BÁO – Bạn muốn lấy số thứ tự hồ sơ thủ tục đăng ký mới?” → Đồng ý: luật riêng, chỉ dùng ngay sau nút “…” (không “đồng ý hết”)
  const STT_RULE = { re: 'lay so thu tu ho so thu tuc dang ky moi', btn: ['Đồng ý'] };
  // hộp báo thửa đã tồn tại (không phải hộp giấy tờ tùy thân, không phải hộp hỏi “… đã tồn tại trong lịch sử, tiếp tục?”): thửa đã có trong dữ liệu của xã,
  // bấm Lưu lại cũng không được → (1.22.22 – bạn 03/12: “Bỏ qua thửa đó”) Đồng ý, đóng cửa sổ thửa (không lưu), ghi dấu bl2bo, làm thửa kế tiếp
  const THUA_TON_TAI = /^(?!.*giay to tuy than)(?!.*lich su)(?=.*thua( |$))(?=.*(da ton tai|da co trong (he thong|co so du lieu|csdl)))/;
  // cửa sổ cá nhân: các ô phần “chu” của bộ điền (Họ tên, Nam, Năm sinh, Số giấy tờ) + ô “Mã số định danh” (bộ điền chưa có ô này).
  // Mẫu không có dòng nào → mọi ô có dữ liệu điền như cũ; không theo mẫu tab Trường của Việt Yên
  const CA_SEC = {
    tpl: true,
    base: 'chu',
    scope: 'modal',
    titleKey: '',
    strict: false,
    per: [{ titleKey: '', rows: [], extra: [{ key: 'maDinhDanh', label: 'Mã số định danh', nth: 0, kind: 'text' }] }],
  };
  // dấu bước 2 gắn với số biên nhận của hồ sơ (bl2so) – TB tiếp nhận lại (số mới) thì bỏ dấu của hồ sơ cũ
  const MARKS = ['bl2stt', 'bl2sttN', 'bl2ca', 'bl2ho', 'bl2hoN', 'bl2th', 'bl2bo', 'bl2lt', 'bl2htR', 'bl2tr', 'htClick'];

  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const vNorm = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  const keyOf = (K, s) => K.norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const okOf = (frames) => (frames || []).find((f) => f && f.ok) || null;
  const whyOf = (frames) => ((frames || []).find((f) => f && f.why && !f.none) || (frames || []).find((f) => f && f.why) || {}).why || '';
  const stOf = (K, x) => K.S.stage[String(x.tb)] || {};
  const hhmm = (ts) => {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  // chữ trang báo ghi vào lý do dừng: bỏ phần trong ngoặc kép (có thể là tên) và số dài (số giấy tờ)
  const safe = (s) =>
    String(s ?? '')
      .replace(/“[^”]*”|"[^"]*"/g, '“…”')
      .replace(/\d{6,}/g, '…')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 140);
  // số thửa / số tờ: bỏ khoảng trắng, bỏ số 0 ở đầu
  const idNorm = (s) => {
    const t = String(s ?? '').replace(/\s+/g, '');
    return /^\d+$/.test(t) ? String(parseInt(t, 10)) : t.toLowerCase();
  };
  // Năm sinh: ô Năm sinh, không có thì 4 số cuối Ngày sinh (như Việt Yên)
  const namSinhOf = (p) => String(p.namSinh || '').trim() || (/(\d{4})$/.exec(String(p.ngaySinh || '').trim()) || [])[1] || '';
  // mã mục đích sử dụng của thửa (“LUC”, cả khi dữ liệu ghi “LUC (Đất chuyên trồng lúa)”)
  const mdsdCode = (t) => (String((t && t.mdsd) || '').trim().match(/^[a-z]+/i) || [''])[0].toUpperCase();
  // Diện tích: “56,5” → “56.5”; không đoán khi mơ hồ (như normArea của panel)
  function area(s) {
    const raw = String(s ?? '').trim().replace(/^="([\s\S]*)"$/, '$1').trim();
    const t = raw.replace(/\s+/g, '').replace(/(m²|m2)$/i, '');
    if (!t) return { err: 'chưa có diện tích' };
    if (/^\d{1,3}(\.\d{3})+$/.test(t)) return { err: `diện tích “${raw}” – không rõ dấu chấm là hàng nghìn hay thập phân` };
    if (/^\d+(\.\d+)?$/.test(t)) return { v: t };
    if (/^\d+,\d{1,2}$/.test(t)) return { v: t.replace(',', '.') };
    if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t)) return { v: t.replace(/\./g, '').replace(',', '.') };
    return { err: `diện tích “${raw}” không phải số rõ ràng` };
  }
  // số trên trang kiểu “1,225 m²” / “56.5 m²” (như bộ điền)
  const pageNum = (s) => {
    const t = String(s ?? '').trim().replace(/\s*(m²|m2)$/i, '');
    return /^(\d{1,3}(,\d{3})+|\d+)(\.\d+)?$/.test(t) ? parseFloat(t.replace(/,/g, '')) : NaN;
  };
  const noNum = (s) => !String(s ?? '').replace(/\s*(m²|m2)\s*$/i, '').trim();

  // ---------- cửa sổ trên trang ----------
  const tkey = (K, t) => (t ? t.key || keyOf(K, t.title) : '');
  // cửa sổ trên cùng (cửa sổ có ô nhập – lệnh modalState của bộ điền)
  const topWin = async (K, C) => (C.topNow ? C.topNow() : (await K.act('modalState')).find((y) => y.open) || null);
  const openDlg = async (K) => (await K.act('dialogState')).find((y) => y.open) || null;
  // tên cửa sổ đọc thẳng trang (như titleOf của panel)
  function winTitle(K, m) {
    for (const sel of ['.modal-title', '.ui-dialog-title', '.k-window-title', '.modal-header h4', '.modal-header h3', '.panel-heading .panel-title']) {
      const t = m.querySelector(sel);
      if (t) return keyOf(K, t.textContent);
    }
    const h = m.querySelector('.modal-header');
    if (!h) return '';
    const c = h.cloneNode(true);
    c.querySelectorAll('button, .close').forEach((y) => y.remove());
    return keyOf(K, c.textContent);
  }
  // cửa sổ đang hiện có tên khớp re (cùng khung với bảng điền) – cửa sổ ngoài cùng mở sau cùng; null = không thấy
  function winEl(K, re) {
    const ms = [...document.querySelectorAll('.modal, [role="dialog"], .ui-dialog')].filter((m) => shown(m) && !m.closest('#' + HOST) && re.test(winTitle(K, m)));
    const out = ms.filter((m) => !ms.some((o) => o !== m && o.contains(m)));
    return out.length ? out[out.length - 1] : null;
  }
  // đọc các ô của cửa sổ trên cùng (lệnh “Lấy trường” của bộ điền – chỉ đọc, không đổi gì); null = cửa sổ trên cùng không phải cửa sổ re
  async function scanWin(K, re) {
    const r = await K.send({ type: 'vbdlis-scan' });
    const fs = ((r && r.ok && r.frames) || []).filter((f) => f && f.scope === 'modal' && !f.dlg && re.test(keyOf(K, f.title)));
    return fs.length === 1 ? fs[0].items || [] : null;
  }
  // ô đọc được: theo khóa ô của bộ điền (k) hoặc theo nhãn; giá trị đầy đủ (ô tích: true / false)
  const itemOf = (K, items, k, label) => (items || []).find((it) => (k && it.key === k) || (label && keyOf(K, it.label) === keyOf(K, label))) || null;
  const valOf = (it) => (typeof it.full === 'boolean' ? it.full : String(it.full ?? '').trim());
  const okN = (f) => (f.results || []).filter((y) => y.ok).length;
  // gửi lệnh điền, chọn khung có kết quả (như pickFrame của panel): { f } | { dup } | { late } | { err }
  async function fillWin(K, section, values) {
    const r = await K.send({ type: 'vbdlis-fill', section, values });
    if (!r || !r.ok) throw new Error((r && r.error) || 'không chạy được lệnh điền trên trang');
    const all = (r.frames || []).filter(Boolean);
    const good = all.filter((f) => !f.noScope && !f.wrongScope).sort((a, b) => okN(b) - okN(a));
    if (good.length) return { f: good[0] };
    const d = all.find((f) => f.dup);
    if (d) return { dup: d.dup };
    const late = all.find((f) => f.noScope && f.opened);
    if (late) return { late: late.opened };
    const w = all.find((f) => f.wrongScope);
    const o = all.find((f) => f.openerErr);
    return { err: w ? `đang mở ${w.wrongScope}` : o ? o.openerErr : 'không thấy cửa sổ cần điền' };
  }
  // ô chưa điền được: tên ô + lý do (không chép giá trị trên trang)
  const badOf = (f) => f.results.filter((y) => !y.ok).map((y) => `${y.name}: ${safe(y.msg)}`);
  // bộ điền vừa tự mở cửa sổ mới (cửa sổ cần điền đã đóng giữa chừng) → đóng cửa sổ mới, không lưu, rồi dừng
  async function noOpen(K, f, re, what) {
    if (!f || !f.opened) return;
    await K.act('closeTop', { win: re.source });
    throw new Error(`${what} đã đóng giữa chừng – tiện ích đã đóng (không lưu) cửa sổ vừa mở, 🤖 làm lại sau`);
  }
  // chọn trong ô select2 có ô tìm (lệnh blSelect2Pick: gõ chữ tìm như người dùng, chọn mục đầu tiên đúng chữ, không bao giờ chọn “+ Thêm …”)
  async function pick(K, re, label, search, want) {
    const rs = await K.act('blSelect2Pick', { win: re.source, label, search, want, avoid: ['+ thêm'], timeoutMs: Math.round(10000 * K.slowK()) });
    const hit = okOf(rs);
    if (hit) return hit;
    const w = rs.find((y) => y && (y.why || (y.seen && y.seen.length))) || {};
    return { ok: false, why: w.why || 'không chọn được', seen: w.seen || [] };
  }
  // (1.22.24 – trang thật 03/12: TB 11249 vướng ở thửa thứ 8, TB 11257 ở cửa sổ cá nhân; các thửa trước chọn được) danh mục của trang có lúc rỗng GIỮA
  // CHỪNG → nhờ trang tải lại danh mục, nghỉ 1,5 giây rồi chọn lại, tới 3 lần mới báo lỗi
  async function thonPick(K, C, re, thon) {
    let pk = null;
    for (let i = 0; i < 3; i++) {
      if (i) {
        C.stopIf();
        if (K.bl.taiThon) await K.bl.taiThon();
        await pause(1500);
      }
      pk = await pick(K, re, 'Tổ dân phố', thon, thon);
      if (pk.ok) break;
    }
    return pk;
  }
  const pickWhy = (pk) => `${safe(pk.why)}${pk.seen && pk.seen.length ? ` – thấy: ${pk.seen.slice(0, 5).map(safe).join(' | ')}` : ''}`;
  // ghi dấu `key` TRƯỚC cú bấm không làm lại được; bấm không được → trả lại dấu cũ
  async function markClick(K, x, key, v, click) {
    const prev = stOf(K, x)[key];
    await K.setMark(x.tb, key, v);
    const rs = await click();
    if (!okOf(rs)) await K.setMark(x.tb, key, prev == null ? null : prev);
    return rs;
  }
  // trước cú bấm không làm lại được: tài khoản đang đăng nhập phải là tài khoản chuyên viên Bắc Lũng (lỗi “tài khoản đang đăng nhập” → 🤖 không tự chạy lại)
  async function mustCv2(K, what) {
    if ((await K.bl.who()) !== 'cv') throw new Error(`tài khoản đang đăng nhập không phải tài khoản chuyên viên của Xã Bắc Lũng – tiện ích không ${what}`);
  }

  // ---------- chờ ----------
  // chờ điều kiện (hàm, có thể async) tới ms × hệ số chậm; false = hết giờ
  async function until(K, C, fn, ms) {
    for (const t0 = Date.now(); Date.now() - t0 < ms * K.slowK(); ) {
      C.stopIf();
      if (await fn()) return true;
      await pause(300);
    }
    return false;
  }
  // hộp hỏi đang mở: thua → hộp “thửa đã tồn tại” thì dừng (không trả lời); còn lại như Việt Yên (hộp đã biết tiện ích trả lời, hộp lạ chờ
  // bạn). true = đã có hộp
  async function dialogs(K, C, c, thua) {
    const d = await openDlg(K);
    if (!d) return false;
    if (thua && (d.titles || []).some((t, j) => THUA_TON_TAI.test(K.norm(`${t} ${(d.texts || [])[j] || ''}`))))
      throw Object.assign(new Error('trang báo “Thửa đất đã tồn tại” – bạn xem trên VBDLIS rồi 🤖 làm tiếp'), { daTon: true });
    await C.waitDialogs(c);
    return true;
  }
  // chờ cửa sổ re nằm trên cùng; false = hết giờ
  async function waitWin(K, C, c, re, ms, thua) {
    let t0 = Date.now();
    while (Date.now() - t0 < ms * K.slowK()) {
      C.stopIf();
      await pause(300);
      const v = Date.now();
      if (await dialogs(K, C, c, thua)) {
        t0 = Date.now();
        continue;
      }
      if (re.test(tkey(K, await topWin(K, C)))) return true;
      if (Date.now() - v > 2000) t0 += Date.now() - v; // [app] lúc xem trang phải chờ lớp “Đang xử lý…” → không tính vào giờ chờ
    }
    return false;
  }
  // (1.22.16 – trang thật 03/12) cửa sổ hộ / cá nhân / thửa vừa hiện: trang còn đổ lại MỌI ô của cửa sổ (chờ nạp xong danh sách tỉnh, hẹn 0,5 giây
  // một lần) – điền / bấm “+” trước lúc đó là bị xóa mất. Chờ ít nhất 1,5 giây, danh sách tỉnh đã có mục và ô địa chỉ 3 lần đọc không đổi
  // (tới 8 giây, hết giờ vẫn làm tiếp – đọc lại trước khi Lưu). Cửa sổ không có 2 ô đó → chờ 1,2 giây
  async function formReady(K, C, re) {
    let last = null;
    let same = 0;
    for (const t0 = Date.now(); Date.now() - t0 < 8000 * K.slowK(); ) {
      C.stopIf();
      await pause(300);
      const box = winEl(K, re);
      if (!box) continue;
      const tinh = box.querySelector('select.ddlTinhThanh, .ddlTinhThanh select, select[name="tinhThanh"]');
      const dc = box.querySelector('[name="diaChiChiTiet"]');
      if (!tinh && !dc) {
        if (Date.now() - t0 >= 1200) return;
        continue;
      }
      const sig = `${tinh ? tinh.options.length + '|' + tinh.value : ''}|${dc ? dc.value : ''}`;
      same = sig === last ? same + 1 : 0;
      last = sig;
      if (Date.now() - t0 >= 1500 && same >= 3 && (!tinh || tinh.options.length > 1) && !K.pageWorking()) return;
    }
  }
  // sau khi bấm “Lưu” của cửa sổ from: chờ trang lưu xong – cửa sổ đóng, về cửa sổ back (hộp “Giấy tờ tùy thân đã tồn tại”… tiện ích trả lời,
  // hộp lạ chờ bạn). Cửa sổ không đóng 30 giây (không hộp, trang không “Đang xử lý…”) → dừng, KHÔNG bấm lại
  async function waitSaved(K, C, c, t0, from, back, what, thua) {
    let tAct = Date.now();
    let trong = 0; // (1.22.16) lúc không thấy cửa sổ nào: trang đang đóng cửa sổ con rồi hiện lại cửa sổ cha – chờ tới 4 giây
    for (;;) {
      C.stopIf();
      await pause(300);
      const v = Date.now();
      if (await dialogs(K, C, c, thua)) {
        tAct = Date.now();
        trong = 0;
        continue;
      }
      const k = tkey(K, await topWin(K, C));
      if (back.test(k)) return;
      // [app] 03/12 (trang thật, TB 1928): xem trang phải chờ lớp “Đang xử lý…” 27 giây, lớp vừa tắt thì cửa sổ còn đang đóng → đếm 30 giây từ lúc đó, không báo lỗi ngay
      if (Date.now() - v > 2000) tAct = Date.now();
      if (!k) {
        trong = trong || Date.now();
        if (Date.now() - trong < 4000 * K.slowK() || K.pageWorking()) continue;
      } else trong = 0;
      if (!from.test(k)) throw new Error(`đã bấm “Lưu” ${what} mà trang không về cửa sổ trước đó (${k ? 'đang mở cửa sổ khác' : 'không còn cửa sổ nào'}) – tiện ích dừng`);
      if (K.pageWorking()) tAct = Date.now();
      else if (Date.now() - tAct > 30000 * K.slowK()) {
        const bad = K.toastsSince(t0).find(K.toastBad);
        throw new Error(`đã bấm “Lưu” ${what} nhưng cửa sổ chưa đóng${bad ? ` (trang báo “${safe(bad.raw)}”)` : ' (trang báo thiếu ô?)'} – 🤖 không bấm lại`);
      }
    }
  }

  // ---------- cây đơn (cửa sổ “Nhập đơn đăng ký” phải nằm trên cùng) ----------
  // cây Chủ sử dụng có nút “Hộ gia đình …” mang số CCCD của chủ hộ: true / false; null = cửa sổ đơn không nằm trên cùng; 'tai' = cây đang tải
  async function hoOnTree(K, cccd) {
    const f = okOf(await K.act('donRead'));
    if (!f) return null;
    if (f.loading) return 'tai';
    const re = new RegExp(`(^|\\D)${cccd}(\\D|$)`);
    return (f.chu || []).some((n) => !n.level && /^ho gia dinh\b/.test(K.norm(n.text)) && re.test(n.text));
  }
  // cây Thửa đất và tài sản có “<thửa> (<tờ>)” (lệnh donHas của bộ điền): true / false / null
  async function thuaOnTree(K, tv) {
    const f = okOf(await K.act('donHas', { kind: 'thua', values: tv }));
    return f ? !!f.has : null;
  }
  // đọc cây khi trang đã nạp xong: có → true ngay; không có → 3 lần đọc liền giống nhau, trang không “Đang xử lý…” (tới 12 giây).
  // Hết giờ → lần đọc cuối (false, hoặc 'tai' khi cây vẫn đang tải)
  async function settled(K, C, read) {
    let prev;
    let same = 0;
    for (const t0 = Date.now(); Date.now() - t0 < 12000 * K.slowK(); ) {
      C.stopIf();
      const h = await read();
      if (h === true || h === null) return h;
      if (h === false && prev === false && !K.pageWorking()) {
        if (++same >= 2) return false;
      } else same = 0;
      prev = h;
      await pause(500);
    }
    return prev === undefined ? null : prev;
  }
  // cây đơn đã nạp xong (không còn nút “Loading …”) – tới 10 giây, rồi làm tiếp như Việt Yên
  async function treeReady(K, C) {
    for (const t0 = Date.now(); Date.now() - t0 < 10000 * K.slowK(); ) {
      C.stopIf();
      const f = okOf(await K.act('donRead'));
      if (f && !f.loading) return;
      await pause(500);
    }
  }
  // ô “Đã xử lý” của Nhập đăng ký (Quy trình nằm dưới cửa sổ đơn) đã tích – Hoàn tất đã xong
  const nhapDone = (K) => {
    const m = K.qtModal();
    const r = m ? K.qtRows(m).find((y) => K.qtKindOf(y) === 'nhap') : null;
    return !!(r && r.chk && r.chk.checked);
  };
  // đơn đã nằm trong “Danh sách đăng ký” của cửa sổ đơn (đã Lưu thông tin đăng ký ít nhất 1 lần): true / false; null = không đọc được
  function donListed(K, so) {
    const box = winEl(K, DON_RE);
    return box ? [...box.querySelectorAll('td')].some((td) => K.digitsOf(td.textContent) === so) : null;
  }

  // ---------- (01/12 – Bắc Lũng) dữ liệu, dấu, cửa sổ còn mở ----------
  // dữ liệu TB đủ cho bước 2 (kiểm TRƯỚC khi đụng trang): chủ hộ (họ tên, CCCD 12 số, giới tính, năm sinh), thôn, mỗi thửa (số thửa, số tờ,
  // diện tích, mục đích)
  function checkData(K, x) {
    const errs = [];
    const p = (x.chu || [])[0];
    if (!p || !String(p.hoTen || '').trim()) errs.push('chưa có họ tên chủ hộ');
    else {
      if (K.digitsOf(p.soGiayTo).length !== 12) errs.push('chủ hộ chưa có số CCCD 12 chữ số');
      if (!/^(nam|nu)$/.test(K.norm(p.gioiTinh))) errs.push('chủ hộ chưa có giới tính (Nam / Nữ)');
      if (!/^\d{4}$/.test(namSinhOf(p))) errs.push('chủ hộ chưa có năm sinh');
    }
    if (!K.bl.thon(x)) errs.push('không lấy được thôn (tổ dân phố) từ địa chỉ');
    const thua = x.thua || [];
    if (!thua.length) errs.push('chưa có thửa nào');
    thua.forEach((t, i) => {
      const who = `thửa ${i + 1}`;
      if (!String(t.soThua || '').trim() || !String(t.soTo || '').trim()) errs.push(`${who}: thiếu số thửa / số tờ`);
      const a = area(t.dienTich);
      if (a.err) errs.push(`${who}: ${a.err}`);
      if (!mdsdCode(t)) errs.push(`${who}: thiếu mục đích sử dụng`);
    });
    if (errs.length) throw new Error(`dữ liệu TB ${x.tb} chưa đủ cho bước nhập đơn: ${errs.join('; ')} – sửa dữ liệu (CSV) rồi 🤖 làm tiếp`);
  }
  // dấu bước 2 thuộc về một hồ sơ (số biên nhận): TB đã tiếp nhận lại (số mới) → bỏ dấu của hồ sơ cũ
  async function bindMarks(K, x, so) {
    const s = stOf(K, x);
    if (s.bl2so === so) return;
    if (s.bl2so) for (const k of MARKS) if (s[k] != null) await K.setMark(x.tb, k, null);
    await K.setMark(x.tb, 'bl2so', so);
  }
  // vừa bấm Lưu cửa sổ loại này (≤ 1 phút): dấu bl2ca / bl2ho / bl2th
  function justSaved(K, x, mk) {
    const v = stOf(K, x)[mk];
    const ats = mk === 'bl2th' ? Object.values(v || {}).map((y) => y && y.at) : [v];
    return ats.some((at) => typeof at === 'number' && Date.now() - at < 60000);
  }
  // cửa sổ con của đơn còn mở từ lần chạy trước (hộ gia đình / cá nhân / thửa): hộp đã biết → trả lời; vừa bấm Lưu cửa sổ đó (≤ 1 phút) → chờ
  // trang lưu xong (cửa sổ tự đóng, tới 15 giây); còn lại đóng KHÔNG lưu (Đóng / Hủy / ×) – rồi làm lại từ cửa sổ đơn theo cây đơn
  async function tidy(K, C, x) {
    let c = null;
    for (let n = 0; n < 6; n++) {
      C.stopIf();
      if (await openDlg(K)) {
        c = c || C.step('Hộp hỏi / cửa sổ còn mở từ lần chạy trước');
        await C.waitDialogs(c);
      }
      const t = await topWin(K, C);
      const k = tkey(K, t);
      const mk = HO_RE.test(k) ? 'bl2ho' : CA_RE.test(k) ? 'bl2ca' : THUA_RE.test(k) ? 'bl2th' : '';
      if (!mk) {
        if (c) c.ok('đã dọn – làm tiếp từ cửa sổ đơn / Quy trình');
        return;
      }
      c = c || C.step('Cửa sổ còn mở từ lần chạy trước');
      const name = t.name || `cửa sổ “${t.title || k}”`;
      const gone = async () => tkey(K, await topWin(K, C)) !== k;
      if (justSaved(K, x, mk)) {
        c.wait(`${name}: lần trước vừa bấm “Lưu” – chờ trang lưu xong…`);
        if (await until(K, C, gone, 15000)) continue;
      }
      if (!okOf(await K.act('closeTop', { win: '^' + reEsc(k) })) || !(await until(K, C, gone, 6000)))
        throw new Error(`không đóng được ${name} còn mở từ lần chạy trước – bạn bấm Lưu hoặc Đóng cửa sổ đó, 🤖 làm tiếp`);
      c.wait(`đã đóng ${name} (không lưu) – làm lại theo cây đơn`);
    }
    throw new Error('nhiều cửa sổ chồng nhau còn mở – bạn đóng bớt rồi 🤖 làm tiếp');
  }

  // ---------- (01/12 – Bắc Lũng) cửa sổ “Nhập đơn đăng ký” ----------
  // Mã đơn (trang tự điền số biên nhận khi mở đơn) phải đúng số của TB và chỉ một TB có số đó – lưu đơn chặt (27/11)
  async function checkMa(K, C, x, so, label) {
    const c = C.step(label);
    let ma = '';
    for (const t0 = Date.now(); !ma && Date.now() - t0 < 15000 * K.slowK(); ) {
      C.stopIf();
      if (await dialogs(K, C, c)) continue;
      const items = await scanWin(K, DON_RE);
      if (!items) throw new Error('cửa sổ “Nhập đơn đăng ký” không nằm trên cùng');
      const it = itemOf(K, items, '', 'Mã đơn');
      ma = K.bl.soKey(it ? valOf(it) : await K.bl.readSo());
      if (!ma) await pause(700);
    }
    if (!ma) throw new Error('không đọc được Mã đơn của cửa sổ đơn (15 giây) – tiện ích không nhập / lưu đơn');
    if (ma !== so) throw new Error(`Mã đơn ${ma} khác số biên nhận của TB ${x.tb} (${so}) – tiện ích không nhập / lưu gì vào đơn này`);
    const own = await K.bl.tbOfSo(ma);
    if (!own || String(own.tb) !== String(x.tb)) throw new Error(`số biên nhận ${ma} ${own ? `là của TB ${own.tb}` : 'có ở nhiều TB'} – tiện ích không lưu đơn`);
    c.ok(`${ma} – đúng TB ${x.tb}`);
  }
  // chờ ô số thứ tự có số: hộp “lấy số thứ tự … mới?” → Đồng ý (luật riêng); hộp khác → như Việt Yên. '' = hết giờ
  // [app] la: { n, chu } – ghi lại hộp KHÁC hiện ra lúc chờ số (đã Đồng ý); sau hộp đó chỉ chờ thêm 6 giây
  async function sttWait(K, C, c, read, ms, la) {
    let t0 = Date.now();
    while (Date.now() - t0 < ms * K.slowK()) {
      C.stopIf();
      await pause(400);
      const rs = await K.act('answerDialog', { rules: [STT_RULE], learned: [] });
      if (okOf(rs)) {
        c.wait('đã bấm “Đồng ý” – chờ trang điền số…');
        t0 = Date.now();
        continue;
      }
      const hop = rs.find((y) => y && y.open);
      if (hop) {
        if (la) {
          la.n++;
          la.chu = safe(hop.text || hop.title || '');
          ms = 6000;
        }
        try {
          await C.waitDialogs(c);
        } catch (e) {
          if (!la || !/trang báo lỗi/.test(String(e && e.message)) || (await openDlg(K))) throw e; // hộp báo lỗi đã bấm Đồng ý, đã đóng → stt() bấm lấy số lại
        }
        t0 = Date.now();
        continue;
      }
      const v = await read();
      if (v) return v;
    }
    return '';
  }
  // Số thứ tự hồ sơ: ô trống → nút “…” → hộp “lấy số thứ tự … mới?” → Đồng ý → ô có số. Mỗi lần bấm VBDLIS cấp MỘT số mới: dấu bl2stt ghi
  // TRƯỚC khi bấm, chỉ bấm khi ô trống, không bao giờ bấm lại (đã bấm mà ô vẫn trống → dừng hỏi bạn). true = vừa lấy số
  async function stt(K, C, x) {
    const c = C.step(STT);
    // null = cửa sổ đơn không ở trên cùng (hộp hỏi đang che); undefined = không thấy ô
    const read = async () => {
      const items = await scanWin(K, DON_RE);
      if (!items) return null;
      const it = itemOf(K, items, '', STT);
      return it ? String(valOf(it)) : undefined;
    };
    // hộp hỏi đang mở (vd. hộp lấy số của lần bấm trước, bạn vừa tự bấm “…”) → trả lời trước rồi mới đọc ô
    const asked = !!(await openDlg(K));
    if (asked) await sttWait(K, C, c, read, 8000);
    let v = await read();
    if (v === null) throw new Error('cửa sổ “Nhập đơn đăng ký” không nằm trên cùng');
    if (v === undefined) throw new Error(`không thấy ô “${STT}” trong cửa sổ đơn`);
    if (!v) {
      await K.sleep(600); // trang có thể đang điền số (hộp vừa được trả lời) → đọc lại, không bấm vội
      v = (await read()) || '';
    }
    if (v) {
      c.ok(`đã có số ${v}`);
      return asked;
    }
    const m = stOf(K, x).bl2stt;
    if (m) {
      // lần trước đã bấm “…”: hộp hỏi còn mở → Đồng ý; trang đang điền số → chờ; vẫn trống → KHÔNG bấm lại
      c.wait(`đã bấm “…” lúc ${hhmm(m)} – xem trang đã điền số chưa…`);
      v = await sttWait(K, C, c, read, 8000);
      if (v) {
        c.ok(`đã có số ${v}`);
        return true;
      }
      // (1.22.17 – 03/12: 7 TB bấm “…” rồi dừng ở “+” Chủ hộ, đơn chưa lưu nên mở lại ô trống) đơn CHƯA từng lưu → số lần trước không nằm trong đơn nào:
      // bấm lấy số mới, tới 3 lần mỗi hồ sơ. Đơn đã bấm Lưu mà ô trống → vẫn dừng như cũ
      const s0 = stOf(K, x);
      const nB = +s0.bl2sttN || 1;
      if (nB >= 3 || s0.bl2lt || s0.htClick)
        throw new Error(
          `đã bấm “…” lấy số thứ tự hồ sơ ${nB} lần (lần cuối ${hhmm(m)}) mà ô vẫn trống – tiện ích không bấm nữa: bạn tự bấm “…” → Đồng ý (hoặc gõ số) rồi 🤖 làm tiếp`
        );
      await K.setMark(x.tb, 'bl2sttN', nB + 1);
      c.wait(`đơn lần trước chưa lưu, ô số còn trống – lấy số lần ${nB + 1}`);
    }
    // [app] (03/12 – trang thật: hai luồng cùng bấm “…”, một luồng nhận “Thông báo” rồi ô vẫn trống) có hộp khác hiện ra mà ô trống → bấm lấy số lại ngay,
    // cùng luật 1.22.17 (đơn chưa từng lưu, tới 3 lần mỗi hồ sơ)
    for (;;) {
      const la = { n: 0, chu: '' };
      await dialogs(K, C, c);
      await mustCv2(K, 'bấm “…” lấy số thứ tự');
      const rs = await markClick(K, x, 'bl2stt', Date.now(), () =>
        K.act('blClickNear', { scope: 'modal', win: DON_RE.source, label: STT, sym: ['…', '...'], icon: ['fa-ellipsis-h'] })
      );
      if (!okOf(rs)) throw new Error(`không bấm được nút “…” cạnh ô ${STT} (${whyOf(rs) || 'không thấy nút'})`);
      c.wait('đã bấm “…” – chờ hộp hỏi lấy số thứ tự mới…');
      v = await sttWait(K, C, c, read, 20000, la);
      if (v) break;
      const s1 = stOf(K, x);
      const n1 = +s1.bl2sttN || 1;
      if (!la.n || n1 >= 3 || s1.bl2lt || s1.htClick)
        throw new Error(`đã bấm “…” lấy số thứ tự mà ô vẫn trống${la.n ? ` (trang báo: ${la.chu})` : ' (20 giây)'} – tiện ích không bấm lại, bạn xem trang`);
      await K.setMark(x.tb, 'bl2sttN', n1 + 1);
      c.wait(`trang báo “${la.chu}”, ô số còn trống – lấy số lần ${n1 + 1}`);
      await K.sleep(1500 + Math.floor(Math.random() * 1500)); // lệch nhịp với luồng khác
    }
    c.ok(`đã lấy số ${v}`);
    return true;
  }
  // Điều kiện cấp giấy = “Chưa đủ điều kiện cấp giấy”, tích “Đăng ký lần đầu” (như Việt Yên: phần donDK của bộ điền, không theo mẫu tab Trường)
  async function donDK(K, C) {
    const c = C.step('Điều kiện cấp giấy, Đăng ký lần đầu');
    await dialogs(K, C, c);
    const f = K.mustFill(await K.fillSec('donDK', { dieuKienCapGiay: K.bl.C.DK_CAP_GIAY, dangKyLanDau: true }, true));
    c.ok(f.results.map((y) => `${y.name}: ${y.value}`).join(', '));
    const ch = f.results.some((y) => y.changed);
    if (ch) await K.sleep(800); // trang có thể tự điền thêm sau khi tích
    return ch;
  }

  // ---------- (01/12 – Bắc Lũng) Chủ sử dụng = Hộ gia đình ----------
  // nút thả xuống “Thêm” của khối Chủ sử dụng (theo id như bộ điền, không có thì theo chú thích “Thêm chủ sử dụng”) → mục “Hộ gia đình” (phải
  // duy nhất). Bộ điền chỉ tự mở “Thêm → Cá nhân”. '' = đã bấm, khác = vì sao không bấm
  async function menuHo(K) {
    const root = winEl(K, DON_RE) || document;
    let bs = [...root.querySelectorAll('#btnThemChuSuDung')].filter(shown);
    if (bs.length !== 1) bs = [...root.querySelectorAll('a[title], button[title]')].filter((b) => shown(b) && !b.closest('#' + HOST) && keyOf(K, b.title) === 'them chu su dung');
    if (bs.length !== 1) return bs.length ? 'thấy nhiều nút “Thêm” của Chủ sử dụng' : 'không thấy nút “Thêm” của Chủ sử dụng';
    const dd = bs[0].closest('.dropdown, .btn-group') || bs[0].parentElement;
    const list = dd && dd.querySelector('.dropdown-menu, [role="menu"]');
    const its = list ? [...list.querySelectorAll('a, button, li')].filter((a) => keyOf(K, a.textContent) === 'ho gia dinh') : [];
    const one = its.filter((a) => !its.some((o) => o !== a && a.contains(o)));
    if (one.length !== 1) return 'không thấy (hoặc thấy nhiều) mục “Hộ gia đình” trong nút “Thêm”';
    K.clickPage(bs[0]); // mở danh sách thả xuống (như bạn bấm)
    await pause(250);
    K.clickPage(one[0]); // “Hộ gia đình” → trang mở cửa sổ hộ (không phải nút Lưu)
    return '';
  }
  // đọc lại cửa sổ cá nhân trước khi Lưu: ô đọc được phải đúng dữ liệu (Địa chỉ chi tiết trang tự ghi sau Tổ dân phố – chờ tới ~3 giây)
  async function checkCa(K, C, v, thon) {
    let items = null;
    for (let n = 0; n < 6; n++) {
      C.stopIf();
      items = await scanWin(K, CA_RE);
      if (!items) throw new Error('cửa sổ cá nhân không còn nằm trên cùng – tiện ích không bấm Lưu');
      const dc = itemOf(K, items, 'diaChi');
      if (!dc || K.norm(valOf(dc)).includes(K.norm(thon))) break;
      await pause(500);
    }
    const lech = [];
    const chk = (name, it, ok) => {
      if (it && !ok(valOf(it))) lech.push(name);
    };
    chk('Họ tên', itemOf(K, items, 'hoTen'), (s) => vNorm(s) === vNorm(v.hoTen));
    chk('Năm sinh', itemOf(K, items, 'namSinh'), (s) => s === v.namSinh);
    chk('Giới tính (ô Nam)', itemOf(K, items, 'gioiTinhNam'), (b) => b === v.gioiTinhNam);
    chk('Số giấy tờ', itemOf(K, items, 'soGiayTo'), (s) => K.digitsOf(s) === v.soGiayTo);
    chk('Mã số định danh', itemOf(K, items, '', 'Mã số định danh'), (s) => K.digitsOf(s) === v.maDinhDanh);
    chk('Tổ dân phố', itemOf(K, items, '', 'Tổ dân phố'), (s) => vNorm(s) === vNorm(thon));
    chk('Địa chỉ chi tiết (chưa có thôn)', itemOf(K, items, 'diaChi'), (s) => K.norm(s).includes(K.norm(thon)));
    if (lech.length) throw new Error(`cửa sổ cá nhân: ô ${lech.join(', ')} chưa đúng dữ liệu TB – tiện ích không bấm Lưu`);
  }
  // (1.22.16) không bấm được “+”: tả ngắn khối Chủ hộ trên trang (tên lớp / chú thích nút – không có dữ liệu người) để sửa không cần ảnh chụp
  function taChuHo(K) {
    const box = winEl(K, HO_RE);
    if (!box) return 'không đọc được cửa sổ hộ';
    const ks = [...box.querySelectorAll('[data-title]')].filter(shown).map((e) => `${e.getAttribute('data-title')}:${e.querySelectorAll('a, button').length} nút`);
    const bs = [...box.querySelectorAll('a[name], a[title], button[title]')].filter(shown).map((e) => e.getAttribute('name') || e.getAttribute('title') || e.getAttribute('data-original-title') || '');
    return safe(`khối: ${ks.slice(0, 4).join(', ') || 'không'}; nút: ${bs.filter(Boolean).slice(0, 6).join(', ') || 'không'}`);
  }
  // cửa sổ hộ → nút “+” cạnh Chủ hộ → cửa sổ “Thông tin cá nhân”: Họ tên, Nam, Năm sinh, Số giấy tờ, Mã số định danh = CCCD (mặc định sẵn của
  // trang giữ nguyên; không điền Ngày sinh / Ngày cấp / Ngày hết hạn) → Tổ dân phố = thôn (trang tự ghi Địa chỉ chi tiết) → đọc lại → Lưu →
  // hộp “Giấy tờ tùy thân đã tồn tại” → Đồng ý → về cửa sổ hộ. Trả giờ bấm Lưu
  async function caNhan(K, C, x, p, cccd) {
    let c = C.step('Chủ hộ: nút “+” → cửa sổ cá nhân');
    await formReady(K, C, HO_RE);
    await dialogs(K, C, c);
    // (1.22.17) bộ điền không thấy → tìm thẳng nút “+” của khối Chủ hộ theo mã trang (a[name=addcanhan] trong khối data-title “Chủ hộ”), đúng một nút mới bấm
    const nutThem = () => {
      const box = winEl(K, HO_RE);
      const bs = box
        ? [...box.querySelectorAll('a[name="addcanhan"], button[name="addcanhan"]')].filter((b) => {
            const k = b.closest('[data-title]');
            return shown(b) && !b.classList.contains('disabled') && !!k && keyOf(K, k.getAttribute('data-title')) === 'chu ho';
          })
        : [];
      return bs.length === 1 ? bs[0] : null;
    };
    // chưa thấy nút (trang đang dựng khối Chủ hộ) → thử lại tới 6 giây; chỉ bấm MỘT lần
    let rs = null;
    for (const t0 = Date.now(); ; ) {
      rs = await K.act('blClickNear', { scope: 'modal', win: HO_RE.source, label: 'Chủ hộ', sym: ['+'], icon: ['fa-plus', 'fa-plus-circle'], title: 'Thêm' });
      if (okOf(rs) || Date.now() - t0 > 6000 * K.slowK()) break;
      const nut = HO_RE.test(tkey(K, await topWin(K, C))) ? nutThem() : null;
      if (nut) {
        K.clickPage(nut);
        rs = [{ ok: true, n: 1, btn: 'addcanhan' }];
        break;
      }
      C.stopIf();
      await pause(700);
      await dialogs(K, C, c);
    }
    if (!okOf(rs)) throw new Error(`không bấm được nút “+” cạnh Chủ hộ (${whyOf(rs) || 'không thấy nút'}; ${taChuHo(K)})`);
    if (!(await waitWin(K, C, c, CA_RE, 15000))) throw new Error('đã bấm “+” cạnh Chủ hộ mà 15 giây chưa thấy cửa sổ “Thông tin cá nhân”');
    await formReady(K, C, CA_RE);
    c.ok();
    c = C.step('Cửa sổ cá nhân: Họ tên, Nam, Năm sinh, Số giấy tờ, Mã số định danh');
    const v = { hoTen: String(p.hoTen).trim(), namSinh: namSinhOf(p), gioiTinhNam: K.norm(p.gioiTinh) === 'nam', soGiayTo: cccd, maDinhDanh: cccd };
    const r = await fillWin(K, CA_SEC, v);
    await noOpen(K, r.f, CA_RE, 'cửa sổ cá nhân');
    if (!r.f)
      throw new Error(
        r.dup
          ? 'đơn đã có chủ này – không thêm nữa'
          : r.late
            ? 'cửa sổ cá nhân đã đóng giữa chừng (bộ điền vừa mở cửa sổ khác – lần sau 🤖 đóng không lưu rồi làm lại)'
            : r.err || 'không điền được cửa sổ cá nhân'
      );
    const bad = badOf(r.f);
    if (bad.length) throw new Error(`cửa sổ cá nhân chưa điền được: ${bad.join('; ')}`);
    c.ok(`${r.f.results.length} ô ✓`);
    c = C.step('Cửa sổ cá nhân: Tổ dân phố');
    const thon = K.bl.thon(x);
    await dialogs(K, C, c);
    const pk = await thonPick(K, C, CA_RE, thon);
    if (!pk.ok) throw new Error(`không chọn được Tổ dân phố “${thon}” (${pickWhy(pk)})`);
    c.ok(pk.picked || thon);
    c = C.step('Cửa sổ cá nhân: đọc lại, Lưu');
    await checkCa(K, C, v, thon);
    await dialogs(K, C, c);
    await mustCv2(K, 'bấm “Lưu” cửa sổ cá nhân');
    const t0 = Date.now();
    const rs2 = await markClick(K, x, 'bl2ca', t0, () => K.act('clickBtn', { texts: ['Lưu'], inModal: true, win: CA_RE.source }));
    if (!okOf(rs2)) throw new Error(`không bấm được “Lưu” của cửa sổ cá nhân (${whyOf(rs2) || 'không thấy nút'})`);
    c.wait('đã bấm “Lưu”, chờ trang lưu (hộp “Giấy tờ tùy thân đã tồn tại” → Đồng ý)…');
    await waitSaved(K, C, c, t0, CA_RE, HO_RE, 'cửa sổ cá nhân');
    c.ok('về cửa sổ hộ gia đình');
    return t0;
  }
  // cửa sổ hộ đã có chủ hộ (dòng có số giấy tờ của chủ hộ, hoặc trang báo “Chọn cá nhân thành công”) → Lưu → về cửa sổ đơn
  async function luuHo(K, C, x, cccd, tCa) {
    const c = C.step('Lưu cửa sổ hộ gia đình');
    const re = new RegExp(`(^|\\D)${cccd}(\\D|$)`);
    const has = () => {
      const box = winEl(K, HO_RE);
      return (!!box && re.test(box.textContent || '')) || K.toastsSince(tCa).some((y) => /chon ca nhan thanh cong/.test(y.text));
    };
    if (!(await until(K, C, has, 6000))) throw new Error('cửa sổ hộ gia đình chưa có chủ hộ sau khi lưu cá nhân – tiện ích không bấm Lưu hộ');
    await dialogs(K, C, c);
    if (!HO_RE.test(tkey(K, await topWin(K, C)))) throw new Error('cửa sổ hộ gia đình không nằm trên cùng – tiện ích không bấm Lưu hộ');
    await mustCv2(K, 'bấm “Lưu” cửa sổ hộ gia đình');
    const t0 = Date.now();
    const rs = await markClick(K, x, 'bl2ho', t0, () => K.act('clickBtn', { texts: ['Lưu'], inModal: true, win: HO_RE.source }));
    if (!okOf(rs)) throw new Error(`không bấm được “Lưu” của cửa sổ hộ gia đình (${whyOf(rs) || 'không thấy nút'})`);
    c.wait('đã bấm “Lưu”, chờ trang lưu…');
    await waitSaved(K, C, c, t0, HO_RE, DON_RE, 'cửa sổ hộ gia đình');
    c.ok('về cửa sổ đơn');
  }
  // Chủ sử dụng = Hộ gia đình, chỉ Chủ hộ (không vợ / chồng, thành viên): Thêm → Hộ gia đình → cửa sổ cá nhân → cửa sổ hộ Lưu → cây đơn có
  // “Hộ gia đình …” với số CCCD. Đã có → bỏ qua; lần trước đã bấm Lưu hộ mà cây chưa có → chờ cây nạp xong, vẫn chưa có thì làm lại (tối đa 2
  // lần). true = vừa thêm
  async function ho(K, C, x) {
    const p = x.chu[0];
    const cccd = K.digitsOf(p.soGiayTo);
    const onTree = () => hoOnTree(K, cccd);
    const c = C.step('Chủ sử dụng: Hộ gia đình (chủ hộ)');
    // cây đang tải → chờ nạp xong; vẫn đang tải thì dừng (không thêm hộ khi chưa đọc được cây – tránh hộ trùng)
    const look = async (h) => {
      if (h === 'tai') h = await settled(K, C, onTree);
      if (h === null) throw new Error('cửa sổ “Nhập đơn đăng ký” không nằm trên cùng');
      if (h === 'tai') throw new Error('cây Chủ sử dụng của đơn còn đang tải – 🤖 làm lại sau');
      return h;
    };
    if ((await look(await onTree())) === true) {
      c.skip('đã có trong đơn');
      return false;
    }
    const s = stOf(K, x);
    if (s.bl2ho) {
      c.wait(`lần trước đã bấm “Lưu” cửa sổ hộ lúc ${hhmm(s.bl2ho)} – chờ đơn nạp xong rồi xem lại…`);
      if ((await look(await settled(K, C, onTree))) === true) {
        c.ok('đã có trong đơn (lần trước đã lưu)');
        return true;
      }
      const n = (+s.bl2hoN || 0) + 1;
      if (n > 2) throw new Error(`đã bấm Lưu hộ gia đình ${n} lần mà đơn vẫn chưa có hộ – bạn xem trên VBDLIS (trang báo lỗi?)`);
      await K.setMark(x.tb, 'bl2hoN', n);
      c.wait(`lần trước bấm Lưu mà đơn chưa có hộ – làm lại (lần ${n + 1})`);
    }
    const c1 = C.step('Thêm → Hộ gia đình');
    await dialogs(K, C, c1);
    const why = await menuHo(K);
    if (why) throw new Error(`${why} – tiện ích chưa mở được cửa sổ hộ gia đình`);
    if (!(await waitWin(K, C, c1, HO_RE, 15000))) throw new Error('đã bấm “Thêm → Hộ gia đình” mà 15 giây chưa thấy cửa sổ “Thông tin hộ gia đình”');
    c1.ok();
    const tCa = await caNhan(K, C, x, p, cccd);
    await luuHo(K, C, x, cccd, tCa);
    if ((await settled(K, C, onTree)) !== true)
      throw new Error('đã lưu hộ gia đình mà cây Chủ sử dụng của đơn chưa có hộ mang số CCCD của chủ hộ – bạn xem trên VBDLIS');
    c.ok('đã vào đơn');
    return true;
  }

  // ---------- (01/12 – Bắc Lũng) thửa đất ----------
  // ô “Diện tích PL” (trang tự chép Diện tích sang) → xóa trắng, đọc lại phải trống
  async function clearPL(K) {
    const rs = await K.act('blClearField', { win: THUA_RE.source, label: 'Diện tích PL' });
    const r = okOf(rs);
    if (!r) throw new Error(`không xóa được ô “Diện tích PL” (${whyOf(rs) || 'không thấy ô'}) – tiện ích không lưu thửa`);
    if (!noNum(r.value)) throw new Error('ô “Diện tích PL” vẫn còn số sau khi xóa – tiện ích không lưu thửa');
  }
  // MĐSD cấp giấy: gõ tìm mã (vd. “luc”), chọn tên đầy đủ (K.bl.C.MDSD); không được → cách Việt Yên (chọn theo mã trong danh sách, gần đúng
  // khi chỉ có một lựa chọn)
  async function mdsdPick(K, C, c, t) {
    const code = mdsdCode(t);
    const want = (K.bl.C.MDSD || {})[code] || '';
    await dialogs(K, C, c, true);
    let why = `chưa có tên đầy đủ của mục đích ${code}`;
    if (want) {
      const pk = await pick(K, THUA_RE, 'MĐSD cấp giấy', code.toLowerCase(), want);
      if (pk.ok) return `MĐSD ${pk.picked || want}`;
      why = pickWhy(pk);
    }
    const r = await fillWin(K, 'thua', { mdsd: want || String(t.mdsd).trim() });
    await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
    const res = r.f && r.f.results.find((y) => y.key === 'mdsd');
    if (!res || !res.ok)
      throw new Error(`không chọn được MĐSD cấp giấy ${code} (gõ tìm: ${why}; chọn trong danh sách: ${res ? safe(res.msg) : r.err || 'không thấy ô'})`);
    return `MĐSD ${want || code} (chọn trong danh sách)`;
  }
  // Nguồn gốc đất: gõ tìm “nhà nước giao”, chọn đúng K.bl.C.NGUON_GOC; không được → chọn đúng chữ trong danh sách (cách Việt Yên)
  async function nguonGocPick(K, C, c) {
    const want = K.bl.C.NGUON_GOC;
    await dialogs(K, C, c, true);
    const pk = await pick(K, THUA_RE, 'Nguồn gốc đất', 'nhà nước giao', want);
    if (pk.ok) return 'Nguồn gốc đất';
    const r = await fillWin(K, 'thua', { nguonGoc: want });
    await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
    const res = r.f && r.f.results.find((y) => y.key === 'nguonGoc');
    if (!res || !res.ok)
      throw new Error(`không chọn được Nguồn gốc đất (gõ tìm: ${pickWhy(pk)}; chọn trong danh sách: ${res ? safe(res.msg) : r.err || 'không thấy ô'})`);
    return 'Nguồn gốc đất (chọn trong danh sách)';
  }
  // Diện tích PL để trống → MĐSD → Thời hạn SD (ô chữ) → Nguồn gốc đất → Tổ dân phố = thôn (trang tự ghi Địa chỉ chi tiết) – thứ tự như video
  async function thuaMore(K, C, c, t, thon) {
    const out = [];
    await dialogs(K, C, c, true);
    await clearPL(K);
    out.push('Diện tích PL trống');
    out.push(await mdsdPick(K, C, c, t));
    await dialogs(K, C, c, true);
    const r = await fillWin(K, 'thua', { thoiHan: K.bl.C.THOI_HAN });
    await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
    const th = r.f && r.f.results.find((y) => y.key === 'thoiHan');
    if (!th || !th.ok) throw new Error(`không điền được Thời hạn SD (${th ? safe(th.msg) : r.err || 'không thấy ô Thời hạn SD'})`);
    out.push('Thời hạn SD');
    out.push(await nguonGocPick(K, C, c));
    await dialogs(K, C, c, true);
    const pk = await thonPick(K, C, THUA_RE, thon);
    if (!pk.ok) throw new Error(`không chọn được Tổ dân phố “${thon}” (${pickWhy(pk)})`);
    out.push(`Tổ dân phố ${pk.picked || thon}`);
    return out.join(' · ');
  }
  // đọc lại cửa sổ thửa trước khi Lưu: Diện tích PL bị trang chép lại → xóa lần nữa; ô đọc được phải đúng (Địa chỉ chi tiết chờ tới ~3 giây)
  async function checkThua(K, C, tv, a, t, thon) {
    const B = K.bl.C;
    let items = null;
    for (let n = 0; n < 6; n++) {
      C.stopIf();
      items = await scanWin(K, THUA_RE);
      if (!items) throw new Error('cửa sổ thửa không còn nằm trên cùng – tiện ích không bấm Lưu');
      const dc = itemOf(K, items, 'diaChi');
      if (!dc || K.norm(valOf(dc)).includes(K.norm(thon))) break;
      await pause(500);
    }
    const pl = itemOf(K, items, 'dienTichPL');
    if (pl && !noNum(valOf(pl))) {
      await clearPL(K);
      items = await scanWin(K, THUA_RE);
      if (!items) throw new Error('cửa sổ thửa không còn nằm trên cùng – tiện ích không bấm Lưu');
    }
    const code = mdsdCode(t);
    const want = (B.MDSD || {})[code] || '';
    const lech = [];
    const chk = (name, it, ok) => {
      if (it && !ok(valOf(it))) lech.push(name);
    };
    chk('Số thửa', itemOf(K, items, 'soThua'), (s) => idNorm(s) === idNorm(tv.soThua));
    chk('Số tờ', itemOf(K, items, 'soTo'), (s) => idNorm(s) === idNorm(tv.soTo));
    chk('Diện tích', itemOf(K, items, 'dienTich'), (s) => Math.abs(pageNum(s) - Number(a)) < 1e-6);
    chk('Diện tích PL (phải để trống)', itemOf(K, items, 'dienTichPL'), noNum);
    chk('MĐSD cấp giấy', itemOf(K, items, 'mdsd'), (s) => (want ? vNorm(s) === vNorm(want) : K.norm(s).startsWith(K.norm(code))));
    chk('Thời hạn SD', itemOf(K, items, 'thoiHan'), (s) => vNorm(s) === vNorm(B.THOI_HAN));
    chk('Nguồn gốc đất', itemOf(K, items, 'nguonGoc'), (s) => vNorm(s) === vNorm(B.NGUON_GOC));
    chk('Tổ dân phố', itemOf(K, items, '', 'Tổ dân phố'), (s) => vNorm(s) === vNorm(thon));
    chk('Địa chỉ chi tiết (chưa có thôn)', itemOf(K, items, 'diaChi'), (s) => K.norm(s).includes(K.norm(thon)));
    if (lech.length) throw new Error(`cửa sổ thửa: ô ${lech.join(', ')} chưa đúng – tiện ích không bấm Lưu`);
  }
  // Thửa (chưa có trên cây): Thêm → Thửa đất (bộ điền mở cửa sổ, điền Số thửa, Số tờ, Diện tích) → Diện tích PL trống, MĐSD, Thời hạn SD,
  // Nguồn gốc đất, Tổ dân phố → đọc lại → Lưu → cây đơn có “<thửa> (<tờ>)”. Đã có → bỏ qua; lần trước đã bấm Lưu mà cây chưa có → chờ cây
  // nạp xong, vẫn chưa có thì làm lại (tối đa 2 lần). true = vừa thêm
  async function thua(K, C, x, i) {
    try {
      return await thua1(K, C, x, i);
    } catch (e) {
      if (!e || !e.daTon) throw e;
      return boThua(K, C, x, x.thua[i], e);
    }
  }
  const thuaKey = (t) => `${String(t.soTo).trim()}_${String(t.soThua).trim()}`;
  const daBo = (K, x, t) => !!(stOf(K, x).bl2bo || {})[thuaKey(t)];
  // (1.22.23 – bạn 03/12: “Tạm hoãn TB đó”) MỌI thửa của TB đều “đã tồn tại” → dừng ở đây (🤖 ⏸ TB, đóng đơn): không Lưu thông tin đăng ký, không Hoàn tất,
  // không chuyển lãnh đạo một đơn không có thửa. Muốn thử lại: đổi tay ô Trạng thái sang Bước 2 / Bước 4 (bỏ dấu bl2bo)
  const loiHet = (n, m) => Object.assign(new Error(m), { hetThua: n }); // (1.22.27) bước 4 nhận ra lỗi này
  const trungHet = (K, x) => !!(x.thua || []).length && x.thua.every((t) => daBo(K, x, t));
  // (1.22.28 – bạn 03/12: “cái bước 2 mà thửa trùng hết thì tích đã xử lý hết và chuyển tiếp cho lãnh đạo”, thay “Tạm hoãn TB đó”) bước 2: không báo lỗi nữa –
  // ghi dấu bl2tr { at, n }, đóng đơn (không Lưu thông tin đăng ký, không Hoàn tất) → tichHet → chuyển lãnh đạo. hetThua (báo lỗi) chỉ còn dùng ở bước 4
  async function trungVe(K, C, x) {
    C.step('Thửa của đơn').skip(`cả ${x.thua.length} thửa trang đều báo “Thửa đất đã tồn tại” – đóng đơn (không lưu), tích hết “Đã xử lý”, chuyển lãnh đạo`);
    await K.setMark(x.tb, 'bl2tr', { at: Date.now(), n: x.thua.length });
    return backQt(K, C, 0);
  }
  async function tichHet(K, C) {
    for (let n = 0; n < 6; n++) {
      const r = (await qtCv(K, C)).rows.find((y) => y.chk && !y.chk.checked);
      if (!r) return;
      const c = C.step(`Tích “Đã xử lý” – ${r.name}`);
      if (!C.tickQt) throw new Error(`ô “Đã xử lý” của ${r.name} chưa tích – bạn tích tay rồi 🤖 làm tiếp`);
      c.ok(await C.tickQt(r));
      await K.sleep(500);
    }
    throw new Error('tích “Đã xử lý” rồi mà Quy trình vẫn còn ô chưa tích – tiện ích không chuyển lãnh đạo, bạn xem');
  }
  function hetThua(K, C, x) {
    const l = x.thua || [];
    if (!trungHet(K, x)) return;
    C.step('Thửa của đơn');
    throw loiHet(l.length,
      `cả ${l.length} thửa của TB ${x.tb} trang đều báo “Thửa đất đã tồn tại” – đơn không có thửa nào nên 🤖 không lưu đơn, không chuyển lãnh đạo; bạn xem trên VBDLIS thửa đang ở hồ sơ nào (muốn 🤖 thử lại: đổi ô Trạng thái sang đúng bước của hồ sơ – Bước 2 hoặc Bước 4)`
    );
  }
  // (1.22.22) trang báo “Thửa đất đã tồn tại”: Đồng ý hộp báo, đóng cửa sổ thửa KHÔNG lưu, ghi dấu bl2bo (lần sau không thử lại). false = không thêm
  async function boThua(K, C, x, t, e) {
    const c = C.step(`Thửa ${t.soThua} tờ ${t.soTo}: bỏ qua`);
    c.wait('trang báo “Thửa đất đã tồn tại” – đóng cửa sổ thửa (không lưu)…');
    const rule = { re: 'thua.*da ton tai|thua.*da co trong', btn: ['Đồng ý', 'OK', 'Đóng'] };
    for (let n = 0; n < 5 && (await openDlg(K)); n++) {
      C.stopIf();
      if (!okOf(await K.act('answerDialog', { rules: [rule], learned: [] }))) await C.waitDialogs(c);
      await pause(600);
    }
    if (await openDlg(K)) throw e;
    if (THUA_RE.test(tkey(K, await topWin(K, C)))) {
      if (!okOf(await K.act('closeTop', { win: THUA_RE.source }))) throw e;
    }
    if (!(await waitWin(K, C, c, DON_RE, 15000))) throw e;
    await K.setMark(x.tb, 'bl2bo', { ...(stOf(K, x).bl2bo || {}), [thuaKey(t)]: Date.now() });
    // [app] 03/12 (thử trên trang giả lập: TB 1 thửa trùng, về bước 4 hết 3 lần “Lưu” trước khi kịp chốt) trang đã từ chối rõ, không lưu gì → bỏ dấu “đã bấm
    // Lưu” của thửa này: không tính vào 3 lần, lần sau không phải chờ xem đơn có thửa chưa
    const th = { ...(stOf(K, x).bl2th || {}) };
    if (th[thuaKey(t)]) {
      delete th[thuaKey(t)];
      await K.setMark(x.tb, 'bl2th', th);
    }
    c.skip('trang báo “Thửa đất đã tồn tại” – không thêm thửa này, làm tiếp');
    return false;
  }
  async function thua1(K, C, x, i) {
    const t = x.thua[i];
    const tv = { soThua: String(t.soThua).trim(), soTo: String(t.soTo).trim() };
    const tk = `${tv.soTo}_${tv.soThua}`;
    const lab = `Thửa ${tv.soThua} tờ ${tv.soTo} (${i + 1}/${x.thua.length})`;
    const onTree = () => thuaOnTree(K, tv);
    let c = C.step(lab);
    await treeReady(K, C); // cây vừa nạp lại (sau khi lưu hộ / thửa trước) → đọc khi đã nạp xong
    const h0 = await onTree();
    if (h0 === null) throw new Error('cửa sổ “Nhập đơn đăng ký” không nằm trên cùng');
    if (h0) {
      c.skip('đã có trong đơn');
      return false;
    }
    if (daBo(K, x, t)) {
      c.skip('đã bỏ qua lần trước (trang báo “Thửa đất đã tồn tại”)');
      return false;
    }
    // (1.22.22) dấu Lưu của bản trước (không có v): bản đó dừng ở hộp “đã tồn tại” rồi đếm thành “lưu hụt” → không tính, thử lại
    const m0 = (stOf(K, x).bl2th || {})[tk];
    const m = m0 && !m0.v ? { ...m0, n: 0 } : m0;
    if (m) {
      c.wait(`lần trước đã bấm “Lưu” thửa này lúc ${hhmm(m.at)} – chờ đơn nạp xong rồi xem lại…`);
      const h = await settled(K, C, onTree);
      if (h === true) {
        c.ok('đã có trong đơn (lần trước đã lưu)');
        return true;
      }
      if (h === null) throw new Error('cửa sổ “Nhập đơn đăng ký” không nằm trên cùng');
      if ((m.n || 1) > 2) throw new Error(`đã bấm Lưu thửa này ${m.n} lần mà đơn vẫn chưa có – bạn xem trên VBDLIS (trang báo lỗi?)`);
      c.wait(`lần trước bấm Lưu mà đơn chưa có thửa này – làm lại (lần ${(m.n || 1) + 1})`);
    }
    const a = area(t.dienTich).v;
    await dialogs(K, C, c, true);
    let r = await fillWin(K, 'thua', { ...tv, dienTich: a });
    if (r.dup) {
      c.skip('đã có trong đơn');
      return false;
    }
    if (r.late) {
      c.wait('đã bấm “Thêm → Thửa đất”, đang chờ cửa sổ hiện…');
      if (!(await waitWin(K, C, c, THUA_RE, 30000, true))) throw new Error('đã bấm “Thêm → Thửa đất” mà 30 giây chưa thấy cửa sổ thửa');
      r = await fillWin(K, 'thua', { ...tv, dienTich: a });
    }
    if (!r.f) throw new Error(r.err || 'không mở được cửa sổ thửa');
    let bad = badOf(r.f);
    // (1.22.16) trang đổ lại ô lúc cửa sổ vừa mở có thể xóa số vừa điền → chờ xong, đọc lại, thiếu thì điền lại (tới 3 lần)
    for (let n = 0; n < 3; n++) {
      await formReady(K, C, THUA_RE);
      await dialogs(K, C, c, true);
      const items = await scanWin(K, THUA_RE);
      if (!items) throw new Error('cửa sổ thửa không còn nằm trên cùng');
      const sai = (k, ok) => {
        const it = itemOf(K, items, k);
        return !!it && !ok(valOf(it));
      };
      const lai = sai('soThua', (s) => idNorm(s) === idNorm(tv.soThua)) || sai('soTo', (s) => idNorm(s) === idNorm(tv.soTo)) || sai('dienTich', (s) => Math.abs(pageNum(s) - Number(a)) < 1e-6);
      if (!lai && !bad.length) break;
      if (n === 2) break;
      c.wait('trang vừa đổ lại ô của cửa sổ – điền lại…');
      r = await fillWin(K, 'thua', { ...tv, dienTich: a });
      await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
      if (!r.f) throw new Error(r.err || 'không điền lại được cửa sổ thửa');
      bad = badOf(r.f);
    }
    if (bad.length) throw new Error(`cửa sổ thửa chưa điền được: ${bad.join('; ')}`);
    c.ok(`Số thửa, Số tờ, Diện tích ${a} m²`);
    const thon = K.bl.thon(x);
    c = C.step(`${lab}: Diện tích PL, MĐSD, Thời hạn SD, Nguồn gốc, Tổ dân phố`);
    c.ok(await thuaMore(K, C, c, t, thon));
    c = C.step(`${lab}: đọc lại, Lưu`);
    await checkThua(K, C, tv, a, t, thon);
    await dialogs(K, C, c, true);
    await mustCv2(K, 'bấm “Lưu” cửa sổ thửa');
    const t0 = Date.now();
    const m2 = { ...(stOf(K, x).bl2th || {}), [tk]: { at: t0, n: ((m && m.n) || 0) + 1, v: 22 } };
    const rs = await markClick(K, x, 'bl2th', m2, () => K.act('clickBtn', { texts: ['Lưu'], inModal: true, win: THUA_RE.source }));
    if (!okOf(rs)) throw new Error(`không bấm được “Lưu” của cửa sổ thửa (${whyOf(rs) || 'không thấy nút'})`);
    c.wait('đã bấm “Lưu”, chờ trang lưu…');
    await waitSaved(K, C, c, t0, THUA_RE, DON_RE, 'cửa sổ thửa', true);
    if ((await settled(K, C, onTree)) !== true) throw new Error('đã lưu thửa mà cây “Thửa đất và tài sản” của đơn chưa có thửa này – bạn xem trên VBDLIS');
    c.ok('đã vào đơn');
    return true;
  }

  // ---------- (01/12 – Bắc Lũng) đối chiếu, Lưu thông tin đăng ký, Hoàn tất ----------
  // cây đơn có hộ (số CCCD) và đủ mọi thửa của TB; mục lạ trên cây → chỉ ghi ⚠ (như phiếu đối chiếu Việt Yên), không dừng
  async function doiChieu(K, C, x) {
    const c = C.step('Đối chiếu đơn với dữ liệu');
    const cccd = K.digitsOf(x.chu[0].soGiayTo);
    const miss = [];
    const bo = x.thua.filter((t) => daBo(K, x, t)); // (1.22.22) thửa trang báo đã tồn tại – bạn chọn bỏ qua
    if ((await hoOnTree(K, cccd)) !== true) miss.push('hộ gia đình (chủ hộ)');
    for (const t of x.thua) {
      if (bo.includes(t)) continue;
      const tv = { soThua: String(t.soThua).trim(), soTo: String(t.soTo).trim() };
      if ((await thuaOnTree(K, tv)) !== true) miss.push(`thửa ${tv.soThua} tờ ${tv.soTo}`);
    }
    if (miss.length) throw new Error(`đơn còn thiếu: ${miss.join('; ')}`);
    const f = okOf(await K.act('donRead'));
    const roots = (nodes) => (nodes || []).filter((n) => !n.level && !/^khong co du lieu/.test(K.norm(n.text)));
    const re = new RegExp(`(^|\\D)${cccd}(\\D|$)`);
    const keys = new Set(x.thua.map((t) => `${idNorm(t.soThua)}|${idNorm(t.soTo)}`));
    const chuLa = f ? roots(f.chu).filter((n) => !(/^ho gia dinh\b/.test(K.norm(n.text)) && re.test(n.text))).length : 0;
    const thuaLa = f
      ? roots(f.thua).filter((n) => {
          const mm = /(\d+)\s*\(\s*(\d+)\s*\)/.exec(n.text);
          return mm && !keys.has(`${idNorm(mm[1])}|${idNorm(mm[2])}`);
        }).length
      : 0;
    const extra = [chuLa && `${chuLa} chủ sử dụng khác`, thuaLa && `${thuaLa} thửa không có trong dữ liệu TB`].filter(Boolean);
    if (extra.length && C.log) C.log('⚠', 'warn', K.esc(`Đơn có thêm ${extra.join(', ')} – tiện ích vẫn lưu đơn; bạn xem lại`));
    if (bo.length && C.log)
      C.log('⚠', 'warn', K.esc(`TB ${x.tb}: bỏ qua ${bo.length}/${x.thua.length} thửa trang báo “đã tồn tại” (${bo.map((t) => `thửa ${t.soThua} tờ ${t.soTo}`).join(', ')})`));
    c.ok(`hộ gia đình + ${x.thua.length - bo.length} thửa đã có trong đơn${bo.length ? `, bỏ qua ${bo.length} thửa đã tồn tại` : ''}`);
  }
  // bấm một nút của cửa sổ đơn rồi chờ câu báo thành công (hộp đã biết → trả lời, hộp lạ → chờ bạn); dấu `mark` ghi TRƯỚC khi bấm
  async function press(K, C, x, label, stage, okRe, okSay, mark) {
    const c = C.step(`Bấm “${label}”`);
    await dialogs(K, C, c);
    const t0 = Date.now();
    const rs = await markClick(K, x, mark, t0, () => K.act('clickBtn', { texts: [label], inModal: true, win: DON_RE.source }));
    if (!okOf(rs)) throw new Error(`không bấm được “${label}” (${whyOf(rs) || 'không thấy nút'})`);
    c.wait('đã bấm, chờ trang lưu…');
    let tAct = t0;
    for (;;) {
      C.stopIf();
      await pause(400);
      if ((K.S.lastMsg[stage] || 0) > t0 || K.toastsSince(t0).some((y) => okRe.test(y.text))) break;
      if (await dialogs(K, C, c)) {
        tAct = Date.now();
        continue;
      }
      if (K.pageWorking()) {
        tAct = Date.now();
        continue;
      }
      const bad = K.toastsSince(t0).find(K.toastBad);
      if (bad && Date.now() - t0 > 3000) throw new Error(`đã bấm “${label}” – trang báo “${safe(bad.raw)}”`);
      if (Date.now() - tAct > 90000 * K.slowK()) throw new Error(`đã bấm “${label}” nhưng 90 giây chưa thấy “${okSay}” – xem lại trang`);
    }
    c.ok(`trang báo “${okSay}”`);
  }
  // Lưu thông tin đăng ký (“Cập nhật đơn đăng ký thành công”; đơn đã lưu, lần chạy này không đổi gì → không bấm lại) → Hoàn tất (“Lưu đơn đăng
  // ký thành công”, cửa sổ đơn tự đóng) → ghi mốc nhập đơn. Lưu đơn chặt (27/11): Mã đơn đúng số của TB, phải có câu báo thành công
  async function hoanTat(K, C, x, so, changed) {
    const id = String(x.tb);
    const s = stOf(K, x);
    if (!(s.htClick && s.bl2htR)) await K.bl.xacNhan(C, x, 'Lưu thông tin đăng ký → Hoàn tất'); // [app] hỏi một lần cho cả hai nút
    if (s.htClick) {
      // lần trước đã bấm Hoàn tất mà chưa thấy câu báo (trang tải lại / bạn tắt 🤖) → bấm lại MỘT lần (như Việt Yên); lần nữa → nhờ bạn xem
      if (s.bl2htR) throw new Error(`đã bấm “Hoàn tất” lúc ${hhmm(s.htClick)} (đã bấm lại 1 lần) mà chưa thấy “Lưu đơn đăng ký thành công” – bạn xem lại đơn trên VBDLIS`);
      await K.setMark(x.tb, 'bl2htR', Date.now());
      C.step('Hoàn tất').skip(`lần trước đã bấm “Hoàn tất” lúc ${hhmm(s.htClick)} mà chưa thấy câu báo thành công – bấm lại một lần`);
    }
    await checkMa(K, C, x, so, 'Mã đơn trước khi lưu đơn');
    if (s.bl2lt && !changed && donListed(K, so) === true)
      C.step('Bấm “Lưu thông tin đăng ký”').skip(`đơn đã lưu lúc ${hhmm(s.bl2lt)} (có trong Danh sách đăng ký), lần này không đổi gì – không bấm lại`);
    else {
      await mustCv2(K, 'bấm “Lưu thông tin đăng ký”');
      await press(K, C, x, 'Lưu thông tin đăng ký', 'lt', /cap nhat don dang ky thanh cong/, 'Cập nhật đơn đăng ký thành công', 'bl2lt');
    }
    await mustCv2(K, 'bấm “Hoàn tất”');
    await press(K, C, x, 'Hoàn tất', 'don', /luu don dang ky thanh cong/, 'Lưu đơn đăng ký thành công', 'htClick');
    K.markStage(id, 'don', 'auto');
    K.setEvt(`✓ TB ${K.esc(id)}: <b>đã nhập đơn</b> (Bắc Lũng – trang báo “Lưu đơn đăng ký thành công”) – 🤖 chuyển lãnh đạo.`);
  }
  // cửa sổ đơn tự đóng sau Hoàn tất (còn mở sau `wait` ms → bấm “Đóng”) → về Quy trình xử lý. false = chưa thấy Quy trình (🤖 mở lại hồ sơ ở
  // lần sau rồi chuyển lãnh đạo)
  async function backQt(K, C, wait) {
    const c = C.step('Về Quy trình xử lý');
    let closed = false;
    for (const t0 = Date.now(); Date.now() - t0 < 25000 * K.slowK(); ) {
      C.stopIf();
      if (await dialogs(K, C, c)) continue;
      const k = tkey(K, await topWin(K, C));
      if (QT_RE.test(k) && K.qtModal()) {
        c.ok();
        return true;
      }
      if (DON_RE.test(k) && !closed && Date.now() - t0 >= wait * K.slowK()) {
        const rs = await K.act('clickBtn', { texts: ['Đóng'], inModal: true, win: DON_RE.source });
        if (!okOf(rs)) throw new Error(`không bấm được “Đóng” của cửa sổ đơn (${whyOf(rs) || 'không thấy nút'}) – bạn tự bấm Đóng, 🤖 làm tiếp`);
        closed = true;
      }
      await pause(400);
    }
    c.skip('chưa thấy cửa sổ Quy trình xử lý – 🤖 mở lại hồ sơ rồi chuyển lãnh đạo ở lần sau');
    return false;
  }
  // cửa sổ “Nhập đơn đăng ký”: Mã đơn → số thứ tự → Điều kiện / Đăng ký lần đầu → hộ gia đình → thửa → đối chiếu → Lưu thông tin đăng ký,
  // Hoàn tất → về Quy trình. true = đã về Quy trình (chuyển tiếp được)
  async function donFlow(K, C, x, so) {
    await checkMa(K, C, x, so, 'Mã đơn của cửa sổ đơn');
    const s = stOf(K, x);
    if (s.don || nhapDone(K)) {
      if (!s.don) K.markStage(x.tb, 'don', 'qt');
      C.step('Nhập đơn đăng ký').skip(`đơn TB ${x.tb} đã Hoàn tất – không nhập lại, chỉ đóng cửa sổ đơn`);
      return backQt(K, C, 0);
    }
    if (trungHet(K, x)) return trungVe(K, C, x); // (1.22.28) lần trước trang đã từ chối từng thửa
    await bindMarks(K, x, so);
    await treeReady(K, C);
    if (K.bl.canThon) await K.bl.canThon(C, x); // (1.22.18) thôn phải có trong danh mục của trang – xem TRƯỚC khi bấm “…”
    let changed = await stt(K, C, x);
    changed = (await donDK(K, C)) || changed;
    changed = (await ho(K, C, x)) || changed;
    for (let i = 0; i < x.thua.length; i++) changed = (await thua(K, C, x, i)) || changed;
    if (trungHet(K, x)) return trungVe(K, C, x); // (1.22.28)
    await doiChieu(K, C, x);
    await hoanTat(K, C, x, so, changed);
    return backQt(K, C, 6000);
  }

  // ---------- (01/12 – Bắc Lũng) Quy trình xử lý bước 2 ----------
  // Quy trình đã ổn định, đúng bước 2 (“Nhập đăng ký” + “Giấy tờ đính kèm”): { m, rows, v, nhap }
  async function qtCv(K, C) {
    const q = await K.qtSettled(C.alive);
    if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi)');
    if (q.v !== 'cv')
      throw new Error(`Quy trình xử lý có tác vụ ${q.rows.map((r) => `“${r.name}”`).join(', ') || '(trống)'} – không phải bước 2 “Nhập đăng ký + Giấy tờ đính kèm”, tiện ích không làm`);
    return { ...q, nhap: q.rows.find((r) => K.qtKindOf(r) === 'nhap') };
  }
  // hồ sơ phải đúng số của TB; Nhập đăng ký chưa tích (đơn chưa xong) → Xử lý tác vụ → cửa sổ đơn. true = đơn xong, đang ở Quy trình
  async function qtFlow(K, C, x, so) {
    const id = String(x.tb);
    const c = C.step('Hồ sơ của Quy trình xử lý');
    const q = await qtCv(K, C);
    const so2 = K.bl.soKey(await K.bl.readSo());
    if (so2 && so2 !== so) throw new Error(`hồ sơ đang mở có số ${so2}, không phải số của TB ${id} (${so}) – tiện ích không làm`);
    const s = stOf(K, x);
    if (!s.don && trungHet(K, x)) {
      // (1.22.28) đã biết mọi thửa trùng → không mở đơn; số biên nhận K.bl.forward kiểm lại lúc chuyển tiếp
      if (!s.bl2tr) await K.setMark(id, 'bl2tr', { at: Date.now(), n: x.thua.length });
      c.ok(so2 ? `${so2} – TB ${id}` : `TB ${id} (số biên nhận kiểm lại lúc chuyển tiếp)`);
      C.step('Nhập đơn đăng ký').skip(`cả ${x.thua.length} thửa trang đã báo “Thửa đất đã tồn tại” – không nhập, tích hết “Đã xử lý”, chuyển lãnh đạo`);
      return true;
    }
    if (q.nhap.chk.checked || s.don) {
      // đơn đã xong → chỉ còn chuyển lãnh đạo (K.bl.forward kiểm lại số hồ sơ trước khi bấm); chưa đọc được số thì chưa ghi mốc đơn
      if (!s.don && so2) K.markStage(id, 'don', 'qt');
      c.ok(so2 ? `${so2} – TB ${id}` : `TB ${id} (số biên nhận kiểm lại lúc chuyển tiếp)`);
      C.step('Nhập đơn đăng ký').skip(q.nhap.chk.checked ? 'ô “Đã xử lý” của Nhập đăng ký đã tích – đơn đã xong' : `đơn đã Hoàn tất lúc ${hhmm(s.don)}`);
      return true;
    }
    c.ok(so2 ? `${so2} – TB ${id}` : `TB ${id} (số biên nhận kiểm ở Mã đơn của cửa sổ đơn)`);
    const c2 = C.step('Mở “Nhập đăng ký” (Xử lý tác vụ)');
    await dialogs(K, C, c2);
    if (!QT_RE.test(tkey(K, await topWin(K, C)))) throw new Error('cửa sổ Quy trình xử lý không nằm trên cùng – tiện ích không bấm “Xử lý tác vụ”');
    const link = K.qtTaskLink('NhapDangKy', 'Nhập đăng ký') || q.nhap.link;
    if (!link) throw new Error('không thấy nút “Xử lý tác vụ” của Nhập đăng ký');
    K.clickPage(link);
    if (!(await waitWin(K, C, c2, DON_RE, 20000))) throw new Error('bấm “Xử lý tác vụ” rồi mà 20 giây chưa thấy cửa sổ “Nhập đơn đăng ký”');
    c2.ok();
    return donFlow(K, C, x, so);
  }
  // ô “Đã xử lý” của Nhập đăng ký phải đã tích (trang tự tích sau Hoàn tất – chờ tới ~8 giây; chưa thì tích như bạn làm tay).
  // “Giấy tờ đính kèm” KHÔNG tích (video)
  async function ensureNhap(K, C) {
    let q = null;
    for (let n = 0; n < 4; n++) {
      q = await qtCv(K, C);
      if (q.nhap.chk.checked) return;
      await K.sleep(2000);
    }
    const c = C.step('Tích “Đã xử lý” – Nhập đăng ký');
    if (!C.tickQt) throw new Error('ô “Đã xử lý” của Nhập đăng ký chưa tích – bạn tích tay rồi 🤖 làm tiếp');
    c.ok(await C.tickQt(q.nhap));
  }

  // ---------- (01/12 – Bắc Lũng) điểm vào: xem màn hình thật rồi làm tiếp từ đúng chỗ ----------
  // (1.22.2) bước 4 – hồ sơ nhận theo tên chủ mà đơn CHƯA CÓ THỬA (bạn chọn 01/12 “Thêm thửa rồi làm”): thêm các thửa của TB vào cửa sổ “Nhập đơn
  // đăng ký” đang mở, đúng như bước 2 (từng thửa: Số thửa, Số tờ, Diện tích, Diện tích PL, MĐSD, Thời hạn, Nguồn gốc, Tổ dân phố → Lưu; thửa đã có
  // trên cây thì bỏ qua – làm lại nhiều lần vẫn đúng). Trả số thửa vừa thêm
  M.themThua = async function (K, C, x) {
    if (!K || !K.bl || !C || !x) throw new Error('thêm thửa: thiếu bộ hàm của bảng điền – tải lại trang (F5)');
    await treeReady(K, C);
    if (K.bl.canThon) await K.bl.canThon(C, x); // (1.22.18)
    let n = 0;
    for (let i = 0; i < (x.thua || []).length; i++) if (await thua(K, C, x, i)) n++;
    hetThua(K, C, x);
    return n;
  };
  // [app] 03/12 21:37 (bạn): bước 4 mà pháp lý báo “Không tìm thấy dữ liệu biến động của hồ sơ” → nhập đơn đang mở ĐỦ NHƯ BƯỚC 2 (số thứ tự, Điều kiện cấp giấy, Đăng ký
  // lần đầu, hộ gia đình, từng thửa, đối chiếu). Lưu thông tin đăng ký + Hoàn tất do bl-buoc4.js bấm. moi = lần đầu → bỏ dấu bước 2 cũ (đơn trống, dấu cũ làm bỏ sót)
  M.nhapLai = async function (K, C, x, moi) {
    if (!K || !K.bl || !C || !x) throw new Error('nhập lại đơn: thiếu bộ hàm – tải lại trang (F5)');
    const so = K.bl.soKey(await K.bl.soOf(x));
    if (!so) throw new Error(`TB ${x.tb} chưa có số biên nhận – tiện ích không nhập đơn`);
    await mustCv2(K, 'nhập lại đơn');
    checkData(K, x);
    await tidy(K, C, x);
    await checkMa(K, C, x, so, 'Mã đơn của cửa sổ đơn');
    if (moi) for (const k of MARKS) if (stOf(K, x)[k] != null) await K.setMark(x.tb, k, null);
    await bindMarks(K, x, so);
    await treeReady(K, C);
    if (K.bl.canThon) await K.bl.canThon(C, x);
    await stt(K, C, x);
    await donDK(K, C);
    await ho(K, C, x);
    for (let i = 0; i < x.thua.length; i++) await thua(K, C, x, i);
    hetThua(K, C, x);
    await doiChieu(K, C, x);
  };
  M.donDep = (K, C, x) => tidy(K, C, x);
  // (1.22.17) bước 4 – cửa sổ thửa (mở bằng “Sửa”) bấm Lưu không đóng: M.choO chờ trang đổ xong ô; M.dienThieu điền những ô đang TRỐNG theo dữ liệu TB
  // (Diện tích, MĐSD, Thời hạn, Nguồn gốc, Tổ dân phố) – ô đã có giá trị thì giữ nguyên. Trả tên các ô vừa điền
  M.choO = (K, C) => formReady(K, C, THUA_RE);
  // chi (1.22.35): chỉ xem các ô này (vd. ['thoiHan'])
  M.dienThieu = async function (K, C, x, t, c, chi) {
    const items = await scanWin(K, THUA_RE);
    if (!items) return [];
    const trong = (k, label) => {
      if (chi && !chi.includes(k)) return false;
      const it = itemOf(K, items, k, label);
      const v = it ? valOf(it) : null;
      return v !== null && typeof v !== 'boolean' && (!v || /^(-+|chon\b)/.test(K.norm(v)));
    };
    const out = [];
    const a = area(t.dienTich).v;
    if (a && trong('dienTich')) {
      const r = await fillWin(K, 'thua', { dienTich: a });
      await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
      out.push('Diện tích');
    }
    if (trong('mdsd', 'MĐSD cấp giấy')) out.push(await mdsdPick(K, C, c, t));
    if (trong('thoiHan')) {
      const r = await fillWin(K, 'thua', { thoiHan: K.bl.C.THOI_HAN });
      await noOpen(K, r.f, THUA_RE, 'cửa sổ thửa');
      out.push('Thời hạn SD');
    }
    if (trong('nguonGoc')) out.push(await nguonGocPick(K, C, c));
    if (trong('diaChi')) {
      const thon = K.bl.thon(x);
      const pk = await thonPick(K, C, THUA_RE, thon);
      if (pk.ok) out.push('Tổ dân phố');
    }
    return out;
  };
  M.buoc2 = async function (K, C, x, sig) {
    if (!x) throw new Error('chưa có TB Bắc Lũng cho bước 2');
    const id = String(x.tb);
    C.setTb(x);
    const st = stOf(K, x);
    if (st.ld) {
      C.step('Bước 2 – nhập đơn (Bắc Lũng)').skip(`TB ${id} đã chuyển lãnh đạo lúc ${hhmm(st.ld)} – bước 2 đã xong`);
      return;
    }
    if (st.hoan) throw new Error(`TB ${id} đang tạm hoãn – tiện ích không làm bước 2 (bỏ tạm hoãn ở ô Trạng thái rồi 🤖 làm tiếp)`);
    const so = K.bl.soKey(await K.bl.soOf(x));
    if (!so) throw new Error(`TB ${id} chưa có số biên nhận (VBDLIS cấp ở bước 1) – không biết hồ sơ nào là của TB này`);
    await mustCv2(K, 'làm bước 2');
    // cửa sổ chọn người đang mở (lần chạy trước dừng sau “Chuyển tiếp”) → làm tiếp việc chuyển lãnh đạo (K.bl.forward tự kiểm số hồ sơ, bước nhận)
    if (K.chooserModal()) return K.bl.forward(C, x, { step: 3 });
    checkData(K, x);
    if ((x.chu || []).length > 1 && C.log)
      C.log('•', 'muted', K.esc(`TB ${id} có ${x.chu.length} chủ trong dữ liệu – bước 2 chỉ thêm chủ hộ (chủ thứ nhất), như video`));
    await tidy(K, C, x);
    const k = tkey(K, await topWin(K, C));
    if (DON_RE.test(k)) {
      if (!(await donFlow(K, C, x, so))) return;
    } else if (QT_RE.test(k) && K.qtModal()) {
      if (!(await qtFlow(K, C, x, so))) return;
    } else {
      C.step('Bước 2 – nhập đơn (Bắc Lũng)').skip(`màn hình đã đổi (${String(sig || '').split(':')[0] || 'không rõ chữ ký'}) – lần chạy sau làm tiếp`);
      return;
    }
    if (stOf(K, x).bl2tr && !stOf(K, x).don) {
      // (1.22.28) tích xong mới đọc chắc số biên nhận: tích nhầm hồ sơ thì sai → kiểm TRƯỚC khi tích
      const so3 = typeof K.bl.soHere === 'function' ? K.bl.soKey((await K.bl.soHere()) || '') : '';
      if (so3 !== so) throw new Error(`không đọc được đúng số biên nhận của hồ sơ đang mở (${so3 || 'trống'}) – tiện ích không tích “Đã xử lý”, không chuyển lãnh đạo`);
      await tichHet(K, C);
    } else await ensureNhap(K, C);
    await mustCv2(K, 'chuyển lãnh đạo');
    await K.bl.forward(C, x, { step: 3 });
  };
})();
