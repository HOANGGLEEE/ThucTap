  // [app] 04.12-18 (bạn 04/12 09:0x, ảnh: Tìm nâng cao theo tên ra 1 hồ sơ ở “2. Chuyên viên” mà 🤖 bỏ đi – “ra đây nhưng nó lại bỏ đi”): dòng danh sách ở
  // bước 1, 2 hoặc 4 đều nhận được (blAdopt: bước 1 / 2 chỉ đọc khung “Thông tin hồ sơ”, đúng TB thì ghi số + đổi TB về bước đó, 🤖 làm tiếp như thường);
  // TB Bước 2 chưa có số (không có số để mở hồ sơ) cũng là TB chờ nhận – tìm theo số mẫu + tên như TB bước 4, tìm đủ 5 lần không thấy → ⏸
  const blChoNhan2 = (x) => {
    const s = blSt(x);
    return !!s.cv && !s.ld && !s.hoan;
  };
  const blNhanStep = (r) => [1, 2, 4].includes(stepNo(r.stepText));
  const blAdoptTbs = () => S.data.filter((x) => !blSoOf(x) && (blSt(x).ld || blChoNhan2(x)) && !blSkip(x) && !blDone(x) && !S.autoHold.has(String(x.tb)));
