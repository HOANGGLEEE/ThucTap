  // [app] 04.12-2 (bạn 04/12 00:4x: “còn các trường hợp đang ở bước 4 mà tìm mãi không thấy để làm thì tích đã xong cho tôi – tìm tối đa 5 lần”):
  // TB đang ở Bước 4 (lãnh đạo đã trả về / hồ sơ có sẵn ở bước 4, không phải Bước 3 đang ở lãnh đạo) mà tìm ở Danh sách hồ sơ thụ lý không thấy để làm:
  // đếm (dấu b4tim { n, at }), đủ 5 lần → ✓ Xong (xongBy 'tim'). TB có số: mỗi lần tìm không ra là một lần; TB chưa có số (chờ nhận hồ sơ): mỗi lần gõ
  // số / tên tìm là một lần, tìm đủ 5 lần mà chưa nhận được hồ sơ → ✓. Tìm thấy → đếm lại. Bạn đổi lại trạng thái TB đó (dsNo) → không tự ✓ nữa
  const BL_TIM_MAX = 5;
  const blLa4 = (x) => {
    const s = blSt(x);
    if (!s.ld || s.trk || s.tra || s.xong || s.hoan) return false;
    if (s.b3 && s.b3 >= (+s.b4 || 0)) return false;
    return !!s.b4 || !!s.kq || s.ldBy === 'csv' || Object.keys(s).some((k) => /^bl4/.test(k));
  };
  function blXong4(C, x, n) {
    markStage(x.tb, 'xong', 'tim');
    setEvt(
      `✓ TB ${esc(String(x.tb))} – ${esc(whoOf(x))}: đang ở Bước 4 mà tìm ở Danh sách hồ sơ thụ lý ${n} lần không thấy hồ sơ để làm → <b>✓ Xong</b> (bạn dặn 04/12: tìm tối đa ${BL_TIM_MAX} lần). Sai thì đổi lại ở ô Trạng thái.`
    );
    C.step(`TB ${x.tb} ở Bước 4 – tìm ${n} lần không thấy`).ok(`✓ Xong (tìm tối đa ${BL_TIM_MAX} lần)`);
  }
  async function blTim4(C, x) {
    const s = blSt(x);
    if (s.dsNo || !blLa4(x)) return false;
    const n = ((s.b4tim && +s.b4tim.n) || 0) + 1;
    await setMark(x.tb, 'b4tim', { n, at: Date.now() });
    if (n >= BL_TIM_MAX) {
      blXong4(C, x, n);
      return true;
    }
    C.step(`TB ${x.tb} ở Bước 4 mà tìm không thấy`).skip(`lần ${n}/${BL_TIM_MAX} – đủ ${BL_TIM_MAX} lần không thấy thì ✓ Xong`);
    return false;
  }
  // Danh sách hồ sơ thụ lý → mở hồ sơ của TB → làm bước theo Quy trình hiện ra
  async function blGo(C, x, sig) {
    const r = await blOpenDossier(C, x);
    if (r.none) {
      blSeenSet(x);
      if (chainTbId() === String(x.tb)) setChainTb(null);
      if (blNeed5(x) && !r.failed) await blGone5(C, x);
      else if (!r.failed) await blTim4(C, x); // [app] 04.12-2
      return;
    }
    if (blSt(x).bl5miss) await setMark(x.tb, 'bl5miss', null);
    if (blSt(x).b4tim) await setMark(x.tb, 'b4tim', null); // [app] 04.12-2: tìm thấy → đếm lại từ đầu
    blDoiHs(C, x, BL_QT_STEP[r.v] || 0); // (1.22.20)
    if (r.v === 'kq' && blNeed5(x)) {
      // (1.22.18) đã ghi chuyển bước 5 mà hồ sơ vừa mở lại vẫn là Quy trình bước 4: mới chuyển (3 phút) → trang chưa kịp đổi, lần sau mở lại; cũ hơn →
      // theo màn hình: hồ sơ còn ở bước 4 → bỏ dấu chuyển bước 5, làm nốt bước 4
      if (blFresh(x, 'trk')) return blLai4(C, x);
      C.step('Hồ sơ vẫn ở bước 4').ok('tiến độ ghi đã chuyển bước 5 – theo màn hình VBDLIS: làm nốt bước 4');
      const s2 = { ...blSt(x) };
      ['trk', 'trkBy', 'fwd'].forEach((k) => delete s2[k]);
      S.stage[String(x.tb)] = s2;
      saveStage(String(x.tb));
    }
    const n = BL_QT_STEP[r.v] || 0;
    // (1.22.21) tiến độ ghi bước sau mà Quy trình trên trang ở bước trước → theo trang, làm đúng bước đang mở
    if (n && n !== blBuoc(x)) {
      const cu = blBuoc(x);
      if (blTheoTrang(x, n) && n < cu) C.step(`Hồ sơ đang ở bước ${n}`).ok(`tiến độ ghi bước ${cu} – theo trang VBDLIS, làm bước ${n}`);
    }
    if (n) blSyncMin(x, n);
    if (n === 2 || n === 4) setChainTb(x.tb); // (ghi mốc ld bỏ “TB đang làm” – đặt lại: cửa sổ con mở sau đó vẫn biết của TB nào)
    if (r.v === 'tn') return blCall('buoc1', C, x, sig);
    if (r.v === 'cv') return blCall('buoc2', C, x, sig);
    if (r.v === 'kq') return blCall('buoc4', C, x, sig);
    if (r.v === 'tra') return blTra(C, x);
    // hồ sơ đang ở bước không phải việc của chuyên viên (lãnh đạo ký duyệt / trả kết quả) → đóng Quy trình (không lưu gì), làm TB khác.
    // Quy trình lạ (tác vụ tiện ích không biết / dòng không có ô “Đã xử lý”): lần 2 trong 1 ngày → ⏸ TB (không mở – đóng lặp mãi)
    blSeenSet(x);
    if (chainTbId() === String(x.tb)) setChainTb(null);
    let hoan = false;
    if (!n) {
      const names = (r.rows || []).map((q) => q && q.name).filter(Boolean).join(', ').slice(0, 160) || 'không đọc được tên tác vụ';
      const la = +blSt(x).blLa || 0;
      if (la && Date.now() - la < 24 * 3600 * 1000) {
        hoan = true;
        markStage(x.tb, 'hoan', 'auto', { lyDo: `Quy trình của hồ sơ có tác vụ tiện ích không biết (${names}) – bạn xem trên VBDLIS, làm tay hoặc báo người hỗ trợ; xong bỏ tạm hoãn` });
        setEvt(`⏸ TB ${esc(String(x.tb))} – ${esc(whoOf(x))}: Quy trình lạ (${esc(names)}) lần 2 → <b>tạm hoãn</b>, làm TB khác.`, true);
      } else await setMark(x.tb, 'blLa', Date.now());
    }
    C.step(`Quy trình của hồ sơ ${blSoOf(x)}`).skip(
      `${n ? STEP_NAME[n] : 'Quy trình lạ'} – ${n ? 'không phải việc của chuyên viên' : hoan ? 'lần 2 → ⏸ tạm hoãn TB' : 'tiện ích không biết các tác vụ này (lần 2 sẽ tạm hoãn)'}; đóng Quy trình (không lưu gì), làm TB khác`
    );
    const cr = await act('closeTop', { win: '^quy trinh xu ly' });
    if (!(cr || []).some((f) => f && f.ok)) {
      const why = ((cr || []).find((f) => f && f.why) || {}).why || 'không rõ';
      throw new Error(`không đóng được cửa sổ Quy trình xử lý (${why}) – bạn đóng tay, 🤖 làm tiếp`);
    }
  }
