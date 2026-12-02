// @thay host,root,$,pn,render,renderTop,renderScanQ,setResult,updateRunBtn,renderAutoBtn,applyRunLock,stopFlash,osNotify,beep,audioReady,autoKick
  // [app] không có bảng điền (shadow DOM): các hàm vẽ / nút / tiếng của bảng điền không làm gì. host: “bảng còn mở” luôn đúng
  // (msgObserver, các vòng chờ của tiện ích dừng khi bảng bị đóng – app dừng bằng __vtDk.dung)
  const host = { isConnected: true, style: { display: '' }, contains: () => false, getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {} };
  const root = document.createDocumentFragment(); // không nằm trong trang – querySelector… luôn rỗng
  const $ = (s) => root.querySelector(s);
  const pn = document.createElement('div');
  function render() {}
  function renderTop() {}
  function renderScanQ() {}
  function setResult() {}
  function updateRunBtn() {}
  function renderAutoBtn() {}
  function applyRunLock() {}
  function stopFlash() {}
  function osNotify() {}
  function beep() {}
  function audioReady() {}
  function autoKick() {}
