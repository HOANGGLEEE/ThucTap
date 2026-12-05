  // [app] 03.12-17 (bạn 03/12 23:31: “sao không tìm số biên nhận mà lật trang làm gì”): TB chờ nhận hồ sơ ở bước 4 chưa có số trong app → trước khi lật
  // trang, gõ số theo mẫu KH 2959.07498.<tờ>.<thửa>-… của từng TB vào ô tìm (mỗi TB một lần mỗi 30 phút); dòng tìm ra ghi đúng tên người nộp → blAdoptPick
  // nhận như cũ. Tìm hết mà chưa thấy mới bỏ lọc / lật trang như cũ
  // [app] 04.12-15 (bạn gửi video “đây là cách tìm kiếm theo tên”: đọc cột Người nộp của Danh sách hồ sơ thụ lý, mở hồ sơ xem Nhập đăng ký; trang thật 08:00:
  // 16 TB chờ nhận, mỗi TB cứ 5 phút gõ số + gõ tên một lần → gõ hết vòng mất ~4,7 phút, không bao giờ tới lượt lật trang đọc tên, mà mỗi lần gõ lại tính
  // một “lần tìm” → ✓ nhầm sau 5 lần). Nay: mỗi TB gõ tìm một lần, rồi phải LẬT HẾT danh sách (trang 1 → trang cuối, blAdoptPick đọc tên từng dòng) xong
  // một lượt mới gõ tìm lại TB đó → “tìm 5 lần” = 5 lượt gõ + lật hết danh sách
  function blAdoptPage() {
    if (!blAdoptTbs().length || listBusy()) return '';
    const sb = sbnSearch();
    const tim = S.blAdTim || (S.blAdTim = {});
    const loc = !!(sb && String(sb.input.value || '').trim()) || !!S.blNc; // [app] 04.12-16: bảng còn lọc theo khung Tìm kiếm nâng cao → cũng bỏ lọc
    const pg0 = ldPager();
    if (!loc && S.blQuaTu && (!pg0 || !pg0.next)) {
      S.blQua = Date.now(); // trang cuối, không lọc: lượt lật hết danh sách vừa xong (blAdoptPick đã đọc trang này trước khi tới đây)
      S.blQuaTu = 0;
    }
    const xt = sb ? blAdoptTbs().find((y) => blSoKey(blSbnPlan(y)) && (!tim[y.tb] || ((S.blQua || 0) > tim[y.tb] && Date.now() - tim[y.tb] > 5 * 60 * 1000))) : null; // [app] 04.12-2: tìm tối đa 5 lần rồi ✓
    if (xt) return `blpg:tim${xt.tb}:${blMin()}`;
    if (loc) return `blpg:reset:${blMin()}`;
    const pg = pg0;
    if (pg && pg.next) return `blpg:next:${pg.cur || blMin()}`;
    if (pg && pg.first && Date.now() - (S.blPgLast || 0) > 5 * 60 * 1000) return `blpg:first:${blMin()}`;
    return '';
  }
