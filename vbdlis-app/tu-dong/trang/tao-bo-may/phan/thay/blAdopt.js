  async function blAdopt(C, so0, from0) {
    const from = from0 === 'qt' || from0 === 'don' ? from0 : 'list';
    const so = blSoKey(so0);
    C.setTitle(`🤖 Xã Bắc Lũng – nhận hồ sơ ${so || so0} (đã có trên VBDLIS, bước 4)`);
    if (!so) throw new Error(`số hồ sơ “${so0}” không đúng dạng 15 chữ số`);
    if (blTbsOfSo(so).length) return C.step(`Hồ sơ ${so}`).skip('đã thuộc một TB – 🤖 làm như thường');
    if (from === 'list' && !onListPage()) throw new Error('không ở Danh sách hồ sơ thụ lý – chưa nhận hồ sơ');
    if (!(await blEnsureModules())) blModsStop('buoc4'); // (1.22.1) thiếu phần bước 4 → không nhận hồ sơ (nhận xong không làm tiếp được)
    const ex = from === 'list' ? exactRows(so) : [];
    if (from === 'list' && ex.length !== 1) return C.step(`Hồ sơ ${so}`).skip('dòng hồ sơ không còn trong danh sách – xét lại sau');
    const rowW = blWords((ex[0] && (ex[0].innerText || ex[0].textContent)) || ''); // chữ của dòng danh sách (người nộp…) – đối chiếu tên chủ
    const closeAll = async () => {
      for (let i = 0; i < 3; i++) {
        const tp = (await C.topNow()) || blDomTop();
        if (!tp || !/^(nhap don dang ky|quy trinh xu ly)\b/.test(modalKey(tp))) break;
        const r = (await act('closeTop', { win: '^(nhap don dang ky|quy trinh xu ly)', any: !!tp.dom })).find((y) => y && y.ok);
        if (!r) break;
        await sleep(1200);
      }
    };
    // list: ghi vào danh sách “Hồ sơ bước 4 🤖 không nhận – cần bạn xem” (tab Giấy tờ) kèm TB trùng tên / CCCD
    const foreign = async (why, soft, list) => {
      blForeignSet(so, why, soft);
      if (list) await blSkipNote(so, why, list.tbs || []);
      C.step(`Hồ sơ ${so}`).skip(`${why} – ${soft ? 'chưa nhận được, 🤖 xét lại sau' : 'không nhận cho TB nào'}${list ? ' (ghi vào danh sách cần bạn xem – tab Giấy tờ)' : ''}; đóng (không lưu gì), xét hồ sơ khác`);
      await closeAll();
    };
    const nameTbs = (w) => S.data.filter((z) => blNamesOf(z).some((n) => w.includes(` ${n} `))).map((z) => String(z.tb));
    // [app] 04.12-18 (bạn 04/12: Tìm nâng cao theo tên ra hồ sơ ở “2. Chuyên viên” mà 🤖 bỏ đi – “ra đây nhưng nó lại bỏ đi”): dòng ở bước 1 / 2 → KHÔNG
    // mở Quy trình (chưa có 5 tác vụ), chỉ chọn dòng → khung “Thông tin hồ sơ” bên phải: thửa / tên file / CCCD / tên người nộp (chỉ 1 người trong dữ liệu)
    // khớp đúng một TB → ghi số cho TB đó, đổi TB về đúng bước trên trang → 🤖 làm tiếp như thường (bước 2: nhập đơn → chuyển lãnh đạo; bước 1: chuyển
    // bước 2 rồi nhập đơn). Không khớp / trùng tên → bỏ qua như hồ sơ bước 4 (ghi danh sách cần bạn xem)
    const r0 = from === 'list' ? ldPageRows().find((r) => !r.dup && blSoKey(r.so) === so) : null;
    const b0 = r0 ? stepNo(r0.stepText) : 0;
    if (b0 === 1 || b0 === 2) {
      const c1 = C.step(`Hồ sơ ${so} đang ở bước ${b0} trên VBDLIS – chọn dòng, đọc khung “Thông tin hồ sơ” xem của TB nào (không mở hồ sơ)`);
      let info0 = null;
      try {
        await blPickRow(C, ex[0], so);
        info0 = await blInfoGet(C, so);
      } catch (e) {
        const m = String((e && e.message) || e);
        if (/^Đã dừng theo yêu cầu/.test(m)) throw e;
        c1.skip(m.slice(0, 120));
        return foreign(`không chọn được dòng hồ sơ bước ${b0} (${m.slice(0, 90)})`, true);
      }
      const pk = blPanelPick(info0, rowW);
      if (!pk.x) {
        c1.skip(pk.why);
        return foreign(`hồ sơ ở bước ${b0} – ${pk.why}`, true, pk.list ? { tbs: pk.tbs || nameTbs(rowW) } : null);
      }
      const x2 = pk.x;
      const cu = blBuoc(x2);
      x2.soBienNhan = so;
      markDirty(x2);
      await setMark(x2.tb, 'sbn', so);
      if (blSt(x2).b4tim) await setMark(x2.tb, 'b4tim', null);
      if (blBuoc(x2) !== b0) blDat(x2, b0, 'suy');
      setChainTb(x2.tb);
      C.setTb(x2);
      c1.ok(`TB ${x2.tb} · ${pk.how} · TB đang ghi Bước ${cu} → theo trang VBDLIS: Bước ${b0}`);
      setEvt(
        `✓ Nhận hồ sơ ${esc(so)} (đang ở bước ${b0} trên VBDLIS) cho TB ${esc(x2.tb)} – ${esc(whoOf(x2))} theo ${esc(pk.how)} – 🤖 làm tiếp từ bước ${b0}${
          b0 === 2 ? ' (nhập đơn → chuyển lãnh đạo)' : ' (chuyển bước 2 → nhập đơn → chuyển lãnh đạo)'
        }.`
      );
      renderTop();
      return;
    }
    // 1. chọn dòng → Xử lý hồ sơ → Quy trình. Trang báo lỗi (vd. “Hồ sơ không thuộc bạn xử lý”) → đóng hộp, ghi “không thuộc”, xét hồ sơ khác (không dừng 🤖)
    let q = { v: '' };
    let info = null; // (1.22.4) khung Thông tin hồ sơ của hồ sơ này (đọc lúc dòng đang chọn)
    if (from !== 'list') {
      info = await blInfoGet(C, so);
      // Quy trình (hoặc cửa sổ đơn mở từ Quy trình) của hồ sơ đang mở: phải là Quy trình 5 tác vụ (bước 4)
      const qm = qtModal();
      q = { v: qm ? qtVariant(qtRows(qm)) : '' };
      if (q.v !== 'kq') return C.step(`Hồ sơ ${so}`).skip('không thấy Quy trình 5 tác vụ (bước 4) của hồ sơ đang mở – 🤖 không nhận');
    } else try {
      await blPickRow(C, ex[0], so);
      info = await blInfoGet(C, so);
      await sleep(600);
      q = await blOpenQt(C, so, 4);
    } catch (e) {
      const m = String((e && e.message) || e);
      if (/^Đã dừng theo yêu cầu/.test(m)) throw e;
      try {
        await act('answerDialog', { rules: AUTO_DIALOGS, agreeAll: true });
      } catch (e2) {}
      try {
        stopNeed(); // đã xử lý được (bỏ qua hồ sơ này) – không kêu “cần bạn”
      } catch (e3) {}
      await sleep(600);
      return foreign(`không mở được hồ sơ (${m.slice(0, 90)})`, true);
    }
    if (q.v !== 'kq') return foreign(`Quy trình không phải bước 4 (5 tác vụ)`);
    // 2. Nhập đăng ký (đã tích sẵn ở bước 4 – mở không tích gì) → đọc cây Chủ sử dụng / Thửa đất.
    // (1.22.1 – trang thật 01/12) cây hiện “Không có dữ liệu” vài giây trước khi nạp xong (bản 1.22.0 đọc ngay lúc đó → “đơn không có thửa”); cửa sổ
    // có thể còn dữ liệu của hồ sơ mở trước → chờ tới khi: Mã đơn (đọc được thì) = số hồ sơ, cây Thửa đất có thửa “<thửa> (<tờ>)”, hai lần đọc
    // giống nhau cách nhau ≥ 1,5 giây; tối đa ~30 giây
    const c2 = C.step(from === 'don' ? 'Cửa sổ “Nhập đăng ký” đang mở – đọc chủ hộ và các thửa của hồ sơ' : 'Mở “Nhập đăng ký” – đọc chủ hộ và các thửa của hồ sơ');
    if (from !== 'don') {
      const link = qtTaskLink('NhapDangKy', 'Nhập đăng ký');
      if (!link) throw new Error('không thấy nút “Xử lý tác vụ” của Nhập đăng ký');
      clickPage(link);
    }
    let d = null;
    let parcels = [];
    let last = null;
    let maLast = '';
    let prev = '';
    let prevAt = 0;
    const tRead = Date.now();
    while (Date.now() - tRead < 30000 * slowK()) {
      C.stopIf();
      await sleep(700);
      const r = (await act('donRead')).find((f) => f && f.ok) || null;
      if (!r) continue;
      last = r;
      maLast = blDonSo();
      const ps = r.loading || (maLast && maLast !== so) ? [] : blDonParcels(r.thua);
      if (!ps.length) {
        prev = '';
        continue;
      }
      const sig = JSON.stringify([r.chu, r.thua]);
      if (sig !== prev) {
        prev = sig;
        prevAt = Date.now();
        continue;
      }
      if (Date.now() - prevAt < 1500) continue;
      d = r;
      parcels = ps;
      break;
    }
    if (!d) {
      const o = last ? blOwnerPick(last) : null;
      if (last && o && o.empty && !(maLast && maLast !== so)) {
        // (1.22.4 – bạn 01/12: “khi đơn nó cập nhật pháp lý rồi thì bấm vào nhập đăng ký sẽ không có thông tin gì cả nên phải đối chiếu cái ở ngoài”)
        // cửa sổ Nhập đăng ký TRỐNG HẲN (không chủ, không thửa; Mã đơn có thể cũng trống – hồ sơ đã kiểm đúng số ở Quy trình) = đã cập nhật pháp lý →
        // nhận TB theo khung “Thông tin hồ sơ” bên ngoài; KHÔNG thêm thửa, không mở lại đơn, không bấm “Thực hiện” pháp lý lần 2 (dấu bl4don + bl4pl)
        c2.skip('chờ ~30 giây: cửa sổ Nhập đăng ký trống (không chủ, không thửa) – đơn đã cập nhật pháp lý → đối chiếu khung “Thông tin hồ sơ” bên ngoài');
        const pk = blPanelPick(info, rowW);
        if (!pk.x) return foreign(`đơn trống (đã cập nhật pháp lý?) – ${pk.why}`, true, pk.list ? { tbs: pk.tbs || nameTbs(rowW) } : null);
        const x1 = pk.x;
        const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x1.tb}`);
        x1.soBienNhan = so;
        markDirty(x1);
        await setMark(x1.tb, 'sbn', so);
        const now1 = Date.now();
        await setMark(x1.tb, 'bl4don', now1);
        await setMark(x1.tb, 'bl4pl', now1);
        blSyncMin(x1, 4);
        setChainTb(x1.tb);
        C.setTb(x1);
        c3.ok(`TB ${x1.tb} · ${pk.how} · đơn đã cập nhật pháp lý – bỏ qua Nhập đăng ký và Cập nhật dữ liệu pháp lý, làm tiếp Giấy tờ đính kèm → Lưu kho → Kết ISO`);
        setEvt(
          `✓ Nhận hồ sơ ${esc(so)} (bước 4, đơn đã cập nhật pháp lý) cho TB ${esc(x1.tb)} – ${esc(whoOf(x1))} theo ${esc(pk.how)} – 🤖 làm tiếp Giấy tờ đính kèm → Lưu kho → Kết ISO.`
        );
        renderTop();
        return blCall('buoc4', C, x1, `blkq:${x1.tb}`);
      }
      if (!last || maLast !== so) {
        const why = !last
          ? 'chưa mở được cửa sổ Nhập đơn đăng ký (trang tải chậm)'
          : maLast
            ? `cửa sổ Nhập đăng ký vẫn hiện Mã đơn ${maLast} (trang tải chậm)`
            : `không đọc được Mã đơn của cửa sổ đơn (cây Thửa đất: ${blTreeBrief(last.thua)})`;
        c2.skip(`chờ ~30 giây: ${why}`);
        return foreign(why, true);
      }
      // (1.22.2 – bạn 01/12: “bấm nhập đơn đăng kí mà ra tên ai thì hãy chuyển sang tb ý và làm luôn”, chọn “Thêm thửa rồi làm”) Mã đơn đúng số hồ sơ,
      // cây Thửa đất trống sau ~30 giây → đơn CHƯA CÓ THỬA: nhận TB theo chủ trên đơn; dấu bl4add → bước 4 thêm các thửa của TB vào đơn như bước 2
      // (bỏ qua thửa đã có), Lưu thông tin đăng ký, rồi làm tiếp 5 việc
      const tree = blTreeBrief(last.thua);
      c2.skip(`chờ ~30 giây: đơn chưa có thửa (cây Thửa đất: ${tree})`);
      if (!o.x) return foreign(`đơn chưa có thửa – ${o.why}`, true, o.list ? { tbs: o.tbs || nameTbs(rowW) } : null);
      const x0 = o.x;
      const nT = (x0.thua || []).length;
      const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x0.tb}`);
      x0.soBienNhan = so;
      markDirty(x0);
      await setMark(x0.tb, 'sbn', so);
      await setMark(x0.tb, 'bl4add', { at: Date.now(), n: nT });
      blSyncMin(x0, 4);
      setChainTb(x0.tb);
      C.setTb(x0);
      c3.ok(`TB ${x0.tb} · ${o.how} khớp · đơn chưa có thửa – 🤖 thêm ${nT} thửa của TB vào đơn rồi làm tiếp bước 4`);
      setEvt(`✓ Nhận hồ sơ ${esc(so)} (bước 4, đơn chưa có thửa) cho TB ${esc(x0.tb)} – ${esc(whoOf(x0))} theo ${esc(o.how)} – 🤖 thêm ${nT} thửa rồi làm tiếp bước 4.`);
      renderTop();
      return blCall('buoc4', C, x0, `blkq:${x0.tb}`);
    }
    const ma = blDonSo();
    if (ma && ma !== so) return foreign(`Mã đơn ${ma} khác số hồ sơ ${so}`, true);
    const chuRaw = (d.chu || []).map((n) => String((n && n.text) || '')).join(' | ');
    // CCCD = dãy ĐÚNG 12 chữ số (nút cây có mã 13 chữ số “-1795…_” – bản 1.22.0 lấy nhầm 12 số đầu của mã đó làm CCCD)
    const cccd = uniq(chuRaw.match(/(?<!\d)\d{12}(?!\d)/g) || []);
    const lab = (k) => k.split('|').join('_');
    c2.ok(`${parcels.length} thửa (${parcels.slice(0, 8).map(lab).join(', ')}${parcels.length > 8 ? '…' : ''})`);
    // 3. ghép TB theo THỬA (số tờ + số thửa là mã của mảnh đất – mỗi thửa chỉ thuộc một TB trong dữ liệu): mọi thửa của đơn phải thuộc cùng một TB;
    // đúng chủ = cây Chủ sử dụng có CCCD của TB, hoặc tên chủ / người nộp của TB có trên cây / trên dòng danh sách (đơn có thể ghi chủ hộ là
    // vợ / chồng – CCCD khác)
    const owners = new Map();
    for (const z of S.data) for (const t of z.thua || []) if (t && t.soTo && t.soThua && !owners.has(thuaKey(t))) owners.set(thuaKey(t), z);
    const miss = parcels.filter((k) => !owners.has(k));
    const chuW0 = blWords(chuRaw);
    if (miss.length)
      return foreign(`${miss.length}/${parcels.length} thửa của đơn không có trong dữ liệu (${miss.slice(0, 6).map(lab).join(', ')}${miss.length > 6 ? '…' : ''})`, false, {
        tbs: uniq([...nameTbs(chuW0), ...nameTbs(rowW)]),
      });
    const ownTb = uniq(parcels.map((k) => String(owners.get(k).tb)));
    if (ownTb.length > 1) return foreign(`các thửa của đơn thuộc ${ownTb.length} TB (TB ${ownTb.slice(0, 5).join(', ')}) – tiện ích không gộp TB`, false, { tbs: ownTb });
    let x = owners.get(parcels[0]);
    if (blSoOf(x)) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đã nhận hồ sơ ${blSoOf(x)} (hồ sơ trùng?)`, true);
    if (blDone(x)) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đã xong`);
    if (blSt(x).hoan || S.autoHold.has(String(x.tb))) return foreign(`các thửa thuộc TB ${x.tb} – TB đó đang ⏸ tạm hoãn (bỏ tạm hoãn thì 🤖 nhận lại)`, true);
    const chuW = blWords(chuRaw);
    const names = blNamesOf(x);
    const how = blCccdOf(x).some((c) => cccd.includes(c))
      ? 'CCCD chủ hộ khớp'
      : names.some((n) => chuW.includes(` ${n} `))
        ? 'tên chủ trên đơn khớp'
        : names.some((n) => rowW.includes(` ${n} `))
          ? 'tên trên dòng danh sách khớp'
          : '';
    if (!how) return foreign(`các thửa thuộc TB ${x.tb} nhưng đơn và dòng danh sách không có CCCD / tên chủ của TB đó – tiện ích không nhận`, false, { tbs: [String(x.tb)] });
    const tset = (z) => new Set(((z && z.thua) || []).filter((t) => t && t.soTo && t.soThua).map(thuaKey));
    const c3 = C.step(`Ghép hồ sơ ${so} với TB ${x.tb}`);
    let split = '';
    if (parcels.length < tset(x).size) {
      // chủ có nhiều hồ sơ trên VBDLIS → tách TB: TB giữ số TB gốc = phần có thửa đầu của chủ; phần kia sang TB mới (số TB = Số TB của
      // thửa đầu phần đó theo cột Ghi chú; không có thì <TB gốc>×100 + n), chưa có số biên nhận → chờ hồ sơ của nó
      const own = (x.thua || []).filter((t) => parcels.includes(thuaKey(t)));
      const rest = (x.thua || []).filter((t) => !parcels.includes(thuaKey(t)));
      const firstHere = parcels.includes(thuaKey((x.thua || [])[0] || {}));
      const y = JSON.parse(JSON.stringify(x));
      const moved = firstHere ? rest : own;
      let id = blTbNoOf(x, thuaKey(moved[0]));
      if (!id || S.data.some((z) => String(z.tb) === String(id))) {
        const base = /^\d+$/.test(String(x.tb)) ? Number(x.tb) * 100 : 0;
        let n = 2;
        while (S.data.some((z) => String(z.tb) === (base ? String(base + n) : `${x.tb}-${n}`))) n++;
        id = base ? String(base + n) : `${x.tb}-${n}`;
      }
      y.tb = String(id);
      y.thua = JSON.parse(JSON.stringify(moved));
      delete y.soBienNhan;
      y.ghiChu = [x.ghiChu, `tách từ TB ${x.tb}`].filter(Boolean).join(' · ');
      x.thua = firstHere ? own : rest;
      x.ghiChu = [x.ghiChu, `đã tách TB ${y.tb} (chủ có nhiều hồ sơ trên VBDLIS)`].filter(Boolean).join(' · ');
      S.data.push(y);
      S.data.sort(byTb);
      const s0 = { ...(S.stage[String(x.tb)] || {}) };
      ['blWait', 'hoan', 'fwd', 'tra', 'xong', 'trk', 'sbn'].forEach((k) => delete s0[k]);
      S.stage[y.tb] = s0;
      saveStage(y.tb);
      markDirty(x);
      markDirty(y);
      split = ` – chủ có nhiều hồ sơ: tách TB ${y.tb} (${moved.length} thửa${firstHere ? ', chờ hồ sơ của nó' : ''})`;
      if (!firstHere) x = y;
    }
    x.soBienNhan = so;
    markDirty(x);
    await setMark(x.tb, 'sbn', so);
    blSyncMin(x, 4);
    setChainTb(x.tb);
    C.setTb(x);
    c3.ok(`TB ${x.tb} · ${how}${split}`);
    setEvt(`✓ Nhận hồ sơ ${esc(so)} (đã có trên VBDLIS, bước 4) cho TB ${esc(x.tb)} – ${esc(whoOf(x))}${esc(split)} – 🤖 làm tiếp bước 4.`);
    renderTop();
    // 4. làm tiếp bước 4 (cửa sổ đơn đang mở: đăng ký lần đầu, Lưu thông tin đăng ký, Đóng → pháp lý → giấy tờ → lưu kho → Kết ISO → bước 5)
    return blCall('buoc4', C, x, `blkq:${x.tb}`);
  }
