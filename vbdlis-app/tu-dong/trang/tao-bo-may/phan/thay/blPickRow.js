  // [app] 03/12: lấy của panel.js 1.22.17
  async function blPickRow(C, row0, so, lai) {
    const c = C.step(`Bấm vào hồ sơ ${so}`);
    let row = row0;
    try {
      row.scrollIntoView({ block: 'center' });
    } catch (e) {}
    await sleep(700);
    const panel = () => {
      const n = blLabelNumbers();
      return n.length === 1 ? n[0] : n.length ? '?' : '';
    };
    const p0 = panel();
    if (lai && rowSelected(row)) {
      clickRowCell(row, 'plain');
      await sleep(1000);
      if (!row.isConnected) row = exactRows(so)[0] || row;
    }
    if (rowSelected(row) && (!p0 || p0 === so)) {
      S.listPick = { so, at: Date.now() };
      return c.ok('dòng đã được chọn sẵn');
    }
    let hit = false;
    for (const how of ['plain', 'first', 'row']) {
      clickRowCell(row, how);
      hit = await waitUntil(
        () => {
          if (!row.isConnected) row = exactRows(so)[0] || row;
          return rowSelected(row) || (panel() === so && p0 !== so);
        },
        how === 'plain' ? 3500 : 2500,
        C.alive
      );
      if (hit) break;
    }
    // khung “Thông tin hồ sơ” nạp chậm hơn dấu chọn dòng: chờ tối đa 3 giây cho khung hiện đúng số; khung còn số CŨ (trước cú bấm) không coi là nhầm
    // (blOpenQt còn kiểm số của Quy trình vừa mở)
    if (hit && panel() !== so) await waitUntil(() => panel() === so, 3000, C.alive);
    const pan = panel();
    if (pan && pan !== '?' && pan !== so && pan !== p0) throw new Error(`đã bấm vào hồ sơ ${so} mà khung “Thông tin hồ sơ” hiện hồ sơ ${pan} – tiện ích không bấm “Xử lý hồ sơ”`);
    const n = listDataRows().length;
    if (!hit && n > 1) throw new Error(`danh sách có ${n} hồ sơ, đã bấm vào hồ sơ ${so} mà chưa thấy dòng đó được chọn – tiện ích không bấm “Xử lý hồ sơ”`);
    S.listPick = { so, at: Date.now() };
    c.ok(hit ? 'dòng đã được chọn' : 'đã bấm (danh sách chỉ có hồ sơ này)');
  }
