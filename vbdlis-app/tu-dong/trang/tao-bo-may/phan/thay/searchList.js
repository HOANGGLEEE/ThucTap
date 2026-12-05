  // [app] 03/12: panel.js 1.22.8 + x.go của 1.22.16 (đúng chữ cần gõ vào ô tìm)
  async function searchList(x, alive) {
    const sb = sbnSearch();
    if (!sb) return { err: 'không thấy ô tìm “Số biên nhận” của Danh sách hồ sơ thụ lý' };
    const want0 = String(x.soBienNhan || '').replace(/\s+/g, ' ').trim();
    // x.go (1.22.16 – Bắc Lũng): đúng chữ cần gõ vào ô tìm
    const want = isBL() && blSoKey(want0) ? x.go || blSoDisp(blSoKey(want0)) : want0; // (1.22.8) Bắc Lũng: khóa “KH2959.…” → gõ “KH 2959.…” như trang ghi
    if (!want) return { err: `TB ${x.tb} chưa có số biên nhận trong dữ liệu` };
    typeInto(sb.input, want);
    S.sweepTyped = sb.input.value; // chữ tiện ích gõ (ô tìm có chữ khác = bạn gõ → 🤖 chờ lâu hơn, không gõ đè ngay)
    await sleep(500);
    // danh sách có tải lại sau cú tìm này không (bảng đổi / có dấu đang tải) – bảng cũ còn nằm đó (trang chưa tìm / tìm lỗi) thì “trống” không có giá trị
    const box0 = listBox();
    let moved = false;
    let mo = null;
    try {
      if (box0) {
        mo = new MutationObserver(() => (moved = true));
        mo.observe(box0, { childList: true, subtree: true, characterData: true });
      }
    } catch (e) {}
    const d0 = pageDialog(); // hộp của trang đang mở trước cú tìm – hộp MỚI hiện sau cú tìm (trang báo lỗi jconfirm…) = lần tìm hỏng
    const clickAt = Date.now();
    if (sb.btn) clickPage(sb.btn);
    else pressEnter(sb.input);
    S.busySince = 0; // lần tìm mới – “đang tải” tính lại từ đầu
    try {
    await sleep(1500); // cho trang bắt đầu tải danh sách
    const t0 = Date.now();
    let prev = null;
    let none = 0;
    let dupN = 0;
    let sawBusy = false;
    while (Date.now() - t0 < 12000 * slowK()) {
      if (!alive()) return { row: null };
      const busy = listBusy();
      const working = pageWorking();
      if (busy || working) sawBusy = true;
      if (!moved && (listBox() !== box0 || (box0 && !box0.isConnected))) moved = true; // trang thay bảng mới
      // trang báo lỗi sau cú tìm → lần tìm này không có giá trị (không kết luận gì)
      if (toastsSince(clickAt).some(toastBad)) return { row: null, failed: true };
      const pd = pageDialog();
      if (pd && (!d0 || pd.box !== d0.box)) return { row: null, failed: true };
      const rows = busy ? [] : listDataRows();
      // dòng có ĐÚNG số biên nhận đã gõ (cả chuỗi). Trang tìm theo “chứa chữ” có thể ra thêm hồ sơ số dài hơn
      // (vd. …237.51 và …237.51-237.50): bỏ qua các dòng đó, chỉ nhận khi có đúng MỘT dòng đúng số
      const exact = groupSame(rows.filter((r) => soKey(rowSo(r)) === soKey(want)));
      const r = !busy && exact.length === 1 ? exact[0] : null;
      if (r && r === prev && r.isConnected) return { row: r, many: rows.length > 1 }; // 2 lần đọc liền nhau vẫn đúng dòng đó
      prev = r;
      // danh sách đã tải lại cho lần tìm này, hết dấu tải / “Đang xử lý”, trống 3 lần đọc liền (≈ 2,4 giây) → chưa có hồ sơ này
      none = (moved || sawBusy) && !listLoading() && !working && !rows.length ? none + 1 : 0;
      if (none >= 3) {
        const sb1 = sbnSearch();
        // fresh: BẢNG danh sách đổi / được thay sau cú tìm (dấu đang tải không thôi chưa đủ – dòng “Không tìm thấy” cũ của TB trước có thể còn nằm đó);
        // emptyShown: dòng một ô “Không tìm thấy hồ sơ nào” / “Không có dữ liệu” NGAY TRONG bảng (trang thật 24/11) – chữ ở chỗ khác không tính
        return { row: null, none: true, fresh: moved, emptyShown: listEmptyShown(), typed: !!sb1 && soKey(sb1.input.value) === soKey(want) };
      }
      // nhiều hồ sơ cùng ĐÚNG số (ngày tiếp nhận khác nhau – trùng hồ sơ thật), đọc 2 lần liền vẫn vậy → báo, không chọn
      dupN = !busy && exact.length > 1 ? dupN + 1 : 0;
      if (dupN >= 2) return { row: null, dup: exact.length };
      await sleep(800);
    }
    return { row: null };
    } finally {
      try {
        if (mo) mo.disconnect();
      } catch (e) {}
    }
  }
