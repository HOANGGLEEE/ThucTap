# VBDLIS Tự Động – app (bản đang làm)

App riêng trên Windows để nhập hồ sơ đất **Phường Việt Yên** và **Xã Bắc Lũng** vào VBDLIS (https://bgi.mplis.gov.vn/) từ file dữ liệu +
thư mục TB, **không cần cài extension**: app tự mở nhiều Chrome chạy song song và điều khiển trang qua cổng gỡ lỗi của Chrome (CDP), có
bảng điều khiển riêng: tổng quan, các Chrome đang chạy, kiểm dữ liệu trước khi chạy, bảng TB, nhật ký, thời gian còn lại.

- **Đăng nhập, mật khẩu, captcha: bạn tự làm** trong cửa sổ Chrome của từng luồng. App không lưu, không gõ mật khẩu, không giải
  captcha – gặp captcha / hết phiên thì luồng đó dừng, bảng điều khiển báo (kèm tiếng), bạn làm xong app tự chạy tiếp.
- Thao tác trong trang dùng lại phần đã chạy ổn trên trang thật (chép vào app: `tu-dong/trang/`): Phường Việt Yên chạy **nguyên bảng
  điền của tiện ích** trong từng cửa sổ (tab Trường, ⚡ Soát loạt, tạm hoãn, làm tiếp… như cũ), Xã Bắc Lũng chạy bộ máy Bắc Lũng.

## App hơn extension ở chỗ nào

| | Extension | App |
|---|---|---|
| Số Chrome cùng lúc | 1 tab chạy 🤖 | tới **20** Chrome, thêm / bớt cả lúc đang chạy |
| Chia việc | – | tự chia TB, các TB **cùng một người** luôn đi cùng một Chrome |
| Lãnh đạo | đổi vai trò, đổi tài khoản | chạy luôn **một Chrome Lãnh đạo** song song với các Chrome chuyên viên |
| File quét | thả tay vào hàng chờ | đọc thẳng từ thư mục TB |
| Dữ liệu sai | gặp mới biết | kiểm trước khi chạy (mã P01…P45) |
| Chrome / máy tắt ngang | mở lại tab, bật 🤖 | mở lại app, bấm ▶ Chạy → làm tiếp từ chỗ dở |

## Cần có trên máy

- Windows 10 / 11, **Google Chrome** đã cài (không có thì dùng Edge), **Node.js** (máy này đã có; máy khác cài bản LTS từ nodejs.org).
- RAM: mỗi Chrome VBDLIS khoảng 0,6 GB – bảng điều khiển ghi sẵn RAM trống và mở thêm được khoảng mấy Chrome.

## Mở app

Bấm đúp **`VBDLIS Tự Động.exe`** → cửa sổ **VBDLIS Tự Động** (bảng điều khiển). Muốn ghim taskbar: bấm phải file exe →
*Show more options* → *Pin to taskbar*. App đang mở mà bấm lần nữa → chỉ mở lại cửa sổ bảng điều khiển.

## Gửi cho người khác dùng

- Gửi **cả thư mục `vbdlis-app`** (nén ZIP), không gửi riêng file exe. Máy nhận: Windows 10 / 11, Chrome, **Node.js LTS (từ bản 22)**; giải nén ra
  thư mục thường rồi mở exe (Windows cảnh báo vì exe không có chữ ký số: *More info* → *Run anyway*).
- Người nhận tự điền tài khoản, tự đăng nhập, chọn dữ liệu của họ. **Chia TB rõ ràng**: hai máy không biết tiến độ của nhau, làm cùng một TB có
  thể tiếp nhận trùng hồ sơ.
- **Không gửi `%USERPROFILE%\VBDLIS-App`** (phiên đăng nhập, dữ liệu cá nhân). Chế độ **Thử** cần thư mục `vbdlis-dien-nhanh	est` cạnh `vbdlis-app`.

## Làm một đợt

1. **Xã/Phường** (đầu cửa sổ): chọn Phường Việt Yên hoặc Xã Bắc Lũng. Mỗi nơi có dữ liệu, tài khoản, tiến độ và cửa sổ Chrome riêng;
   đổi qua lại không mất gì (không đổi được lúc đang chạy).
2. **Cài đặt** (lần đầu): tài khoản chuyên viên, tài khoản lãnh đạo (chỉ tên đăng nhập), chế độ **Thật** (trang VBDLIS) hoặc **Thử**
   (trang giả lập trên máy). Việt Yên có thêm ô **Tự Kết ISO** (mặc định tắt: tới bước Kết ISO thì chờ bạn làm).
3. **Dữ liệu → Chọn file…**: `du-lieu.csv` do skill tạo (hoặc .xlsx cùng cột TB, Dòng, Họ tên…). **Thư mục TB → Chọn thư mục…**:
   - Phường Việt Yên: thư mục chứa các thư mục `TB <số>` có `KH 2959.07777.….DDK.pdf` và `….TBXN.pdf`;
   - Xã Bắc Lũng, đợt làm như Việt Yên (từ 02/12): thư mục chứa các thư mục `TB <số>` có `KH 2959.07498.….DDK.pdf` và `….TBXN.pdf` →
     **bước 1 không tải file, bước 4 chỉ tải DDK + TBXN vào Lưu kho** (Giấy tờ đính kèm chỉ tích “Đã xử lý”). Các việc khác vẫn cách Bắc Lũng:
     Hộ gia đình – chủ hộ, lấy số thứ tự, mở lại đơn ở bước 4, tự Kết ISO, chuyển bước 5 là ✓;
   - Xã Bắc Lũng, đợt cũ: `dinh-file` của skill hoặc thư mục gốc theo người (`TBT <tờ>_<thửa>.pdf`, `DDK.pdf`, `DDK <tờ>_<thửa>.pdf`) → như cũ
     (bước 1 tải TB đã ký của thửa đầu, bước 4 thêm dòng ĐƠN ĐĂNG KÝ, GIẤY TỜ, THÔNG BÁO THỬA). App tự nhận kiểu theo tên file của từng TB.
4. App kiểm dữ liệu (mã **P01…P45**): **× lỗi cứng** (TB đó không chạy tới khi sửa), **≈ chuẩn hoá** (app tự sửa), **▲ cảnh báo**
   (vẫn chạy, nên xem). TB thiếu file vẫn làm các bước không cần file, tới bước cần file thì **chờ file**: thêm file vào thư mục rồi bấm
   **Nạp lại + kiểm tra**. File `KH 2959.07498…` chưa ký số chỉ cảnh báo (P12); VBDLIS không nhận thì TB chờ bản đã ký.
5. **Đang dở bên tiện ích** (Việt Yên): tiện ích ☰ Tiến độ → lưu file `tien-do-vbdlis-….json` → app **Nạp tiến độ từ tiện ích…** → app làm
   tiếp từ chỗ đó, nhận cả mẫu tab Trường. Chỉ bổ sung TB app chưa có dấu, không đè phần app đã làm.
6. **Cửa sổ Chrome chạy cùng lúc**: bấm **Thêm Chrome** (hoặc − / + / gõ số rồi **Mở tất cả**) → mỗi Chrome một cửa sổ, hồ sơ riêng:
   **đăng nhập VBDLIS** trong từng cửa sổ → chấm xanh = sẵn sàng. Mỗi cửa sổ chỉ để **1 tab VBDLIS**.
   - Ô **Chuyên viên / Lãnh đạo** của từng luồng: luồng Lãnh đạo đăng nhập tài khoản lãnh đạo, tự ký duyệt và chuyển bước 4; mỗi đơn vị chỉ
     một luồng Lãnh đạo; luồng này chạy tới khi bạn bấm dừng (không cần file dữ liệu).
   - **Xếp cửa sổ** = xếp Chrome các luồng trên màn hình (giữ đủ rộng cho trang VBDLIS, nhiều quá thì xếp so le).
7. **▶ Chạy**: các luồng chia đều TB, luồng nào rảnh nhận TB tiếp theo. Đang chạy vẫn thêm được Chrome: đăng nhập xong là vào làm cùng;
   Chrome lỡ đóng thì bấm **Mở** ở luồng đó.
   - **‖ Tạm dừng / ▶ Tiếp tục**; **■ Dừng an toàn**: các luồng làm xong việc đang dở rồi dừng; bấm lần nữa
     (**■ Dừng ngay**) = dừng ở thao tác kế tiếp. App / máy tắt ngang: mở lại, bấm ▶ Chạy → làm tiếp từ chỗ dở (◐ Đang dở).
   - Bắc Lũng: TB app tự ⏸ vì vướng một bước được **thử lại một lần** khi hết việc khác (Việt Yên: bảng điền tự thử lại như tiện ích).
   - **Cầu dao**: quá N lỗi liên tiếp (Cài đặt) thì tự tạm dừng mọi luồng.
   - Bảng TB, bấm phải một dòng: **▶ Làm tiếp** (bỏ tạm hoãn, giữ phần đã làm), **○ Làm lại từ bước 1** (xóa lịch sử), **✓ Xong**,
     **▲ Cần kiểm tra tay**, **🖼 Xem ảnh lúc lỗi**. Việt Yên đổi được cả lúc đang chạy (trừ TB đang làm).
   - **Xuất kết quả** → `ket-qua-chay <ngày giờ>.csv` cạnh file dữ liệu (số TB, số biên nhận, trạng thái, lỗi – không có tên, số giấy tờ).
   - Luồng cần bạn (captcha, hộp hỏi lạ, hết phiên) → cửa sổ Chrome của luồng đó tự hiện ra.

**Lưu ý nhiều Chrome**: các Chrome chuyên viên của một đơn vị dùng **chung một tài khoản** (tài khoản trong Cài đặt – app không chạy nhầm
tài khoản khác). Chưa thử trên trang thật xem VBDLIS có cho một tài khoản mở ở nhiều cửa sổ không: nếu cửa sổ này đăng nhập làm cửa sổ kia bị
đăng xuất thì chỉ để 1 Chrome chuyên viên + 1 Chrome Lãnh đạo. Không chạy cùng lúc với extension trên cùng các TB.
**Luồng Lãnh đạo** ký duyệt mọi hồ sơ đang ở bước 3 trong danh sách của tài khoản lãnh đạo (như vai trò Lãnh đạo của extension) – chỉ bật khi
bạn muốn vậy.

## Dữ liệu của app

`%USERPROFILE%\VBDLIS-App\` (ngoài repo, không vào git):

- `luong\L1`, `luong\L2`… (Chrome Bắc Lũng), `luong\VY-L1`… (Chrome Việt Yên) – phiên đăng nhập; `bang-dieu-khien\` – cửa sổ bảng điều khiển;
- `tu-dong\cai-dat.json`; `tu-dong\trang-thai.json` (tiến độ Bắc Lũng), `tu-dong\trang-thai-vy.json` (tiến độ Việt Yên);
- `tu-dong\bang-chung.json` (mẫu tab Trường, số hồ sơ lãnh đạo ký mỗi ngày – dùng chung mọi Chrome), `tu-dong\kho-*.json` (con trỏ từng luồng),
  `tu-dong\file-them\` (file bạn thả tay vào bảng điền);
- `tu-dong\nhat-ky\<ngày>.log` (đã che tên, số giấy tờ), `tu-dong\anh-loi\` (ảnh trang lúc TB vướng, **có tên người**, tự xóa sau 14 ngày),
  `tu-dong\pdf-ky.json` (nhớ file PDF nào đã ký).

**Có dữ liệu cá nhân – không gửi, không chép lên mạng.**

## Tệp trong thư mục

| Tệp | Việc |
|---|---|
| `VBDLIS Tự Động.exe` | mở app (chạy `tu-dong\main.js` bằng Node, ẩn); biên dịch lại: `tu-dong\tao-exe.ps1` |
| `icon\*` | biểu tượng: sửa `icon.svg` / `icon-nho.svg` → `python icon\tao-icon.py` → `tu-dong\tao-exe.ps1` |
| `tu-dong\main.js`, `tu-dong\lib\*` | lõi app: máy chủ nội bộ cho bảng điều khiển (127.0.0.1, có mã bí mật), các luồng Chrome (CDP), hàng chờ TB |
| `tu-dong\lib\du-lieu.js`, `du-lieu-vy.js` | nạp + kiểm dữ liệu Bắc Lũng / Việt Yên |
| `tu-dong\lib\quy-trinh\bac-lung.js` | điều phối quy trình Xã Bắc Lũng (chuyên viên) |
| `tu-dong\lib\quy-trinh\viet-yen.js`, `bang-dien.js` | Phường Việt Yên + luồng Lãnh đạo: chạy bảng điền trong cửa sổ, thay bộ nhớ của tiện ích bằng app |
| `tu-dong\trang\*` | mã chạy trong trang VBDLIS. `bang-dien.js` tạo từ `vbdlis-dien-nhanh\panel.js`: sửa tiện ích xong chạy lại `node tu-dong\trang\tao-bang-dien.js` |
| `tu-dong\giao-dien\*` | cửa sổ bảng điều khiển |

## Thử app (cho người sửa mã)

Biến môi trường `VBDLIS_APP_GOC=<thư mục>` đổi thư mục dữ liệu của app, `VBDLIS_APP_CONG=<cổng>` giữ cố định cổng (trang giả lập lưu hồ sơ
theo cổng) → thử ở chế độ **Thử** mà không đụng cài đặt, tiến độ thật: `node tu-dong\main.js --khong-mo-bang`. Chỉ dùng dữ liệu bịa.
Không đổi `USERPROFILE` (Chrome sẽ không mở cổng điều khiển).

Đã chạy thử trên trang giả lập (02/12), dữ liệu bịa:

- Phường Việt Yên: 4 TB với 2 và 4 Chrome chuyên viên + 1 Chrome Lãnh đạo, từ tiếp nhận tới Trả hồ sơ (✓ 4/4; Lãnh đạo ký 3 hồ sơ); 9 TB với tạm dừng,
  thêm Chrome giữa chừng, đóng Chrome đột ngột rồi mở lại, đổi trạng thái tay; tắt ngang app rồi mở lại làm tiếp; nạp tiến độ của tiện ích;
  “Tự Kết ISO” tắt → app không bấm Kết ISO.
- Xã Bắc Lũng: 4 TB với 2 Chrome chuyên viên (✓ 4/4), xen tạm dừng, tắt ngang app, F5, dừng an toàn, dừng ngay đúng lúc trang đang hỏi Kết ISO; luồng Lãnh đạo ký 3/3 hồ sơ.
- Xã Bắc Lũng, file `KH 2959.07498.….DDK / .TBXN`: 4 TB với 2 Chrome (✓ 4/4, mỗi hồ sơ đúng một hồ sơ quét có DDK + TBXN); TB thiếu TBXN và TB có
  file chưa ký số → chờ file, bổ sung rồi **Nạp lại + kiểm tra** thì làm tiếp; tắt ngang app, F5, dừng ngay lúc đang thêm dòng / Cập nhật hồ sơ quét.
  Trang giả lập ghi “bẫy” cho hai việc cố ý khác video cũ (bước 1 không có dòng giấy tờ, bấm “Thêm tập tin”) – không có bẫy nào khác.
- Bấm nhanh Thêm / Bớt Chrome: ra đúng số cửa sổ, bớt luồng lúc Chrome đang mở thì cửa sổ đó đóng lại.

**Chưa chạy trên VBDLIS thật.**
