  // =====================================================================================================================================
  // [app] BỘ CHẠY = runAll của panel.js (3214–7780), CHỈ phần Xã Bắc Lũng, không bảng điền. Chép nguyên văn: autoDlg, waitDialogs, setTb, topNow,
  // ngữ cảnh qtCtx, dlgNow, alive, tickQt, waitThucThi, goAndWait, cvGoBack; ngữ cảnh blCtx và khối catch / finally giữ như tiện ích, bỏ phần
  // Việt Yên / vai trò Lãnh đạo / mẫu tab Trường / giao diện (ghi [app] từng chỗ). Nhật ký từng bước → vt-nhat-ky.
  // =====================================================================================================================================
  // [app] (02/12 – bạn: “nếu gặp lỗi nếu có thể chạy tiếp thì chạy nếu mà kẹt ở đó chỗ đó 3 lần thì tạm hoãn chạy tb khác”)
  const VT_KET = 3;
  const VT_KET_KEY = 'vbdlis-app-ket';
  function vtKet(id, cho) {
    let o = {};
    try {
      o = JSON.parse(sessionStorage.getItem(VT_KET_KEY) || '{}') || {};
    } catch (e) {}
    const t = o[id] || {};
    const cu = t[cho];
    const n = cu && Date.now() - cu.at < 60 * 60 * 1000 ? cu.n + 1 : 1;
    if (n >= VT_KET) delete o[id];
    else o[id] = { ...t, [cho]: { n, at: Date.now() } };
    try {
      sessionStorage.setItem(VT_KET_KEY, JSON.stringify(o));
    } catch (e) {}
    return n;
  }
  async function runAll(fromAuto) {
    let tb = null; // [app] Bắc Lũng: blRun tự xem màn hình – TB đặt bằng C.setTb (tiện ích: con trỏ tiếp nhận / TB đang chọn)
    const tplSig = false; // [app] không có mẫu tab Trường
    if (S.running || S.busy) return;
    S.running = true;
    S.stopReq = false;
    S.viewWant = null; // lần chạy mới: lần “chạy theo” đang hoãn (lần trước) không còn đúng
    if (!fromAuto) S.cvLeave = null; // bạn bấm ▶ → 🤖 không tự đóng cửa sổ / rời trang vì lần tạm hoãn trước
    S.armed = null; // lần chạy trước bỏ dở → không còn chờ tự ghi nhận cho TB đó
    stopNeed();
    setEvt('');
    updateRunBtn();
    const log = [];
    // [app] dòng nhật ký các hàm chép nguyên văn đẩy vào log (hộp đã trả lời, “Để báo lỗi”…) → app; dòng bước (step) tự gửi ở step()
    log.push = function (...a) {
      for (const e of a) if (e && e.text === undefined) vtLog(e.icon === '✗' ? 'loi' : e.icon === '⏸' || e.icon === '⚠' ? 'canh' : 'tin', `${e.icon || ''} ${e.html || ''}`);
      return Array.prototype.push.apply(this, a);
    };
    VT.run = { sig: String(fromAuto || ''), tb: '', at: Date.now(), log, failMsg: '' }; // [app]
    let title = '🤖 Xã Bắc Lũng';
    let tail = '';
    let tailOk = '';
    let tailNeed = ''; // câu nháy tên tab khi xong (mặc định: tới lượt bạn bấm Lưu; '-' = không báo)
    let actHtml = ''; // nút xác nhận khi tiện ích dừng để hỏi bạn
    let failMsg = '';
    let dlgAtFail = false; // lúc lỗi có hộp hỏi / báo THẬT đang mở (không tính cửa sổ Lưu kho / Hồ sơ quét) – dấu “đã dừng” loại hộp
    let noFail = false; // lỗi không phải của màn hình này (hộp hỏi / bạn vừa thao tác – vai trò Lãnh đạo): không chặn chữ ký màn hình
    let noRetry = false; // lỗi chờ BẠN quyết (đã bấm nút quyết định, hộp hỏi sau cú bấm…): 🤖 không tự chạy lại TB đó
    const recvAtStart = S.recv; // con trỏ tiếp nhận lúc bắt đầu chạy
    let stage3 = false; // lần chạy làm hồ sơ cũ (chặng cuối / tìm ở danh sách / cửa sổ bạn mở) → KHÔNG đổi con trỏ tiếp nhận (TB ở trên vẫn chạy theo)
    // 🤖 làm tiếp TB đã mở từ Danh sách hồ sơ thụ lý (không phải con trỏ tiếp nhận), vd. sau khi trang tải lại → không đổi con trỏ
    if (fromAuto && chainTbId() && sigTb(fromAuto) === chainTbId() && chainTbId() !== String(S.recv)) stage3 = true;
    let tbKnown = false; // đã biết chắc lần chạy này làm TB nào (dừng thì chỉ tạm giữ TB đó)
    const prog0 = S.progN || 0; // số bước đã ghi lúc bắt đầu – lần chạy 🤖 ghi thêm được bước mà TB không bị tạm hoãn → bộ ngắt 5 TB đếm lại
    const show = () => {
      if (tb) S.runTb = String(tb.tb); // (27/11) TB lần chạy đang làm – bạn tắt 🤖 thì nhớ TB này để bật lại làm tiếp
      if (tb && VT.run) VT.run.tb = String(tb.tb); // [app] (tiện ích: vẽ nhật ký lần chạy lên bảng điền)
    };
    const step = (text) => {
      const l = { icon: '⏳', cls: 'muted', html: esc(text), text: String(text || '') };
      log.push(l);
      vtLog('buoc', `⏳ ${l.text}`); // [app]
      show();
      const t0s = Date.now();
      const set = (icon, cls, extra) => {
        l.icon = icon;
        l.cls = cls;
        // (26/11) bước mất từ 1 giây trở lên → ghi số giây (bạn thấy ngay bước nào chậm)
        const sec = (Date.now() - t0s) / 1000;
        const dur = icon !== '⏸' && sec >= 1 ? ` (${sec.toFixed(1).replace('.', ',')} giây)` : '';
        l.html = esc(text) + (extra ? ` – ${esc(extra)}` : '') + dur;
        vtLog(icon === '✗' ? 'loi' : icon === '⏸' ? 'canh' : 'buoc', `${icon} ${l.text}${extra ? ` – ${extra}` : ''}${dur}`); // [app]
        show();
      };
      return { l, ok: (m) => set('✓', 'ok', m), bad: (m) => set('✗', 'bad', m), skip: (m) => set('•', 'muted', m), wait: (m) => set('⏸', 'warn', m) };
    };
    const stopIf = () => {
      if (window.__vtDk && window.__vtDk.dung) S.stopReq = true; // [app] app bấm ■ Dừng (tiện ích: bảng bị ẩn / đóng → dừng)
      if (S.stopReq) throw new Error('Đã dừng theo yêu cầu');
    };
//@chep 3296-3329
        if (Date.now() - Math.max(t0, USER.at) > 60000) throw new Error('trang đang hỏi mà không ai trả lời – 🤖 không đứng chờ'); // [app] trước: 20 phút
//@chep 3331-3337
//@chep 3357-3371
//@chep 3512-3512
//@chep 3534-3555
//@chep 4189-4207
//@chep 4362-4387
//@chep 4758-4780
//@chep 5824-5838
//@chep 5840-5926
    // (01/12) Xã Bắc Lũng: ngữ cảnh C cho bộ máy riêng (blRun + 3 tệp bl-buoc*.js) – các closure của lần chạy này (nhật ký, dừng, hộp hỏi, chờ
    // Thực thi…). setTb(x[, { ptr }]) đặt TB của lần chạy (catch / finally ⏸ tạm hoãn / tạm giữ đúng TB đó); ptr: TB tiếp nhận (con trỏ tiếp nhận theo)
    let blPtr = false;
    const blCtx = {
      ...qtCtx,
      setTb: (x, o) => {
        if (o && o.ptr) blPtr = true;
        stage3 = !blPtr;
        tbKnown = true;
        setTb(x);
        title = `🤖 Xã Bắc Lũng – TB ${x.tb} – ${whoOf(x)}`;
        show();
      },
      show,
      alive,
      autoDlg,
      waitDialogs,
      dlgNow,
      topNow,
      waitThucThi,
      cvGoBack,
      goAndWait,
      tickQt,
      // [app] thuaTonTai / runIso / closeDonBack (Việt Yên) không chép – bộ máy Bắc Lũng không dùng
      tail: (html, need) => {
        tailOk = html || '';
        tailNeed = need || '-';
      },
      log: (icon, cls, html) => {
        log.push({ icon, cls, html });
        show();
      },
      cur: () => cur,
    };
    try {
      // (01/12) Xã Bắc Lũng (vai trò Chuyên viên): bộ máy riêng theo tài khoản đang đăng nhập – rẽ TRƯỚC mọi nhánh Việt Yên (catch / finally như cũ)
      if (isBL() && !isLd()) {
        await blRun(fromAuto, blCtx);
        return;
      }
      throw new Error('app chỉ chạy Xã Bắc Lũng, vai trò Chuyên viên'); // [app]
    } catch (e) {
      const m = String((e && e.message) || e);
      if (e && e.hoanSkip) {
        // TB vừa được tạm hoãn vì trang báo lỗi không làm tiếp được (bạn yêu cầu 24/11) → không phải lỗi của lần chạy: không tạm giữ, không kêu,
        // 🤖 làm TB khác
        if (cur && (cur.l.icon === '⏳' || cur.l.icon === '⏸')) cur.wait(m);
        else log.push({ icon: '⏸', cls: 'warn', html: esc(m) });
        tailNeed = '-';
      } else {
        // 🤖 chạy liên tục (bạn yêu cầu 24/11): lần chạy do 🤖 tự bắt đầu vướng ở MỘT TB đã biết chắc – không phải popup / hộp hỏi chưa dạy đang
        // hiện, không phải lỗi chung, không phải do bạn → ⏸ tạm hoãn TB đó (lý do chung), không kêu; 20 giây sau 🤖 đóng cửa sổ của TB đó, làm TB khác
        let ns = false;
        try {
          dlgAtFail = !!pageDialog() || realDlgOpen(await act('dialogState')); // cửa sổ Lưu kho / Hồ sơ quét (chỉ có nút) không phải hộp hỏi
        } catch (e2) {
          dlgAtFail = true;
        }
        // (24/11) lỗi KÈM NÚT hỏi bạn (vd. đã bấm Thực thi / Thực hiện / Hoàn tất mà trang tải lại, chưa xác nhận được) cũng tạm hoãn TB đó, làm TB
        // khác (bạn: “không được có thời gian chờ chết”) – nút vẫn hiện ở dòng báo, dấu “đang chuyển / đã bấm” giữ nguyên (🤖 không bấm lại)
        if (fromAuto && AUTO() && !isLd() && !tplSig && tb && tbKnown && !S.stopReq) {
          const mn = norm(m);
          ns = !NS_USER.test(mn) && !NS_GLOBAL.test(mn) && !dlgAtFail;
          // [app] lỗi thường: chạy lại ngay ở đó; cùng chỗ đủ 3 lần mới ⏸. Lỗi “đã bấm mà chưa rõ kết quả” (kèm nút hỏi bạn / noRetry), captcha hết hạn chờ → ⏸ ngay như cũ, không làm lại
          if (ns && !(e && (e.actHtml || e.noRetry || e.captcha)) && !(S.stage[String(tb.tb)] || {}).hoan) {
            const n = vtKet(String(tb.tb), nsReason(cur));
            if (n < VT_KET) {
              ns = false;
              S.vtThu = n;
            }
          }
        }
        if (cur && (cur.l.icon === '⏳' || cur.l.icon === '⏸')) cur.bad(m);
        else log.push({ icon: '✗', cls: 'bad', html: esc(m) });
        if (ns) {
          // TB đã tạm hoãn từ trước (vd. lỗi pháp lý / chưa ký số đã ghi lý do riêng) → giữ lý do đó, không đếm thêm
          if (!(S.stage[String(tb.tb)] || {}).hoan) {
            markStage(tb.tb, 'hoan', 'auto', {
              lyDo: e && e.actHtml ? nsReason(cur).replace(/ – xem dòng báo.*$/, ' – cần bạn xác nhận (đã bấm mà chưa rõ kết quả): chọn TB này, bật 🤖 để hiện nút trả lời') : nsReason(cur),
              loi: loiOf(m), // (1.22.2) câu lỗi thật – xem lại ở Tiến độ sau khi dòng báo đã trôi
              ...(e && (e.actHtml || e.hoi) ? { ask: 1 } : {}), // [app] e.hoi: việc cần bạn xem – app không tự thử lại
            });
            if (!(e && e.actHtml) && !/VBDLIS không cho Kết ISO|Xóa tập tin không thành công|không xóa lần nữa|thay bản đã ký một lần/.test(String(m || ''))) S.nsRun = (S.nsRun || 0) + 1; // lỗi hỏi bạn xác nhận (kèm nút) / [app] 04.12-10 VBDLIS chặn có câu rõ: không đếm vào bộ ngắt 5 TB
          }
          if (e && e.actHtml) actHtml = e.actHtml; // nút xác nhận vẫn hiện ở dòng báo
          if (fromAuto) {
            S.autoFail.add(fromAuto);
            S.autoFailAt = { ...(S.autoFailAt || {}), [fromAuto]: Date.now() };
          }
          safeRemove('tbGoList');
          if (S.nsRun >= NS_MAX) {
            // nhiều TB liền nhau đều vướng → có thể trang VBDLIS đổi / mạng lỗi: tắt 🤖 (khỏi tạm hoãn cả loạt TB), kêu bạn
            S.cvLeave = null;
            S.opts = { ...S.opts, tuDong: false };
            safeSet({ tbOpts: S.opts });
            failMsg = `${NS_MAX} TB liên tiếp bị tạm hoãn vì vướng (TB ${tb.tb} là TB thứ ${S.nsRun}) – có thể trang VBDLIS đổi / mạng lỗi: tiện ích TẮT 🤖. Bạn xem các TB ⏸ ở bảng Tiến độ rồi bật lại 🤖`;
            log.push({ icon: '✗', cls: 'bad', html: esc(failMsg) });
            S.nsRun = 0;
          } else {
            S.cvLeave = { tb: String(tb.tb), at: Date.now() };
            log.push({
              icon: '⏸',
              cls: 'warn',
              html: esc(`🤖 chạy liên tục: đã tạm hoãn TB ${tb.tb} – 20 giây sau (bạn không thao tác) 🤖 đóng cửa sổ của TB này (không lưu), làm TB khác`),
            });
            setEvt(`⏸ TB ${esc(tb.tb)} – ${esc(whoOf(tb))}: 🤖 vướng ở một bước → đã <b>tạm hoãn</b>, làm TB khác (lý do ở bảng Tiến độ).`, true);
            tailNeed = '-';
          }
        } else {
          if (e && e.actHtml) actHtml = e.actHtml; // tiện ích dừng để hỏi bạn → hiện nút xác nhận
          if (e && e.noFail) noFail = true;
          if (e && e.noRetry) noRetry = true;
          failMsg = m;
        }
      }
    } finally {
      S.running = false;
      S.listRun = false;
      S.stk = null;
      S.ldStk = null;
      if (fromAuto && !failMsg && (S.progN || 0) > prog0 && !(tb && (S.stage[String(tb.tb)] || {}).hoan)) S.nsRun = 0;
      if (fromAuto && failMsg && !tplSig && !noFail && isAlive()) {
        S.autoFail.add(fromAuto);
        S.autoFailAt = { ...(S.autoFailAt || {}), [fromAuto]: Date.now() };
      }
      if (failMsg) safeRemove('tbGoList'); // lần chạy dừng / lỗi → trang tải lại sau đó không tự tìm tiếp TB đó
      // dừng vì lỗi / hỏi bạn → bộ theo dõi không tự chạy lại TB này (ở mọi màn hình) cho tới khi bạn bấm ▶ / bật lại 🤖.
      // Chỉ tạm giữ TB đã biết chắc (lỗi trước khi nhận ra hồ sơ thì không giữ nhầm TB đang chọn)
      // (24/11) dấu “đã dừng” kèm loại lỗi: bạn bấm ■ Dừng / lỗi chung (tài khoản, dữ liệu…) → 🤖 không tự chạy lại; lỗi khác → 🤖 tự chạy lại sau
      // HOLD_RETRY_MS khi bạn không thao tác, tối đa RESUME_MAX lần rồi ⏸ tạm hoãn TB (holdRetry)
      if (failMsg && (!isAlive() || failMsg === DEAD_MSG)) noFail = true; // tiện ích vừa tải lại – không phải lỗi của TB
      if (failMsg && tb && tbKnown && !tplSig && !noFail) {
        const fm = norm(failMsg);
        setHold(tb.tb, {
          kind: 'err',
          stop: (NS_STOP.test(fm) || noRetry) && !NS_CAPTCHA.test(fm) ? 1 : 0, // bạn bấm ■ Dừng / Chạy thử / bạn chọn người khác / chờ bạn quyết → 🤖 không tự chạy lại
          cap: NS_CAPTCHA.test(fm) ? 1 : 0, // trang cần bạn xác nhận “không phải người máy” → bạn xác nhận xong là 🤖 chạy lại
          hard: NS_HARD.test(fm) ? 1 : 0, // lỗi chung không tự hết
          user: NS_USER.test(fm) && !NS_STOP.test(fm) ? 1 : 0, // bạn vừa bấm / gõ trên trang → bạn ngưng 20 giây là 🤖 chạy lại
          dlg: dlgAtFail ? 1 : 0, // có hộp hỏi chưa dạy → hộp đóng (bạn trả lời) là 🤖 chạy lại
          nav: /ma trang khong chuyen/.test(fm) ? 1 : 0, // trang chậm, đi trang chưa được – không phải lỗi của TB
          glob: NS_GLOBAL.test(fm) && !NS_HARD.test(fm) ? 1 : 0, // lỗi chung (không cài được phần đưa file, không thấy ô tìm…) – không phải lỗi của TB
          why: nsReason(cur),
          loi: loiOf(failMsg),
        });
      }
      S.runEndAt = Date.now();
      // chặng cuối (hồ sơ lãnh đạo trả về – TB cũ): trả lại con trỏ tiếp nhận như trước (không làm lệch “TB chưa làm tiếp theo”);
      // (25/11) TB ở trên giữ TB vừa làm
      if (stage3 && recvAtStart != null && String(S.recv) !== String(recvAtStart) && S.data.some((x) => String(x.tb) === String(recvAtStart))) {
        S.recv = String(recvAtStart);
        S.curBy = String(S.cur) === S.recv ? '' : 'auto';
        saveUi();
      }
      if (!tplSig) stopNeed();
      // [app] tiện ích: vẽ nhật ký + câu gợi ý cuối lần chạy, kêu “ting” / thông báo khi dừng. App: kết quả lần chạy cho tick() (kq, thongDiep)
      if (VT.run) {
        VT.run.failMsg = failMsg;
        VT.run.thu = S.vtThu || 0; // vướng lần mấy ở chỗ này (🤖 còn tự chạy lại) – không tính vào cầu dao
        VT.run.tb = tb ? String(tb.tb) : VT.run.tb;
        VT.run.title = title;
        VT.run.tail = vtText(tailOk);
        VT.run.actHtml = vtText(actHtml);
        VT.run.endAt = Date.now();
      }
      if (failMsg && !/^Đã dừng theo yêu cầu/.test(failMsg)) vtLog('loi', `✗ ${title}: ${failMsg}${S.vtThu ? ` – lần ${S.vtThu}/${VT_KET}, 🤖 tự chạy lại ở đó` : ''}`);
      if (failMsg && S.vtThu) S.vtCho = { at: Date.now(), tn: !!btnLuuHoSo() };
      S.vtThu = 0;
      void tail;
      void tailNeed;
    }
  }

  // [app] autoScreen của panel.js (15321) – phần chung + Xã Bắc Lũng: hộp hỏi THẬT đang mở → hộp đã dạy (app: không có) / “đồng ý hết” khi bạn
  // ngưng 1,5 giây (null = chờ); không có hộp → blScreen (chữ ký màn hình Bắc Lũng)
