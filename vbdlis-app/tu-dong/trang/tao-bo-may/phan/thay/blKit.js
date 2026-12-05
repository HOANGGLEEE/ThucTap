  // ----- Kit K truyền cho 3 tệp bl-buoc*.js: các hàm panel.js (cùng tên) + K.bl (riêng Bắc Lũng) -----
  // [app] chỉ giữ các hàm 3 tệp bl-buoc*.js dùng (K.xxx – đếm 02/12) – bỏ phần Việt Yên / bảng điền (runScan, runTask2, tplChainExtras…).
  // K.PL_HOAN không có (như tiện ích – bl-buoc4.js tự có bản dự phòng)
  function blKit() {
    if (blK) return blK;
    blK = {
      S, act, send, sleep, slowK, waitUntil, pageWorking, pageDialog, readField, fillSec, mustFill, typeInto, setNative, clickPage,
      qtModal, qtRows, qtKindOf, qtSettled, qtTaskCheck, qtTaskLink, tickTask, chooserModal,
      toastsSince, toastOk, toastBad, markStage, setMark, log0, setEvt, needYou, stopNeed, markDirty, digitsOf, norm, esc, uploadScanRow, plNone,
      btnXuLyHoSo, btnLuuHoSo, AUTO_DIALOGS, LHS_DIALOGS, ISO_DIALOGS, LK3_DIALOGS,
      bl: {
        C: BL_C,
        who: blWho,
        soKey: blSoKey,
        soDisp: blSoDisp, // (1.22.8)
        sbnPlan: blSbnPlan, // (1.22.8) số biên nhận theo mẫu KH 2959.07498.<tờ>.<thửa>-…
        sbnUsed: SBN_USED, // hộp “Số biên nhận … đã được sử dụng cho hồ sơ khác”
        soOf: blSoOf,
        soHere: blSoHere, // (1.22.27) số của hồ sơ đang mở, đọc chắc (như trước khi Chuyển tiếp)
        tbOfSo: blTbOfSo,
        readSo: blReadSo,
        captureSo: blCaptureSo,
        thon: blThon,
        openDossier: blOpenDossier,
        forward: blForward,
        xacNhan: blXacNhan, // [app] “Chạy có xác nhận”
        kiemThua: blKiemThua, // [app] 03/12: hỏi trang thửa đã tồn tại chưa
        hoan: blHoan, // [app] 03/12: ⏸ ngay với lý do, không tính là lỗi
        wait: (msg) => {
          const e = new Error(String(msg || 'thiếu file'));
          e.blWait = true;
          return e;
        },
        scanRows, // [app] 02/12: dòng của bảng Hồ sơ quét (TB kieuFile 'vy')
        fileTB: blFileTB,
        filesSigned: blFilesSigned,
        blob: blBlob,
        unqueue: blUnqueue,
        requeue: blRequeue, // [app] 04.12-6
      },
    };
    return blK;
  }
