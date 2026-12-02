  // [app] lệnh gửi “bộ chạy nền”: app trả lời vbdlis-fill / act / scan / select2 (như background.js); các lệnh chỉ phục vụ bảng điền / tiện ích
  // (đưa file đặt sẵn, thông báo nổi, dấu “!”, tiếng, số tab, cấu hình, nạp lại bl-buoc*.js) trả lời ngay ở đây – app làm việc đó theo cách riêng
  const VT_TU_TRA = {
    'vbdlis-arm-file': () => ({ ok: true, result: { ok: true, app: 1 } }), // app đưa file bằng vt-tai-len (uploadScanRow)
    'vbdlis-notify': () => ({ ok: true }),
    'vbdlis-notify-clear': () => ({ ok: true }),
    'vbdlis-badge': () => ({ ok: true }),
    'vbdlis-beep': () => ({ ok: true }),
    'vbdlis-shown': () => ({ ok: true }),
    'vbdlis-boot': () => ({ ok: true }),
    'vbdlis-whoami': () => ({ ok: true, tabId: null }),
    'vbdlis-claim': () => ({ ok: true, tabId: null }),
    'vbdlis-config': () => ({ ok: true, config: { bacLung: { cv: S.opts.blCV || '', ld: S.opts.blLD || '' } } }),
    'vbdlis-bl-inject': () => ({ ok: false, error: 'app tự nạp bl-buoc*.js – tải lại trang để app nạp lại' }),
  };
  async function send(msg) {
    if (!isAlive()) return { ok: false, error: DEAD_MSG };
    if (msg && VT_TU_TRA[msg.type]) return VT_TU_TRA[msg.type](msg); // [app]
    if (msg && (msg.type === 'vbdlis-fill' || msg.type === 'vbdlis-act')) await waitPageIdle();
    try {
      return await chrome.runtime.sendMessage({ ...msg, speed: SPEEDS[S.opts.tocDo] || 1 });
    } catch (e) {
      return { ok: false, error: friendly(e) };
    }
  }
