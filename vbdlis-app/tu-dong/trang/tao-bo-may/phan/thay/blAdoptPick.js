  // [app] 03.12-18 (trang thật 23:41: tìm theo số ra 1 dòng bước 4 mà tên trên dòng không khớp dữ liệu): dòng có Số biên nhận trùng ĐỦ dãy tờ.thửa theo mẫu
  // của đúng một TB chờ nhận (blSbnPlan) → cũng nhận; mở ra 🤖 vẫn đối chiếu thửa / CCCD / tên như cũ (blnhan)
  function blAdoptPick() {
    if (!blAdoptTbs().length) return '';
    const names = blAdoptNames();
    const plans = {};
    for (const y of blAdoptTbs()) {
      const k = blSoKey(blSbnPlan(y));
      if (k) plans[k] = (plans[k] || 0) + 1;
    }
    if (!names.length && !Object.keys(plans).length) return '';
    for (const r of ldPageRows()) {
      if (r.dup || !blNhanStep(r)) continue; // [app] 04.12-18: cả dòng bước 1 / 2 (blAdopt đối chiếu khung Thông tin hồ sơ rồi mới nhận)
      const so = blSoKey(r.so);
      if (!so || blTbsOfSo(so).length || blForeignHas(so)) continue;
      if (plans[so] === 1) return so;
      if (S.blNcHit && S.blNcHit.so === so && Date.now() - S.blNcHit.at < 3 * 60 * 1000) return so; // [app] 04.12-16: dòng duy nhất Tìm nâng cao ra cho một TB
      const txt = ` ${norm((r.tr && (r.tr.innerText || r.tr.textContent)) || '').replace(/[|·;]/g, ' ')} `; // innerText: có khoảng cách giữa các ô (textContent dính chữ)
      if (names.some((n) => txt.includes(` ${n} `) || txt.includes(`:${n}`) || txt.includes(` ${n},`))) return so;
    }
    return '';
  }