//@chep 15321-15343
      return null; // [app] (tiện ích: tplSigOf – chạy mẫu hộp đã dạy ở tab Trường; app không có mẫu)
    }
    // (01/12) Xã Bắc Lũng (vai trò Chuyên viên): bộ theo dõi riêng theo tài khoản đang đăng nhập – sau khối hộp hỏi (hộp đã dạy / “đồng ý hết”
    // vẫn chạy), trước vai trò Lãnh đạo
    return blScreen(top); // [app]
  }
  // [app] autoResume (15901) – phần Xã Bắc Lũng (blResume)
  async function autoResume(sig) {
    if (!AUTO() || isLd() || S.sweepPause || S.cvLeave || S.running || S.busy) {
      S.stk = null;
      return;
    }
    if (S.userStopAt) {
      // bạn đã bấm ■ Dừng – 🤖 không tự làm tiếp tới khi bạn bấm ▶ / tắt – bật lại 🤖
      if (S.holdNote !== 'ustop') {
        S.holdNote = 'ustop';
        setStatus('🤖 Bạn đã tắt 🤖 – 🤖 không tự làm tiếp màn hình đang dừng; tắt rồi bật lại 🤖 để làm tiếp.', true);
      }
      S.stk = null;
      return;
    }
    return blResume(sig); // (01/12) Xã Bắc Lũng: tự làm tiếp theo chữ ký Bắc Lũng (không dùng mốc Việt Yên)
  }
  // - màn hình “trống” phải 2 nhịp liền mới coi là đã rời màn hình (cửa sổ đang mờ dần / bảng đang tải không làm chạy lại)
  // - màn hình đã chạy mà DỪNG (lỗi / chờ bạn) thì không tự chạy lại nữa – bạn bấm ▶ hoặc bật lại Tự động
  // - màn hình tiếp nhận mới: đợi thêm 1 nhịp cho trang tải xong
  let autoBlank = 0;
  let autoBlankAt = 0;
  // [app] autoTick (15716) – MỘT nhịp của bộ theo dõi 🤖, app gọi (tick). Thay vì chạy runAll không chờ, chờ lần chạy xong rồi trả kết quả:
  // { kq: 'nghi' | 'cho' (chữ ký phải thấy 2 nhịp) | 'cho-ban' | 'chay', sig, thongDiep }
  async function autoTick() {
    if (Date.now() - (S.listUrlAt || 0) > 10000) {
      S.listUrlAt = Date.now();
      try {
        if (onListPage()) noteListUrl();
      } catch (e) {}
    }
    if (!AUTO()) return { kq: 'nghi', thongDiep: S.opts.tuDong === false ? '🤖 đang tắt' : 'chưa batDau' }; // [app]
    if (S.running || S.busy || autoTicking) return { kq: 'nghi', thongDiep: 'đang chạy' };
    if (S.autoCool && Date.now() < S.autoCool) return { kq: 'nghi', thongDiep: 'chờ trang tải lại' };
    autoTicking = true;
    try {
      // dấu tạm giữ “chờ bạn bấm Thực thi / Thực hiện” (Chạy thử): xét ở MỌI màn hình (cả trang danh sách, nơi trang quay về sau khi bạn bấm)
      // – chỉ khi CHÍNH BẠN đã bấm đúng nút của bước đó sau lúc giữ (không lấy câu báo của TB khác) → thả, 🤖 làm tiếp
      for (const [hid, hh] of [...S.autoHold]) {
        if (hh.kind === 'tt' && USER.btnAt > hh.at && holdFree(hid, hh)) {
          dropHold(hid);
          S.autoSig = '';
          S.autoCool = Date.now() + 2000;
          return { kq: 'nghi', thongDiep: `TB ${hid}: bạn đã tự bấm – thả tạm giữ` };
        }
      }
      await holdRetry(); // TB “đã dừng” (lần chạy lỗi) → 🤖 tự chạy lại sau ít giây (bạn yêu cầu 24/11: không phải bấm ▶)
      const sig = await autoScreen();
      VT.sig = sig == null ? '(hộp hỏi)' : sig;
      if (sig === null) {
        S.stk = null; // đang có hộp hỏi chưa dạy / bạn đang tích mẫu → chờ (hộp đóng rồi mới đếm lại)
        return { kq: 'cho-ban', thongDiep: 'trang đang hiện hộp hỏi chưa có luật trả lời – bạn xem rồi trả lời' };
      }
      if (!sig) {
        if (!autoBlank++) autoBlankAt = Date.now();
        if (autoBlank >= 2 && Date.now() - autoBlankAt >= 1500) S.autoSig = ''; // trống đủ 1,5 giây mới coi là đã rời màn hình
        S.autoPend = '';
        await autoResume('');
        return { kq: 'nghi', thongDiep: S.blWhy || '' };
      }
      autoBlank = 0;
      // bạn vừa bấm / gõ trên trang (3 giây) → chờ bạn xong rồi mới tự chạy, giữ nguyên màn hình
      if (Date.now() - USER.at < 3000 && !sig.startsWith('sweep:')) return { kq: 'nghi', sig, thongDiep: 'bạn vừa thao tác trên trang' };
      // TB đang tạm giữ (lần chạy trước dừng chờ bạn) → không tự chạy; bạn đã tự làm bước đó (Chạy thử) → thả, chạy tiếp
      const htb = sigTb(sig);
      const h = htb ? S.autoHold.get(htb) : null;
      if (h) {
        if (holdFree(htb, h)) {
          dropHold(htb);
          S.autoSig = '';
          S.autoCool = Date.now() + 2000;
          return { kq: 'nghi', sig };
        } else {
          const note = `${htb}|${h.at}`;
          if (S.holdNote !== note) {
            S.holdNote = note;
            setStatus(
              h.kind === 'err' && !h.stop && !h.hard
                ? `🤖 TB ${htb}: lần chạy trước dừng – bạn không thao tác thì 🤖 tự chạy lại sau ít giây (hoặc tắt rồi bật lại 🤖).`
                : `🤖 Tự động hết đang chờ bạn ở TB ${htb} (lần chạy trước dừng) – xem bảng điền; làm xong tắt rồi bật lại 🤖.`,
              true
            );
          }
          await autoResume(sig);
          return { kq: 'nghi', sig, tb: htb, thongDiep: `TB ${htb} đang tạm giữ (lần chạy trước dừng${h.loi ? ': ' + h.loi : ''})` };
        }
      }
      if (sig === S.autoSig || S.autoFail.has(sig) || S.running || S.busy) {
        if (!S.running && !S.busy) await autoResume(sig); // màn hình đã chạy mà vẫn đứng đó → 🤖 tự làm tiếp
        return { kq: 'nghi', sig, thongDiep: S.autoFail.has(sig) ? 'màn hình này vừa chạy lỗi – chờ 🤖 tự chạy lại' : 'màn hình này đã chạy' };
      }
      // màn hình tiếp nhận mới / đi trang: phải thấy 2 nhịp liền mới chạy
      if (/^bl(tn|nav\d):/.test(sig) && (S.autoPend !== sig || Date.now() - (S.autoPendAt || 0) < 900)) {
        if (S.autoPend !== sig) S.autoPendAt = Date.now();
        S.autoPend = sig; // thấy lại sau ≥ 0,9 giây (trang tải xong) mới chạy
        return { kq: 'cho', sig };
      }
      S.autoPend = '';
      S.autoSig = sig;
      if (pageWorking() && !pageDialog()) {
        // (26/11) trang đang “Đang xử lý…” → chưa chạy, nhịp sau xét lại (chạy ngay khi trang xử lý xong)
        S.autoSig = '';
        return { kq: 'nghi', sig, thongDiep: 'trang đang “Đang xử lý…”' };
      }
      setStatus('🤖 Tự động hết: bắt đầu chạy…');
      S.stk = null;
      autoTicking = false; // [app] (tiện ích: runAll chạy riêng, không chờ) – lần chạy không chặn nhịp sau
      await runAll(sig);
      return { kq: 'chay', sig };
    } finally {
      autoTicking = false;
    }
  }
