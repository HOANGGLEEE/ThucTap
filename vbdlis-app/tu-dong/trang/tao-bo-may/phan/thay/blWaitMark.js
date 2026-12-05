  // [app] 02/12: sửa tay cho app (file KH….DDK / .TBXN, câu báo chờ file)
  async function blWaitMark(C, x, e) {
    const id = String(x.tb);
    const why = String((e && e.message) || 'thiếu file').slice(0, 200);
    await setMark(id, 'blWait', { why, at: Date.now() });
    const c = C.cur();
    if (c && (c.l.icon === '⏳' || c.l.icon === '⏸')) c.wait(why);
    else C.log('⏸', 'warn', esc(why));
    C.log('•', 'muted', esc(`TB ${id} chờ file – 🤖 làm TB khác; thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra” là TB này được làm lại`));
    C.tail(`<div class="hint">⏸ TB <b>${esc(id)}</b> đang <b>chờ file</b>: ${esc(why)}. Thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra” – 🤖 làm lại TB này khi có file mới.</div>`);
    setEvt(`⏸ TB ${esc(id)} – ${esc(whoOf(x))}: <b>chờ file</b> (${esc(why)}) – 🤖 làm TB khác.`, true);
    if (chainTbId() === id) setChainTb(null);
    if (await C.topNow()) S.cvLeave = { tb: id, at: Date.now(), now: 1, done: 1 };
    else if (AUTO() && btnLuuHoSo() && !btnXuLyHoSo()) {
      // màn hình Tiếp nhận đang điền dở cho TB này → tải lại (như F5) cho trống, 🤖 tiếp nhận TB khác
      C.log('•', 'muted', esc('tải lại màn hình Tiếp nhận hồ sơ (như F5) cho trống – 🤖 tiếp nhận TB khác'));
      S.autoCool = Date.now() + 6000;
      setTimeout(() => {
        try {
          location.reload();
        } catch (e2) {}
      }, 1200);
    }
  }
