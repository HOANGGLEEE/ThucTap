  // [app] 03/12: lấy của panel.js 1.22.16 (số biên nhận cũ người khác gõ tay)
  // (3) (1.22.16 – hồ sơ tồn đọng cũ, người khác gõ tay) “KH.2959.<tờ>.<thửa>”, “KH2959.<tờ>.<thửa>”, “KH.2959.07498.…”, “KH 2959.07498<tờ>.…” – mã xã khác
  // (5 chữ số, vd. 07777) không nhận; mỗi cách viết là một số riêng (“KH.2959” ≠ “KH2959”), chỉ bỏ qua dấu cách
  // [app] 04/12: nhận cả số gõ sai trên chính VBDLIS (“KH259.07498.43.515”, “KH2959.077498.122.129”, “KH2929.129.176”) – gõ đúng chữ để tìm
  const BL_SO_SRC =
    '(?<!\\d)7498\\d[\\s.\\-]?20\\d{2}[\\s.\\-]?\\d{6}(?!\\d)|[Kk][Hh][\\s.]*2\\d{2,3}\\.(?:0*7+498\\.?\\d|\\d{1,3}\\.\\d)[\\d.\\-]*';
