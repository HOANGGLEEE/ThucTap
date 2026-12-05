'use strict';
// Tạo trang/bang-dien.js: NGUYÊN bảng điền của tiện ích “VBDLIS Điền Nhanh” (panel.js) + vài chỗ nối với app.
//   node trang/tao-bang-dien.js [--panel <panel.js>]
// App dùng bản này cho Phường Việt Yên (chuyên viên) và cho luồng Lãnh đạo của cả hai đơn vị. Mỗi chỗ sửa phải khớp đúng MỘT chỗ trong
// panel.js – tiện ích đổi nhiều thì lệnh này dừng và báo chỗ không khớp (không tạo ra bản sai).
const fs = require('node:fs');
const path = require('node:path');

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const PANEL = path.resolve(arg('--panel', path.join(__dirname, '..', '..', '..', 'vbdlis-dien-nhanh', 'panel.js')));
const OUT = path.join(__dirname, 'bang-dien.js');

let s = fs.readFileSync(PANEL, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const ver = (/const PANEL_VERSION = '([\d.]+)'/.exec(s) || [])[1];
if (!ver) throw new Error('không thấy PANEL_VERSION trong ' + PANEL);

const HAM_KET = `  // [app] (02/12 – bạn: “nếu gặp lỗi nếu có thể chạy tiếp thì chạy nếu mà kẹt ở đó chỗ đó 3 lần thì tạm hoãn chạy tb khác”)
  const VT_KET = 3;
  const VT_KET_KEY = 'vbdlis-app-ket';
  function vtKet(id, cho) {
    let o = {};
    try {
      o = JSON.parse(sessionStorage.getItem(VT_KET_KEY) || '{}') || {};
    } catch (e) {}
    const t = o[id] || {};
    const cu = t[cho];
    const n = cu && Date.now() - cu.at < 60 * 60 * 1000 ? cu.n + 1 : 1;
    if (n >= VT_KET) delete o[id];
    else o[id] = { ...t, [cho]: { n, at: Date.now() } };
    try {
      sessionStorage.setItem(VT_KET_KEY, JSON.stringify(o));
    } catch (e) {}
    return n;
  }
`;
const NS_CU = `          ns = !NS_USER.test(mn) && !NS_GLOBAL.test(mn) && !dlgAtFail;
`;
const NS_MOI = `          ns = !NS_USER.test(mn) && !NS_GLOBAL.test(mn) && !dlgAtFail;
          // [app] lỗi thường: chạy lại ngay ở đó; cùng chỗ đủ 3 lần mới ⏸. Lỗi “đã bấm mà chưa rõ kết quả” (kèm nút hỏi bạn / noRetry), captcha hết hạn chờ → ⏸ ngay như cũ, không làm lại
          if (ns && !(e && (e.actHtml || e.noRetry || e.captcha)) && !(S.stage[String(tb.tb)] || {}).hoan) {
            const n = vtKet(String(tb.tb), nsReason(cur));
            if (n < VT_KET) {
              ns = false;
              S.vtThu = n;
            }
          }
`;

function sua(ten, cu, moi) {
  const n = s.split(cu).length - 1;
  if (n !== 1) throw new Error(`chỗ nối “${ten}”: thấy ${n} chỗ khớp trong panel.js ${ver} (cần đúng 1) – sửa lại tao-bang-dien.js`);
  s = s.replace(cu, () => moi);
}

sua('cần bạn', '  function needYou(text, kind, opt) {\n', "  function needYou(text, kind, opt) {\n    window.__vtNeed = { text: String(text || ''), at: Date.now(), ngay: !!(opt && opt.sticky), chay: !!S.running };\n");
sua('hết cần bạn', '  function stopNeed() {\n', '  function stopNeed() {\n    window.__vtNeed = null;\n');
sua('dừng an toàn', '  async function autoTick() {\n', '  async function autoTick() {\n    if (window.__vtDungSau && !S.running) return; // app: dừng an toàn – không bắt đầu lần chạy mới\n');
sua('tên bảng', '<b>VBDLIS Điền Nhanh <small', '<b>VBDLIS Tự Động <small');
sua('câu mất kết nối', /const DEAD_MSG = '[^'\n]*';/.exec(s)[0], "const DEAD_MSG = 'Bảng này đã mất kết nối với app VBDLIS Tự Động – bấm ▶ Chạy ở bảng điều khiển.';");
// [app] 04.12-20: cửa sổ thửa / chủ không đóng sau khi bấm Lưu → ghi câu thông báo nổi (notify.js) của trang vào lý do ⏸
sua('thông báo nổi – hàm', `  const toastBad = (x) => ERR_TOAST.test(x.text) || /toast-error|toast-warning|swal2-error/.test(x.cls || '');
`, `  const toastBad = (x) => ERR_TOAST.test(x.text) || /toast-error|toast-warning|swal2-error/.test(x.cls || '');
  // [app] 04.12-20 (trang thật 04/12, TB 11697 – Bắc Lũng làm như Việt Yên: bấm “Lưu” cửa sổ thửa 3 lần, cửa sổ không đóng mà không có hộp nào → ⏸ “trang báo
  // lỗi / thiếu ô?”): VBDLIS báo lỗi nhập liệu bằng thông báo nổi notify.js ở góc màn hình (“Cảnh báo – Vui lòng …” / “Không thành công – …”, tự ẩn sau 5 giây),
  // không phải hộp có nút. Cửa sổ không đóng → ghi đúng câu thông báo nổi đó vào lý do ⏸
  const vtNoiSau = (t0) =>
    [...new Set(toastsSince(t0).filter((x) => toastBad(x) || /^canh bao/.test(x.text)).map((x) => x.raw))].slice(-2).join(' | ').slice(0, 200);
`);
sua('thông báo nổi – cửa sổ đơn', `            throw new Error(\`đã bấm “Lưu” nhưng cửa sổ \${it.kind === 'chu' ? 'chủ' : 'thửa'} chưa đóng (trang báo lỗi / thiếu ô?) – 🤖 không đứng chờ bạn\`);
`, `            throw new Error(\`đã bấm “Lưu” nhưng cửa sổ \${it.kind === 'chu' ? 'chủ' : 'thửa'} chưa đóng (\${vtNoiSau(t0) ? \`trang báo “\${vtNoiSau(t0)}”\` : 'trang báo lỗi / thiếu ô?'}) – 🤖 không đứng chờ bạn\`); // [app] 04.12-20
`);
sua('thông báo nổi – cửa sổ thửa tiếp nhận', `            throw new Error(\`đã bấm “Lưu” nhưng cửa sổ thửa \${t.soThua}/\${t.soTo} chưa đóng (trang báo lỗi / thiếu ô?) – 🤖 không đứng chờ bạn\`);
`, `            throw new Error(\`đã bấm “Lưu” nhưng cửa sổ thửa \${t.soThua}/\${t.soTo} chưa đóng (\${vtNoiSau(t0) ? \`trang báo “\${vtNoiSau(t0)}”\` : 'trang báo lỗi / thiếu ô?'}) – 🤖 không đứng chờ bạn\`); // [app] 04.12-20
`);
// [app] 04.12-22 (trang thật 04/12, TB 11697 / 11798 / 11802 / 11822 / 11823…: “đã bấm Lưu nhưng cửa sổ thửa chưa đóng”, không có thông báo nổi nào).
// Nghe mạng + đọc mã trang: bấm Lưu thửa → trang hỏi máy chủ TaiSanAjax/CheckExistThuaDat; trả lời “có rồi” → hộp “Thông báo – Thửa đất đã tồn tại”
// (một nút Đồng ý), KHÔNG lưu, cửa sổ thửa vẫn mở. Bảng điền xem hộp này (thuaTonTai) ở ĐẦU vòng chờ; hộp hiện sau đó vài phần giây thì bộ “đồng ý hết”
// (autoDlg) ở cuối vòng bấm mất mà không đọc chữ → tưởng lần lưu bị mất, điền lại 3 lần → ⏸. Sửa: hộp “thửa đã tồn tại” → để vòng sau thuaTonTai trả lời
// (bấm Đồng ý, đóng cửa sổ thửa, bỏ qua thửa này như bạn dặn 03/12), không để “đồng ý hết” bấm.
sua('thửa tồn tại – hàm', `  const THUA_EXISTS = /da ton tai|da co trong (he thong|co so du lieu|csdl)/;
`, `  const THUA_EXISTS = /da ton tai|da co trong (he thong|co so du lieu|csdl)/;
  // [app] 04.12-22: hộp đang mở là hộp báo thửa đã tồn tại (không phải giấy tờ tùy thân) – cùng cách xét như thuaTonTai
  const vtHopTonTai = (d) =>
    !!d &&
    (d.titles || []).some((t, j) => {
      const x = norm((t || '') + ' ' + ((d.texts || [])[j] || ''));
      return THUA_EXISTS.test(x) && !/giay to tuy than/.test(x);
    });
`);
sua('thửa tồn tại – cửa sổ đơn', `          if (DON_MODAL.test(modalKey(tp)) && !d) break;
`, `          if (DON_MODAL.test(modalKey(tp)) && !d) break;
          if (it.kind === 'thua' && vtHopTonTai(d)) {
            // [app] 04.12-22: hộp “Thửa đất đã tồn tại” vừa hiện sau lần xem ở đầu vòng → vòng sau thuaTonTai trả lời (bỏ qua thửa), không “đồng ý hết”
            await sleep(200);
            continue;
          }
`);
sua('thửa tồn tại – cửa sổ thửa tiếp nhận', `          const dT = (await act('dialogState')).some((x) => x.open);
`, `          const vtDsT = (await act('dialogState')).filter((x) => x.open); // [app] 04.12-22
          const dT = vtDsT.length > 0;
          if (vtHopTonTai(vtDsT[0])) {
            // [app] 04.12-22: hộp “Thửa đất đã tồn tại” vừa hiện sau lần xem ở đầu vòng → vòng sau thuaTonTai trả lời, không “đồng ý hết”
            await sleep(200);
            continue;
          }
`);
// [app] 04.12-22: mọi thửa của TB đều bỏ qua → đơn 0 thửa → ⏸ ngay với lý do rõ (không bấm Lưu thông tin đăng ký, không chạy lại 3 lần)
sua('mọi thửa bỏ qua', `      if (miss.length) throw new Error('đơn còn thiếu: ' + miss.join('; '));
      const skipped = skippedThua();
`, `      if (miss.length) throw new Error('đơn còn thiếu: ' + miss.join('; '));
      const skipped = skippedThua();
      // [app] 04.12-22 (trang thật 04/12, TB 11805, 11789, 11791, 11795: mọi thửa VBDLIS báo “Thửa đất đã tồn tại” → đơn 0 thửa → bấm “Lưu thông tin đăng ký”
      // chỉ ra thông báo nổi “Vui lòng chọn tài sản”, chờ 90 giây, chạy lại 3 lần mới ⏸): ⏸ ngay với lý do rõ – lần sau các thửa này cũng bị bỏ qua y như vậy
      if (thua.length && !noId.length && thua.every((t, i) => skipped.some((x) => x.key === 'thua' + i))) {
        const eTon = new Error(
          'mọi thửa của TB (' + thua.length + ': ' + thua.map((t) => t.soThua + '/' + t.soTo).join(', ') + ') đều bị bỏ qua – VBDLIS báo “Thửa đất đã tồn tại” (lần này hoặc lần trước) / thửa trùng – ' +
            'đơn không còn thửa nào để lưu, 🤖 không bấm “Lưu thông tin đăng ký”; TB tạm hoãn chờ bạn quyết'
        );
        eTon.noRetry = true;
        eTon.tonHet = true; // [app] 04.12-25: rời TB ngay, không đếm vào bộ ngắt 5 TB
        throw eTon;
      }
`);
// [app] 04.12-24 (bạn 04/12 11:1x: “chỉ được kết đơn đó có số thửa trùng hết thôi / phải chạy hết tất cả thửa”): thửa bỏ qua VÌ VBDLIS hiện hộp
// “Thửa đất đã tồn tại” lúc bấm Lưu thửa đó → ghi thêm dấu tonTai (danh sách riêng). App chỉ giao TB cho cách cũ (chuyển lãnh đạo, Kết ISO “Không giải quyết”)
// khi MỌI thửa của TB đều có dấu này; thửa bỏ qua vì lý do khác (cửa sổ đóng không lưu…) không có dấu
sua('dấu thửa đã tồn tại', `          setStageList(tb.tb, 'boQua', it.tk, true);
          skippedNow.add(it.key);
`, `          setStageList(tb.tb, 'boQua', it.tk, true);
          if (tonTai) setStageList(tb.tb, 'tonTai', it.tk, true); // [app] 04.12-24
          skippedNow.add(it.key);
`);
// [app] 04.12-25 (trang thật 04/12 11:27–11:33, TB 11792, 11787, 11790, 11785, 11793, 11789, 11791: ⏸ “mọi thửa đã tồn tại” → app giao TB cho cách cũ,
// TB rời khỏi bảng điền của luồng → bảng tưởng bạn đã bỏ ⏸, thôi đóng cửa sổ “Nhập đơn đăng ký” → luồng đứng 4 phút tới khi app tải lại trang):
// TB trùng hết thửa không phải lỗi của trang – không đếm vào bộ ngắt “5 TB liền ⏸ → tắt 🤖”; rời TB ngay (không chờ 20 giây), kể cả khi TB đã sang cách cũ
sua('trùng hết – bộ ngắt', `            if (!(e && e.actHtml)) S.nsRun = (S.nsRun || 0) + 1; // lỗi hỏi bạn xác nhận (kèm nút) không đếm vào bộ ngắt 5 TB
`, `            if (!(e && (e.actHtml || e.tonHet))) S.nsRun = (S.nsRun || 0) + 1; // lỗi hỏi bạn xác nhận (kèm nút) không đếm vào bộ ngắt 5 TB; [app] 04.12-25: TB trùng hết thửa cũng không
`);
sua('trùng hết – rời ngay', `            S.cvLeave = { tb: String(tb.tb), at: Date.now() };
`, `            S.cvLeave = { tb: String(tb.tb), at: Date.now(), ...(e && e.tonHet ? { now: 1, done: 1 } : {}) }; // [app] 04.12-25
`);
// TB vừa ⏸ đã rời khỏi bảng điền của luồng (app giao TB cho cách làm khác / luồng khác) → vẫn đóng cửa sổ của TB đó, làm TB khác
sua('rời TB đã chuyển đi', `      if (!lv || (!(S.stage[String(lv.tb)] || {}).hoan && !lv.done) || USER.at > lv.at + 1500) S.cvLeave = null;
`, `      if (!lv || (!(S.stage[String(lv.tb)] || {}).hoan && !lv.done && S.data.some((x) => String(x.tb) === String(lv.tb))) || USER.at > lv.at + 1500) S.cvLeave = null; // [app] 04.12-25
`);
// [app] 04.12-27 (bạn 04/12 11:57: “sao tôi thấy nó trùng thửa đầu xong nó đứng im luôn không nhập mấy thửa sau nữa”; trang thật L4 thửa 108/217, L5 TB 11883,
// L3 TB 11873): bấm Lưu thửa → hộp “Thông báo” hiện ra mà CHƯA có chữ (VBDLIS chậm) → không nhận ra hộp “Thửa đất đã tồn tại” → “đồng ý hết” bấm Đồng ý
// như hộp thường → cửa sổ thửa không đóng, thửa không bị bỏ qua → đứng chờ, bấm Lưu lại tới 3 lần rồi ⏸. Như tiện ích 1.22.33 (hộp “Thông báo: ×”): hộp
// chưa có chữ → chờ tới ~7 giây cho chữ hiện rồi mới xét (thửa đã tồn tại → bỏ qua thửa đó, làm thửa sau)
sua('hộp chưa có chữ – hàm', `  const vtHopTonTai = (d) =>
`, `  const vtHopRong = (d) => !!d && (d.titles || []).some((t, j) => !norm(\`\${t || ''} \${(d.texts || [])[j] || ''}\`).replace(/thong bao|[^a-z0-9]/g, '')); // [app] 04.12-27
  const vtHopTonTai = (d) =>
`);
sua('hộp chưa có chữ – đơn', `        let tonAsk = '';
`, `        let tonAsk = '';
        let vtRongN = 0; // [app] 04.12-27
`);
sua('hộp chưa có chữ – đơn chờ', `          if (it.kind === 'thua' && vtHopTonTai(d)) {
`, `          if (it.kind === 'thua' && vtHopRong(d) && vtRongN++ < 28) {
            await sleep(250); // [app] 04.12-27: hộp “Thông báo” chưa có chữ – chờ chữ hiện rồi mới xét
            continue;
          }
          if (it.kind === 'thua' && vtHopTonTai(d)) {
`);
sua('hộp chưa có chữ – tiếp nhận', `        let tonAskT = '';
`, `        let tonAskT = '';
        let vtRongT = 0; // [app] 04.12-27
`);
sua('hộp chưa có chữ – tiếp nhận chờ', `          if (vtHopTonTai(vtDsT[0])) {
`, `          if (vtHopRong(vtDsT[0]) && vtRongT++ < 28) {
            await sleep(250); // [app] 04.12-27: hộp “Thông báo” chưa có chữ – chờ chữ hiện rồi mới xét
            continue;
          }
          if (vtHopTonTai(vtDsT[0])) {
`);
// [app] 04.12-33 (trang thật 04/12 13:52, TB 11879: lãnh đạo trả về, pháp lý + Lưu kho xong mà dòng “Giấy tờ đính kèm” chưa tích “Đã xử lý” → bảng
// điền dừng “Bạn xem các tác vụ chưa tích”, không Kết ISO → 🤖 đứng ở Quy trình, ⏸): Giấy tờ đính kèm / Nhập đăng ký là việc của bước 2, đã làm xong
// (bạn: tích cả hai “Đã xử lý” rồi chuyển lãnh đạo) → 🤖 tích rồi Kết ISO như thường
sua('bước 4 – tích việc bước 2', `      const left = q.rows.filter((r) => !r.chk.checked);
      if (left.length && isoAuto() && left.every((r) => qtKindOf(r) === 'iso')) {
`, `      if (isoAuto() && AUTO() && q.rows.some((r) => !r.chk.checked && ['gt', 'nhap'].includes(qtKindOf(r)))) { // [app] 04.12-33
        for (const r0 of q.rows.filter((r) => !r.chk.checked && ['gt', 'nhap'].includes(qtKindOf(r)))) {
          cur = step(\`Tích “Đã xử lý” – \${r0.name} (việc của bước 2, đã xong)\`);
          cur.ok(await tickQt(r0));
        }
        const q4 = await qtSettled(alive);
        if (!q4 || q4.v !== 'kq') return;
        q = q4;
      }
      const left = q.rows.filter((r) => !r.chk.checked);
      if (left.length && isoAuto() && left.every((r) => qtKindOf(r) === 'iso')) {
`);
// [app] 04.12-37 (trang thật 04/12 16:26, TB 11891 – bạn: “giải rồi mà không chạy tiếp”, phải F5): mã trang VBDLIS (enableRecaptcha) đặt ô reCAPTCHA / thanh
// kéo NGAY TRONG hộp “Xác thực người dùng”; xác nhận xong trang tự đóng hộp và tự gửi lại lệnh lưu. Nút “Đóng” của hộp = bỏ, không lưu. Bảng điền cũ chờ “bạn
// bấm trên trang rồi ngưng 4 giây” – cú bấm trong ô reCAPTCHA (khung của Google) không tới trang → chờ mãi tới 10 phút / F5; khung thử thách reCAPTCHA để lại
// trong trang sau khi giải cũng làm bảng tưởng còn ô chưa xác nhận
sua('captcha hiện', `    const resp = [...document.querySelectorAll(CAPTCHA_SEL)].filter((t) => !t.closest('#' + HOST_ID));
    const frames = [...document.querySelectorAll('iframe')].filter((f) => /recaptcha|hcaptcha|turnstile|captcha/i.test((f.getAttribute('src') || '') + ' ' + (f.title || '')) && shownEl(f));
    if (!resp.length && !frames.length) return null;
`, `    // [app] 04.12-37: chỉ tính ô xác thực đang HIỆN; khung thử thách (bframe) reCAPTCHA còn lại sau khi giải không tính; thanh kéo #vbd-ajax-recaptcha của VBDLIS
    const resp = [...document.querySelectorAll(CAPTCHA_SEL)].filter((t) => !t.closest('#' + HOST_ID) && shownEl(t.parentElement || t));
    const frames = [...document.querySelectorAll('iframe')].filter((f) => /recaptcha|hcaptcha|turnstile|captcha/i.test((f.getAttribute('src') || '') + ' ' + (f.title || '')) && !/[/]bframe|recaptcha challenge/i.test((f.getAttribute('src') || '') + ' ' + (f.title || '')) && shownEl(f));
    const keo = [...document.querySelectorAll('#vbd-ajax-recaptcha')].filter((x) => !x.closest('#' + HOST_ID) && shownEl(x));
    if (!resp.length && !frames.length && !keo.length) return null;
`);
sua('captcha xong', `          if (!pageDialog() && (cs ? cs.solved : USER.at > tU && Date.now() - USER.at > 4000)) break;
`, `          // [app] 04.12-37: hết hộp báo và không còn ô xác thực chưa xác nhận đang hiện → làm tiếp (không chờ “bạn bấm trên trang” – bấm trong ô reCAPTCHA không tới trang)
          if (!pageDialog() && !(cs && !cs.solved) && tU >= 0) break;
`);
sua('captcha bấm lại', `          await capWait('trang báo cần xác nhận “không phải người máy” – bạn bấm Đóng hộp báo rồi tích ô “Tôi không phải là người máy” (tiện ích không tự giải); xác nhận xong 🤖 tự bấm “Cập nhật” lại');
          const cap2 = scanScreen() === 'hsq' ? visIn('#btnCapNhatHoSoQuet') : null;
`, `          await capWait('trang báo cần xác nhận “không phải người máy” (tiện ích không tự giải) – xác nhận xong trang tự lưu, 🤖 làm tiếp');
          // [app] 04.12-37: xác nhận xong VBDLIS tự gửi lại lệnh lưu → chờ tới 15 giây: trang báo “Cập nhật thành công” / cửa sổ Hồ sơ quét đóng = đã lưu, không bấm
          // nữa (bấm ngay có thể lưu hai lần). Cửa sổ Hồ sơ quét vẫn mở, không có câu thành công (bạn bấm Đóng hộp, không xác nhận) → bấm “Cập nhật” lại
          const tq = Date.now();
          const daLuu = () => S.toasts.some((x) => x.t >= tq - 5000 && /cap nhat thanh cong/.test(x.text) && !/khong thanh cong/.test(x.text));
          while (Date.now() - tq < 15000 && scanScreen() === 'hsq' && !daLuu() && !pageDialog()) {
            stopIf();
            await sleep(500);
          }
          const cap2 = scanScreen() === 'hsq' && !daLuu() && !pageDialog() ? visIn('#btnCapNhatHoSoQuet') : null;
`);
// [app] 04.12-40 (bạn 04/12 tối: “bỏ … đừng bấm Đóng … đi”): câu chờ captcha không còn câu nhắc cách giải
sua('captcha báo', `        needYou('Cần bạn xác nhận “không phải người máy” (cửa sổ Hồ sơ quét) – xác nhận xong 🤖 tự bấm Cập nhật', 'bad', {
`, `        needYou('Cần bạn xác nhận “không phải người máy” (cửa sổ Hồ sơ quét) – xác nhận xong 🤖 tự làm tiếp', 'bad', {
`);
// [app] 04.12-41 (bạn 04/12 tối: “làm tôi 1 2 3” + “tôi mở giao diện nào trên vbdlis thì app tự nhận diện … và tự điền tiếp”)
sua("captcha 3 phút", "          if (Date.now() - tw > 10 * 60 * 1000) {\n            const e = ask('chờ bạn xác nhận “không phải người máy” quá 10 phút – xác nhận xong 🤖 tự làm tiếp', '');", "          // [app] 04.12-41 (bạn 04/12 tối: “làm tôi 1 2 3”): chờ bạn 3 phút (trước 10) – quá thì ⏸ TB này, luồng làm TB khác; 10 phút sau app tự làm lại\n          if (Date.now() - tw > 3 * 60 * 1000) {\n            const e = ask('chờ bạn xác nhận “không phải người máy” quá 3 phút – xác nhận xong 🤖 tự làm tiếp', '');");
sua("Quy trình trống: hàm", "  // ô “Nhập tên tác vụ cần tìm…” của Quy trình", "  // [app] 04.12-41 (trang thật 04/12, TB 11871): Quy trình đã tải xong mà bảng tác vụ chỉ có dòng “Không có dữ liệu” – hồ sơ không có tác vụ nào của\n  // tài khoản này (còn ở lãnh đạo / người khác)\n  function qtTrong(m) {\n    const tbody = (m && (m.querySelector('#bindQuyTrinhXuLy') || m.querySelector('table tbody'))) || null;\n    if (!tbody || qtRows(m).length) return false;\n    return /khong (co|tim thay) (du lieu|ban ghi)/.test(norm(tbody.textContent || ''));\n  }\n  // ô “Nhập tên tác vụ cần tìm…” của Quy trình");
sua("Quy trình trống: Xử lý hồ sơ", "      let got = '';\n      let d = null;\n      for (let i = 0; i < 60 && !got; i++) {\n        stopIf();\n        await sleep(400);\n        const m = qtModal();\n        if (m && qtRows(m).length) got = 'qt';\n        else if ((d = await dlgNow([], true))) got = 'dlg';\n        else {\n          const bad = toastsSince(tq).find(toastBad);\n          if (bad) {\n            // vd. “Vui lòng chọn hồ sơ” – trang chưa nhận dòng vừa bấm\n            const e = new Error(`bấm “Xử lý hồ sơ”, trang báo “${bad.raw.slice(0, 150)}”`);\n            e.chonHoSo = /chon ho so|chua chon/.test(norm(bad.text || bad.raw || ''));\n            throw e;\n          }\n        }\n      }\n      if (got === 'dlg') {\n        const dt = norm(d.text || d.title || '');\n        if (wantSo) {", "      let got = '';\n      let d = null;\n      let trongTu = 0; // [app] 04.12-41\n      for (let i = 0; i < 60 && !got; i++) {\n        stopIf();\n        await sleep(400);\n        const m = qtModal();\n        if (m && qtRows(m).length) got = 'qt';\n        else if ((d = await dlgNow([], true))) got = 'dlg';\n        else {\n          // [app] 04.12-41: bảng tác vụ trống đủ 5 giây (trang không còn “Đang xử lý…”) → hồ sơ chưa về tài khoản này\n          if (m && qtTrong(m) && !pageWorking()) {\n            if (!trongTu) trongTu = Date.now();\n            else if (Date.now() - trongTu > 5000) {\n              got = 'trong';\n              break;\n            }\n          } else trongTu = 0;\n          const bad = toastsSince(tq).find(toastBad);\n          if (bad) {\n            // vd. “Vui lòng chọn hồ sơ” – trang chưa nhận dòng vừa bấm\n            const e = new Error(`bấm “Xử lý hồ sơ”, trang báo “${bad.raw.slice(0, 150)}”`);\n            e.chonHoSo = /chon ho so|chua chon/.test(norm(bad.text || bad.raw || ''));\n            throw e;\n          }\n        }\n      }\n      if (got === 'trong') {\n        // [app] 04.12-41 (trang thật 04/12 13:38–16:57, TB 11871: Quy trình mở ra mà bảng tác vụ “Không có dữ liệu” – hồ sơ còn ở lãnh đạo; 🤖 tính là vướng,\n        // ⏸ rồi thử lại suốt 3 tiếng, bạn phải gỡ tay): đóng Quy trình (không lưu gì), lượt tìm 10 phút sau mới mở lại hồ sơ này, làm TB khác. Vừa bấm\n        // Thực thi chuyển lãnh đạo mà chưa rõ → hồ sơ đã sang lãnh đạo\n        if (pending(s, 'ld') && !s.ld && !(s.fwd && s.fwd.bad)) markStage(tb.tb, 'ld', 'suy');\n        await act('closeTop', { win: '^quy trinh xu ly' });\n        S.sweepSeen = { ...(S.sweepSeen || {}), [String(tb.tb)]: { snap: stageSnap(tb.tb), at: Date.now(), wait: 1, why: 'ld' } };\n        saveSweepSeen();\n        cur.skip('Quy trình xử lý trống (“Không có dữ liệu”) – hồ sơ chưa về tài khoản này (còn ở lãnh đạo / người khác): đóng Quy trình, làm TB khác, 10 phút sau mới mở lại');\n        tailNeed = '-';\n        await sleep(900);\n        if (!onListPage()) {\n          const nav = navXuLyCongViec() || listUrlLink();\n          if (nav) await goAndWait(nav, 'Xử lý công việc', () => onListPage() && !qtModal(), listUrlLink());\n        }\n        return;\n      }\n      if (got === 'dlg') {\n        const dt = norm(d.text || d.title || '');\n        if (wantSo) {");
sua("hồ sơ bạn mở: nhận diện", "    const l = so ? tbOfSo(so).list : [];\n    return { kind: String(kind).slice(0, 60), x: l.length === 1 ? l[0] : null, key: `${norm(String(kind)).slice(0, 40)}|${so ? soKey(so) : ''}`, userWork };", "    const l = so ? tbOfSo(so).list : [];\n    // [app] 04.12-41 (bạn 04/12 tối: “tôi mở giao diện nào trên vbdlis thì app tự nhận diện đang ở giao diện nào và tự điền tiếp”): hồ sơ đang mở không thuộc\n    // TB của luồng này, hoặc là TB đang ⏸ → báo app (window.__vtBang.tt().la): app tìm TB đó trong cả dữ liệu, giao cho luồng này / bỏ ⏸ (chỉ khi bạn đã\n    // thao tác trên trang sau lúc ⏸) → 🤖 làm tiếp theo màn hình đang mở\n    const x1 = l.length === 1 ? l[0] : null;\n    const h1 = x1 ? (S.stage[String(x1.tb)] || {}).hoan : null;\n    if (so && (!x1 || h1)) S.laSo = { so: String(so), kind: String(kind).slice(0, 60), tb: x1 ? String(x1.tb) : '', hoan: h1 ? +(h1.at || h1) || 1 : 0, tu: S.laSo && S.laSo.so === String(so) ? S.laSo.tu : Date.now(), at: Date.now() };\n    else S.laSo = null;\n    return { kind: String(kind).slice(0, 60), x: x1, key: `${norm(String(kind)).slice(0, 40)}|${so ? soKey(so) : ''}`, userWork };");
sua("hồ sơ bạn mở: chờ app nhận", "    if (!id && (w.kind === 'other' || w.kind === 'màn hình hồ sơ')) {", "    // [app] 04.12-41: hồ sơ đang mở chưa có trong TB của luồng – chờ app nhận TB đó (45 giây) rồi mới coi là “không có việc”\n    if (!id && S.laSo && Date.now() - S.laSo.tu < 45000) return;\n    if (!id && (w.kind === 'other' || w.kind === 'màn hình hồ sơ')) {");
sua("hồ sơ bạn mở: TB ⏸", "    if (noWorkHere(st)) {", "    // [app] 04.12-41: TB ⏸ mà bạn vừa mở màn hình của nó (bạn thao tác sau lúc ⏸) – chờ app bỏ ⏸ (45 giây), không đóng cửa sổ bạn mở\n    if (st.hoan && S.laSo && S.laSo.tb === id && USER.at > (S.laSo.hoan || 0) && Date.now() - S.laSo.tu < 45000) return;\n    if (noWorkHere(st)) {");
// [app] 04.12-42 (trang thật 05/12 14:06, L6 Lãnh đạo lặp “Về Danh sách hồ sơ thụ lý” vì cửa sổ chọn người của hồ sơ lỗi còn mở): đóng cửa sổ đó rồi làm hồ sơ khác
sua('lãnh đạo: đóng cửa sổ hồ sơ lỗi', "      cur = step('Về Danh sách hồ sơ thụ lý');\n", "      cur = step('Về Danh sách hồ sơ thụ lý');\n      // [app] 04.12-42 (trang thật 05/12 14:06, luồng Lãnh đạo, hồ sơ KH 2959.07498.224.235: ô bước nhận là “5. Trả kết quả” → để hồ sơ lại): trang vẫn là\n      // Danh sách hồ sơ thụ lý, chỉ còn cửa sổ chọn người / Quy trình của hồ sơ lỗi che lên → bấm “Xử lý công việc” (cùng địa chỉ) không chuyển trang → dừng\n      // chờ bạn, 🤖 tự chạy lại, lặp mãi. Đóng các cửa sổ đó (Đóng / × – không lưu, không bấm Thực thi) rồi làm hồ sơ khác ngay trên danh sách\n      if (afterErr && onListPage() && (chooserModal() || qtModal())) {\n        for (let i = 0; i < 3 && (chooserModal() || qtModal()); i++) {\n          await act('closeTop', { win: '^(chon nguoi xu ly|quy trinh xu ly)', any: true });\n          await waitUntil(() => !chooserModal() && !qtModal(), 5000, alive);\n        }\n        if (!chooserModal() && !qtModal()) {\n          S.ld.cur = null;\n          ldSave();\n          cur.ok('đã đóng cửa sổ của hồ sơ lỗi (không lưu, không bấm Thực thi) – hồ sơ lỗi để lại (🤖 thử lại sau), làm hồ sơ khác');\n          tailNeed = '-';\n          return;\n        }\n      }\n");
// [app] 04.12-44: Kết ISO – dòng hồ sơ ghi “Đã kết ISO” → không Kết ISO lại, chỉ tích “Đã xử lý” (TB 11937 trang thật 05/12)
sua('kết ISO: hồ sơ đã kết ISO', "      if (iso.chk.checked) return q;\n      if (pending(s, 'iso'))\n", "      if (iso.chk.checked) return q;\n      // [app] 04.12-44 (trang thật 05/12 14:47–15:28, TB 11937, hồ sơ KH 2959.07498.31.114): VBDLIS đã kết ISO (dòng hồ sơ ghi “Trạng thái: Đã kết ISO”)\n      // mà tác vụ Kết ISO chưa tích “Đã xử lý” → cửa sổ Kết ISO mở ra trống, bấm Thực hiện không đóng → 🤖 ⏸ lặp lại. Dòng hồ sơ của danh sách ghi\n      // “Đã kết ISO” → không Kết ISO lại: tích “Đã xử lý” của Kết ISO rồi làm tiếp (Chuyển tiếp Trả kết quả / Trả hồ sơ)\n      {\n        const ks = [so, tb.soBienNhan].map(q4K).filter(Boolean);\n        const r = ks.length ? q4Rows().find((x) => ks.includes(x.key)) : null;\n        if (r && /trang thai\\s*:?\\s*da ket iso\\b/.test(norm(r.tr.innerText || ''))) {\n          cur = step('Tích “Đã xử lý” – Kết ISO');\n          const tk = await tickTask(iso.code || 'KetISO', alive);\n          if (!/da tich|duoc tich/.test(norm(tk))) {\n            cur.skip(tk);\n            throw ask(`VBDLIS ghi hồ sơ ${so} “Đã kết ISO” mà tiện ích chưa tích được “Đã xử lý” của Kết ISO (${tk}) – bạn tích rồi tắt rồi bật lại 🤖`, '');\n          }\n          cur.ok(`VBDLIS đã ghi “Trạng thái: Đã kết ISO” – không Kết ISO lại; ${tk}`);\n          await setMark(tb.tb, 'fwd', null);\n          const q2 = await qtSettled(alive);\n          if (!q2 || q2.v !== q.v) throw ask('đã tích “Đã xử lý” của Kết ISO mà Quy trình xử lý chưa hiện lại đúng – bạn xem trên VBDLIS, rồi tắt rồi bật lại 🤖', '');\n          return q2;\n        }\n      }\n      if (pending(s, 'iso'))\n");
// hộp tiến trình của VBDLIS (03/12): chờ, không coi là hộp hỏi
sua('hộp tiến trình', `  function pageDialog() {
    const boxes = [...document.querySelectorAll('.jconfirm-box, .bootbox .modal-content, .swal2-popup')].filter((b) => shownEl(b) && !b.closest('#' + HOST_ID));
    const b = boxes[boxes.length - 1];
    if (!b) return null;
`, `  // [app] 03/12 17:55 (trang thật, TB 472, VBDLIS chậm): Đồng ý Trả hồ sơ xong, trang hiện hộp tiến trình “Kiểm tra ngăn chặn trả hồ sơ – Đang xử lý kiểm tra ngăn
  // chặn... 0% – Vui lòng không đóng cửa sổ này hoặc làm mới trang…” = trang đang làm → CHỜ, không phải hộp hỏi. Hiện liền quá 5 phút thì thôi coi là đang làm
  // 18:26 (TB 2967): mã trang thật – hộp là .modal #mdlProcess-… (có nút × = HỦY kiểm tra, không bấm) nằm TRONG cửa sổ Trả hồ sơ và luôn có sẵn (ẩn) ở đó → chỉ tính chữ
  // đang hiện, ở hộp trên cùng. Có ngăn chặn thì trang hỏi bằng hộp riêng “Cảnh báo ngăn chặn” (không phải hộp này)
  function hopTienTrinh() {
    const ds = [...document.querySelectorAll('.modal, [role="dialog"], .jconfirm-box, .bootbox .modal-content, .swal2-popup')].filter((m) => shownEl(m) && !m.closest('#' + HOST_ID));
    const b = ds.filter((m) => !ds.some((o) => o !== m && m.contains(o))).pop();
    const t = b ? [...b.querySelectorAll('*')].filter((e) => !e.children.length && shownEl(e)).map((e) => norm(String(e.textContent || '').replace(/\\s+/g, ' '))) : [];
    if (!t.some((x) => /^vui long khong dong cua so nay/.test(x)) || !t.some((x) => /^dang (xu ly|kiem tra)/.test(x))) {
      S.ttTu = 0;
      return false;
    }
    if (!S.ttTu) S.ttTu = Date.now();
    return Date.now() - S.ttTu < 5 * 60000;
  }
  function pageDialog() {
    const boxes = [...document.querySelectorAll('.jconfirm-box, .bootbox .modal-content, .swal2-popup')].filter((b) => shownEl(b) && !b.closest('#' + HOST_ID));
    const b = boxes[boxes.length - 1];
    if (!b || hopTienTrinh()) return null; // [app]
`);
sua('hộp tiến trình – không trả lời', `    if (action === 'answerDialog' && AUTO() && !msg.learned) msg.learned = learnedDialogs();
`, `    if (action === 'answerDialog' && hopTienTrinh()) return [{ ok: false, open: false }]; // [app] trang đang kiểm tra ngăn chặn: chờ, không trả lời
    if (action === 'answerDialog' && AUTO() && !msg.learned) msg.learned = learnedDialogs();
`);
sua('hộp tiến trình – đang xử lý', `  function pageWorking() {
`, `  function pageWorking() {
    if (hopTienTrinh()) return true; // [app]
`);
// đơn vị, vai trò, dữ liệu, đóng bảng: do app lo
sua('ẩn phần app lo', '`<style>${CSS}</style>', '`<style>${CSS}\n#unitRow,#roleRow,#close,#dataBtn,#q4Btn,#q4Xls,#q4Clr,label:has(> #optTuISO){display:none !important}</style>');

// ---- “Chạy có xác nhận” (xac-nhan.js): chốt hỏi bạn trước nút quan trọng, trước mọi dấu “đã bấm” và các lần kiểm tra cuối ----
// “Dừng TB này”: ⏸ tạm hoãn TB (chưa bấm gì), 🤖 đóng cửa sổ của TB (không lưu), làm TB khác – như trang báo “tập tin chưa được ký số”
sua('hàm xác nhận', '  async function autoTick() {\n', `  async function vtXacNhan(x, nut, stopIf) {
    const id = x ? String(x.tb) : '';
    if ((await window.__vtXacNhan({ tb: id, nut, ktra: stopIf, luc: () => USER.at })) !== 'dung') return;
    const e = new Error(\`bạn bấm “Dừng TB này” – chưa bấm “\${nut}”\${id ? \`; ⏸ tạm hoãn TB \${id}, làm TB khác\` : ''}\`);
    if (!id) throw Object.assign(e, { noRetry: true });
    markStage(id, 'hoan', 'auto', { lyDo: \`bạn bấm “Dừng TB này” trước nút “\${nut}” (chưa bấm nút đó)\` });
    try {
      await stageChain;
    } catch (e2) {}
    // khoá “vừa sang Tiếp nhận TB này” (10 phút): bạn bấm “Làm tiếp” thì được sang lại ngay
    try {
      sessionStorage.removeItem('vbdlis-dien-nhanh-recv');
    } catch (e2) {}
    if (AUTO()) S.cvLeave = { tb: id, at: Date.now(), now: 1 };
    setEvt(\`⏸ TB \${esc(id)}: bạn bấm “Dừng TB này” trước “\${esc(nut)}” → đã <b>tạm hoãn</b>, 🤖 làm TB khác.\`, true);
    throw Object.assign(e, { hoanSkip: true });
  }
  async function autoTick() {
`);
// hết lượt, bảng điền tự bỏ ⏸ để thử lại – TB do BẠN bấm dừng thì không (bạn bấm “Làm tiếp” mới làm)
sua('không tự bỏ ⏸ bạn dừng', "      return st.hoan && !st.xong && !st.tra;\n",
  "      return st.hoan && !/^bạn (bấm “Dừng TB này”|đánh dấu)|tập tin [^·]*chưa được ký số/.test(st.hoan.lyDo || '') && !st.xong && !st.tra && vtThaDuoc(String(x.tb)); // [app]\n");
// bỏ ⏸ để thử lại: mỗi TB 30 phút một lần (TB hỏng hẳn không bị thử đi thử lại liên tục), bỏ khoá 10 phút “vừa sang Tiếp nhận TB này”
sua('bỏ ⏸ có chừng', '  function releaseHolds() {\n', `  const VT_THA_KEY = 'vbdlis-app-tha';
  const vtThaDoc = () => {
    try {
      return JSON.parse(sessionStorage.getItem(VT_THA_KEY) || '{}') || {};
    } catch (e) {
      return {};
    }
  };
  const vtThaDuoc = (id) => Date.now() - (vtThaDoc()[id] || 0) > 30 * 60 * 1000;
  function releaseHolds() {
`);
sua('ghi lúc bỏ ⏸', "      if (S.resumeN) delete S.resumeN[id];\n      if (S.redoN) delete S.redoN[id];\n      if (st.tn && !st.ld) redoSet(id, true);\n    }\n", `      if (S.resumeN) delete S.resumeN[id];
      if (S.redoN) delete S.redoN[id];
      if (st.tn && !st.ld) redoSet(id, true);
    }
    try {
      sessionStorage.setItem(VT_THA_KEY, JSON.stringify({ ...vtThaDoc(), ...Object.fromEntries(ids.map((id) => [id, Date.now()])) })); // [app]
      sessionStorage.removeItem('vbdlis-dien-nhanh-recv');
    } catch (e) {}
`);
sua('hỏi: Lưu hồ sơ', "        cur = step('Bấm “Lưu hồ sơ” (tự động)');\n", "        cur = step('Bấm “Lưu hồ sơ” (tự động)');\n        await vtXacNhan(tb, 'Lưu hồ sơ', stopIf); // [app]\n");
sua('hỏi: Lưu đơn', '          // (27/11 – bạn chọn “lưu đơn chặt hơn: số biên nhận phải khớp', "          await vtXacNhan(tb, 'Lưu thông tin đăng ký → Hoàn tất', stopIf); // [app]\n          // (27/11 – bạn chọn “lưu đơn chặt hơn: số biên nhận phải khớp");
sua('hỏi: pháp lý', '    // Thực hiện → hộp hỏi → Đồng ý\n', "    if (optOn('tuQT') && !pageDialog()) await vtXacNhan(hx, 'Thực hiện – Cập nhật dữ liệu pháp lý', stopIf); // [app]\n    // Thực hiện → hộp hỏi → Đồng ý\n");
sua('hỏi: Cập nhật hồ sơ quét', '      // (25/11) cửa sổ có ô “Tôi không phải là người máy” chưa xác nhận → chờ BẠN', `      await vtXacNhan(hx, 'Cập nhật – Hồ sơ quét', stopIf); // [app]
      if (scanScreen() !== 'hsq' || visIn('#btnCapNhatHoSoQuet') !== cap || !['don', 'tbxn'].every(kindDone) || pageDialog())
        throw new Error('cửa sổ Hồ sơ quét đã đổi trong lúc chờ bạn – tiện ích không bấm “Cập nhật”; 🤖 xem lại rồi làm tiếp');
      // (25/11) cửa sổ có ô “Tôi không phải là người máy” chưa xác nhận → chờ BẠN`);
sua('hỏi: Kết ISO', "      cur = step('Bấm “Thực hiện”, “Đồng ý” (Kết ISO)');\n", "      await vtXacNhan(tb, 'Thực hiện – Kết ISO', stopIf); // [app]\n      cur = step('Bấm “Thực hiện”, “Đồng ý” (Kết ISO)');\n");
sua('hỏi: Trả hồ sơ', "      cur = step('Bấm “Thực hiện”, “Đồng ý” (Trả hồ sơ)');\n", "      await vtXacNhan(tb, 'Thực hiện – Trả hồ sơ', stopIf); // [app]\n      cur = step('Bấm “Thực hiện”, “Đồng ý” (Trả hồ sơ)');\n");
sua('hỏi: Thực thi', '      cur = step(`Bấm “Thực thi” – chuyển cho ${p.row.acc}`);\n', '      await vtXacNhan(tb, `Thực thi – chuyển cho ${p.row.acc}`, stopIf); // [app]\n      cur = step(`Bấm “Thực thi” – chuyển cho ${p.row.acc}`);\n');
sua('hỏi: Thực thi (lãnh đạo)', '      cur = step(`Bấm “Thực thi” – chuyển bước 4 cho ${p.row.acc}`);\n', `      if ((await window.__vtXacNhan({ tb: 'hồ sơ ' + so, nut: \`Thực thi – chuyển bước 4 cho \${p.row.acc}\`, ktra: stopIf, luc: () => USER.at })) === 'dung') {
        // [app] “Dừng TB này” → bỏ qua hồ sơ (chưa chuyển), 🤖 làm hồ sơ khác; muốn làm lại: nút ở danh sách hồ sơ lỗi / bỏ qua của bảng điền
        ldSet(key, { so, st: 'bo', n: LD_MAX, msg: 'bạn bấm “Dừng TB này” – chưa bấm Thực thi', fwdAt: 0, retryAt: 0, failAt: Date.now() });
        throw ldDoneErr(\`bạn bấm “Dừng TB này” – chưa bấm “Thực thi”; bỏ qua hồ sơ \${so}, làm hồ sơ khác\`, ldRedoBtn(key, so));
      }
      cur = step(\`Bấm “Thực thi” – chuyển bước 4 cho \${p.row.acc}\`);
`);

// ---- kẹt cùng một chỗ 3 lần mới ⏸ ----
sua('đếm 3 lần', '  const nsReason = (c) => {\n', HAM_KET + '  const nsReason = (c) => {\n');
sua('vướng: thử lại', NS_CU, NS_MOI);
sua('vướng: không kêu', "      else if (failMsg && !/^Đã dừng theo yêu cầu/.test(failMsg)) needYou('Tiện ích dừng – xem bảng điền', 'bad');\n",
  "      else if (failMsg && S.vtThu) setEvt(`🤖 TB ${esc(tb ? tb.tb : '')}: vướng ở một bước (lần ${S.vtThu}/${VT_KET}) – 🤖 tự chạy lại ở đó; đủ ${VT_KET} lần mới tạm hoãn. ${esc(loiOf(failMsg))}`, true); // [app]\n      else if (failMsg && !/^Đã dừng theo yêu cầu/.test(failMsg)) needYou('Tiện ích dừng – xem bảng điền', 'bad');\n      if (failMsg && S.vtThu) S.vtCho = { at: Date.now(), tn: !!btnLuuHoSo() }; // [app]\n      S.vtThu = 0; // [app]\n");

// ---- không đứng chờ người (02/12 – bạn: “tôi muốn tự động không dừng lại chỗ nào”): hộp hỏi lạ không ai trả lời 60 giây → lần chạy dừng (không
// bấm hộp đó); app tải lại trang rồi làm lại, vẫn vậy thì ⏸ TB, làm TB khác. Chờ tải file lên / chờ trang lưu giữ như cũ
sua('chờ người 60 giây', "  const WAIT_MAX_MS = 20 * 60 * 1000;", `  // [app] hộp hỏi đã báo “cần bạn” quá 60 giây mà không ai trả lời (tắt 🤖 = bạn đang tự làm → chờ như cũ)
  const vtHoiQua = () => AUTO() && !!window.__vtNeed && Date.now() - window.__vtNeed.at > 60000 && Date.now() - USER.at > 60000;
  const WAIT_MAX_MS = 20 * 60 * 1000;`);
sua('hộp hỏi chung', "        if (Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ trả lời hộp hỏi của trang quá 20 phút – đã dừng');\n",
  "        if (vtHoiQua() || Date.now() - t0 > WAIT_MAX_MS) throw new Error('trang đang hỏi mà không ai trả lời – 🤖 không đứng chờ'); // [app]\n");
for (const [thut, ten] of [['              ', 'chủ / thửa của đơn'], ['            ', 'thêm thửa']])
  sua(`thửa đã tồn tại: ${ten}`, `\n${thut}if (Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bạn trả lời hộp “thửa đã tồn tại”`, `\n${thut}if (vtHoiQua() || Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bạn trả lời hộp “thửa đã tồn tại”`);
sua('chờ Lưu: chủ / thửa của đơn', "          if (Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bấm Lưu quá 20 phút – đã dừng; tắt rồi bật lại 🤖 để làm tiếp');\n          await new Promise((r) => setTimeout(r, 300)); // (26/11) xem cửa sổ đã đóng chưa 0,3 giây một lần (trước 1 giây)\n        }\n        stopNeed();\n        // đã vào đơn chưa",
  "          if (vtHoiQua() || Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bạn ở cửa sổ này mà không ai trả lời – 🤖 không đứng chờ'); // [app]\n          await new Promise((r) => setTimeout(r, 300)); // (26/11) xem cửa sổ đã đóng chưa 0,3 giây một lần (trước 1 giây)\n        }\n        stopNeed();\n        // đã vào đơn chưa");
sua('chờ Lưu: thêm thửa', "          if (Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bấm Lưu quá 20 phút – đã dừng; tắt rồi bật lại 🤖 để làm tiếp');\n",
  "          if (vtHoiQua() || Date.now() - t0 > WAIT_MAX_MS) throw new Error('chờ bạn ở cửa sổ thửa mà không ai trả lời – 🤖 không đứng chờ'); // [app]\n");
sua('Lưu đơn / Hoàn tất', "            const lim = asked ? WAIT_MAX_MS : 90000;\n", "            if (asked && vtHoiQua()) throw new Error(`đã bấm “${label}”, trang hỏi “${asked}” mà không ai trả lời – 🤖 không đứng chờ`); // [app]\n            const lim = asked ? WAIT_MAX_MS : 90000;\n");
sua('Lưu hồ sơ', "          if (Date.now() - t0 > (asked ? WAIT_MAX_MS : 90000)) throw", "          if ((asked && vtHoiQua()) || Date.now() - t0 > (asked ? WAIT_MAX_MS : 90000)) throw");

const duoi = `
  // ---------- app VBDLIS Tự Động: đọc tình trạng + bật / tắt 🤖 ----------
  {
    const chu = (el) => (el && el.style.display !== 'none' ? String(el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim() : '');
    // câu báo không kèm chữ của nút (“Chọn”, “Đóng”…)
    const boNut = (el) => {
      let t = chu(el);
      if (t) for (const b of [...el.querySelectorAll('button')].reverse()) { const n = chu(b), i = n ? t.lastIndexOf(n) : -1; if (i >= 0) t = (t.slice(0, i) + ' ' + t.slice(i + n.length)).trim(); }
      return t;
    };
    // hộp hỏi của trang đang mở: tiêu đề (không lấy nội dung – có thể có tên người); hộp xác thực / đăng nhập ghi rõ để app chờ bạn
    const hopMo = () => {
      const d = pageDialog();
      return d ? (/người máy|captcha|xác thực|đăng nhập/i.test(d.text) ? 'xác thực / đăng nhập' : (d.title || 'hộp hỏi của trang').slice(0, 60)) : '';
    };
    window.__vtBang = {
      phienBan: PANEL_VERSION,
      tt() {
        const ln = [...root.querySelectorAll('#result .ln')];
        const ld = isLd() ? { chan: String((S.ld && S.ld.block) || ''), homNay: ldDayN(), loi: Object.values((S.ld && S.ld.items) || {}).filter((x) => x && x.st === 'loi').length, cho: !!(S.ld && S.ld.idleAt) } : null;
        return {
          san: !!S.initDone,
          auto: AUTO(),
          chay: !!S.running,
          ban: !!S.busy,
          tb: String(S.runTb || (S.chainTb && S.chainTb.tb) || ''),
          buoc: chu(ln[ln.length - 1]).slice(0, 200),
          tin: boNut($('#evt')).slice(0, 300),
          nhac: chu($('#status')).slice(0, 300),
          can: window.__vtNeed || null,
          dong: ln.length,
          nguoi: USER.at,
          hoi: hopMo(),
          cho: S.running ? (S.vtCho = null) : S.vtCho || null, // vướng ở một bước, đang chờ chạy lại
          // 🤖 đã đóng hồ sơ vì chưa có file quét của TB (có file là hết)
          choFile: isLd() || isBL() ? [] : Object.entries(S.sweepSeen || {}).filter(([id, v]) => { const x = v && v.why === 'scan' && S.data.find((y) => String(y.tb) === id); return x && !hasScanFor(tbPairs(x)); }).map(([id]) => id),
          giu: [...S.autoHold.entries()].map(([tb, h]) => ({ tb, kind: h.kind, loi: h.loi || '', dung: !!(h.stop || h.hard || h.dlg), cap: !!h.cap })),
          ld,
          la: S.laSo && Date.now() - S.laSo.at < 30000 ? S.laSo : null, // [app] 04.12-41: hồ sơ đang mở chưa thuộc TB của luồng / TB ⏸
        };
      },
      bat() {
        window.__vtDungSau = false;
        window.__vtNeed = null;
        try {
          sessionStorage.removeItem('vbdlis-dien-nhanh-recv'); // khoá 10 phút “vừa sang Tiếp nhận TB này” – app bật lại thì được sang lại ngay
        } catch (e) {}
        if (!AUTO()) toggleAuto();
        return AUTO();
      },
      // luồng Lãnh đạo: hồ sơ làm trang đứng chờ người → ghi như hồ sơ lỗi (thử lại sau, quá 3 lần thì bỏ qua). Đã bấm Thực thi (fwdAt) thì để bảng tự kiểm lại
      boHs(cau) {
        const c = isLd() && S.ld && S.ld.cur;
        const it = c && (S.ld.items[c.key] || {});
        if (!c || it.fwdAt) return '';
        const n = (it.n || 0) + 1;
        ldSet(c.key, { so: c.so, st: n >= LD_MAX ? 'bo' : 'loi', n, msg: String(cau || '').slice(0, 200), retryAt: Date.now() + ldWaitMs(), failAt: Date.now(), fwdAt: 0 });
        S.ld.cur = null;
        ldSave();
        return c.so || '?';
      },
      // hết việc: TB ⏸ chưa thử lại lần nào → bỏ ⏸, làm lại (không chờ lượt tìm ở Danh sách hồ sơ thụ lý)
      thuLai() {
        try {
          sessionStorage.removeItem('vbdlis-dien-nhanh-release');
        } catch (e) {}
        return releaseHolds();
      },
      tat() {
        if (AUTO()) toggleAuto();
        else if (S.running) S.stopReq = true;
        return !S.running;
      },
    };
  }
`;
const ket = s.lastIndexOf('\n})();');
if (ket < 0 || s.slice(ket).trim() !== '})();') throw new Error('không thấy chỗ kết thúc panel.js');
s = s.slice(0, ket) + '\n' + duoi + s.slice(ket + 1);

const dau = `// TỆP TẠO TỰ ĐỘNG từ panel.js ${ver} của tiện ích VBDLIS Điền Nhanh (node trang/tao-bang-dien.js) – đừng sửa tay.\n`;
new Function(dau + s); // sai cú pháp thì dừng
fs.writeFileSync(OUT, dau + s, 'utf8');
new Function(require('../lib/quy-trinh/bien-the-bl').bangBl(dau + s)); // bản đổi cho TB Bắc Lũng làm như Việt Yên còn khớp không
console.log(`đã tạo ${path.basename(OUT)} từ panel.js ${ver} (${Math.round(s.length / 1024)} KB)`);
