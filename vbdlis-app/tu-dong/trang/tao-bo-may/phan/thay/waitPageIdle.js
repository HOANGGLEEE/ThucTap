  async function waitPageIdle() {
    await vtCho(); // [app] app tạm dừng (__vtDk.tamDung) → chờ ở đây, trước thao tác kế tiếp
    if (idleWaiting || !S.running) return;
    let busy = false;
    try {
      busy = pageWorking() && !pageDialog();
    } catch (e) {}
    if (!busy) return;
    idleWaiting = true;
    const t0 = Date.now();
    let told = false;
    try {
      while (Date.now() - t0 < 90000 * slowK() && !S.stopReq) {
        await new Promise((r) => setTimeout(r, 200));
        if (!told && Date.now() - t0 > 1200) {
          told = true;
          setStatus('⏳ Trang đang “Đang xử lý…” – tiện ích chờ trang xử lý xong rồi mới làm tiếp (tránh lỗi / sót dữ liệu)');
        }
        let still = false;
        try {
          still = pageWorking() && !pageDialog();
        } catch (e) {}
        if (!still) {
          await new Promise((r) => setTimeout(r, 400));
          try {
            still = pageWorking() && !pageDialog();
          } catch (e) {}
          if (!still) break;
        }
      }
    } finally {
      idleWaiting = false;
      S.idleWaitMs = (S.idleWaitMs || 0) + (Date.now() - t0);
      if (told) setStatus('');
    }
  }
