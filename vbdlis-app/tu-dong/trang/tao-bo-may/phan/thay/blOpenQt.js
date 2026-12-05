  // [app] 03/12: lấy của panel.js 1.22.17
  async function blOpenQt(C, so, step) {
    const t0m = await C.topNow();
    if (t0m && (realModals().length || (t0m.frame && t0m.frame !== location.href)))
      throw new Error(`đang mở ${t0m.name || 'một cửa sổ'} trên trang – tiện ích không bấm “Xử lý hồ sơ”`);
    const d0 = await C.dlgNow([], true);
    if (d0) throw ask(`trang đang hiện hộp “${(d0.text || d0.title || '').slice(0, 120)}” – bạn trả lời hộp đó trước, 🤖 làm tiếp`, '');
    const c = C.step('Bấm “Xử lý hồ sơ”');
    const b = btnXuLyHoSo();
    if (!b) throw new Error('không thấy nút “Xử lý hồ sơ”');
    const tq = Date.now();
    clickPage(b);
    let got = false;
    for (let i = 0; i < 60 && !got; i++) {
      C.stopIf();
      await sleep(400);
      const m = qtModal();
      if (m && qtRows(m).length) got = true;
      else {
        const d = await C.dlgNow([], true);
        if (d) {
          needYou('Trang báo – bạn xem', 'bad');
          throw ask(`bấm “Xử lý hồ sơ”, trang báo: “${(d.text || d.title || '').slice(0, 200)}” – tiện ích dừng`, '');
        }
        const bad = toastsSince(tq).find(toastBad);
        if (bad) {
          const e = new Error(`bấm “Xử lý hồ sơ”, trang báo “${bad.raw.slice(0, 150)}”`);
          e.chonHoSo = /chon ho so|chua chon/.test(norm(bad.text || bad.raw || ''));
          throw e;
        }
      }
    }
    if (!got) throw new Error('bấm “Xử lý hồ sơ” rồi mà chưa thấy cửa sổ “Quy trình xử lý”');
    const so2 = await blDossierSo();
    if (so2 && so2 !== so) throw new Error(`Quy trình vừa mở là của hồ sơ ${so2}, không phải ${so} – tiện ích dừng, không làm gì trên Quy trình này`);
    const q = await qtSettled(C.alive);
    if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi)');
    let oid = '';
    try {
      const tp = await C.topNow();
      if (tp && /^quy trinh xu ly\b/.test(modalKey(tp))) oid = tp.oid || '';
    } catch (e) {}
    S.blOpened = { so, at: Date.now(), m: q.m, oid };
    c.ok(q.rows.map((r) => r.name).join(', '));
    return { step: step || BL_QT_STEP[q.v] || 0, rows: q.rows, v: q.v, m: q.m };
  }
