  // [app] bỏ file khỏi hàng chờ (đã đính xong / trang báo chưa ký số): app giữ file trên đĩa → bỏ khỏi hàng chờ trong trang và ghi
  // 'vtFileBo' { fileId: lúc bỏ } (vt-luu-ghi) – batDau sau không đưa lại file đó (trừ khi file mới hơn: luc > lúc bỏ)
  async function unqueueScan(ids) {
    ids = uniq(ids).filter(Boolean);
    if (!ids.length) return;
    const bo = (await rawStore.get('vtFileBo')).vtFileBo || {};
    const now = Date.now();
    ids.forEach((id) => (bo[id] = now));
    const keys = Object.keys(bo).sort((a, b) => bo[b] - bo[a]);
    keys.slice(2000).forEach((k) => delete bo[k]); // giữ 2000 file gần nhất
    await rawStore.set({ vtFileBo: bo });
    S.scanQ = S.scanQ.filter((x) => !ids.includes(x.id));
  }
