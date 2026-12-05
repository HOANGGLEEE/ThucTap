  // các dòng “đang được chọn”: dòng có dấu ở mức cao nhất trong bảng (không dòng nào có dấu → [])
  // [app] 04.12-13 (trang thật 07:07, TB 2432 / 2448 – chuyển bước 5): bảng người nhận #gridUser của VBDLIS có CSS “tr:hover .chkSelect hiện, .stt ẩn” →
  // dòng đang có CHUỘT nằm trên (bgi.thaoptp_baclung) trông y như dòng đã chọn (mức 3) → app tưởng 2 dòng được chọn, không Thực thi. Mã trang: bấm dòng = chỉ
  // một dòng mang lớp “selectUser”, nút Thực thi lấy người nhận ở “#gridUser tbody .selectUser” → ở bảng này lớp selectUser là dấu chọn thật (bỏ hiệu ứng rê chuột)
  const markedRows = (rows) => {
    if (rows.length && rows.every((r) => r.tr && r.tr.closest && r.tr.closest('#gridUser'))) return rows.filter((r) => /(^|\s)selectUser(\s|$)/.test(r.tr.className || ''));
    const t = rows.map((r) => rowMarkTier(r.tr));
    const top = Math.max(0, ...t);
    return top ? rows.filter((r, i) => t[i] === top) : [];
  };
