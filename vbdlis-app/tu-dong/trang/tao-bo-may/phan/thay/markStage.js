  // [app] 03/12: lấy của panel.js 1.22.17
  function markStage(id, stage, by, extra) {
    id = String(id);
    const now = Date.now();
    const wasHoan = !!(S.stage[id] || {}).hoan;
    const before = JSON.stringify(S.stage[id] || {});
    const s = { ...(S.stage[id] || {}) };
    if (stage === 'chua') {
      [
        'tn', 'tnBy', 'don', 'donBy', 'lech', 'quet', 'quetBy', 'xong', 'xongBy', 'hoan', 'nhap', 'boQua',
        'cv', 'cvBy', 'ld', 'ldBy', 'trk', 'trkBy', 'tra', 'traBy', 'fwd', 'tnClick', 'htClick', 'kq', 'daDung', 'kd', 'traMiss', 'sot', 'chk', 'chkTry', 'dsNo', 'sotN', 'chkN', 'ldUnk', 'rd', 'bulkMiss',
        // (01/12) Bắc Lũng: chờ file, dấu từng việc bước 2 / bước 4 (số biên nhận sbn GIỮ – hồ sơ đã có trên VBDLIS)
        'blWait', 'blLa', 'bl2stt', 'bl2sttN', 'bl2ca', 'bl2ho', 'bl2hoN', 'bl2th', 'bl2lt', 'bl2htR', 'bl2tr', 'bl2so', 'bl4don', 'bl4pl', 'bl4gt', 'bl4lk', 'bl4iso', 'bl4P', 'bl4add', 'bl4L', 'bl4KG', 'bl4ky', 'bl4tr', 'bl4bo', 'bl4n2', 'bl4plL', 'bl4isoX', 'bl4plOk', 'bl4lkX', 'bl4E', 'b4tim', 'blUp', 'bl4xoa', 'bl4gtL', 'bl4kgLk', 'bl4xoaL', 'bl4xoaD', 'bl4mo',
      ].forEach((k) => delete s[k]);
    } else if (stage === 'hoan') {
      delete s.xong;
      delete s.xongBy;
      s.hoan = { at: now, lyDo: (extra && extra.lyDo) || '', ...(extra && extra.ask ? { ask: 1 } : {}), ...(extra && extra.loi ? { loi: String(extra.loi).slice(0, 240) } : {}) };
    } else {
      delete s.hoan;
      delete s.tnClick; // đã có mốc tiếp nhận → bỏ dấu “đã bấm Lưu hồ sơ, chưa thấy báo”
      delete s.rd; // có mốc mới → hết dấu “bạn vừa cho làm lại từ đầu”
      if (!s.tn) {
        s.tn = now;
        s.tnBy = by;
      }
      if (stage === 'don') delete s.htClick;
      if (stage === 'don' || stage === 'quet') {
        // nhập đơn xong / lưu kho hồ sơ quét xong: chỉ ghi mốc giờ (✓ Xong khi Trả hồ sơ xong)
        if (!s[stage]) {
          s[stage] = now;
          s[stage + 'By'] = by;
        }
        if (stage === 'don' && extra && 'lech' in extra) s.lech = extra.lech;
        // (bản cũ: đủ nhập đơn + lưu kho → Xong. Đã bỏ – bạn chốt 23/11: chỉ Trả hồ sơ xong mới ✓ Xong, chưa thì ◐ Đã nhập nhưng chưa xong)
      } else if (stage === 'cv' || stage === 'ld' || stage === 'trk' || stage === 'tra') {
        // đã chuyển tiếp cho chuyên viên / lãnh đạo / bước Trả kết quả, đã Trả hồ sơ (Tự động hết): chỉ ghi mốc giờ, không đổi trạng thái
        if (!s[stage]) {
          s[stage] = now;
          s[stage + 'By'] = by;
        }
        if (stage === 'ld' && !s.cv) {
          s.cv = now;
          s.cvBy = 'suy';
        }
        // Trả hồ sơ thành công → TB ✓ Xong (bạn yêu cầu 22/11: “khi hiện thành công thì đánh TB ý đã xong”)
        if (stage === 'tra' && !s.xong) {
          s.xong = now;
          s.xongBy = by;
          delete s.chkN; // ✓ mới – lượt kiểm đếm lại số lần chưa chắc
        }
        if (stage === 'tra') {
          if (by !== 'ds') delete s.ldUnk; // Trả hồ sơ thật (🤖 / bạn) → hết “chưa rõ lãnh đạo trả chưa”
          if (by === 'tay' && s.sot) s.chk = now; // bạn tự xác nhận đã trả → lượt kiểm thôi kiểm lại TB này
          delete s.sot; // đã trả xong → hết sót
          delete s.dsNo;
        }
        if (s.fwd && (s.fwd.k === stage || (stage === 'ld' && s.fwd.k === 'cv'))) delete s.fwd;
      } else if (stage === 'xong') {
        if (!s.xong) {
          s.xong = now;
          s.xongBy = by;
          delete s.chkN;
        }
        if (by === 'tay' && s.sot) s.chk = now; // bạn tích ✓ lại bằng tay sau khi lượt kiểm đổi về ◐ → quyết định của bạn, thôi kiểm lại
        if (by === 'tay') delete s.ldUnk; // bạn tích ✓ tay → thôi kiểm lại định kỳ
        delete s.sot;
      } else {
        // về “Đã tiếp nhận”: bỏ dấu Xong, giữ mốc nhập đơn (nếu có)
        delete s.xong;
        delete s.xongBy;
      }
    }
    if (Object.keys(s).length) S.stage[id] = s;
    else delete S.stage[id];
    if (by !== 'tay' && /^(ld|trk|tra|xong)$/.test(stage)) S.nsRun = 0; // 🤖 chạy liên tục: có TB đi được tới chuyển lãnh đạo / trả → đếm lại
    const changed = JSON.stringify(s) !== before; // (soát 24/11) ghi lại dấu đã có (vd. lưu kho lần 2) không phải tiến triển
    if (changed && by !== 'tay' && stage !== 'hoan' && stage !== 'chua') S.progN = (S.progN || 0) + 1; // số bước tiện ích ghi được (bộ ngắt 5 TB)
    if (changed && stage !== 'hoan' && S.resumeN) delete S.resumeN[id]; // TB đi tiếp được / bạn đổi trạng thái → đếm lại số lần 🤖 tự làm tiếp
    // (24/11) bạn bỏ tạm hoãn TB đang ở chặng trước lãnh đạo (○ đã tiếp nhận) → 🤖 tìm ở danh sách làm lại TB đó (lượt tìm thường chỉ tìm TB ◐)
    if (wasHoan && stage !== 'hoan' && by === 'tay' && s.tn && !s.ld) redoSet(id, true);
    else if (/^(ld|hoan|tra|xong|chua)$/.test(stage)) redoSet(id, false);
    if (S.armed && S.armed.tb === id && by === 'tay') S.armed = null; // bạn tự đổi → bỏ chờ tự ghi nhận
    if (S.armedScan && S.armedScan.tb === id && by === 'tay') S.armedScan = null;
    // TB 🤖 làm dở (mở từ Danh sách hồ sơ thụ lý) đã chuyển lãnh đạo / đã trả hồ sơ / bạn đổi trạng thái → thôi nhớ
    if (/^(ld|tra|chua|hoan)$/.test(stage) && S.chainTb && String(S.chainTb.tb) === id) setChainTb(null);
    saveStage(id);
    renderTop();
  }
