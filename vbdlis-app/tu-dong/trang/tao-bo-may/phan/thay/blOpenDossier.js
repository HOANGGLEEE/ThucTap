  // [app] 03/12: lấy của panel.js 1.22.17
  async function blOpenDossier(C, x) {
    const so = blSoOf(x);
    if (!so) throw new Error(`TB ${x.tb} chưa có số biên nhận (VBDLIS cấp khi Lưu hồ sơ ở bước 1) – không tìm được hồ sơ`);
    let step = 0;
    if (!onListPage()) {
      if (!btnXuLyHoSo() || (await blDossierSo()) !== so) throw new Error(`không ở Danh sách hồ sơ thụ lý (hoặc màn hình hồ sơ ${so}) – chưa tìm được hồ sơ`);
      C.step(`Hồ sơ ${so}`).ok('đang mở đúng hồ sơ');
    } else {
      const c = C.step(`Tìm hồ sơ ${so} – TB ${x.tb}`);
      let row = null;
      const ex = listBusy() ? [] : exactRows(so);
      // dòng đang hiện chỉ dùng khi cột Bước XL đúng bước cần làm (danh sách có thể chưa vẽ lại sau Thực thi) – không thì tìm lại (tải lại dòng)
      const want = blNeed4(x) ? [4] : [1, 2];
      if (ex.length === 1 && want.includes(stepNo(rowStepText(ex[0])))) row = ex[0];
      else {
        let r = null;
        const gos = blSoGo(x);
        for (const go of gos.length ? gos : ['']) {
          if (r) c.wait(`không thấy – thử cách viết “${go}”…`);
          r = await searchList({ tb: x.tb, soBienNhan: so, go }, C.alive);
          if (r.err || r.dup || r.row || !r.none) break; // thấy / trùng / lần tìm hỏng → thôi; chỉ khi danh sách TRỐNG mới thử cách viết khác
        }
        if (r.err) throw new Error(r.err);
        if (r.dup) throw ask(`danh sách có ${r.dup} hồ sơ cùng số ${so} – tiện ích không chọn`, '');
        if (!r.row) {
          c.skip(r.none ? 'chưa thấy hồ sơ trong danh sách của bạn (chưa chuyển tới / đang ở bước khác)' : 'danh sách chưa ra kết quả – lần sau tìm lại');
          return { none: true, failed: !!r.failed };
        }
        row = r.row;
      }
      step = stepNo(rowStepText(row));
      c.ok(step ? `Bước XL: ${rowStepText(row)}` : 'thấy hồ sơ');
      await blPickRow(C, row, so);
      await sleep(1200);
    }
    // (1.22.17 – trang thật 03/12, TB 8580) trang báo “Vui lòng chọn hồ sơ cần xử lý” (danh sách vừa vẽ lại) → bấm lại dòng rồi bấm lại, tới 3 lần
    for (let lan = 1; ; lan++)
      try {
        return await blOpenQt(C, so, step);
      } catch (e) {
        if (!e || !e.chonHoSo || lan >= 3) throw e;
        C.stopIf();
        await sleep(1500);
        const rs = exactRows(so);
        if (rs.length !== 1) throw e;
        await blPickRow(C, rs[0], so, true);
        await sleep(1200);
      }
  }
