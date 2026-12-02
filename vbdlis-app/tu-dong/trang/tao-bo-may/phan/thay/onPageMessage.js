  function onPageMessage(text, cls) {
    const t = norm(text);
    // nhớ mọi thông báo của trang (Thực thi / tích Đã xử lý thành công hay lỗi) kèm lớp của khung (toast-success, toast-error…)
    const c = String(cls || '');
    S.toasts.push({ t: Date.now(), text: t, raw: String(text || '').replace(/\s+/g, ' ').trim(), cls: c, toast: /toast|swal|noty|jq-toast|pnotify|notifyjs/.test(c) });
    if (S.toasts.length > 30) S.toasts.splice(0, S.toasts.length - 30);
    for (const ev of SAVE_EVENTS) {
      if (!ev.re.test(t)) continue;
      if (Date.now() - (lastEvt[ev.stage] || 0) < 4000) return; // tiêu đề + nội dung của cùng một thông báo
      lastEvt[ev.stage] = Date.now();
      S.lastMsg[ev.stage] = Date.now();
      if (ev.stage === 'lt') return;
      if (ev.stage === 'pl') S.lastPl = Date.now();
      else if (isBL()) return; // (01/12) Xã Bắc Lũng: các tệp bước tự chờ câu báo (S.lastMsg) – không có S.armed, không báo “không biết của TB nào”
      // [app] (Việt Yên: onScanSaved / onSaved – không chép, app chỉ chạy Bắc Lũng)
      return;
    }
  }
