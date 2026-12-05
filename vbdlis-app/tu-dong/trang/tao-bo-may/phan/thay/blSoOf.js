  // [app] 02/12: số KH điền sẵn trong CSV đợt file KH chưa phải hồ sơ đã có
  // [app] đợt file KH 2959.07498.….DDK / .TBXN: CSV do skill làm điền sẵn số theo mẫu = số SẼ gõ ở bước 1, chưa phải hồ sơ đã có (TB chưa có dấu tiếp nhận
  // nào) – như blSoPlanned của tiện ích 1.22.14; số đã có hồ sơ thì trang từ chối lúc Lưu, bộ máy tìm hồ sơ đó, không nhận lần 2
  const blSoPlanned = (x) => {
    const s = blSt(x);
    if (!x || x.buoc2 || x.buoc4 || x.kieuFile !== 'vy' || s.sbn || s.tn || s.cv || s.ld || s.trk || s.xong || s.tra) return false;
    const k = blSoKey(x.soBienNhan);
    return !!k && k === blSoKey(blSbnPlan(x));
  };
  const blSoOf = (x) => (x ? (blSoPlanned(x) ? '' : blSoKey(x.soBienNhan) || blSoKey(blSt(x).sbn)) : '');
  // (1.22.16) các cách gõ vào ô tìm của trang (trang tìm đúng từng chữ, kể cả dấu cách): số của TB đọc từ VBDLIS (Tiến độ “Bước 2” / “Bước 4”) → đúng chữ
  // trong dữ liệu trước; số “KH2959…” → thử cả “KH 2959…” lẫn “KH2959…”
  const blSoGo = (x) => {
    const k = blSoOf(x);
    if (!/^KH/i.test(k)) return k ? [k] : [];
    const raw = String((x && x.soBienNhan) || '').replace(/\s+/g, ' ').trim().replace(/[.\-]+$/, '');
    const r = blSoKey(raw) === k ? [raw] : [];
    return uniq([...(x.buoc2 || x.buoc4 ? r : []), blSoDisp(k), k, ...r]);
  };
