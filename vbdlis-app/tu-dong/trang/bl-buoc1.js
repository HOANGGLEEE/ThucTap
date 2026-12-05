// BẢN SAO từ vbdlis-dien-nhanh/bl-buoc1.js (tiện ích 1.22.8) – bước 1 của bộ máy Xã Bắc Lũng (window.__vbdlisBL.buoc1), chạy trong "thế giới riêng"
// của khung trên cùng; app nạp SAU filler.js, TRƯỚC bo-may-bl.js (bo-may-bl.js đưa K, C). Chép nguyên văn – chỗ đổi cho app ghi “// [app]”.

// VBDLIS Điền Nhanh – (01/12 – Bắc Lũng) BƯỚC 1 (tài khoản chuyên viên): màn hình Tiếp nhận hồ sơ → Số biên nhận theo mẫu KH 2959.07498.<tờ>.<thửa>-…
// (1.22.8 – trước đó để trống cho VBDLIS tự cấp) → Lưu hồ sơ → đọc lại số
// → Xử lý hồ sơ → Quy trình “Tiếp nhận hồ sơ” → Chuyển tiếp “2. Chuyên viên” cho chính tài khoản đó (KHÔNG tích “Đã xử lý”).
// Nạp TRƯỚC panel.js, cùng thế giới content script; panel.js gọi window.__vbdlisBL.buoc1(K, C, x, sig):
//   K – hàm của panel (K.bl: hàm riêng Bắc Lũng), C – ngữ cảnh lần chạy (step, stopIf, alive, dlgNow, waitDialogs, topNow, setTb),
//   x – TB Bắc Lũng, sig – chữ ký màn hình (bltn: màn Tiếp nhận · blhs: hồ sơ đã lưu · blqt1: Quy trình “Tiếp nhận hồ sơ”).
// Luôn xem màn hình THẬT rồi làm tiếp từ đúng chỗ – chạy lại nhiều lần không làm trùng (dòng giấy tờ đã có / đã tải / đã tích → bỏ qua;
// đã bấm Lưu hồ sơ mà chưa đọc được số → KHÔNG bấm lại).
(() => {
  const M = (window.__vbdlisBL = window.__vbdlisBL || {});
  const HOST = 'vbdlis-dien-nhanh-host';
  const F5_KEY = 'vbdlis-bl-recvf5'; // số lần tải lại (F5) màn hình Tiếp nhận cho một TB { tb, n, at }
  const RUN_KEY = 'vbdlis-bl-recvrun'; // TB 🤖 đang tiếp nhận ở tab này { tb, at } – dòng giấy tờ trên trang là của TB đó
  const WAIT_MAX = 60 * 1000; // [app] hộp hỏi lạ sau Lưu hồ sơ: không ai trả lời 60 giây thì thôi (tiện ích: 20 phút)
  const ADOPT_MS = 6 * 60 * 60 * 1000; // đã bấm Lưu hồ sơ trong 6 giờ mà chưa đọc được số → được nhận số trên màn hình hồ sơ
  const TEN_TL = 'Tên tài liệu muốn thêm';
  const MOT_CUA = 'Giấy tờ gửi về một cửa';
  // hộp “XÁC NHẬN THÊM MỚI HỒ SƠ – Bạn có thật sự muốn thêm mới hồ sơ hay không?” → Đồng ý (như LHS_DIALOGS của Việt Yên)
  const LHS_ADD = { re: '(xac nhan them moi ho so|that su muon them moi ho so)', btn: ['Đồng ý'] };
  // nút của dòng giấy tờ đã có tập tin (video: “Xóa tệp”, “Xem lại”; bảng Hồ sơ quét: “Xem tập tin”, “Xóa tập tin”)
  const UP_DONE = /^(xoa tep|xem lai|xem tep|xem tap tin|xoa tap tin|tai xuong)\b/;
  const BTN = 'a, button, input[type="button"]';

  const shown = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const inWin = (el) => !!el.closest(`.modal, [role="dialog"], .ui-dialog, .bootbox, .swal2-popup, #${HOST}`);
  const vNorm = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
  const sameV = (a, b) => vNorm(a) === vNorm(b);
  const okOf = (frames) => (frames || []).find((f) => f && f.ok) || null;
  const whyOf = (frames) => ((frames || []).find((f) => f && f.why) || {}).why || '';
  const stOf = (K, x) => K.S.stage[String(x.tb)] || {};
  const hoTenOf = (x) => String((x.nguoiNop && x.nguoiNop.hoTen) || '').trim();
  const hhmm = (ts) => {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  // ---------- bảng “Giấy tờ đính kèm” của màn hình Tiếp nhận (đọc thẳng trang, ngoài cửa sổ con) ----------
  // ô của một dòng theo cột (tính colspan)
  const cellsOf = (tr) => {
    const out = [];
    for (const td of tr.children) for (let k = 0; k < Math.max(1, td.colSpan || 1); k++) out.push(td);
    return out;
  };
  // chữ của ô (ô có ô nhập chữ: giá trị ô đó)
  const cellText = (td) => {
    const i = td && td.querySelector('input[type="text"], input:not([type]), textarea');
    return String((i ? i.value : td ? td.textContent : '') || '').replace(/\s+/g, ' ').trim();
  };
  const btnText = (K, b) => K.norm(b.value || b.textContent) || K.norm(b.title || b.getAttribute('aria-label') || '');
  // ô chọn file chung của khối giấy tờ (trang không đặt ô file trong từng dòng) – đúng MỘT ô
  const boxFile = (t) => {
    const box = t.closest('fieldset, .panel, .box, .card, .portlet') || t.parentElement;
    const fs = box ? [...box.querySelectorAll('input[type="file"]')] : [];
    return fs.length === 1 ? fs[0] : null;
  };
  // các dòng tên `name` của bảng có cột “Tên giấy tờ” và “Tập tin đính kèm” / “Giấy tờ gửi về một cửa”:
  // { tr, input (ô file), chk (ô “Giấy tờ gửi về một cửa”), upBtn (“Tải lên”), uploaded() }
  function gtRows(K, name) {
    const want = K.norm(name);
    const out = [];
    for (const t of document.querySelectorAll('table')) {
      if (!shown(t) || inWin(t)) continue;
      const hr = [...t.querySelectorAll('thead tr')].pop() || [...t.querySelectorAll('tr')].find((r) => r.querySelector('th'));
      if (!hr) continue;
      const h = cellsOf(hr).map((c) => K.norm(c.textContent));
      const iTen = h.findIndex((s) => /^ten (giay to|tai lieu)\b/.test(s));
      const iFile = h.findIndex((s) => /(tap tin|tep) dinh kem/.test(s));
      const iMot = h.findIndex((s) => /gui ve mot cua/.test(s));
      if (iTen < 0 || (iFile < 0 && iMot < 0)) continue;
      for (const tr of t.querySelectorAll('tbody > tr')) {
        const cs = cellsOf(tr);
        if (cs.length <= iTen || K.norm(cellText(cs[iTen])).replace(/[\s*]+$/, '') !== want) continue;
        const fileTd = iFile >= 0 ? cs[iFile] : null;
        const btns = () => [...tr.querySelectorAll(BTN)].filter(shown);
        out.push({
          tr,
          input: (fileTd && fileTd.querySelector('input[type="file"]')) || tr.querySelector('input[type="file"]') || boxFile(t),
          chk: iMot >= 0 && cs[iMot] ? cs[iMot].querySelector('input[type="checkbox"]') : null,
          upBtn: btns().find((b) => /^tai len\b/.test(btnText(K, b))) || null,
          uploaded: () => btns().some((b) => UP_DONE.test(btnText(K, b)) || /^btnreviewfile/i.test(b.id || '')),
        });
      }
    }
    return out;
  }
  // chờ bảng giấy tờ có dòng `name` sau khi bấm “+” (ô tên trống → trang báo “Vui lòng nhập tên tập tin”; báo lỗi / hiện hộp → dừng)
  async function waitRow(K, C, name, t0) {
    for (;;) {
      C.stopIf();
      if (gtRows(K, name).length) return;
      const bad = K.toastsSince(t0).find(K.toastBad);
      if (bad) throw new Error(`bấm “+” thêm giấy tờ, trang báo “${bad.raw.slice(0, 150)}”`);
      const d = (await K.act('dialogState')).find((y) => y.open);
      if (d) throw new Error(`bấm “+” thêm giấy tờ, trang hiện hộp “${String((d.texts && d.texts[0]) || d.titles[0] || '').slice(0, 150)}”`);
      if (Date.now() - t0 > 8000 * K.slowK()) throw new Error(`đã bấm “+” nhưng bảng giấy tờ chưa có dòng “${name}”`);
      await K.sleep(300);
    }
  }
  // [app] 04.12-2 (bạn 04/12: “tôi muốn xem file đã tải lên app hay chưa”): ghi tên file vừa tải lên VBDLIS (dòng, giờ) vào dấu blUp của TB – app hiện
  // ở khung TB (mục File); hồ sơ lưu xong (mốc tiếp nhận) thì app tính là đã lưu
  async function ghiTai(K, id, ten, dong) {
    try {
      if (!ten) return;
      const s0 = K.S.stage[String(id)] || {};
      const cu = s0.blUp && typeof s0.blUp === 'object' ? s0.blUp : {};
      const o = cu[ten] || {};
      const ds = [...new Set([...(Array.isArray(o.dong) ? o.dong : []), String(dong || '')].filter(Boolean))].slice(-6);
      await K.setMark(String(id), 'blUp', { ...cu, [ten]: { at: Date.now(), dong: ds, b: 1 } });
    } catch (e) {}
  }
  // tải `file` lên dòng `name` bằng K.uploadScanRow (file đặt sẵn + móc “Tải lên” trong trang). Dòng có data-id mà uploadScanRow đọc lại dòng đó
  // theo bảng “Danh sách tập tin” (scanRows) thì nó nhận “đã tải” theo nút của cửa sổ Hồ sơ quét → nhận song song theo nút của dòng này
  // (Xóa tệp / Xem lại), bên nào thấy trước thì đi tiếp
  async function upload(K, C, cur, name, file) {
    const now = () => gtRows(K, name)[0] || null;
    const r = now();
    if (!r) throw new Error(`không thấy lại dòng “${name}” trong bảng giấy tờ`);
    if (!r.upBtn) throw new Error(`không thấy nút “Tải lên” của dòng “${name}”`);
    // khóa của file đặt sẵn = data-id móc trong trang đọc được (ô file / dòng / nút vừa bấm); không có → uploadScanRow đánh dấu ô file
    const did = (el) => (el && el.getAttribute('data-id')) || '';
    const holder = r.upBtn.closest('[data-id]');
    const id = did(r.input) || did(r.tr) || (holder && r.tr.contains(holder) ? did(holder) : '');
    if (!id && !r.input) throw new Error(`không thấy ô chọn file của dòng “${name}” – tiện ích không tự đưa file vào được`);
    const armed = await K.send({ type: 'vbdlis-arm-file' });
    if (!armed || !armed.ok || !armed.result || !armed.result.ok)
      throw new Error(`không cài được phần đưa file vào trang (${(armed && armed.error) || 'lỗi không rõ'})`);
    const row = {
      id,
      input: r.input,
      get upBtn() {
        const n = now();
        return n ? n.upBtn : null;
      },
      uploaded: () => {
        const n = now();
        return !!n && n.uploaded();
      },
    };
    let end = false;
    const job = K.uploadScanRow(row, file, { ...cur, wait: (m) => !end && cur.wait(m) }, C.stopIf);
    job.catch(() => {}); // bên kia thấy trước → lần chờ còn lại của uploadScanRow tự hết, không báo
    const mine = K.waitUntil(() => end || row.uploaded(), 150000, C.alive);
    try {
      await Promise.race([job, mine.then((ok) => (ok ? null : job))]);
    } finally {
      end = true;
    }
  }

  // ---------- màn hình Tiếp nhận: ô Phường/Xã, F5, TB đang tiếp nhận ----------
  // ô Phường/Xã: { value, same } (same: đang chọn đúng `want`, khớp đúng chữ)
  async function readPx(K, want) {
    for (const label of ['Phường/Xã', 'Phường/Xã/Thị trấn']) {
      const r = okOf(await K.act('readSel', { label, want, exact: true }));
      if (r) return r;
    }
    return null;
  }
  const runTb = () => {
    try {
      const r = JSON.parse(sessionStorage.getItem(RUN_KEY) || 'null');
      return r && Date.now() - (r.at || 0) < 30 * 60 * 1000 ? String(r.tb) : '';
    } catch (e) {
      return '';
    }
  };
  const setRun = (id) => {
    try {
      if (id) sessionStorage.setItem(RUN_KEY, JSON.stringify({ tb: id, at: Date.now() }));
      else sessionStorage.removeItem(RUN_KEY);
    } catch (e) {}
  };
  // (như Việt Yên 25/11) màn hình Tiếp nhận (chưa lưu) có dữ liệu không phải TB này → tải lại trang (F5) cho trống, 🤖 điền lại;
  // tối đa 2 lần / 2 phút cho một TB. true = đã hẹn tải lại
  function reload(cur, id, why) {
    let r = null;
    try {
      r = JSON.parse(sessionStorage.getItem(F5_KEY) || 'null');
    } catch (e) {}
    const n = r && r.tb === id && Date.now() - (r.at || 0) < 2 * 60 * 1000 ? r.n || 0 : 0;
    if (n >= 2) return false;
    try {
      sessionStorage.setItem(F5_KEY, JSON.stringify({ tb: id, n: n + 1, at: Date.now() }));
    } catch (e) {}
    setRun('');
    cur.ok(`${why} – tải lại trang (F5) cho trống rồi điền TB ${id}`);
    setTimeout(() => location.reload(), 800);
    return true;
  }
  // trước cú bấm không làm lại được: tài khoản đang đăng nhập phải là tài khoản chuyên viên Bắc Lũng (lỗi “tài khoản đang đăng nhập” → 🤖 không tự chạy lại)
  async function mustCv1(K, what) {
    if ((await K.bl.who()) !== 'cv')
      throw new Error(`tài khoản đang đăng nhập không phải tài khoản chuyên viên của Xã Bắc Lũng – tiện ích không bấm “${what}”`);
  }

  // [app] (03/12 – lượt chạy thật: 4 TB “làm từ bước 1” tạo hồ sơ xong mới biết mọi thửa “đã tồn tại”; bạn chọn “Dừng, sửa app”) hỏi VBDLIS từng thửa TRƯỚC
  // khi điền và Lưu hồ sơ. Mọi thửa đã tồn tại → ⏸ ngay, KHÔNG tạo hồ sơ. Còn thửa mới → tiếp nhận như thường (bước 2 bỏ qua thửa đã tồn tại). Không hỏi
  // được / câu trả lời lạ → dừng ở đây, không Lưu hồ sơ. Trang không có lệnh này: trang thật → dừng; trang giả lập → như trước
  async function kiemThua(K, C, x, daDien) {
    const c = C.step('Hỏi VBDLIS: thửa đã tồn tại chưa');
    const thua = (x.thua || []).filter((t) => t && String(t.soTo || '').trim() && String(t.soThua || '').trim());
    const r = await K.bl.kiemThua(thua);
    if (!r) {
      if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) throw new Error('trang không có lệnh kiểm thửa của VBDLIS – chưa biết thửa đã tồn tại chưa nên 🤖 không Lưu hồ sơ');
      c.skip('trang giả lập không có lệnh kiểm thửa');
      return;
    }
    const ten = (l) => l.map((t) => `${t.soThua} (tờ ${t.soTo})`).join(', ');
    const loc = (k) => thua.filter((t, i) => r.ds[i] === k);
    const ton = loc('tonTai');
    if (ton.length === thua.length) {
      await K.bl.hoan(
        x,
        `cả ${thua.length} thửa đã tồn tại trên VBDLIS – CHƯA tạo hồ sơ`,
        `thửa ${ten(ton)}: VBDLIS trả lời đã có trong dữ liệu xã, có thể hồ sơ này đã làm xong từ trước – bạn xem trên VBDLIS`,
        daDien
      );
    }
    const la = loc('khongRo');
    if (la.length) throw new Error(`chưa hỏi được VBDLIS thửa ${ten(la)} đã tồn tại chưa (${r.why || 'không rõ'}) – 🤖 không Lưu hồ sơ`);
    const su = loc('lichSu');
    c.ok([`${thua.length - ton.length}/${thua.length} thửa làm được`, ton.length && `đã tồn tại, bước 2 sẽ bỏ qua: ${ten(ton)}`, su.length && `có trong lịch sử (VBDLIS vẫn cho lưu): ${ten(su)}`].filter(Boolean).join('; '));
    if (!ton.length && C.log) C.log('•', 'muted', K.esc(`Đã hỏi VBDLIS: ${thua.length} thửa của TB ${x.tb} ${su.length ? `làm được, ${su.length} thửa có trong lịch sử (${ten(su)})` : 'đều là thửa mới'}`));
    if (ton.length && C.log) C.log('⚠', 'warn', K.esc(`TB ${x.tb}: ${ton.length}/${thua.length} thửa đã tồn tại trên VBDLIS (${ten(ton)})`));
  }

  // ---------- (01/12 – Bắc Lũng) màn hình Tiếp nhận hồ sơ (chưa lưu) ----------
  // Phường/Xã → Quy trình → Số biên nhận theo mẫu (1.22.8) → Người nộp (chỉ họ tên; không thêm thửa) → Giấy tờ đính kèm (dòng “Đơn đăng ký+GT”,
  // Tải lên file TB đã ký của thửa đầu, tích “Giấy tờ gửi về một cửa”) → kiểm lại → Lưu hồ sơ
  async function recv(K, C, x) {
    const B = K.bl.C;
    const id = String(x.tb);
    const st = stOf(K, x);
    const hoTen = hoTenOf(x);
    const t1 = (x.thua || [])[0];
    const kieuVy = x.kieuFile === 'vy'; // [app] 02/12 “Làm y Việt Yên” (chỉ phần đính file): TB có file KH….DDK / .TBXN → bước 1 không thêm giấy tờ, không tải file
    C.setTb(x);
    let cur = C.step('Kiểm tra dữ liệu và màn hình Tiếp nhận');
    if (st.hoan) throw new Error(`TB ${id} đang tạm hoãn – tiện ích không tiếp nhận`);
    const so0 = K.bl.soOf(x);
    if (so0 || st.tn) throw new Error(`TB ${id} đã tiếp nhận${so0 ? ` (số biên nhận ${so0})` : ''} – không tiếp nhận lại (tránh hồ sơ trùng)`);
    if (st.tnClick)
      throw new Error(
        `đã bấm “Lưu hồ sơ” cho TB ${id} lúc ${hhmm(st.tnClick)} mà chưa đọc được số biên nhận – xem trên VBDLIS hồ sơ đã có chưa; tiện ích không tiếp nhận lại (tránh hồ sơ trùng)`
      );
    if (!hoTen) throw new Error(`dữ liệu TB ${id} chưa có họ tên người nộp hồ sơ`);
    if (!t1 || !String(t1.soTo || '').trim() || !String(t1.soThua || '').trim())
      throw new Error(`dữ liệu TB ${id} chưa có số tờ / số thửa của thửa đầu (cần để chọn file TB)`);
    // (1.22.8 – bạn 01/12: “tự đặt tên theo mẫu đi”) số biên nhận theo mẫu KH 2959.07498.<tờ>.<thửa>-… – không TB nào khác (cùng bộ thửa) có số này
    const plan = K.bl.sbnPlan(x);
    const planK = K.bl.soKey(plan);
    if (!planK) throw new Error(`không lập được số biên nhận theo mẫu cho TB ${id} (thiếu số tờ / số thửa)`);
    const dupT = K.S.data.filter((y) => y !== x && (K.bl.soKey(K.bl.sbnPlan(y)) === planK || K.bl.soOf(y) === planK));
    if (dupT.length) throw new Error(`số biên nhận theo mẫu ${plan} trùng với TB ${dupT.map((y) => y.tb).join(', ')} (cùng bộ thửa) – bạn sửa dữ liệu rồi bỏ tạm hoãn`);
    await mustCv1(K, 'Lưu hồ sơ'); // sai tài khoản → không điền gì
    const open0 = await C.topNow();
    if (open0) throw new Error(`đang mở ${open0.name || 'một cửa sổ'} – đóng cửa sổ đó rồi để 🤖 làm tiếp`);
    const dlg0 = (await K.act('dialogState')).find((d) => d.open);
    if (dlg0) throw new Error(`trang đang hiện hộp “${dlg0.titles[0]}” – trả lời hộp đó trước`);
    // trang đang có dữ liệu không phải TB này (số biên nhận, người nộp khác, thửa, dòng giấy tờ 🤖 không thêm cho TB này, Phường/Xã khác
    // đã có quy trình) → F5 cho trống; đúng TB đang làm dở → làm tiếp
    const sbn = String((await K.readField('Số biên nhận')) || '').trim();
    const nn = String((await K.readField('Người nộp hồ sơ')) || '').trim();
    const px = await readPx(K, B.PHUONG);
    const qtHas = !!okOf(await K.act('hasCellText', { text: B.QUY_TRINH }));
    const thuaT = (await K.act('readThuaTable')).find((f) => f.found);
    const rows = gtRows(K, B.GIAY_TO);
    const why =
      (sbn && K.bl.soKey(sbn) !== planK && `ô “Số biên nhận” đang là “${sbn}”`) ||
      (nn && !sameV(nn, hoTen) && `ô “Người nộp hồ sơ” đang là “${nn}”`) ||
      (thuaT && thuaT.rows.length && `bảng thửa đang có ${thuaT.rows.length} thửa`) ||
      (rows.length > 1 && `bảng giấy tờ có ${rows.length} dòng “${B.GIAY_TO}”`) ||
      (kieuVy && rows.length && `bảng giấy tờ đang có dòng “${B.GIAY_TO}” (TB này không tải file ở bước 1)`) || // [app]
      (rows.length && runTb() !== id && `bảng giấy tờ đã có dòng “${B.GIAY_TO}” không do 🤖 thêm cho TB ${id}`) ||
      (px && !px.same && qtHas && `ô “Phường/Xã” đang là “${px.value}”`) ||
      '';
    if (why) {
      if (reload(cur, id, why)) return;
      throw new Error(`${why} – màn hình Tiếp nhận có dữ liệu không phải TB ${id} (đã tải lại trang 2 lần) – mở màn hình Tiếp nhận mới`);
    }
    // file TB ĐÃ KÝ của thửa đầu (bạn chọn 01/12) phải có trong hàng chờ (trừ khi dòng giấy tờ đã có tập tin) – thiếu thì chờ file, không điền gì
    const item = kieuVy ? null : await K.bl.fileTB(x, t1); // [app] kieuVy
    const noFile = () => K.bl.wait(`chưa có file TB đã ký của thửa ${t1.soThua} tờ ${t1.soTo} (CHUACOGIAY_…_${t1.soTo}_${t1.soThua}-TB_signed.pdf) – thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra”`);
    if (!kieuVy && !item && !(rows[0] && rows[0].uploaded())) throw noFile(); // [app] kieuVy
    try {
      sessionStorage.removeItem(F5_KEY); // màn hình đúng TB → đếm lại số lần F5
    } catch (e) {}
    setRun(id);
    cur.ok(rows.length ? `làm tiếp TB ${id} (dòng “${B.GIAY_TO}” đã có)` : '');
    C.stopIf();
    await kiemThua(K, C, x, !!(sbn || nn || rows.length)); // [app] 03/12
    C.stopIf();

    // 1. Phường/Xã – khớp đúng chữ (có mục gần trùng “xã Bắc Lũng (huyện Lục Nam cũ)” – không chọn); trang tự điền địa chỉ, nạp danh sách quy trình
    cur = C.step('Chọn Phường/Xã');
    if (px && px.same) cur.skip('đã chọn từ trước');
    else {
      const dc0 = String((await K.readField('Địa chỉ tài sản')) || '');
      const f = K.mustFill(await K.fillSec('donVi', { phuongXa: B.PHUONG }, true));
      if (f.results.some((r) => r.changed)) {
        // thấy địa chỉ đổi là đi tiếp – tối đa 1,5 giây (như Việt Yên)
        for (const tw = Date.now(); Date.now() - tw < 1500 * K.slowK(); ) {
          await new Promise((r) => setTimeout(r, 250));
          const dc = String((await K.readField('Địa chỉ tài sản')) || '');
          if (dc.trim() && dc !== dc0) {
            await new Promise((r) => setTimeout(r, 200));
            break;
          }
        }
      }
      const p2 = await readPx(K, B.PHUONG);
      if (!p2 || !p2.same) throw new Error(`chưa chọn được Phường/Xã – trên trang đang ${p2 && p2.value ? `là “${p2.value}”` : 'trống'}`);
      cur.ok(B.PHUONG);
    }
    C.stopIf();

    // 2. Quy trình XA_KH2959 → trang thêm 1 dòng vào bảng quy trình (chờ danh sách nạp; select2 cần thêm sự kiện select2:select)
    cur = C.step('Chọn quy trình ' + B.QUY_TRINH);
    if (okOf(await K.act('hasCellText', { text: B.QUY_TRINH }))) cur.skip('đã có trong bảng quy trình');
    else {
      for (let i = 0; i < 25; i++) {
        if (okOf(await K.act('selectHasOption', { label: 'Quy trình/Thủ tục', text: B.QUY_TRINH }))) break;
        await K.sleep(300);
      }
      K.mustFill(await K.fillSec('quyTrinh', { quyTrinh: B.QUY_TRINH }, true));
      const added = async () => {
        for (let i = 0; i < 8; i++) {
          await K.sleep(250);
          if (okOf(await K.act('hasCellText', { text: B.QUY_TRINH }))) return true;
        }
        return false;
      };
      let ok = await added();
      if (!ok) {
        await K.send({ type: 'vbdlis-select2', label: 'Quy trình/Thủ tục' });
        ok = await added();
      }
      if (!ok) throw new Error('đã chọn quy trình nhưng trang chưa thêm vào bảng quy trình');
      cur.ok();
    }
    C.stopIf();

    // 2b. (1.22.8 – bạn 01/12: “tự đặt tên theo mẫu đi”, chọn “KH 2959.07498.tờ.thửa”) Số biên nhận theo mẫu như Việt Yên, đúng thứ tự thửa của TB
    cur = C.step('Số biên nhận (theo mẫu)');
    if (K.bl.soKey(await K.readField('Số biên nhận')) === planK) cur.skip('đã có ' + plan);
    else {
      K.mustFill(await K.fillSec('soBN', { soBienNhan: plan }, true));
      await K.sleep(200);
      const v = String((await K.readField('Số biên nhận')) || '').trim();
      if (K.bl.soKey(v) !== planK) throw new Error(`chưa gõ được ô “Số biên nhận” – trên trang đang ${v ? `là “${v}”` : 'trống'}, cần “${plan}”`);
      cur.ok(plan);
    }
    C.stopIf();

    // 3. Người nộp hồ sơ: chỉ họ tên (không gõ Số giấy tờ / SĐT / Email; địa chỉ trang tự điền theo Phường/Xã)
    cur = C.step('Người nộp hồ sơ');
    await C.waitDialogs(cur);
    if (sameV(await K.readField('Người nộp hồ sơ'), hoTen)) cur.skip('đã có');
    else {
      K.mustFill(await K.fillSec('nguoiNop', { nguoiNop: hoTen }, true));
      cur.ok(hoTen);
    }
    C.stopIf();

    if (!kieuVy) { // [app] kieuVy: bỏ mục 4–6
    // 4. Giấy tờ đính kèm: gõ tên vào ô “Tên tài liệu muốn thêm” → nút “+” cạnh ô → bảng thêm dòng (chưa có dòng thì mới thêm)
    cur = C.step(`Giấy tờ đính kèm: thêm dòng “${B.GIAY_TO}”`);
    if (gtRows(K, B.GIAY_TO).length) cur.skip('đã có');
    else {
      K.mustFill(await K.fillSec('giayToPage', { ten: B.GIAY_TO }, true));
      C.stopIf();
      const t0 = Date.now();
      const r = await K.act('blClickNear', { scope: 'page', label: TEN_TL, sym: ['+'], icon: ['fa-plus'] });
      if (!okOf(r)) throw new Error(`không bấm được nút “+” cạnh ô “${TEN_TL}” (${whyOf(r) || 'không thấy nút'})`);
      await waitRow(K, C, B.GIAY_TO, t0);
      cur.ok();
    }
    C.stopIf();

    // 5. Tải lên file TB ĐÃ KÝ của thửa đầu vào dòng đó (dòng đã có tập tin → bỏ qua)
    cur = C.step('Tải lên file TB đã ký (thửa đầu)');
    const r1 = gtRows(K, B.GIAY_TO)[0];
    if (!r1) throw new Error(`không thấy lại dòng “${B.GIAY_TO}” trong bảng giấy tờ`);
    if (r1.uploaded()) cur.skip('dòng đã có tập tin');
    else {
      if (!item) throw noFile();
      let file = await K.bl.blob(item);
      if (!file) throw K.bl.wait(`không đọc được file ${item.name} trong hàng chờ – thả lại file đó`);
      if (!(file instanceof File)) file = new File([file], item.name || 'TB.pdf', { type: file.type || 'application/pdf' });
      await upload(K, C, cur, B.GIAY_TO, file);
      await ghiTai(K, id, item.name || file.name, B.GIAY_TO); // [app] 04.12-2
      cur.ok(item.name);
    }
    C.stopIf();

    // 6. Tích “Giấy tờ gửi về một cửa” của dòng đó (đã tích → bỏ qua), đọc lại
    cur = C.step(`Tích “${MOT_CUA}”`);
    const r2 = gtRows(K, B.GIAY_TO)[0];
    if (r2 && r2.chk && r2.chk.checked) cur.skip('đã tích');
    else {
      const rr = await K.act('blCheckRow', { rowText: B.GIAY_TO, colHeader: MOT_CUA, on: true });
      const h = okOf(rr);
      await K.sleep(300);
      const r3 = gtRows(K, B.GIAY_TO)[0];
      if (!h || h.checked === false || (r3 && r3.chk && !r3.chk.checked))
        throw new Error(`chưa tích được ô “${MOT_CUA}” của dòng “${B.GIAY_TO}” (${whyOf(rr) || 'đọc lại chưa thấy tích'})`);
      cur.ok();
    }
    C.stopIf();
    } // [app] hết !kieuVy

    // 7. Đọc lại cả màn hình sau khi trang “lắng” – sai / thiếu thì DỪNG, không bấm Lưu hồ sơ
    cur = C.step('Kiểm tra lại trước khi Lưu hồ sơ');
    await K.sleep(1000);
    const bad = [];
    const sb2 = String((await K.readField('Số biên nhận')) || '').trim();
    if (K.bl.soKey(sb2) !== planK) bad.push(sb2 ? `ô “Số biên nhận” đang là “${sb2}”, khác số theo mẫu “${plan}”` : `ô “Số biên nhận” trống (cần “${plan}”)`);
    const nn2 = await K.readField('Người nộp hồ sơ');
    if (!sameV(nn2, hoTen)) bad.push(nn2 == null ? 'không đọc lại được ô “Người nộp hồ sơ”' : `ô “Người nộp hồ sơ” đang là “${nn2}”`);
    for (const label of ['Địa chỉ tài sản', 'Địa chỉ']) {
      if ((await K.readField(label)) === '') bad.push(`ô “${label}” trống (trang chưa tự điền theo Phường/Xã)`);
    }
    const p3 = await readPx(K, B.PHUONG);
    if (!p3 || !p3.same) bad.push(`ô “Phường/Xã” đang ${p3 && p3.value ? `là “${p3.value}”` : 'trống'}`);
    if (!okOf(await K.act('hasCellText', { text: B.QUY_TRINH }))) bad.push(`bảng quy trình chưa có “${B.QUY_TRINH}”`);
    const rs = gtRows(K, B.GIAY_TO);
    if (kieuVy) { // [app]
      if (rs.length) bad.push(`bảng giấy tờ có dòng “${B.GIAY_TO}” (TB này không tải file ở bước 1)`);
    } else if (rs.length !== 1) bad.push(`bảng giấy tờ có ${rs.length} dòng “${B.GIAY_TO}”`);
    else if (!rs[0].uploaded()) bad.push(`dòng “${B.GIAY_TO}” chưa có tập tin`);
    else if (rs[0].chk && !rs[0].chk.checked) bad.push(`dòng “${B.GIAY_TO}” chưa tích “${MOT_CUA}”`);
    if (await C.topNow()) bad.push('đang có cửa sổ mở trên trang');
    if (bad.length) throw new Error(`${bad.join('; ')} – tiện ích không bấm “Lưu hồ sơ”`);
    cur.ok();

    await save(K, C, x, item);
  }

  // ---------- (01/12 – Bắc Lũng) Lưu hồ sơ ----------
  // ghi dấu tnClick TRƯỚC khi bấm (trang tải lại giữa chừng → không bấm lại) → hộp “XÁC NHẬN THÊM MỚI HỒ SƠ” → Đồng ý → chờ “Lưu hồ sơ thành công”
  // → đọc số VBDLIS cấp (K.bl.captureSo) → ghi đã tiếp nhận → bỏ file TB đã dùng khỏi hàng chờ → màn hình hồ sơ → Xử lý hồ sơ
  async function save(K, C, x, item) {
    const id = String(x.tb);
    const plan = K.bl.sbnPlan(x);
    const planK = K.bl.soKey(plan);
    let cur = C.step('Bấm “Lưu hồ sơ”');
    await K.bl.xacNhan(C, x, 'Lưu hồ sơ'); // [app]
    await C.waitDialogs(cur);
    await mustCv1(K, 'Lưu hồ sơ');
    C.stopIf();
    await K.setMark(id, 'tnClick', Date.now());
    const t0 = Date.now();
    const rs = await K.act('clickBtn', { texts: ['Lưu hồ sơ'] });
    if (!okOf(rs)) {
      await K.setMark(id, 'tnClick', null);
      const w = rs.find((y) => y.why && !y.none) || rs.find((y) => y.why);
      throw new Error(`không bấm được “Lưu hồ sơ” (${(w && w.why) || 'không thấy nút'})`);
    }
    cur.wait('đã bấm, chờ trang lưu…');
    const LHS = K.LHS_DIALOGS || [...(K.AUTO_DIALOGS || []), LHS_ADD];
    let asked = '';
    let askedAt = 0; // [app]
    let bad = null;
    for (;;) {
      C.stopIf();
      if ((K.S.lastMsg.tn || 0) > t0 || K.toastsSince(t0).some((y) => /luu ho so thanh cong/.test(y.text))) break;
      // hộp xác nhận thêm mới → Đồng ý; hộp đã dạy ở tab Trường / “đồng ý hết” → như Việt Yên; hộp lạ → chờ bạn trả lời
      let d = await C.dlgNow(LHS, true);
      // (1.22.8) “Số biên nhận … đã được sử dụng cho hồ sơ khác” cho ĐÚNG số theo mẫu của TB này (bộ thửa của TB) → hồ sơ đã có trên VBDLIS (lần chạy
      // trước / bạn đã tiếp nhận): KHÔNG tiếp nhận lại – ghi số + đã tiếp nhận, Đồng ý hộp báo, sang Danh sách hồ sơ thụ lý tìm hồ sơ số đó (kiểm người
      // nộp khi mở) và làm tiếp – như Việt Yên
      if (d && !d.answered && planK && K.bl.sbnUsed.test(K.norm(d.text || ''))) {
        const inText = K.bl.soKey(d.text || '');
        const inField = K.bl.soKey((await K.readField('Số biên nhận')) || '');
        if (inText === planK || (!inText && inField === planK)) {
          await K.setMark(id, 'tnClick', null);
          x.soBienNhan = plan;
          K.markDirty(x);
          await K.setMark(id, 'sbn', plan);
          K.markStage(id, 'tn', 'suy');
          const okD = okOf(await K.act('answerDialog', { rules: [{ re: K.bl.sbnUsed.source, btn: ['Đồng ý', 'OK', 'Đóng'] }] }));
          setRun('');
          K.S.blSbnSeen = { so: planK, at: 0 }; // màn Tiếp nhận còn số này → bộ theo dõi sang Danh sách hồ sơ thụ lý ngay (không chờ 90 giây)
          cur.ok(`trang báo số ${plan} đã có hồ sơ – hồ sơ của TB ${id} đã có trên VBDLIS: không tiếp nhận lại; ${okD ? 'đã bấm Đồng ý hộp báo, ' : ''}🤖 tìm hồ sơ đó ở Danh sách hồ sơ thụ lý và làm tiếp`);
          return;
        }
      }
      if (d && !d.answered) {
        const d2 = await C.dlgNow(LHS);
        if (d2 && d2.answered) continue;
        d = d2 || d;
      }
      if (d && !d.answered && asked !== d.title) {
        asked = d.title;
        askedAt = Date.now(); // [app]
        cur.wait(`trang hỏi “${(d.text || d.title || '').slice(0, 120)}” – tiện ích không tự trả lời hộp này, bạn xem rồi trả lời`);
        K.needYou('Trang đang hỏi – bạn trả lời', 'bad');
      }
      // trang báo lỗi (thiếu ô…) mà 8 giây sau vẫn chưa thấy lưu thành công → dừng (giữ dấu đã bấm: không tự bấm lại)
      bad = bad || K.toastsSince(t0).find(K.toastBad) || null;
      if (Date.now() - (asked ? askedAt : bad ? bad.t : t0) > (asked ? WAIT_MAX : bad ? 8000 : 90000))
        throw new Error(
          `đã bấm “Lưu hồ sơ” nhưng chưa thấy “Lưu hồ sơ thành công”${bad ? ` (trang báo “${bad.raw.slice(0, 150)}”)` : ''} – xem trên VBDLIS hồ sơ đã có chưa; tiện ích không bấm lại`
        );
      await K.sleep(500);
    }
    if (asked && K.stopNeed) K.stopNeed();
    cur.ok('trang báo “Lưu hồ sơ thành công”');
    setRun('');

    // số biên nhận VBDLIS vừa cấp (15 chữ số) → ghi cho TB; trang chưa hiện số (đang sang màn hình hồ sơ) → chờ nút “Xử lý hồ sơ” rồi đọc lại 1 lần
    cur = C.step('Đọc số biên nhận của hồ sơ vừa lưu');
    // (1.22.8) ô Số biên nhận còn số 🤖 vừa gõ → chờ trang hiện hồ sơ vừa lưu (nút “Xử lý hồ sơ”, ≤ 20 giây) rồi mới đọc số trên trang
    if (planK) await K.waitUntil(() => !!K.btnXuLyHoSo(), 20000 * K.slowK(), C.alive);
    let so;
    try {
      so = await K.bl.captureSo(x, C);
    } catch (e) {
      await K.waitUntil(() => !!K.btnXuLyHoSo(), 20000, C.alive);
      so = await K.bl.captureSo(x, C);
    }
    K.markStage(id, 'tn', 'auto');
    cur.ok(K.bl.soDisp(so) + (planK && so !== planK ? ` – VBDLIS ghi số này, khác số đã gõ ${plan}` : ''));
    // file TB đã ký của thửa đầu GIỮ trong hàng chờ: bước 4 dùng lại cho dòng “THÔNG BÁO THỬA” của thửa đó

    cur = C.step('Chờ màn hình hồ sơ (nút “Xử lý hồ sơ”)');
    let hv = false;
    for (let i = 0; i < 50 && !hv; i++) {
      C.stopIf();
      await K.sleep(400);
      hv = !!K.btnXuLyHoSo() && !(await C.topNow());
    }
    if (!hv) {
      cur.skip('chưa thấy – lần chạy sau làm tiếp');
      return;
    }
    cur.ok();
    await hoSo(K, C, x, true);
  }

  // ---------- (01/12 – Bắc Lũng) hồ sơ đã lưu → Quy trình → chuyển bước 2 ----------
  // hồ sơ đang mở (màn hình hồ sơ / dưới cửa sổ Quy trình, chọn người) có phải của TB x: số biên nhận đúng số của TB, người nộp đúng TB.
  // TB chưa có số mà đã bấm Lưu hồ sơ trong 6 giờ (tnClick – lần chạy trước chưa kịp đọc số, trang tải lại ngay sau khi lưu) → nhận số trên trang
  // khi số đó chưa thuộc TB nào và người nộp đúng TB (K.bl.captureSo). sure: vừa Lưu hồ sơ của TB này trong lần chạy này. Trả số biên nhận
  async function screenSo(K, C, x, sure) {
    const id = String(x.tb);
    const st = stOf(K, x);
    const want = K.bl.soOf(x);
    const so = await K.bl.readSo();
    const nn = await K.readField('Người nộp hồ sơ');
    const hoTen = hoTenOf(x);
    if (nn && hoTen && !sameV(nn, hoTen)) throw new Error(`hồ sơ đang mở có người nộp “${nn}”, khác TB ${id} – tiện ích không xử lý hồ sơ này`);
    if (want) {
      if (so && K.bl.soKey(so) !== K.bl.soKey(want))
        throw new Error(`hồ sơ đang mở có số biên nhận ${so}, không phải số của TB ${id} (${want}) – tiện ích không xử lý hồ sơ này`);
      if (!so && !sure) throw new Error('không đọc được số biên nhận của hồ sơ đang mở – tiện ích không xử lý (tránh chuyển nhầm hồ sơ)');
      return want;
    }
    const other = so ? K.bl.tbOfSo(so) : null;
    const mine = !other || String(other.tb) === id;
    if (!st.tnClick || Date.now() - st.tnClick > ADOPT_MS || !so || !nn || !mine)
      throw new Error(
        `TB ${id} chưa có số biên nhận${st.tnClick ? '' : ' (chưa bấm Lưu hồ sơ)'} mà hồ sơ đang mở ${so ? `có số ${so}${mine ? '' : ` của TB ${other.tb}`}` : 'không đọc được số'} – tiện ích không nhận hồ sơ này cho TB ${id}`
      );
    return K.bl.captureSo(x, C);
  }
  // hồ sơ đang mở đúng của TB x → TB của lần chạy (C.setTb), chưa ghi tiếp nhận thì ghi (hồ sơ đã có trên VBDLIS); trả số biên nhận
  async function own(K, C, x, sure, label) {
    const cur = C.step(label);
    const so = await screenSo(K, C, x, sure);
    C.setTb(x);
    if (!stOf(K, x).tn) K.markStage(String(x.tb), 'tn', 'suy');
    cur.ok(`${K.bl.soDisp(so)} – TB ${x.tb}`);
    return so;
  }
  // màn hình hồ sơ đã lưu (nút “Xử lý hồ sơ”): đúng TB → Xử lý hồ sơ → Quy trình
  async function hoSo(K, C, x, sure) {
    await own(K, C, x, sure, 'Hồ sơ đang mở');
    const st = stOf(K, x);
    if (st.cv) {
      C.step('Chuyển bước 2').skip(`đã chuyển lúc ${hhmm(st.cv)} – không còn việc bước 1`);
      return;
    }
    await openQt(K, C, x);
  }
  // bấm “Xử lý hồ sơ” → chờ cửa sổ “Quy trình xử lý” (trang báo / hiện hộp → dừng)
  async function openQt(K, C, x) {
    const t0m = await C.topNow();
    if (t0m) throw new Error(`đang có cửa sổ “${t0m.name || t0m.title || '?'}” mở trên trang – tiện ích không bấm “Xử lý hồ sơ”`);
    const d0 = await C.dlgNow([], true);
    if (d0) throw new Error(`trang đang hiện hộp “${(d0.text || d0.title || '').slice(0, 120)}” – trả lời hộp đó trước`);
    const cur = C.step('Bấm “Xử lý hồ sơ”');
    const b = K.btnXuLyHoSo();
    if (!b) throw new Error('không thấy nút “Xử lý hồ sơ”');
    C.stopIf();
    const tq = Date.now();
    K.clickPage(b);
    for (let i = 0; i < 60; i++) {
      C.stopIf();
      await K.sleep(400);
      const m = K.qtModal();
      if (m && K.qtRows(m).length) {
        cur.ok();
        return qt1(K, C, x);
      }
      const d = await C.dlgNow([], true);
      if (d) throw new Error(`bấm “Xử lý hồ sơ”, trang báo “${(d.text || d.title || '').slice(0, 160)}”`);
      const bad = K.toastsSince(tq).find(K.toastBad);
      if (bad) throw new Error(`bấm “Xử lý hồ sơ”, trang báo “${bad.raw.slice(0, 150)}”`);
    }
    throw new Error('bấm “Xử lý hồ sơ” rồi mà chưa thấy cửa sổ “Quy trình xử lý”');
  }
  // Quy trình xử lý: đúng 1 tác vụ “Tiếp nhận hồ sơ” → Chuyển tiếp “2. Chuyên viên” (K.bl.forward bước 2 – KHÔNG tích “Đã xử lý”)
  async function qt1(K, C, x) {
    const cur = C.step('Quy trình xử lý');
    const q = await K.qtSettled(C.alive);
    if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi)');
    if (q.v !== 'tn')
      throw new Error(`Quy trình xử lý có tác vụ ${q.rows.map((r) => `“${r.name}”`).join(', ') || '(trống)'} – không phải bước 1 “Tiếp nhận hồ sơ”, tiện ích không chuyển`);
    cur.ok('“Tiếp nhận hồ sơ” – chuyển bước 2, không tích “Đã xử lý”');
    await mustCv1(K, 'Chuyển tiếp');
    await K.bl.forward(C, x, { step: 2 });
  }

  // ---------- (01/12 – Bắc Lũng) điểm vào: xem màn hình thật rồi làm tiếp từ đúng chỗ ----------
  M.buoc1 = async function (K, C, x, sig) {
    if (!x) throw new Error('chưa có TB Bắc Lũng để tiếp nhận');
    // cửa sổ chọn người đang mở (lần chạy trước dừng sau “Chuyển tiếp”) → chuyển tiếp bước 2 làm tiếp
    if (K.chooserModal()) {
      await own(K, C, x, false, 'Hồ sơ đang chuyển tiếp');
      await mustCv1(K, 'Thực thi');
      return K.bl.forward(C, x, { step: 2 });
    }
    if (K.qtModal()) {
      await own(K, C, x, false, 'Hồ sơ của Quy trình');
      return qt1(K, C, x);
    }
    if (K.btnXuLyHoSo()) return hoSo(K, C, x, false);
    if (K.btnLuuHoSo()) {
      // (soát 01/12) TB đã lưu hồ sơ (có số / đã bấm Lưu) mà trang còn ở màn Tiếp nhận: chờ trang hiện hồ sơ vừa lưu (nút “Xử lý hồ sơ”, ≤ 60 giây)
      // rồi làm tiếp – KHÔNG tiếp nhận lại; chưa hiện thì để lần sau (bộ theo dõi sang Danh sách hồ sơ thụ lý nếu đứng lâu)
      const st = stOf(K, x);
      if (K.bl.soOf(x) || st.tn || st.tnClick) {
        const c = C.step('Chờ trang hiện hồ sơ vừa lưu (nút “Xử lý hồ sơ”)');
        const shown = await K.waitUntil(() => !!K.btnXuLyHoSo(), 60000 * K.slowK(), C.alive);
        if (shown) {
          c.ok();
          return hoSo(K, C, x, false);
        }
        c.skip('trang chưa hiện hồ sơ vừa lưu – tiện ích không bấm Lưu hồ sơ lại; lần sau xem lại');
        return;
      }
      return recv(K, C, x);
    }
    C.step('Bước 1 – Tiếp nhận (Bắc Lũng)').skip(`màn hình đã đổi (${String(sig || '').split(':')[0] || 'không rõ chữ ký'}) – lần chạy sau làm tiếp`);
  };
})();
