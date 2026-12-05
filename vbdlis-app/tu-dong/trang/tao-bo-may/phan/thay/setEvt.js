  // [app] dòng báo sự kiện của bảng điền (HTML) → nhật ký app
  function setEvt(html, warn) {
    if (html) vtLog(warn ? 'canh' : 'tin', html);
  }
