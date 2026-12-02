  // [app] 02/12: sửa tay cho app (file KH….DDK / .TBXN, câu báo chờ file)
  const blWaitTxt = () => {
    const n = S.data.filter((x) => blSt(x).blWait).length;
    return n ? ` – ${n} TB đang chờ file (thêm file vào thư mục TB rồi bấm “Nạp lại + kiểm tra”)` : '';
  };
