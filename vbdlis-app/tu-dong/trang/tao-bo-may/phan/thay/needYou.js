// @thay stopNeed,needYou
  // [app] tiện ích: dấu “!” trên biểu tượng, tiếng “ting”, nháy tên tab, thông báo nổi Windows. App: vt-cho-ban (app báo người dùng);
  // stopNeed → vt-het-cho. Bộ máy vẫn chờ / xem trang như cũ (app không giải captcha, không gõ mật khẩu)
  function stopNeed() {
    if (!ATT.badge) return;
    ATT.badge = false;
    ATT.os = false;
    const tb = ATT.vtTb || vtTbNow();
    ATT.vtTb = '';
    ATT.vtText = '';
    vtGui('vt-het-cho', { tb });
  }
  function needYou(text, kind, opt) {
    const t = String(text || '');
    if (ATT.badge && ATT.vtText === t) return;
    ATT.badge = true;
    ATT.vtText = t;
    ATT.vtTb = vtTbNow();
    vtGui('vt-cho-ban', { tb: ATT.vtTb, thongDiep: t, loai: kind || (opt && opt.os ? 'xac-thuc' : '') });
  }
