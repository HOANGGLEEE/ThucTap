  // [app] 02/12: chép từ panel.js 1.22.8, thêm chốt “Chạy có xác nhận” trước “Thực thi”
  // [app] “Chạy có xác nhận” (xac-nhan.js): hỏi bạn trước nút quan trọng. “Dừng TB này” → ⏸ tạm hoãn TB (chưa bấm gì, chưa ghi dấu), đóng cửa sổ của
  // TB (không lưu), làm TB khác
  async function blXacNhan(C, x, nut) {
    const id = String(x.tb);
    if (!window.__vtXacNhan) return; // app mở từ trước bản có chốt này (bản mới thiếu xac-nhan.js thì không chạy)
    if ((await window.__vtXacNhan({ tb: id, nut, ktra: C.stopIf, luc: () => USER.at })) !== 'dung') return;
    markStage(id, 'hoan', 'auto', { lyDo: `bạn bấm “Dừng TB này” trước nút “${nut}” (chưa bấm nút đó)` });
    try {
      await stageChain;
    } catch (e) {}
    S.cvLeave = { tb: id, at: Date.now(), now: 1 };
    const e = new Error(`bạn bấm “Dừng TB này” – chưa bấm “${nut}”; ⏸ tạm hoãn TB ${id}, làm TB khác`);
    e.hoanSkip = true;
    throw e;
  }
  // [app] 03/12 (lượt chạy thật đầu tiên): hỏi VBDLIS thửa đã tồn tại chưa trước khi Lưu hồ sơ. null = trang không có lệnh này (trang giả lập cũ)
  async function blKiemThua(thua) {
    const r = await send({ type: 'vbdlis-kiemthua', xaId: +BL_MA_XA, thua: thua.map((t) => ({ soThua: String(t.soThua).trim(), soTo: String(t.soTo).trim() })) });
    if (!r || !r.ok || !r.result) return { ds: thua.map(() => 'khongRo'), why: (r && r.error) || 'không hỏi được trang' };
    return r.result.none ? null : r.result;
  }
  // [app] 03/12: ⏸ tạm hoãn TB ngay, lý do ghi ở Tiến độ. Không thử lại 3 lần, không đếm vào “TB liên tiếp vướng” (không phải lỗi của trang)
  // roi: còn cửa sổ của TB này đang mở → 🤖 đóng (không lưu) rồi làm TB khác
  async function blHoan(x, lyDo, loi, roi) {
    const id = String(x.tb);
    markStage(id, 'hoan', 'auto', { lyDo, loi });
    try {
      await stageChain;
    } catch (e) {}
    if (roi) S.cvLeave = { tb: id, at: Date.now(), now: 1 };
    if (VT.run) VT.run.hoanNhe = 1;
    const e = new Error(`${lyDo} – ⏸ tạm hoãn TB ${id}, làm TB khác`);
    e.hoanSkip = true;
    throw e;
  }
  // (Quy trình đang mở) “Chuyển tiếp” – không tích gì thêm → cửa sổ chọn người (mở sẵn cũng được) → đúng bước “(Tiếp theo)” → đúng Tên tài khoản →
  // ghi dấu đang chuyển → Thực thi → “Thực thi lệnh thành công” → mốc cv / ld / trk (+ tra = ✓ Xong khi chuyển bước 5)
  // [app] 04.12-2: đóng cửa sổ chọn người (nếu còn) rồi Quy trình xử lý – không lưu gì; hộp hỏi đang hiện → trả lời như đã dạy (đồng ý hết) trước
  async function blDongChuyen(C, vi) {
    const c = C.step('Đóng cửa sổ chọn người + Quy trình (tự kiểm lần sau)');
    try {
      for (let n = 0; n < 3 && pageDialog(); n++) {
        await act('answerDialog', { rules: [], learned: [], agreeAll: true });
        await sleep(700);
      }
      if (chooserModal()) await act('closeTop', { win: '^chon nguoi xu ly' });
      await sleep(800);
      if (!chooserModal()) await act('closeTop', { win: '^quy trinh xu ly' });
      await sleep(800);
      c.ok(`${vi} – lát nữa 🤖 mở lại hồ sơ xem đã chuyển chưa`);
    } catch (e) {
      c.bad(`chưa đóng được cửa sổ (${String((e && e.message) || e).slice(0, 100)})`);
    }
  }
  async function blForward(C, x, opt) {
    const n = +((opt && opt.step) || 0);
    const F = BL_FWD[n];
    if (!F) throw new Error(`bước chuyển tiếp “${n}” không có trong quy trình Xã Bắc Lũng (chỉ 2, 3, 5)`);
    const id = String(x.tb);
    let acc = F.acc ? String(F.acc() || '').replace(/\s+/g, '') : '';
    if (F.acc && !acc) throw new Error(`chưa đặt tài khoản ${F.who} của Xã Bắc Lũng – điền ở tab Biên nhận (mục “Tài khoản Xã Bắc Lũng”) rồi tắt rồi bật lại 🤖`);
    const me = blWho();
    if (me !== 'cv')
      throw new Error(`tài khoản đang đăng nhập ${me ? `là ${BL_WHO_TEXT[me]}` : 'không nhận ra'} – bước chuyển “${F.name}” do chuyên viên làm; tiện ích không chuyển tiếp`);
    const s0 = blSt(x);
    // [app] 04.12-2 (trang thật 04/12 00:30, TB 3259: bấm “Thực thi”, trang hiện hộp “Thông báo” trống, 60 giây cửa sổ chọn người chưa đóng → ⏸ chờ bạn;
    // bạn: “phải nghĩ cách fix các trường hợp tôi chưa bảo”): lần bấm trước 🤖 đã đóng cửa sổ để tự kiểm (fwd.tk). Hồ sơ mở lại mà Quy trình vẫn ở bước
    // cũ (mới tới được đây) = lần trước chưa chuyển → bỏ dấu, chuyển lại; cửa sổ chọn người còn mở → đóng, mở lại hồ sơ cho chắc
    // (cả dấu của bản cũ: lần bấm báo lỗi (bad), hoặc đã bấm hơn 2 phút mà trang tải lại chưa kịp xác nhận)
    if (s0.fwd && s0.fwd.k === F.k && (s0.fwd.tk || s0.fwd.bad || Date.now() - (s0.fwd.at || 0) > 2 * 60 * 1000) && AUTO() && !S.opts.thuThucThi) {
      if (chooserModal()) {
        await blDongChuyen(C, 'cửa sổ chọn người của lần bấm trước còn mở');
        blSeenSet(x);
        throw new Error(`lần bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)} chưa rõ – 🤖 đã đóng cửa sổ, lát nữa mở lại hồ sơ xem đã chuyển chưa`);
      }
      if (Date.now() - (s0.fwd.at || 0) < 60 * 1000) {
        blSeenSet(x);
        throw new Error(`vừa bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)} – chờ 1 phút rồi mở lại hồ sơ xem đã chuyển chưa`);
      }
      await setMark(id, 'fwd', null);
      C.step(`Lần bấm “Thực thi” lúc ${fmtTime(s0.fwd.at)}`).ok(`mở lại hồ sơ thấy Quy trình vẫn ở bước cũ = chưa chuyển ${F.who} – chuyển lại`);
    } else if (s0.fwd && s0.fwd.k === F.k && Date.now() - (s0.fwd.at || 0) < 30 * 60 * 1000)
      throw ask(
        `đã bấm “Thực thi” chuyển ${F.who} lúc ${fmtTime(s0.fwd.at)} mà chưa xác nhận được – kiểm tra trên VBDLIS; chưa chuyển thì bấm nút dưới để tiện ích làm lại`,
        actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`)
      );
    if (s0[F.k])
      throw ask(
        `TB ${id} đã ghi nhận chuyển ${F.who} lúc ${fmtTime(s0[F.k])} mà hồ sơ vẫn ở bước cũ – bạn kiểm tra trên VBDLIS; chưa chuyển thì bấm nút dưới để tiện ích làm lại`,
        actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`)
      );
    let m = chooserModal();
    const adopt = !!m;
    let checked = ''; // số kiểm đúng trước khi bấm “Chuyển tiếp” (lượt này)
    if (!m) {
      const q = await qtSettled(C.alive);
      if (!q) throw new Error('cửa sổ Quy trình xử lý chưa tải xong (hoặc còn đang thay đổi) – chưa bấm “Chuyển tiếp”');
      const tp = await C.topNow();
      if (!tp || !/^quy trinh xu ly\b/.test(modalKey(tp))) throw new Error(`cửa sổ trên cùng là ${tp ? tp.name : 'màn hình chính'}, không phải Quy trình xử lý – chưa bấm “Chuyển tiếp”`);
      checked = await blCheckSo(x);
      const fb = [...q.m.querySelectorAll('button, a')].find((b) => shownEl(b) && btnText(b) === 'chuyen tiep');
      if (!fb) throw new Error('không thấy nút “Chuyển tiếp” của cửa sổ Quy trình xử lý');
      if (Date.now() - USER.at < 2000) throw ask('bạn vừa bấm / gõ trên trang – tiện ích không bấm “Chuyển tiếp”; bạn ngưng tay là 🤖 làm tiếp', '');
      const c0 = C.step('Bấm “Chuyển tiếp”');
      C.stopIf();
      const t0 = Date.now();
      clickPage(fb);
      for (let i = 0; i < 60 && !m; i++) {
        C.stopIf();
        await sleep(400);
        m = chooserModal();
        if (m) break;
        if (toastsSince(t0).some(toastOk)) {
          needYou('Đã chuyển tiếp – bạn kiểm tra', 'bad');
          throw ask('bấm “Chuyển tiếp” xong trang báo thành công luôn, KHÔNG hiện cửa sổ chọn người – tiện ích không kiểm được người nhận, bạn kiểm tra trên VBDLIS', '');
        }
        const bad = toastsSince(t0).find(toastBad);
        if (bad) throw ask(`bấm “Chuyển tiếp”, trang báo “${bad.raw.slice(0, 150)}” – tiện ích dừng`, '');
        const d = await C.dlgNow(FWD_DIALOGS);
        if (d && !d.answered) {
          needYou('Trang báo – bạn xem', 'bad');
          throw ask(`bấm “Chuyển tiếp”, trang báo: “${d.text.slice(0, 200)}” – tiện ích dừng`, '');
        }
      }
      if (!m) throw new Error('bấm “Chuyển tiếp” rồi mà chưa thấy cửa sổ “Chọn người xử lý tác vụ tiếp theo”');
      c0.ok();
    }
    const c = C.step(`Chọn người nhận – ${F.who}`);
    const info0 = await chooserSettled(m, C.alive);
    if (!info0) throw new Error(chooserNotReady());
    const st = norm(info0.step);
    if (!F.re.test(st) || !/\(tiep theo\)/.test(st) || /tra ve|\(truoc\)/.test(st))
      throw ask(`ô bước nhận đang là “${info0.step || '(trống)'}”, không phải “${F.name} (Tiếp theo)” – tiện ích không chuyển`, '');
    await blCheckSo(x, adopt ? '' : checked);
    if (!F.acc) {
      // bước 5 (1.22.1 – bạn 01/12, trang thật: “chỗ chuyển tiếp khi kết iso nó lại không chọn chọn chuyên viên”): bảng có nhiều tài khoản → chọn
      // tài khoản CHUYÊN VIÊN Bắc Lũng (ô Chuyên viên ở tab Biên nhận – người làm bước 1, 2, 4); bảng không có tài khoản đó mà chỉ có 1 dòng → chọn
      // dòng đó (như video); còn lại → bạn chọn
      const rs = uniq((info0.rows || []).map((r) => String(r.acc || '').replace(/\s+/g, '')).filter(Boolean));
      const cv = String(S.opts.blCV || '').replace(/\s+/g, '');
      const mine = cv ? rs.filter((a) => accNorm(a) === accNorm(cv)) : [];
      if (mine.length === 1) acc = mine[0];
      else if (rs.length === 1) acc = rs[0];
      else
        throw ask(
          `bảng chọn người bước “${F.name}” có ${rs.length} tài khoản mà không có tài khoản chuyên viên “${cv || '(chưa đặt ở tab Biên nhận)'}” – tiện ích không đoán; bạn chọn người nhận rồi bấm “Thực thi”`,
          ''
        );
    }
    if (adopt) {
      // cửa sổ mở sẵn mà BẠN đã chọn người khác (sau lần chạy cuối của 🤖) → không đổi người
      const mk0 = markedRows(info0.rows);
      if (mk0.length === 1 && accNorm(mk0[0].acc) !== accNorm(acc) && USER.at > (S.runEndAt || 0))
        throw ask(`trong cửa sổ đang chọn “${mk0[0].acc}”, khác tài khoản ${F.who} (“${acc}”) – tiện ích không đổi người, không bấm Thực thi`, '');
    }
    const p = await pickAccount(m, acc, C.alive);
    if (!p.ok) {
      if (p.diag) C.log('•', 'muted', esc(`Để báo lỗi (gửi người hỗ trợ): ${p.diag}`));
      needYou('Chọn người nhận – bạn xem', 'bad');
      throw ask(`${p.why} – bạn tự chọn đúng người (${acc}) rồi bấm “Thực thi”`, '');
    }
    c.ok(`${p.row.acc}${p.row.unit ? ' – ' + p.row.unit : ''} · bước “${p.step}”${info0.reloads ? ` · bảng trống – đã bấm “Tải lại danh sách tài khoản” ${info0.reloads} lần` : ''}`);
    const go = [...m.querySelectorAll('button, a')].find((b) => shownEl(b) && (b.id === 'btnExecuteCommand' || btnText(b) === 'thuc thi'));
    if (!go) throw new Error('không thấy nút “Thực thi”');
    if (!AUTO() || S.opts.thuThucThi) {
      // 🤖 tắt / “Chạy thử”: chọn sẵn đúng người, tô vàng Thực thi – bạn tự bấm
      ringFor(go, 60000);
      C.step('Nút “Thực thi”').ok(`đã chọn đúng người, tô vàng – bạn kiểm tra rồi tự bấm${S.opts.thuThucThi ? ' (đang bật “Chạy thử”)' : ''}`);
      if (AUTO()) setHold(id, { kind: 'tt', k: F.k, btn: '^thuc thi$', st });
      C.tail(`<div class="hint">Đã chọn sẵn <b>${esc(p.row.acc)}</b> (bước “${esc(p.step)}”). Bạn kiểm tra rồi tự bấm <b>Thực thi</b>.</div>`, 'Bấm “Thực thi”');
      return { ok: false, tt: true };
    }
    await blXacNhan(C, x, `Thực thi – chuyển ${F.who} (${p.row.acc})`); // [app]
    const cx = C.step(`Bấm “Thực thi” – chuyển ${F.who} (${p.row.acc})`);
    await setFwd(id, F.k); // ghi dấu TRƯỚC khi bấm (trang có thể tải lại ngay)
    C.stopIf();
    const t0 = Date.now();
    const why = chooserFinalClick(m, acc, st); // kiểm tra lần cuối + bấm, không có await ở giữa
    if (why) {
      await setMark(id, 'fwd', null);
      needYou('Chưa bấm Thực thi – bạn xem', 'bad');
      throw ask(`không bấm “Thực thi”: ${why} – bạn xem lại, 🤖 làm tiếp khi xong`, '');
    }
    let r = await C.waitThucThi(m, t0);
    // [app] 04.12-2: trang còn “Đang xử lý…” → chờ thêm tới 3 phút
    for (const tW = Date.now(); !r.ok && r.kind === 'slow' && pageWorking() && Date.now() - tW < 180000; ) r = await C.waitThucThi(m, Date.now() - 50000 * slowK());
    if (!r.ok && r.kind !== 'user' && AUTO() && !S.opts.thuThucThi) {
      // [app] 04.12-2: không ⏸ chờ bạn – ghi dấu tự kiểm (tk), đóng cửa sổ chọn người + Quy trình (không lưu gì thêm), làm TB khác; lần sau mở lại hồ sơ:
      // Quy trình đã sang bước mới → đã chuyển (ghi theo trang); vẫn bước cũ → chuyển lại (đầu hàm này)
      await setMark(id, 'fwd', { ...(blSt(x).fwd || { k: F.k, at: t0 }), bad: r.kind || 'err', tk: 1 });
      await blDongChuyen(C, `đã bấm “Thực thi” nhưng ${r.why}`);
      blSeenSet(x);
      if (chainTbId() === id) setChainTb(null);
      throw new Error(`đã bấm “Thực thi” nhưng ${r.why} – 🤖 đã đóng cửa sổ, lát nữa mở lại hồ sơ: đã sang bước mới thì ghi đã chuyển, chưa thì chuyển lại`);
    }
    if (!r.ok) {
      await setMark(id, 'fwd', { ...(blSt(x).fwd || { k: F.k, at: t0 }), bad: r.kind || 'err' });
      needYou('Chuyển tiếp chưa xong – bạn xem', 'bad');
      throw ask(`đã bấm “Thực thi” nhưng ${r.why} – bạn xem lại trang (chưa chuyển thì bấm nút dưới)`, actBtn('clearFwd', id, `Chưa chuyển – làm lại TB ${id}`, ` data-k="${F.k}"`));
    }
    markStage(id, F.k, r.sure ? 'auto' : 'suy');
    if (n === 5) markStage(id, 'tra', r.sure ? 'auto' : 'suy'); // Bắc Lũng: chuyển “5. Trả kết quả” xong = ✓ Xong
    if (chainTbId() === id) setChainTb(null);
    cx.ok(r.sure ? `trang báo “${r.say.slice(0, 80)}”` : 'cửa sổ chọn người đã đóng, không có câu báo lỗi');
    setEvt(`✓ TB ${esc(id)} – ${esc(whoOf(x))}: đã chuyển ${esc(F.who)}${n === 5 ? ' – <b>✓ Xong</b>' : n === 3 ? ' – <b>◐ Đã nhập nhưng chưa xong</b>' : ''}.`);
    return { ok: true, sure: !!r.sure };
  }
