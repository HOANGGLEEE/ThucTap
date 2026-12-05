  // [app] dòng thông báo ngắn của bảng điền → nhật ký app (vt-nhat-ky 'tin' / 'canh'); câu giống câu trước thì không gửi lại
  let statusLast = '';
  function setStatus(text, bad) {
    const t = String(text || '');
    if (!t || t === statusLast) return;
    statusLast = t;
    vtLog(bad ? 'canh' : 'tin', t);
  }
