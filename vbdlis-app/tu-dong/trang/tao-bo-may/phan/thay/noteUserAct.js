// @thay noteUserAct,noteUserView
  // [app] bạn bấm / gõ trên trang (cú bấm THẬT – e.isTrusted) → USER.at (🤖 chờ bạn ngưng như tiện ích); nút bạn bấm → USER.btn / btnAt /
  // btnStep (Thực thi ở cửa sổ chọn người). Bỏ phần Việt Yên của noteUserAct (Trả hồ sơ, tự ghi chuyển lãnh đạo khi BẠN bấm Thực thi) và
  // “tắt dấu !” (app tự lo vt-cho-ban / vt-het-cho). Cú bấm thật do APP làm (vt-tai-len: VT.nhapApp) không tính.
  const noteUserAct = (e) => {
    if (!e.isTrusted || Date.now() < (VT.nhapApp || 0)) return;
    const t = e.target;
    if (t === host || (t && t.closest && t.closest('#' + HOST_ID))) return;
    USER.at = Date.now();
    const key = e.type === 'keydown' ? String(e.key || '') : '';
    const b = key && !/^(Enter| |Spacebar)$/.test(key) ? null : t && t.closest && t.closest('button, a, .btn');
    if (b) {
      USER.btn = btnText(b);
      USER.btnAt = Date.now();
      USER.btnStep = '';
      if (USER.btn === 'thuc thi') {
        try {
          const cm = chooserModal();
          if (cm && cm.contains(b)) USER.btnStep = norm(chooserInfo(cm).step);
        } catch (e2) {}
      }
    }
  };
  document.addEventListener('pointerdown', noteUserAct, true);
  document.addEventListener('keydown', noteUserAct, true);
  // (soát 24/11) lăn / rê chuột trên trang = bạn đang xem: chỉ dùng cho 🤖 tự làm tiếp / rời cửa sổ (không tính là bấm / gõ)
  const noteUserView = (e) => {
    if (!e.isTrusted || Date.now() < (VT.nhapApp || 0)) return; // [app]
    const t = e.target;
    if (t === host || (t && t.closest && t.closest('#' + HOST_ID))) return;
    USER.viewAt = Date.now();
  };
  document.addEventListener('wheel', noteUserView, { capture: true, passive: true });
  document.addEventListener('mousemove', noteUserView, { capture: true, passive: true });
  // [app] trang bắt đầu chuyển (link vừa bấm có tác dụng) – goAndWait (tiện ích: window beforeunload, kèm lưu mẫu tab Trường)
  window.addEventListener('beforeunload', () => {
    S.leaving = Date.now();
  });
