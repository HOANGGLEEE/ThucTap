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
  // [app] 04.12-6 (trang thật 01:17, TB 2711, 2776, 2787, 2790): Giấy tờ đính kèm lưu xong thì file đã ký của TB bị bỏ khỏi hàng chờ (vtFileBo) → khi
  // Lưu kho bị từ chối vì dòng có sẵn bản chưa ký, không còn file để thay. Đưa lại các file của TB này vào hàng chờ (file vẫn nằm trong thư mục TB)
  async function blRequeue(x) {
    const raw = VT_MEM.fileRaw && typeof VT_MEM.fileRaw === 'object' ? VT_MEM.fileRaw : {};
    const list = Array.isArray(raw[String(x && x.tb)]) ? raw[String(x.tb)] : [];
    if (!list.length) return 0;
    const bo = (await rawStore.get('vtFileBo')).vtFileBo || {};
    let n = 0;
    for (const f of list) if (f && f.id != null && bo[String(f.id)]) {
      delete bo[String(f.id)];
      n++;
    }
    if (n) await rawStore.set({ vtFileBo: bo });
    vtNhanFile(raw);
    return n;
  }
