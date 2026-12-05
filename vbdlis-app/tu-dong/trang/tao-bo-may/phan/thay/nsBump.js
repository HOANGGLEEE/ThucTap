  // [app] 04.12-10: lấy của panel.js – không đếm TB tạm hoãn vì VBDLIS chặn có câu rõ
  function nsBump(id) {
    // [app] 04.12-10 (trang thật 03:18: 5 TB hồ sơ cũ 24xx liền nhau cùng “Xóa tập tin không thành công” → bộ ngắt tắt 🤖, nghỉ 2 phút): TB tạm hoãn vì VBDLIS chặn
    // có câu báo rõ (không phải trang đổi / mạng lỗi) → không đếm
    const ho = (S.stage[String(id)] || {}).hoan;
    if (ho && /VBDLIS không cho Kết ISO|Xóa tập tin không thành công|không xóa lần nữa|thay bản đã ký một lần/.test(`${ho.lyDo || ''} ${ho.loi || ''}`)) return false;
    S.nsRun = (S.nsRun || 0) + 1;
    if (S.nsRun < NS_MAX) return false;
    S.nsRun = 0;
    S.cvLeave = null;
    S.opts = { ...S.opts, tuDong: false };
    safeSet({ tbOpts: S.opts });
    setStatus(`${NS_MAX} TB liên tiếp bị tạm hoãn vì vướng (TB ${id} là TB thứ ${NS_MAX}) – có thể trang VBDLIS đổi / mạng lỗi: tiện ích TẮT 🤖. Bạn xem các TB ⏸ ở bảng Tiến độ rồi bật lại 🤖`, true);
    needYou('🤖 đã tắt – xem bảng điền', 'bad');
    try {
      renderTop();
    } catch (e) {}
    return true;
  }
