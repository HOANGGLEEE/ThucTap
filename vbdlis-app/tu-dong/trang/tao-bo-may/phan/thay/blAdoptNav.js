  // [app] 04.12-16 (bạn gửi video 08:02 “cái này mới là tìm theo tên”): Danh sách hồ sơ thụ lý → nút phễu “Tìm nâng cao” cạnh ô Số biên nhận → khung
  // “Tìm kiếm nâng cao” (trượt ra bên trái) → mục Thông tin chủ → Họ tên → nút “Tìm kiếm”. Mã trang (tacnghiepdientu, đọc từ bộ nhớ đệm của Chrome):
  // khung .timkiemnangcao-wrapper (mở = lớp open-slidebar), nút phễu #btnDoiLoaiTraCuu, các ô #dvTraCuuHoSoTiepNhanChiTiet input[name=hoTen /
  // giayChungMinh / soTo / soThua…], nút #btnTraCuuHoSoTiepNhanChiTiet. Tìm xong bảng CỨ lọc theo khung (cả khi lật trang) cho tới khi bấm 🔍 của ô tìm
  // nhanh → S.blNc đánh dấu “bảng đang lọc theo khung”, blAdoptPage bỏ lọc như ô tìm có chữ. Không bấm “Khởi tạo” (xóa cả ô Tỉnh bắt buộc → lần sau không tìm được)
  function ncForm() {
    const f = document.getElementById('dvTraCuuHoSoTiepNhanChiTiet');
    return f && !f.closest('#' + HOST_ID) && f.querySelector('input[name="hoTen"]') ? f : null;
  }
  function ncClose() {
    const f = ncForm();
    const w = f && f.closest('.timkiemnangcao-wrapper');
    if (!w || !w.classList.contains('open-slidebar')) return false;
    const x = w.querySelector('.header .close-button, .close-button');
    if (x) clickPage(x);
    else w.classList.remove('open-slidebar');
    return true;
  }
  // điền khung (ô không có trong q → để trống) → bấm Tìm kiếm → chờ bảng vẽ lại. Trả true khi bảng có tải lại
  async function ncSearch(C, q) {
    const f = ncForm();
    if (!f) return false;
    const w = f.closest('.timkiemnangcao-wrapper');
    const fun = document.getElementById('btnDoiLoaiTraCuu');
    if (w && !w.classList.contains('open-slidebar') && fun && shownEl(fun)) {
      clickPage(fun);
      await sleep(600);
    }
    for (const nm of ['soBienNhan', 'soThua', 'soTo', 'hoTen', 'giayChungMinh', 'soDienThoai']) {
      const i = f.querySelector(`input[name="${nm}"]`);
      const v = String(q[nm] || '');
      if (i && String(i.value || '') !== v) typeInto(i, v);
    }
    await sleep(300);
    const box = listBox();
    let moved = false;
    const mo = box ? new MutationObserver(() => (moved = true)) : null;
    if (mo) mo.observe(box, { childList: true, subtree: true });
    try {
      const btn =
        document.getElementById('btnTraCuuHoSoTiepNhanChiTiet') ||
        [...f.querySelectorAll('button, a.btn, input[type="submit"]')].find((b) => /^tim kiem$/.test(norm(b.textContent || b.value || '').trim()));
      const o = f.querySelector(`input[name="${['hoTen', 'giayChungMinh', 'soThua', 'soTo'].find((k) => q[k]) || 'hoTen'}"]`);
      if (btn) clickPage(btn);
      else pressEnter(o);
      S.blNc = Date.now();
      await sleep(400);
      // bấm nút mà bảng không động đậy → Enter trong ô vừa điền (trang: Enter ở khung = bấm Tìm kiếm)
      if (!(await waitUntil(() => moved || listLoading(), 3000, C.alive)) && o) {
        pressEnter(o);
        await waitUntil(() => moved || listLoading(), 4000, C.alive);
      }
      await sleep(300);
      await waitUntil(() => !listBusy(), 15000, C.alive);
    } finally {
      if (mo) mo.disconnect();
    }
    return moved;
  }
  // [app] 03.12-17: thêm how = “tim<TB>” (tìm theo số biên nhận theo mẫu, 03.12-19 cả theo tên, trước khi lật trang)
  async function blAdoptNav(C, how) {
    // [app] 03.12-17: how = “tim<TB>” → gõ số theo mẫu của TB vào ô tìm (blAdoptPage); không thấy với cả dãy thửa thì thử số của thửa đầu
    const tm = /^tim(.+)$/.exec(String(how || ''));
    if (tm) {
      const x = S.data.find((y) => String(y.tb) === tm[1]);
      const k = x ? blSoKey(blSbnPlan(x)) : '';
      (S.blAdTim || (S.blAdTim = {}))[tm[1]] = Date.now();
      // [app] 04.12-2: đã tìm đủ 5 lần mà chưa nhận được hồ sơ → ✓ Xong (bạn 04/12 “tìm tối đa 5 lần”); chưa đủ → đếm lần này
      if (x && blLa4(x) && !blSt(x).dsNo) {
        const n0 = (blSt(x).b4tim && +blSt(x).b4tim.n) || 0;
        if (n0 >= BL_TIM_MAX) return blXong4(C, x, n0);
        await setMark(x.tb, 'b4tim', { n: n0 + 1, at: Date.now() });
      } else if (x && blChoNhan2(x)) {
        // [app] 04.12-18: TB Bước 2 chưa có số – tìm đủ 5 lần không thấy hồ sơ → ⏸ (không ✓: hồ sơ chưa qua lãnh đạo); bạn đổi trạng thái → đếm lại
        const n0 = (blSt(x).b4tim && +blSt(x).b4tim.n) || 0;
        if (n0 >= BL_TIM_MAX) {
          markStage(x.tb, 'hoan', 'auto', {
            lyDo: `🤖 TB ở Bước 2 mà chưa có số biên nhận – tìm ${n0} lần (số theo mẫu và tên ở khung Tìm nâng cao) không thấy hồ sơ trên VBDLIS: bạn xem / ghi số biên nhận cho TB rồi bỏ tạm hoãn`,
          });
          return C.step(`TB ${x.tb} ở Bước 2 chưa có số – tìm ${n0} lần không thấy hồ sơ`).skip('⏸ tạm hoãn – cần bạn xem');
        }
        await setMark(x.tb, 'b4tim', { n: n0 + 1, at: Date.now() });
      }
      const c0 = C.step(`Tìm hồ sơ ${x && blChoNhan2(x) ? '(TB Bước 2) ' : ''}của TB ${tm[1]} theo số biên nhận ${k ? blSoDisp(k) : '?'}, rồi theo tên (khung Tìm nâng cao) – TB chưa có số trong app${x && blSt(x).b4tim ? ` – lần ${blSt(x).b4tim.n}/${BL_TIM_MAX}` : ''}`);
      if (!k) return c0.skip('TB không có tờ / thửa để ghép số');
      if (!onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý');
      const go = async (chu) => {
        const sb = sbnSearch();
        if (!sb) throw new Error('không thấy ô tìm “Số biên nhận”');
        const before = ldPageRows()
          .map((r) => r.key)
          .join('|');
        typeInto(sb.input, chu);
        S.sweepTyped = sb.input.value;
        await sleep(300);
        if (sb.btn) clickPage(sb.btn);
        else pressEnter(sb.input);
        await sleep(1200);
        await waitUntil(
          () =>
            !listBusy() &&
            ldPageRows()
              .map((r) => r.key)
              .join('|') !== before,
          10000 * slowK(),
          C.alive
        );
        await waitUntil(() => !listBusy(), 10000 * slowK(), C.alive);
      };
      const k1 = k.split('-')[0];
      for (const q of uniq([k, k1])) {
        await go(blSoDisp(q));
        const n = ldPageRows().filter((r) => !r.dup && String(blSoKey(r.so) || '').startsWith(q)).length;
        if (n) return c0.ok(`gõ “${blSoDisp(q)}” – thấy ${n} hồ sơ; 🤖 nhận nếu dòng ghi đúng tên người nộp của TB`);
      }
      // [app] 03.12-19 (bạn 23:55 “bạn thấy quy trình tìm bằng tên chưa”): ô tìm của trang gửi chữ lên máy chủ dưới tên “query” chung (mã trang tacnghiepdientu),
      // không chỉ số biên nhận → gõ thử TÊN người nộp / chủ của TB; ra dòng bước 4 ghi đúng tên thì blAdoptPick nhận như cũ; không ra mới lật trang
      const tens = uniq(
        [x.nguoiNop && x.nguoiNop.hoTen, ...((x.chu || []).map((q) => q && q.hoTen))]
          .map((n) => String(n || '').replace(/\s+/g, ' ').trim())
          .filter((n) => n.split(' ').length >= 2)
      ).slice(0, 2);
      // [app] 04.12-16 (bạn gửi video 08:02 “cái này mới là tìm theo tên”): tìm theo tên ĐÚNG cách của trang – khung “Tìm kiếm nâng cao” (nút phễu cạnh ô
      // Số biên nhận) → Họ tên. [app] 04.12-17 (bạn: “sao tìm tên xong lại tìm gì nữa” → “Chỉ tìm tên”): chỉ Họ tên, bỏ Số giấy tờ (CCCD) và tờ / thửa
      // của 04.12-16. Ra dòng bước 4 ghi đúng tên → blAdoptPick nhận như
      // cũ; ra đúng 1 dòng bước 4 chưa thuộc TB nào → ghi S.blNcHit để blAdoptPick nhận dòng đó (mở ra 🤖 vẫn đối chiếu thửa / CCCD / tên – không khớp thì bỏ).
      // Trang không có khung này → gõ tên vào ô tìm nhanh như 03.12-19
      if (ncForm()) {
        const tries = tens.map((ten) => ({ hoTen: ten, nhan: `Họ tên “${ten}”`, ten }));
        let lam = 0;
        try {
          for (const q of tries) {
            const dong = await ncSearch(C, q);
            lam++;
            const r4 = ldPageRows().filter((r) => !r.dup && blNhanStep(r) && blSoKey(r.so) && !blTbsOfSo(blSoKey(r.so)).length && !blForeignHas(blSoKey(r.so))); // [app] 04.12-18: dòng bước 1 / 2 / 4
            const nt = q.ten ? norm(q.ten) : '';
            const rT = nt ? r4.filter((r) => ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;,:]/g, ' ')} `.includes(` ${nt} `)) : [];
            const bs = (l) => `bước ${uniq(l.map((r) => stepNo(r.stepText))).join(' / ')}`;
            if (rT.length) return c0.ok(`Tìm nâng cao theo ${q.nhan} – thấy ${rT.length} hồ sơ ${bs(rT)} đúng tên; 🤖 nhận (đối chiếu thửa / CCCD / tên trước khi nhận)`);
            if (r4.length === 1) {
              S.blNcHit = { so: blSoKey(r4[0].so), tb: String(x.tb), at: Date.now() };
              return c0.ok(`Tìm nâng cao theo ${q.nhan} – thấy 1 hồ sơ ${bs(r4)} (${r4[0].so}); 🤖 đối chiếu thửa / CCCD / tên rồi mới nhận`);
            }
            if (!dong && lam === 1) return c0.skip(`bấm “Tìm kiếm” ở khung Tìm nâng cao mà danh sách không tải lại – tìm TB khác, tìm hết thì lật trang như cũ`);
          }
        } finally {
          if (ncClose()) await sleep(400);
        }
        return c0.skip(`tìm theo số và Tìm nâng cao theo tên (${tries.map((q) => q.nhan).join('; ') || 'TB không có tên đủ 2 tiếng'}) đều không thấy – tìm TB khác, tìm hết thì lật trang như cũ`);
      }
      for (const ten of tens) {
        await go(ten);
        const nt = norm(ten);
        const n = ldPageRows().filter(
          (r) => !r.dup && blNhanStep(r) && ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;,:]/g, ' ')} `.includes(` ${nt} `)
        ).length;
        if (n) return c0.ok(`gõ tên “${ten}” – thấy ${n} hồ sơ đúng tên; 🤖 nhận (đối chiếu thửa / CCCD / tên trước khi nhận)`);
      }
      return c0.skip('tìm theo số và theo tên đều không thấy – tìm TB khác, tìm hết thì lật trang như cũ');
    }
    const c = C.step(how === 'reset' ? 'Bỏ lọc Danh sách hồ sơ thụ lý (ô tìm trống, thôi lọc theo khung Tìm nâng cao) – xét các hồ sơ bước 4' : how === 'next' ? 'Sang trang sau của danh sách' : 'Về trang 1 của danh sách');
    if (!onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý');
    const before = ldPageRows()
      .map((r) => r.key)
      .join('|');
    if (how === 'reset' || how === 'first') S.blQuaTu = Date.now(); // [app] 04.12-15: bắt đầu một lượt lật hết danh sách từ trang 1
    else if (how === 'next' && !S.blQuaTu && String((ldPager() || {}).cur || '') === '1') S.blQuaTu = Date.now();
    if (how === 'reset') {
      const sb = sbnSearch();
      if (!sb) throw new Error('không thấy ô tìm “Số biên nhận”');
      if (ncClose()) await sleep(400); // [app] 04.12-16
      typeInto(sb.input, '');
      S.sweepTyped = '';
      await sleep(300);
      if (sb.btn) clickPage(sb.btn);
      else pressEnter(sb.input);
      S.blNc = 0; // [app] 04.12-16: 🔍 của ô tìm nhanh = trang thôi lọc theo khung Tìm kiếm nâng cao
    } else {
      const pg = ldPager();
      const el = pg && (how === 'next' ? pg.next : pg.first);
      if (!el) return c.skip(`không có ${how === 'next' ? 'trang sau' : 'trang 1'}`);
      clickPage(el.tagName === 'LI' ? el.querySelector('a, button') || el : el);
      if (how === 'first') S.blPgLast = Date.now();
    }
    await sleep(1200);
    await waitUntil(
      () =>
        !listBusy() &&
        ldPageRows()
          .map((r) => r.key)
          .join('|') !== before,
      15000 * slowK(),
      C.alive
    );
    c.ok(`${ldPageRows().length} hồ sơ ở trang này`);
  }
