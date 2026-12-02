  // tải 1 file lên 1 dòng: đặt sẵn file trong bảng điền → bấm “Tải lên” của dòng → móc đưa file vào thay hộp chọn file
  // → chờ dòng hiện “Xem tập tin”. Trang không nhận → nhờ bạn bấm “Tải lên” (file vẫn tự vào). File tạm bỏ ngay sau đó.
  // [app] file nằm trên đĩa của app (file ở đây chỉ là bản giữ chỗ – vtFileId(file) là mã file của app): thay “file đặt sẵn + móc trong trang”
  // bằng vt-tai-len – app bấm nút “Tải lên” của dòng (cú bấm thật) và đặt file vào hộp chọn file. Phần chờ / kiểm tra giữ như tiện ích.
  async function vtTaiLen(btn, fileId, ten) {
    const tok = 'vt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    try {
      btn.setAttribute('data-vt-up', tok);
    } catch (e) {
      return { ok: false, why: 'không đánh dấu được nút “Tải lên”' };
    }
    VT.nhapApp = Date.now() + 60000; // cú bấm thật của app – noteUserAct không tính là bạn thao tác
    try {
      const r = await vtGui('vt-tai-len', { chon: `[data-vt-up="${tok}"]`, fileId, ten: ten || '', tb: vtTbNow() });
      return r && r.ok ? { ok: true } : { ok: false, why: String((r && (r.why || r.error)) || 'app không đưa được file') };
    } finally {
      VT.nhapApp = Date.now() + 800;
      try {
        btn.removeAttribute('data-vt-up');
      } catch (e) {}
    }
  }
  async function uploadScanRow(row, file, c, stopIf) {
    const alive = () => {
      stopIf();
      return true;
    };
    const fileId = vtFileId(file); // [app]
    if (!fileId) throw new Error(`không biết file “${(file && file.name) || ''}” ở app – tiện ích không tự đưa file vào được`);
    const rowNow = () => (row.id && (scanRows() || []).find((r) => r.id === row.id)) || row;
    let why = '';
    try {
      const kyErr = () => {
        const kd = kySoDlg();
        if (!kd) return;
        const e = new Error('trang báo tập tin chưa được ký số');
        e.kySoDlg = kd;
        throw e;
      };
      // [app] bấm “Tải lên” (app) – took: app đã đặt file vào ô chọn file của trang (tiện ích: trang đã lấy file đặt sẵn)
      const press = async () => {
        stopIf();
        const btn = rowNow().upBtn;
        if (!(btn && shownEl(btn))) {
          why = 'không thấy nút “Tải lên” của dòng';
          return false;
        }
        const r = await vtTaiLen(btn, fileId, file.name);
        why = r.why || '';
        return r.ok;
      };
      let took = (await press()) || rowNow().uploaded() || !!kySoDlg();
      kyErr();
      if (!took && AUTO() && !S.opts.thuThucThi) {
        // 🤖 (soát 24/11): trang chưa nhận file → bấm “Tải lên” thêm 1 lần, chờ 8 giây; vẫn chưa → dừng TB này (🤖 tạm hoãn, làm TB khác) – không chờ bạn 20 phút
        await waitUntil(() => rowNow().uploaded() || !!kySoDlg(), 2000, alive);
        took = rowNow().uploaded() || !!kySoDlg() || (await press()) || rowNow().uploaded() || !!kySoDlg();
        kyErr();
        if (!took) throw new Error(`trang chưa nhận file quét (đã bấm “Tải lên” 2 lần${why ? ' – ' + why : ''}) – 🤖 không đứng chờ bạn`);
      }
      if (!took) throw new Error(`trang chưa nhận file quét${why ? ' – ' + why : ''}`); // [app] (tiện ích: 🤖 tắt → nhờ bạn bấm “Tải lên”) – app luôn 🤖
      c.wait('trang đang tải lên…');
      const up = await waitUntil(() => rowNow().uploaded() || !!kySoDlg(), 120000, alive);
      kyErr();
      if (!up)
        throw new Error('2 phút chưa thấy tải xong – xem lại dòng này trên trang (Xem tập tin), rồi tắt rồi bật lại 🤖');
    } finally {
      document.querySelectorAll('[data-vt-up]').forEach((x) => x.removeAttribute('data-vt-up')); // [app]
    }
  }
