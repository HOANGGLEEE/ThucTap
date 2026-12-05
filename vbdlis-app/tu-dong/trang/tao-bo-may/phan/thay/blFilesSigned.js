  // [app] 02/12: sửa tay cho app (file KH….DDK / .TBXN, câu báo chờ file)
  function blFilesSigned(x) {
    const out = { don: null, gt: null, tb: {}, missing: [], dir: '' };
    const ts = ((x && x.thua) || []).filter((t) => t && t.soTo && t.soThua);
    if (!ts.length) {
      out.missing.push('TB chưa có thửa nào (số tờ, số thửa) trong dữ liệu');
      return out;
    }
    const lab = (t) => `${t.soTo}_${t.soThua}`;
    const keys = ts.map(thuaKey);
    const q = S.scanQ.filter((it) => it.bl && it.signed);
    const one = (list, what) => {
      const l = blMain(list);
      if (!l.length) {
        out.missing.push(what);
        return null;
      }
      if (new Set(l.map((it) => it.size)).size > 1) {
        out.missing.push(`có ${l.length} file khác nhau: ${what}`);
        return null;
      }
      return l.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
    };
    // [app] 02/12 TB có file KH….DDK / .TBXN (đính như Việt Yên): một DDK + một TBXN cho cả TB
    if (x.kieuFile === 'vy') {
      const cua = (k) => q.filter((it) => it.kind === k && it.tb === String(x.tb));
      out.don = one(cua('bldon'), 'file Đơn đăng ký (KH 2959.07498.….DDK.pdf)');
      out.tbxn = one(cua('bltbxn'), 'file Thông báo xác nhận (KH 2959.07498.….TBXN.pdf)');
      return out;
    }
    const dons = q.filter((it) => it.kind === 'bldon' && keys.includes(it.pairs[0]));
    const d0 = dons.filter((it) => it.pairs[0] === keys[0]);
    const dk = uniq(dons.map((it) => it.pairs[0]));
    const donWhat = `file đơn đã ký số của TB (CHUACOGIAY_${BL_MA_XA}_${lab(ts[0])}-don_signed.pdf)`;
    if (!d0.length && dk.length > 1) out.missing.push(`có ${dk.length} file đơn đặt theo các thửa khác nhau của TB (${dk.map((k2) => k2.replace('|', '_')).join(', ')}) – để lại đúng một file`);
    else out.don = one(d0.length ? d0 : dons, donWhat);
    out.gt = out.don;
    for (const t of ts) {
      const it = one(q.filter((y) => y.kind === 'bltb' && y.pairs[0] === thuaKey(t)), `file TB đã ký số của thửa ${lab(t)} (CHUACOGIAY_${BL_MA_XA}_${lab(t)}-TB_signed.pdf)`);
      if (it) out.tb[lab(t)] = it;
    }
    return out;
  }
