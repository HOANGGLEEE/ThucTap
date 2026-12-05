  // [app] 04.12-7: lấy của panel.js – bảng người nhận chọn nhiều: bỏ chọn dòng chọn sẵn của người khác trước
  async function pickAccount(m, acc, alive) {
    const want = accNorm(acc);
    let info = await chooserSettled(m, alive);
    if (!info) return { ok: false, why: chooserNotReady() };
    const hits = info.rows.filter((r) => accNorm(r.acc) === want);
    if (hits.length !== 1)
      return {
        ok: false,
        why: hits.length ? `thấy ${hits.length} dòng tài khoản “${acc}”` : `không thấy tài khoản “${acc}” trong danh sách người nhận (${info.rows.length} dòng)`,
      };
    if (!shownEl(hits[0].tr)) return { ok: false, why: `dòng tài khoản “${acc}” đang bị ẩn (ô tìm kiếm đang lọc?)` };
    try {
      hits[0].tr.scrollIntoView({ block: 'nearest' });
    } catch (e) {}
    const onlyMine = () => {
      const mk = markedRows(info.rows);
      return mk.length === 1 && accNorm(mk[0].acc) === want;
    };
    // đã được chọn sẵn đúng dòng (vd. trang chọn sẵn tài khoản của bạn) → không bấm nữa (bấm lại có thể bỏ chọn)
    if (!onlyMine()) {
      // [app] 04.12-7 (trang thật 02:01, TB 3858 – chuyển bước 5): bảng người nhận chọn NHIỀU (bấm = bật/tắt) và trang chọn sẵn một tài khoản khác →
      // bấm dòng mình thành 2 dòng có dấu, lần chạy lại bấm nữa thành bỏ chọn dòng mình. Nay: dòng khác đang có dấu chọn → bấm dòng đó để bỏ chọn trước
      // (mỗi tài khoản một lần, tối đa 3), dòng mình chưa có dấu mới bấm; vẫn chỉ “Thực thi” khi CHỈ dòng mình có dấu
      const mineOn = () => markedRows(info.rows).some((r) => accNorm(r.acc) === want);
      const boChon = new Set();
      for (let i = 0; i < 3; i++) {
        info = chooserInfo(m);
        const o = markedRows(info.rows).find((r) => accNorm(r.acc) !== want && !boChon.has(accNorm(r.acc)));
        if (!o || !shownEl(o.tr)) break;
        boChon.add(accNorm(o.acc));
        try {
          o.tr.scrollIntoView({ block: 'nearest' });
        } catch (e) {}
        (o.accCell || o.tr).click();
        await waitUntil(() => {
          info = chooserInfo(m);
          return !markedRows(info.rows).some((r) => accNorm(r.acc) === accNorm(o.acc));
        }, 3000, alive);
        await sleep(300);
      }
      info = chooserInfo(m);
      if (!onlyMine() && !mineOn()) {
        const me = info.rows.find((r) => accNorm(r.acc) === want) || hits[0];
        try {
          me.tr.scrollIntoView({ block: 'nearest' });
        } catch (e) {}
        (me.accCell || me.tr).click(); // bấm vào dòng như bạn bấm
        await waitUntil(() => {
          info = chooserInfo(m);
          return onlyMine();
        }, 5000, alive);
      }
    }
    await sleep(500); // trang có thể vẽ lại bảng sau khi chọn
    info = chooserInfo(m);
    if (!onlyMine()) {
      const mk = markedRows(info.rows);
      const mine = info.rows.find((r) => accNorm(r.acc) === want);
      const td = mine && [...mine.tr.children].find((x) => x.tagName === 'TD');
      // dòng khác cũng có dấu chọn: lớp + mã ô STT của dòng đó (để chỉnh tiện ích)
      const other = mk.find((r) => accNorm(r.acc) !== want);
      const otd = other && [...other.tr.children].find((x) => x.tagName === 'TD');
      return {
        ok: false,
        why: `đã bấm vào dòng “${acc}” nhưng không thấy dấu chọn rõ ràng (✓ ở cột STT / màu xanh / lớp selectUser…) CHỈ ở dòng đó (${mk.length} dòng có dấu chọn${
          mk.length ? ': ' + mk.map((r) => `${r.acc} (mức ${rowMarkTier(r.tr)})`).join(', ') : ''
        }) – không bấm Thực thi`,
        // để báo lỗi / chỉnh tiện ích: lớp của dòng + mã ô STT (không có tên, số giấy tờ)
        diag:
          `dòng của bạn: mức ${mine ? rowMarkTier(mine.tr) : '-'}, lớp “${(mine && mine.tr.className) || ''}”, ô STT: ${td ? td.outerHTML.replace(/\s+/g, ' ').slice(0, 300) : '(không có)'}` +
          (other ? ` | dòng khác: lớp “${other.tr.className || ''}”, ô STT: ${otd ? otd.outerHTML.replace(/\s+/g, ' ').slice(0, 300) : '(không có)'}` : ''),
      };
    }
    return { ok: true, row: info.rows.find((r) => accNorm(r.acc) === want), step: info.step };
  }
