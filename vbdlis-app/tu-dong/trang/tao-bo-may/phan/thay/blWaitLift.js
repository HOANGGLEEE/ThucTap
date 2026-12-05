  // [app] 02/12: sửa tay cho app (file KH….DDK / .TBXN, câu báo chờ file)
  function blWaitLift() {
    for (const x of S.data) {
      const w = blSt(x).blWait;
      if (!w) continue;
      let ready = S.scanQ.some((it) => it.bl && (it.at || 0) > (w.at || 0));
      if (!ready) {
        try {
          const s = blSt(x);
          ready = !blSoOf(x) && !s.tn && x.kieuFile !== 'vy' ? !!blFileTB(x, (x.thua || [])[0]) : !blFilesSigned(x).missing.length;
        } catch (e) {}
      }
      if (ready) setMark(x.tb, 'blWait', null);
    }
  }
