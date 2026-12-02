  // mục hàng chờ → File để tải lên (null: nội dung đã mất)
  // [app] byte của file nằm trên đĩa của app → File rỗng giữ chỗ (đúng tên), nhớ mã file của app; uploadScanRow đưa file thật bằng vt-tai-len
  const VT_FILE = new WeakMap();
  const vtFileId = (f) => (f && typeof f === 'object' && VT_FILE.get(f)) || '';
  const blBlob = (item) => {
    if (!item || !item.id) return null;
    const f = new File([], item.name || 'file.pdf', { type: item.type || 'application/pdf' });
    VT_FILE.set(f, item.id);
    return f;
  };
