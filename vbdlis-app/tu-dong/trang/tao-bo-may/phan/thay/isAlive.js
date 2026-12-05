  // [app] tiện ích: còn kết nối chrome.runtime (tiện ích chưa bị tải lại). App: còn kênh nối (shim của app đặt chrome.runtime.sendMessage)
  const isAlive = () => {
    try {
      return !!(window.chrome && chrome.runtime && typeof chrome.runtime.sendMessage === 'function');
    } catch (e) {
      return false;
    }
  };
