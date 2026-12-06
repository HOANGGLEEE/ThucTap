# VBDLIS Tự Động – app (bản đang làm)

App riêng trên Windows để nhập hồ sơ đất **Phường Việt Yên** và **Xã Bắc Lũng** vào VBDLIS (https://bgi.mplis.gov.vn/) từ file dữ liệu +
thư mục TB, **không cần cài extension**: app tự mở nhiều Chrome chạy song song và điều khiển trang qua cổng gỡ lỗi của Chrome (CDP), có
bảng điều khiển riêng: ba bước Dữ liệu → Cửa sổ Chrome → Chạy, bản đồ TB, kiểm dữ liệu trước khi chạy, nhật ký, thời gian còn lại.

- **CAPTCHA kéo mảnh ghép đã tích hợp**: khi luồng đang chạy và **Tự giải CAPTCHA kéo** bật (mặc định), app tự phát hiện, chờ ảnh ổn định rồi thử kéo.
  CAPTCHA loại khác hoặc chưa xử lý được vẫn chờ bạn; app chỉ tiếp tục quy trình khi điều kiện xác thực hiện có của trang đã được giải quyết.
- **Đăng nhập và mật khẩu: bạn tự làm** trong cửa sổ Chrome của từng luồng. App không lưu hay gõ hộ mật khẩu. Hết phiên thì luồng chờ bạn đăng nhập lại.
- Thao tác trong trang dùng lại phần đã chạy ổn trên trang thật (chép vào app: `tu-dong/trang/`): Phường Việt Yên chạy **nguyên bảng
  điền của tiện ích** trong từng cửa sổ (tab Trường, ⚡ Soát loạt, tạm hoãn, làm tiếp… như cũ). Xã Bắc Lũng: đợt có file `KH 2959.07498…` chạy **cùng bảng điền
  đó, giống hệt Việt Yên** (03/12); đợt cũ và hồ sơ tồn đọng chạy bộ máy Bắc Lũng.

## App hơn extension ở chỗ nào

| | Extension | App |
|---|---|---|
| Số Chrome cùng lúc | 1 tab chạy 🤖 | tới **20** Chrome, thêm / bớt cả lúc đang chạy |
| Chia việc | – | tự chia TB, các TB **cùng một người** luôn đi cùng một Chrome |
| Lãnh đạo | đổi vai trò, đổi tài khoản | chạy luôn **một Chrome Lãnh đạo** song song với các Chrome chuyên viên |
| File quét | thả tay vào hàng chờ | đọc thẳng từ thư mục TB |
| Nút quan trọng | bấm luôn | tự bấm; muốn duyệt từng nút thì bật **Chạy có xác nhận** |
| Không ai trả lời | đứng chờ | tự tải lại trang, làm tiếp; kẹt cùng chỗ 3 lần thì ⏸, làm TB khác; hết giờ nghỉ tự chạy tiếp |
| Dữ liệu sai | gặp mới biết | kiểm trước khi chạy (mã P01…P45) |
| Mất file tiến độ | – | có bản sao, tự lấy lại; không chắc thì không cho chạy (khỏi tiếp nhận trùng) |
| Chrome / máy tắt ngang | mở lại tab, bật 🤖 | mở lại app, bấm Chạy → làm tiếp từ chỗ dở |
| Có bản mới | phải ↻ tiện ích + F5 | tự khởi động lại, Chrome vẫn mở, giữ đăng nhập |

## CAPTCHA kéo tích hợp

- Không cần cài thêm extension. Mở app bằng **`VBDLIS Tự Động.exe`** như trước, mở Chrome của các luồng, đăng nhập và bấm **Chạy**.
- Công tắc **Tự giải CAPTCHA kéo** ở bước **3 Chạy** được bật mặc định và được ghi nhớ. Có thể tắt/bật ngay cả khi app đang chạy.
  Trong **Cài đặt → Cách chạy** cũng có cùng lựa chọn; lưu các cài đặt chung khi app đã dừng.
- Trạng thái CAPTCHA hiện dưới từng luồng L1, L2… khi có CAPTCHA, có lỗi hoặc vừa thử xử lý. Rê chuột lên dòng này để đọc đầy đủ thông báo.
  Dòng đã gửi thao tác hoặc hộp đã đóng không tự được tính là website xác thực thành công.
- Bộ giải hỗ trợ thanh kéo mảnh ghép hai canvas của VBDLIS; không xử lý ô reCAPTCHA / bài chọn ảnh khác. Chưa xử lý được thì luồng vẫn chờ bạn
  theo cơ chế sẵn có; bạn có thể tắt công tắc rồi tự kéo trong cửa sổ Chrome. Đăng nhập vẫn do bạn thực hiện.
- Mỗi ảnh chỉ được thử theo giới hạn của bộ theo dõi; không tự kéo lặp liên tục cùng ảnh. Khi bạn thao tác trong cửa sổ hoặc luồng bị tạm dừng,
  bộ giải dừng lượt đang kéo. App, Chrome và tab phải còn hoạt động để tiếp tục theo dõi; đây không phải dịch vụ chạy trên máy chủ.
- Nếu đã cài **CART3R Slider CAPTCHA** riêng, **tắt tự động của tiện ích trên website này** trước khi dùng bộ giải của app, tránh hai bộ kéo cùng lúc.

**Cập nhật từ gói app cũ:**

1. Dừng công việc đang chạy, vào **Cài đặt → Thoát app**. Chỉ đóng cửa sổ bảng điều khiển chưa chắc đã tắt tiến trình app.
2. Giải nén gói mới, chép nội dung thư mục **`vbdlis-app`** đè vào đúng thư mục mã app đang dùng. Giữ đầy đủ thư mục `tu-dong` cạnh file exe.
3. Mở lại **`VBDLIS Tự Động.exe`**. File khởi động được giữ nguyên; không phải tạo hoặc cài một tiện ích mới.
4. Kiểm tra công tắc **Tự giải CAPTCHA kéo** bật rồi chạy luồng như trước. Nếu đang có tiện ích CART3R riêng, tắt tự động của tiện ích đó.

Dữ liệu chạy, tiến độ và hồ sơ Chrome vẫn ở `%USERPROFILE%\VBDLIS-App`, tách khỏi thư mục mã app.
Bản tích hợp được kiểm tra bằng mã và mô hình; chưa xác nhận tỷ lệ giải thành công trên website thực tế.

## Cần có trên máy

- Windows 10 / 11, **Google Chrome** đã cài (không có thì dùng Edge), **Node.js** (máy này đã có; máy khác cài bản LTS từ nodejs.org).
- RAM: mỗi Chrome VBDLIS khoảng 0,6 GB – bảng điều khiển ghi sẵn RAM trống và mở thêm được khoảng mấy Chrome.

## Mở app

Bấm đúp **`VBDLIS Tự Động.exe`** → cửa sổ **VBDLIS Tự Động** (bảng điều khiển). Muốn ghim taskbar: bấm phải file exe →
*Show more options* → *Pin to taskbar*. App đang mở mà bấm lần nữa → chỉ mở lại cửa sổ bảng điều khiển.

**Tự cập nhật** (03/12): app nạp mã một lần lúc mở. Sửa mã xong và đổi số trong `tu-dong\phien-ban.json` thì app đang mở hiện thanh xanh **Có bản app mới**:

- không chạy gì và bạn không thao tác 20 giây → app tự khởi động lại; bảng điều khiển tự nối lại, cửa sổ Chrome và tiến độ giữ nguyên;
- đang chạy → chờ hết lượt. Muốn đổi luôn: bấm **Cập nhật ngay** → các luồng làm xong bước đang dở, app khởi động lại rồi **tự chạy tiếp**;
- bản mới lỗi (không nạp được) → giữ bản đang chạy, ghi vào nhật ký, 2 phút sau thử lại.

App mở từ trước 03/12 ~09:50 chưa có phần này: bấm **Thoát app** (trang Cài đặt; chỉ đóng cửa sổ thì bản cũ còn chạy ngầm 5 phút) rồi mở lại exe một lần. Số bản đang chạy ghi cạnh tên app (nhãn **Bản …**, màu vàng khi trên máy đã có bản mới hơn);
bấm nhãn đó sang trang Cài đặt: bản này có gì, app mở bản này lúc nào. App chỉ xem tệp trên máy này, không tải gì từ mạng.

## Gửi cho người khác dùng

- Gửi **cả thư mục `vbdlis-app`** (nén ZIP), không gửi riêng file exe. Máy nhận: Windows 10 / 11, Chrome, **Node.js LTS (từ bản 22)**; giải nén ra
  thư mục thường rồi mở exe (Windows cảnh báo vì exe không có chữ ký số: *More info* → *Run anyway*).
- Người nhận tự điền tài khoản, tự đăng nhập, chọn dữ liệu của họ. **Chia TB rõ ràng**: hai máy không biết tiến độ của nhau, làm cùng một TB có
  thể tiếp nhận trùng hồ sơ.
- **Không gửi `%USERPROFILE%\VBDLIS-App`** (phiên đăng nhập, dữ liệu cá nhân). Chế độ **Thử** cần thư mục `vbdlis-dien-nhanh\test` cạnh `vbdlis-app`.

## Bảng điều khiển

- **Bên trái, ba bước**: **1 Dữ liệu** → **2 Cửa sổ Chrome** → **3 Chạy**, luôn có ở mọi trang. Bước nên làm tiếp có viền xanh và nút màu; bước xong có dấu tích.
- **Bên phải, trang Điều khiển**: câu trạng thái, số TB đã xong, **bản đồ TB** (mỗi TB một ô như thửa đất, màu theo bước), hàng lọc **Bước 1 … Bước 5, Xong, Tạm hoãn** kèm số TB (bấm một mục = chỉ
  xem các TB đó), bảng TB, nhật ký (bấm để gập / mở).
- **Bấm một ô hoặc một dòng TB** → ngăn chi tiết: trạng thái, vấn đề, người nộp, chủ, thửa, file, các nút Đổi trạng thái / Làm tiếp / Xem ảnh lúc lỗi.
  **Esc** = đóng ngăn. Nút **⋯** cuối dòng hoặc bấm phải = cùng các việc đó.
- **Thanh vàng phía trên** = luồng cần bạn (CAPTCHA chưa xử lý được, hết phiên, câu hỏi xác nhận). **Thanh đỏ** = app chưa cho chạy.
- Trang **Dữ liệu** (lỗi và cảnh báo P01…P45, dữ liệu từng TB), **Nhật ký** (lọc “Cần chú ý”, tìm chữ), **Cài đặt**. Sáng / tối theo Windows.

## Trạng thái TB: Bước 1 → Bước 5 (03/12)

Trạng thái = bước của hồ sơ trên VBDLIS, **TB đang ở bước nào thì app làm từ bước đó** (cả hai đơn vị):

| Trạng thái | App làm gì |
|---|---|
| **Bước 1 – Tiếp nhận** | tiếp nhận hồ sơ, chuyển chuyên viên |
| **Bước 2 – Nhập đơn** | mở hồ sơ theo Số biên nhận, nhập đơn, chuyển lãnh đạo |
| **Bước 3 – Chờ lãnh đạo** | chờ lãnh đạo ký và trả về (có luồng Lãnh đạo thì app tự ký), xem lại danh sách theo lượt |
| **Bước 4 – Hoàn tất hồ sơ** | làm 5 tác vụ, Kết ISO, chuyển Trả kết quả |
| **Bước 5 – Trả kết quả** | mở lại hồ sơ, Trả hồ sơ |
| **Xong** | đã Trả hồ sơ, không làm gì nữa |
| **Tạm hoãn** | app không làm TB này; nhớ đang ở bước mấy |

- Nhãn nhỏ kèm theo (góc màu của ô trên bản đồ): **Đang làm**, **Chờ bạn**, **Chờ file**, **Lỗi lúc chạy**, **Lỗi dữ liệu**.
- **Màn hình VBDLIS luôn đúng hơn**: app mở hồ sơ ra thấy bước khác thì đổi trạng thái theo VBDLIS rồi làm bước đó.
- **Đổi tay**: bấm phải TB (hoặc **⋯**, **Đổi trạng thái**) → chọn bước. Tích nhiều TB rồi bấm phải một TB trong số đó = đổi cả loạt. Bước 2–5 cần Số biên nhận của hồ sơ trên
  VBDLIS. **Bước 1 = xóa lịch sử và tiếp nhận mới** (app hỏi lại) – hồ sơ đã có trên VBDLIS mà đặt Bước 1 thì bị trùng.
- **Cột Tiến độ** của `du-lieu.csv` nhận `Bước 1`…`Bước 5` (chữ của tiện ích hoặc tự ghi), `Xong`, `Tạm hoãn`: nạp vào là TB hiện đúng bước. Việc app đã làm thì app nhớ, file không đè.
- **Xuất Excel** ghi cột Trạng thái (Bước N), Kết quả, Việc đang dở, lý do.

## Làm một đợt

1. **Xã/Phường** (đầu cửa sổ): chọn Phường Việt Yên hoặc Xã Bắc Lũng. Mỗi nơi có dữ liệu, tài khoản, tiến độ và cửa sổ Chrome riêng;
   đổi qua lại không mất gì (không đổi được lúc đang chạy).
2. **Cài đặt** (lần đầu): tài khoản chuyên viên, tài khoản lãnh đạo (chỉ tên đăng nhập), chế độ **Thật** (trang VBDLIS) hoặc **Thử**
   (trang giả lập trên máy). App **luôn tự Kết ISO** ở cả hai đơn vị (02/12, không còn ô bật / tắt).
3. **Bước 1 – Chọn file**: `du-lieu.csv` do skill tạo (hoặc .xlsx cùng cột TB, Dòng, Họ tên…). **Chọn thư mục** (đã chọn rồi thì nút là **Đổi**):
   - Phường Việt Yên: thư mục chứa các thư mục `TB <số>` có `KH 2959.07777.….DDK.pdf` và `….TBXN.pdf`;
   - Xã Bắc Lũng, đợt làm như Việt Yên: thư mục chứa các thư mục `TB <số>` có `KH 2959.07498.….DDK.pdf` và `….TBXN.pdf` → **giống hệt Việt Yên cả 5 bước**
     (03/12 – bạn: “để giống hệt Việt Yên đi”): bước 1 thêm thửa đầu, không tải file; bước 2 nhập **mọi chủ dạng Cá nhân**, không lấy số thứ tự; bước 4 cập nhật
     pháp lý, Lưu kho DDK + TBXN, Kết ISO, không mở lại đơn; bước 5 bấm **Trả hồ sơ** mới ✓. Khác Việt Yên đúng mấy chỗ: số `KH 2959.07498.…`, tên Phường/Xã, Thời hạn /
     Nguồn gốc để trống thì lấy giá trị của Bắc Lũng, đất ở giữ **ONT** (xã, không đổi ODT), Thời hạn / Nguồn gốc đất ở điền đúng như file;
   - Xã Bắc Lũng, đợt cũ: `dinh-file` của skill hoặc thư mục gốc theo người (`TBT <tờ>_<thửa>.pdf`, `DDK.pdf`, `DDK <tờ>_<thửa>.pdf`) → như cũ
     (Hộ gia đình – chủ hộ, bước 1 tải TB đã ký của thửa đầu, bước 4 thêm dòng ĐƠN ĐĂNG KÝ, GIẤY TỜ, THÔNG BÁO THỬA, làm xong tác vụ mới tích “Đã xử lý”, bước 5 bấm **Trả hồ sơ** mới ✓). File giấy tờ (CCCD) để riêng thì đặt tên
     `CHUACOGIAY_07498_<tờ>_<thửa đầu>-GT_signed.pdf` → dòng GIẤY TỜ; không có thì dùng lại file đơn. App tự nhận cách làm của
     **từng TB**; một đợt có cả hai loại vẫn chạy được. TB đã làm dở theo cách nào thì giữ cách đó tới khi bạn đặt lại Bước 1. Hồ sơ đã có trên VBDLIS mang số kiểu khác
     (15 chữ số, `KH.2959.…`) luôn theo cách cũ;
   - File dữ liệu và thư mục TB nằm **chung một thư mục**: bấm **Chọn thư mục đợt** là đủ (app lấy `du-lieu.csv` trong thư mục đó hoặc thư mục con một cấp; Bắc Lũng
     có `dinh-file` thì dùng `dinh-file`). Nhiều file dữ liệu ngang nhau thì app không đoán, báo tên để bạn chọn tay.
   - Xã Bắc Lũng, **hồ sơ tồn đọng đã có trên VBDLIS**: ghi ở cột Tiến độ, app không tiếp nhận lại –
     `Bước 2 – đã tiếp nhận (nhập đơn)` → làm từ nhập đơn (bắt buộc có Số biên nhận, thiếu thì P31 chặn TB đó);
     `◐ Bước 4 – hồ sơ đã có trên VBDLIS` → làm từ bước 4; `Bước 5` → chỉ Trả hồ sơ; `○ Chưa xong – làm từ bước 1` → tiếp nhận. Cột Số biên nhận ghi **đúng từng chữ như trên VBDLIS**,
     nhận cả số cũ gõ tay (`KH.2959.41.101`, `KH2959.42.17`); tìm không thấy thì app thử cách viết khác của cùng số. Đơn bước 4 trống hẳn → coi như đã cập nhật
     pháp lý, bỏ qua phần đơn; đơn có đúng chủ mà thiếu thửa → thêm thửa.
4. App kiểm dữ liệu (mã **P01…P45**): **lỗi cứng** (TB đó không chạy tới khi sửa), **chuẩn hoá** (app tự sửa), **cảnh báo**
   (vẫn chạy, nên xem) – bấm dòng tóm tắt ở bước 1 để mở trang Dữ liệu. TB thiếu file vẫn làm các bước không cần file, tới bước cần file thì **chờ file**: thêm file vào thư mục rồi bấm
   **Nạp lại**. File `KH 2959.07498…` chưa ký số chỉ cảnh báo (P12); VBDLIS không nhận thì TB chờ bản đã ký.
5. **Đang dở bên tiện ích** (Việt Yên): tiện ích ☰ Tiến độ → lưu file `tien-do-vbdlis-….json` → app **Nạp tiến độ từ tiện ích** → app làm
   tiếp từ chỗ đó, nhận cả mẫu tab Trường. Chỉ bổ sung TB app chưa có dấu, không đè phần app đã làm.
6. **Bước 2 – Cửa sổ Chrome**: bấm **+** (thêm một Chrome và mở luôn), hoặc − / gõ số rồi **Mở tất cả** → mỗi Chrome một cửa sổ, hồ sơ riêng:
   **đăng nhập VBDLIS** trong từng cửa sổ → ô L1, L2… màu xanh ngọc = sẵn sàng. Mỗi cửa sổ chỉ để **1 tab VBDLIS**.
   - Nút **CV / LĐ** của từng luồng (Chuyên viên / Lãnh đạo, bấm để đổi): luồng Lãnh đạo đăng nhập tài khoản lãnh đạo, tự ký duyệt và chuyển bước 4; mỗi đơn vị chỉ
     một luồng Lãnh đạo; luồng này chạy tới khi bạn bấm dừng (không cần file dữ liệu).
   - **Xếp** = xếp Chrome các luồng trên màn hình (giữ đủ rộng cho trang VBDLIS, nhiều quá thì xếp so le).
7. **Chạy có xác nhận** (công tắc dưới nút Chạy, **mặc định TẮT = app tự chạy hết**). Bật lên thì app tự điền, nhưng dừng hỏi bạn ngay trước các nút quan trọng – Lưu hồ sơ; Lưu đơn
   (Lưu thông tin đăng ký → Hoàn tất, hỏi một lần); Thực hiện (Cập nhật dữ liệu pháp lý, Kết ISO, Trả hồ sơ); Cập nhật (Giấy tờ đính kèm, Hồ sơ
   quét); Thực thi (cả luồng Lãnh đạo). Cửa sổ của luồng hiện ra, có **thanh vàng** ở mép trên; trả lời ở thanh đó hoặc ở bảng điều khiển:
   - **Cho bấm**: app kiểm tra lại trang rồi bấm. Đừng tự bấm nút đó trên trang. (Trên thanh vàng: rê chuột vào nửa giây rồi bấm.)
   - **Dừng TB này**: không bấm, TB ⏸ Tạm hoãn, app đóng cửa sổ (không lưu), làm TB khác. App **không tự làm lại** TB này;
     muốn làm tiếp: bấm TB đó → **Làm tiếp**.
     Luồng Lãnh đạo: bỏ qua hồ sơ đó (làm lại: nút ở danh sách hồ sơ của bảng điền trong cửa sổ).
   - Nhiều luồng cùng hỏi: cửa sổ hiện lần lượt, trả lời xong luồng này thì cửa sổ luồng kế hiện ra.
   - Các nút nhỏ (Lưu trong cửa sổ chủ / thửa, Chuyển tiếp, tích “Đã xử lý”) app vẫn tự bấm, không hỏi.
   - Đổi được cả lúc đang chạy; gạt tắt lúc app đang hỏi = cho bấm luôn. Tạm dừng, dừng ngay, F5, tắt app lúc đang
     chờ: chưa có gì được bấm, chạy lại sẽ hỏi lại.
8. **Chỉ chạy vài TB** (nên làm ở lần đầu trên trang thật): tích ô đầu dòng ở bảng TB (Shift + bấm = cả dãy; ô trên cùng = mọi TB đang hiện) → nút thành
   **Chạy N TB đã chọn**, app không đụng TB khác. **Bỏ chọn** = chạy cả đợt. Nhớ cả khi tắt mở app; đổi sang file dữ liệu khác thì tự bỏ chọn. Đang chạy thì
   không đổi được. Luồng Lãnh đạo không theo phần chọn này: vẫn ký mọi hồ sơ ở bước 3.
9. **Bước 3 – Chạy**: các luồng chia đều TB, luồng nào rảnh nhận TB tiếp theo. Đang chạy vẫn thêm được Chrome: đăng nhập xong là vào làm cùng;
   Chrome lỡ đóng thì bấm **Mở** ở luồng đó.
   - **Tạm dừng / Tiếp tục**; **Dừng an toàn**: các luồng làm xong việc đang dở rồi dừng; bấm lần nữa
     (**Dừng ngay**) = dừng ở thao tác kế tiếp. App / máy tắt ngang: mở lại, bấm Chạy → làm tiếp từ chỗ dở (Đang dở).
   - **Lỗi ở một bước**: app chạy lại ngay ở đó; **kẹt cùng một chỗ 3 lần mới ⏸ tạm hoãn**, rồi làm TB khác. Hết việc khác thì TB tự ⏸ được **thử lại một lần**.
     ⏸ ngay, không đợi 3 lần: đã bấm một nút lưu / chuyển mà chưa rõ kết quả (không bấm lại), chờ captcha quá lâu.
   - **Thiếu file DDK / TBXN hoặc file chưa ký số** (cả hai đơn vị): TB thành **Chờ file**, app làm TB khác, không tải lại trang vì TB đó. Bỏ file đúng vào thư mục rồi
     bấm **Nạp lại** → app tự làm tiếp từ chỗ dở.
   - **Cầu dao**: quá N lỗi liên tiếp (Cài đặt), hoặc một luồng có 5 TB liền nhau bị ⏸ → mọi luồng **nghỉ 2 phút rồi tự chạy tiếp** (vẫn lỗi: 5 phút, rồi
     10 phút một lần; có TB xong thì đếm lại). Muốn chạy ngay: **Tiếp tục**.
   - Việc với một TB (ngăn chi tiết, nút ⋯ hoặc bấm phải): **Làm tiếp** (bỏ tạm hoãn, giữ phần đã làm), **Bước 1 … Bước 5**,
     **Xong**, **Tạm hoãn**, **Xem ảnh lúc lỗi** (xem mục Trạng thái TB). Việt Yên đổi được cả lúc đang chạy (trừ TB đang làm).
   - **Xuất Excel** (03.12-6; 04.12-42 → 04.12-46) → `Bắc Lũng - danh sách bàn giao kê khai <ngày>-<tháng>.xlsx` (vd. `… 5-12.xlsx`; Việt Yên:
     `Việt Yên - …`) cạnh file dữ liệu; xuất lần nữa trong ngày → `… 5-12 (2).xlsx`. Một trang **BanGiaoKeKhai** (cột theo mẫu “Danh sách không có GCN”,
     trình bày theo file mẫu “… 5-12 (trình bày lại)” của bạn): một dòng một thửa của TB đã nhập lên VBDLIS (không ghi thửa VBDLIS báo “đã tồn tại”) –
     mã xã, số biên nhận, ngày tiếp nhận (ngày app Lưu hồ sơ tiếp nhận), ngày thông báo (cột “Ngày thông báo” của file dữ liệu nếu có, không thì đọc trên
     file TBXN / TB của thửa – file ảnh quét như TBXN Việt Yên thì để trống), họ tên chủ, tờ, thửa, diện tích, loại đất; TB xen kẽ nền xám / trắng; dòng
     cuối “TỔNG CỘNG: <số hồ sơ> hồ sơ – <số thửa> thửa” + tổng diện tích. Không ghi số giấy tờ. Việt Yên dùng cùng cách.
   - Luồng cần bạn (CAPTCHA chưa xử lý được, hết phiên) → cửa sổ Chrome của luồng đó tự hiện ra, bạn làm xong app tự chạy tiếp.

**App tự qua các chỗ đứng (02/12)** – không ai trả lời thì app không chờ mãi:

- **Hộp hỏi lạ, cửa sổ lạ**: chờ bạn khoảng 1–2 phút → app **không bấm hộp đó**, tự tải lại trang (F5 – không lưu gì) rồi làm lại. Cùng TB đó kẹt **đủ 3 lần** → ⏸ TB
  đó, làm TB khác; hết việc khác thì thử lại. Luồng Lãnh đạo: tính là hồ sơ lỗi, thử lại, quá 3 lần thì bỏ qua. Việc đã bấm (Lưu hồ sơ, Hoàn tất, Thực thi…)
  có dấu ghi từ trước cú bấm nên không bấm lại. Bạn đang bấm / gõ trong cửa sổ đó thì app chờ bạn ngưng 1 phút.
- **Trang treo** (1,5 phút không trả lời), **mất mạng**, đứng yên 4 phút mà còn việc, một bước 25 phút không nhúc nhích → tự tải lại; treo cứng thì mở lại tab.
- **Luồng dừng vì lỗi** mà cửa sổ còn mở → 30 giây sau tự vào chạy lại (3 lần ở cùng một TB → ⏸ TB đó); TB đang giao cho luồng đó trả về hàng chờ, luồng khác làm.
- **Máy không tự ngủ** lúc đang chạy (màn hình vẫn tắt được; đóng nắp laptop thì máy vẫn ngủ).
- **Thông báo Windows** (góc phải màn hình, cả khi đã đóng bảng điều khiển): luồng cần bạn quá 8 giây → thông báo nằm lại tới khi bạn đóng hoặc luồng chạy tiếp; app nghỉ vì
  nhiều lỗi; hết lượt. Windows ghi nguồn là “Windows PowerShell”. Tắt / thử ở tab **Cài đặt**.
- **Vẫn phải có bạn**: CAPTCHA ngoài loại hỗ trợ hoặc chưa xử lý được, đăng nhập lại khi hết phiên, cửa sổ Chrome đã đóng, TB thiếu file, tài khoản sai ở luồng Lãnh đạo, 🤖 bạn tự tắt trong cửa sổ.

**Lưu ý nhiều Chrome**: các Chrome chuyên viên của một đơn vị dùng **chung một tài khoản** (tài khoản trong Cài đặt – app không chạy nhầm
tài khoản khác). Chưa thử trên trang thật xem VBDLIS có cho một tài khoản mở ở nhiều cửa sổ không: nếu cửa sổ này đăng nhập làm cửa sổ kia bị
đăng xuất thì chỉ để 1 Chrome chuyên viên + 1 Chrome Lãnh đạo. Không chạy cùng lúc với extension trên cùng các TB.
**Luồng Lãnh đạo** ký duyệt mọi hồ sơ đang ở bước 3 trong danh sách của tài khoản lãnh đạo (như vai trò Lãnh đạo của extension) – chỉ bật khi
bạn muốn vậy.

## Dữ liệu của app

`%USERPROFILE%\VBDLIS-App\` (ngoài repo, không vào git):

- `luong\L1`, `luong\L2`… (Chrome Bắc Lũng), `luong\VY-L1`… (Chrome Việt Yên) – phiên đăng nhập; `bang-dieu-khien\` – cửa sổ bảng điều khiển;
- `tu-dong\cai-dat.json`; `tu-dong\trang-thai.json` (tiến độ Bắc Lũng), `tu-dong\trang-thai-vy.json` (tiến độ Việt Yên);
- `tu-dong\sao-luu\` – bản sao tiến độ: `….gan-nhat.json` (ghi cùng lúc với file chính), bản theo giờ (10 phút một bản khi có thay đổi; giữ 20 bản mới nhất + bản cuối mỗi ngày
  trong 14 ngày), `….hong-….json` (file hỏng giữ lại để xem). File chính hỏng / mất → app tự lấy bản gần nhất và báo. Chỉ còn bản cũ hơn hoặc không còn bản nào → **thanh đỏ,
  không cho chạy** tới khi bạn xem lại từng TB rồi bấm **Tôi đã kiểm, cho chạy** (TB còn ở Bước 1 sẽ được tiếp nhận mới). Muốn làm lại từ đầu một TB: đổi sang **Bước 1**, đừng xóa file;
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
| `tu-dong\phien-ban.json` | số bản app. **Sửa mã xong, thử xong mới đổi số này** (việc cuối cùng): app đang mở thấy số mới là tự khởi động lại |
| `tu-dong\lib\cap-nhat.js` | tự cập nhật: nạp thử mã mới (`node main.js --kiem-ma`), mở bản mới thay bản cũ |
| `tu-dong\main.js`, `tu-dong\lib\*` | lõi app: máy chủ nội bộ cho bảng điều khiển (127.0.0.1, có mã bí mật), các luồng Chrome (CDP), hàng chờ TB |
| `tu-dong\lib\du-lieu.js`, `du-lieu-vy.js` | nạp + kiểm dữ liệu Bắc Lũng / Việt Yên |
| `tu-dong\lib\quy-trinh\bac-lung.js` | điều phối quy trình Xã Bắc Lũng (chuyên viên) |
| `tu-dong\lib\quy-trinh\viet-yen.js`, `bang-dien.js` | Phường Việt Yên + luồng Lãnh đạo: chạy bảng điền trong cửa sổ, thay bộ nhớ của tiện ích bằng app |
| `tu-dong\lib\quy-trinh\bien-the-bl.js` | đổi bảng điền / bộ điền Việt Yên sang mã xã 07498 lúc nạp vào trang (TB Bắc Lũng làm như Việt Yên) |
| `tu-dong\trang\*` | mã chạy trong trang VBDLIS. `bang-dien.js` tạo từ `vbdlis-dien-nhanh\panel.js`: sửa tiện ích xong chạy lại `node tu-dong\trang\tao-bang-dien.js` |
| `tu-dong\lib\quy-trinh\chong-dung.js`, `lib\giu-may.js` | tự qua chỗ đứng (tải lại trang, ⏸ TB kẹt); giữ máy không ngủ |
| `tu-dong\lib\buoc.js` | trạng thái Bước 1…5: tính từ dấu tiến độ, đặt tay, đọc cột Tiến độ |
| `tu-dong\lib\tien-do.js`, `lib\bao-may.js` | lưu + sao lưu tiến độ, lấy lại khi hỏng; thông báo Windows |
| `tu-dong\giao-dien\*` | cửa sổ bảng điều khiển (HTML / CSS / JS thuần, không thư viện; màu khai báo ở đầu `app.css`) |

## Thử app (cho người sửa mã)

Biến môi trường `VBDLIS_APP_GOC=<thư mục>` đổi thư mục dữ liệu của app, `VBDLIS_APP_CONG=<cổng>` giữ cố định cổng (trang giả lập lưu hồ sơ
theo cổng) → thử ở chế độ **Thử** mà không đụng cài đặt, tiến độ thật: `node tu-dong\main.js --khong-mo-bang`. Chỉ dùng dữ liệu bịa.
Không đổi `USERPROFILE` (Chrome sẽ không mở cổng điều khiển). `VBDLIS_APP_TI_LE_CHO=0.4` rút ngắn các ngưỡng chống đứng / giờ nghỉ khi thử.

Đã chạy thử trên trang giả lập (02/12), dữ liệu bịa:

- Phường Việt Yên: 4 TB với 2 và 4 Chrome chuyên viên + 1 Chrome Lãnh đạo, từ tiếp nhận tới Trả hồ sơ (✓ 4/4; Lãnh đạo ký 3 hồ sơ); 9 TB với tạm dừng,
  thêm Chrome giữa chừng, đóng Chrome đột ngột rồi mở lại, đổi trạng thái tay; tắt ngang app rồi mở lại làm tiếp; nạp tiến độ của tiện ích;
  Kết ISO tự động, không cần bật gì.
- Xã Bắc Lũng: 4 TB với 2 Chrome chuyên viên (✓ 4/4), xen tạm dừng, tắt ngang app, F5, dừng an toàn, dừng ngay đúng lúc trang đang hỏi Kết ISO; luồng Lãnh đạo ký 3/3 hồ sơ.
- (cách của 02/12, nay chỉ còn cho TB làm dở) Xã Bắc Lũng, file `KH 2959.07498.….DDK / .TBXN`: 4 TB với 2 Chrome (✓ 4/4, mỗi hồ sơ đúng một hồ sơ quét có DDK + TBXN); TB thiếu TBXN và TB có
  file chưa ký số → chờ file, bổ sung rồi **Nạp lại + kiểm tra** thì làm tiếp; tắt ngang app, F5, dừng ngay lúc đang thêm dòng / Cập nhật hồ sơ quét.
  Trang giả lập ghi “bẫy” cho hai việc cố ý khác video cũ (bước 1 không có dòng giấy tờ, bấm “Thêm tập tin”) – không có bẫy nào khác.
- **Chạy có xác nhận** bật: Xã Bắc Lũng 4 TB với 2 Chrome (✓ 4/4, 47 câu hỏi) + luồng Lãnh đạo; Phường Việt Yên 4 TB với 2 Chrome + 1 Lãnh đạo. Đã thử:
  để chờ 8–12 giây không bấm gì; trả lời ở thanh vàng và ở bảng điều khiển; tạm dừng, dừng ngay, F5, tắt ngang app, bỏ tích lúc đang chờ; **Dừng TB này**
  ở Lưu hồ sơ, Lưu đơn, Kết ISO, Thực thi của Lãnh đạo (TB giữ ⏸ tới khi bấm **▶ Làm tiếp**, rồi làm tiếp từ chỗ dở). Tắt: chạy như trước, không hỏi.
- Xã Bắc Lũng, CSV đợt file KH **điền sẵn Số biên nhận**: app coi là số sẽ gõ ở bước 1, vẫn tiếp nhận đủ (✓ 4/4).
- **Tự qua chỗ đứng** (Phường Việt Yên + Lãnh đạo, Xã Bắc Lũng): hộp hỏi lạ, trang treo, mất mạng 40 giây → tự qua, không ai bấm. Cầu dao nghỉ 2 / 5 / 10 phút
  rồi chạy tiếp; luồng hỏng tự vào lại.
- **Kẹt 3 lần** (cả hai đơn vị): một TB lỗi mãi → làm lại 2 lần, ⏸ ở lần 3, cuối lượt thử lại một lần; TB lỗi tạm thời tự qua; 3 TB còn lại ✓.
- **Chờ file ở Việt Yên**: một TB thiếu TBXN, một TB trang báo DDK chưa ký số → 📎 Chờ file, 80 giây không tải lại trang lần nào; bù file, nạp lại → cả hai chạy tới Trả hồ sơ.
- Lưu ý: trang giả lập Việt Yên chỉ giữ **một hồ sơ mỗi cửa sổ**. TB cũ biến khỏi danh sách khi cửa sổ đó tiếp nhận TB khác và được tính ✓ “không còn trong danh sách”, nên
  “✓ 4/4” của Việt Yên có TB chưa thật sự đi hết bước Trả hồ sơ. Trang giả lập Bắc Lũng giữ đủ hồ sơ, không bị vậy.
- **Chỉ chạy TB đã chọn** (03/12): Bắc Lũng chọn 2 / 4 TB, giữa chừng tắt ngang app và làm hỏng file tiến độ → app lấy lại bản sao, làm tiếp, đúng một hồ sơ mỗi TB, 2 TB kia
  không bị đụng; bỏ chọn rồi chạy nốt (✓ 4/4, không có bẫy nào). Việt Yên chọn 2 / 4 TB + luồng Lãnh đạo: cả hai tới “Trả hồ sơ thành công”.
- **Sao lưu tiến độ**: file rỗng, cắt cụt, toàn số 0, sai đơn vị, bị xóa → lấy lại; hỏng cả hai bản → chặn chạy, tắt mở app vẫn chặn. **Thông báo Windows**: hiện, thay, gỡ đúng.
- **Giao diện mới** (03/12): bấm chuột thật qua bảng điều khiển, Bắc Lũng 1 / 4 TB với 2 Chrome, từ cài đặt, chọn TB, trả lời câu hỏi xác nhận, tạm dừng tới ✓ và Thoát
  app: 40 điểm kiểm đều đúng (chạy lại trên trang giả lập 1.22.16). Soi ảnh sáng / tối, cửa sổ 820–1500 px, 4–400 TB.
- Bấm nhanh Thêm / Bớt Chrome: ra đúng số cửa sổ, bớt luồng lúc Chrome đang mở thì cửa sổ đó đóng lại.

- **Bắc Lũng giống hệt Việt Yên** (03/12): 4 TB file KH với 4 Chrome, từ tiếp nhận tới “Trả hồ sơ thành công” (✓ 4/4; có TB 2 chủ, có thửa ONT). Đợt lẫn 2 TB file KH + 2 TB file cũ:
  2 Chrome và 1 Chrome đều ✓ 4/4, luồng tự đổi cách làm. Chưa rõ trang thật có bắt buộc ô **Tổ dân phố** không (cách Việt Yên không điền ô này).
- **Tự cập nhật** (03/12): rảnh → tự khởi động lại, giữ cổng, bảng tự nối lại; mã hỏng → không đổi bản; đang chạy → Cập nhật ngay, chạy tiếp đúng chỗ: 16 điểm kiểm đều đúng.

**Chạy trên VBDLIS thật** (03/12, từ 15:18): Bắc Lũng, file cách cũ, 2 Chrome, một tài khoản chuyên viên. Bước 1, Bước 2 và chuyển lãnh đạo chạy được. Chưa thử thật: Bước 4, Bước 5, luồng Lãnh đạo,
file KH, Việt Yên.

**Hỏi thửa trước khi Lưu hồ sơ** (03.12-3, Bắc Lũng file cách cũ): ở màn Tiếp nhận, app hỏi VBDLIS từng thửa đã tồn tại chưa, bằng đúng lệnh trang tự dùng khi Lưu cửa sổ thửa (`DanhMucAjax.CheckExistThuaDat`, chỉ đọc):

- mọi thửa đã tồn tại → Tạm hoãn ngay ở Bước 1, **không tạo hồ sơ**; không đếm vào cầu dao;
- một phần đã tồn tại → vẫn tiếp nhận, Bước 2 bỏ qua thửa đã tồn tại; “có trong lịch sử” → làm như thường (VBDLIS cho lưu);
- không hỏi được hoặc câu trả lời lạ → không Lưu hồ sơ, thử lại, đủ 3 lần thì Tạm hoãn.

TB có file KH (làm giống hệt Việt Yên) và đơn vị Việt Yên chưa có bước hỏi này. Cùng bản: mọi thửa “đã tồn tại” ở Bước 2 thì Tạm hoãn ngay (trước đây thử 3 lần); lấy số thứ tự mà trang hiện hộp khác và ô vẫn
trống thì bấm lấy lại ngay (tới 3 lần mỗi hồ sơ); bấm Chạy mà trang còn cửa sổ của TB ngoài lượt thì khoảng 15 giây sau tải lại trang (trước đây khoảng 2 phút).

**Bước 2 trùng hết thửa, ký số, ngang tiện ích 1.22.28–1.22.30** (03.12-6; Bắc Lũng file cách cũ, trong app mới thử trên trang giả lập; 1.22.31 chưa đưa vào):

- Bước 2 mà VBDLIS báo **mọi thửa đã tồn tại** (bạn 03/12: “tích đã xử lý hết và chuyển tiếp cho lãnh đạo”): đóng đơn không lưu, tích hết “Đã xử lý”, chuyển lãnh đạo. Về bước 4 đơn trống →
  Kết ISO “Không giải quyết” → Trả hồ sơ. TB bản trước đã Tạm hoãn đúng vì lý do này thì tự bỏ Tạm hoãn khi bấm Chạy (TB không được chọn thì không đụng).
- **Không đổi**: bước 1 hỏi VBDLIS thấy mọi thửa đã tồn tại → Tạm hoãn, không tạo hồ sơ.
- Giấy tờ đính kèm: dòng vừa tải mà VBDLIS chưa chấm “Đã ký số” → đóng (không lưu), tải lại một lần. Lưu kho bị từ chối vì chưa ký số → ghi đúng chữ của trang và dòng thiếu.
- “5 hồ sơ liền Không giải quyết → Tạm hoãn”: có hồ sơ cập nhật pháp lý được ở giữa thì đếm lại.
- Riêng app: thửa bị VBDLIS từ chối rõ không tính vào “bấm Lưu 3 lần” (TB 1 thửa trùng từng bị Tạm hoãn ở bước 4).
- Riêng app: máy ngủ / rớt kết nối Chrome giữa chừng (03/12 17:22, hai luồng nối lại rồi đứng im) → 30 giây sau luồng vào lại, tải lại trang rồi làm tiếp từ chỗ dở. Bấm Dừng rồi Chạy mà trang
  còn kẹt lần chạy cũ quá 10 giây cũng tải lại. Đã bấm “Lưu hồ sơ” mà chưa đọc được số thì không bấm lại: Tạm hoãn để bạn tìm hồ sơ trên VBDLIS.
- Trả hồ sơ mà VBDLIS hiện hộp tiến trình “Kiểm tra ngăn chặn trả hồ sơ … Vui lòng không đóng cửa sổ này” (trang thật 03/12 17:55): chờ trang làm xong (tới 5 phút), không coi là hộp hỏi.
  Bộ máy Bắc Lũng và bảng điền Việt Yên / Lãnh đạo đều có.
- TB vừa bị Tạm hoãn vì vướng: còn TB chờ lãnh đạo thì 10 phút sau mới thử lại (trước đây thử ngay, VBDLIS đang trục trặc thì phí lần thử), tải lại trang trước khi thử.
- 03.12-7: cột Số biên nhận trên bảng lấy cả số trong dấu tiến độ (TB 117, 3917 từng hiện trống dù app có số).
- 03.12-8: Kết ISO “Không giải quyết” trên trang thật (03/12 18:12) hiện hộp “Thông báo xác nhận” ngay khi tích “Bỏ qua kiểm tra cập nhật pháp lý” → app ghi nguyên văn hộp vào Nhật ký, đồng ý,
  đọc lại đủ ba ô rồi mới bấm “Thực hiện”. Bản cũ dừng ở đây, chưa bấm gì, nên 117, 224, 291, 306, 336 bị Tạm hoãn.
- 03.12-8: cập nhật giữa lượt chạy xong thì TB Bắc Lũng file cách cũ do 🤖 tự Tạm hoãn vì vướng trong 3 giờ gần nhất được làm lại một lần (không đụng TB bạn hoãn, TB chờ bạn trả lời, TB đã bấm
  “Lưu hồ sơ” mà chưa rõ số, TB không được chọn).
- 03.12-8 trên trang thật 18:21–18:26: 117, 224, 291, 306, 336, 441 Kết ISO “Không giải quyết” → chuyển bước 5 → Trả hồ sơ xong.
- 03.12-9: hộp “Kiểm tra ngăn chặn trả hồ sơ” (03/12 18:26, TB 2967 vẫn dừng một lần) – mã trang thật: cửa sổ `.modal #mdlProcess-…` nằm trong cửa sổ Trả hồ sơ, có nút “×” (= huỷ kiểm tra,
  app không bấm). App chờ theo chữ đang hiện ở hộp trên cùng, không trả lời hộp này. Có ngăn chặn thì trang hỏi bằng hộp riêng “Cảnh báo ngăn chặn”.
- 03.12-10: tải file giấy tờ / hồ sơ quét mà VBDLIS báo hỏng (trang thật 03/12 19:19, TB 1928: nút của dòng thành “Thử lại”, hộp “Tải tập tin lên không thành công”) → đồng ý hộp, tải lại
  tới 3 lần rồi mới coi là vướng. Trước khi đưa lại file, app xoá ô chọn file: đưa lại đúng file cũ thì Chrome không báo cho trang, trang không tải gì (bản cũ ngồi chờ đủ 2 phút mỗi lần).
  Mới thử trên trang giả lập.
- 03.12-11: bước 4 Bắc Lũng (trang thật 03/12 20:41, TB 3621): lúc mở đơn trang báo hộp “Thông báo”, cây đơn không nạp → bản cũ tưởng đơn trống = pháp lý đã cập nhật, bỏ qua pháp lý,
  tới Lưu kho không có đơn nào. Giờ ô pháp lý chưa tích mà đơn trống thì đóng đơn (không lưu), mở lại tới 3 lần; lần nào cũng có hộp → dừng, không coi là đã xong. Lưu kho 0 đơn mà lúc trước
  đã bỏ qua như vậy → làm lại Nhập đăng ký + pháp lý một lần. Nhật ký ghi thêm chữ trong hộp khi “đồng ý hết”. Mới thử trên trang giả lập.
- 03.12-12: bước 4 Bắc Lũng, TB file kiểu cũ (bạn 03/12: “mọi bước giống Việt Yên mà”): đơn do 🤖 lưu ở bước 2 thì bước 4 KHÔNG mở lại “Nhập đăng ký”, vào thẳng pháp lý. Xem trang thật 21:12
  (chỉ đọc): mở lại thì “Đăng ký lần đầu” và “Chưa đủ điều kiện cấp giấy” vẫn đúng như đã lưu. Vẫn mở đơn khi: bước 2 không do 🤖 lưu, mọi thửa đã tồn tại, không đọc được đúng Số biên nhận,
  hoặc pháp lý bị từ chối / Lưu kho không có đơn (mở một lần rồi làm lại). Mới thử trên trang giả lập.
- 03.12-13: bước 4 Bắc Lũng, TB file kiểu cũ, hai luật bạn đưa 03/12 tối:
  1) Cửa sổ pháp lý báo “Không tìm thấy dữ liệu biến động của hồ sơ” = bước 2 chưa nhập → Đồng ý, đóng, mở “Nhập đăng ký”, nhập đủ như bước 2 (số thứ tự, Điều kiện cấp giấy, Đăng ký lần đầu, hộ
     gia đình, từng thửa), Lưu thông tin đăng ký, Hoàn tất, rồi làm lại pháp lý. Mỗi hồ sơ một lần. Đơn mở ra trống thì không còn coi ngay là “đã cập nhật pháp lý”: mở cửa sổ pháp lý xem đã. Mọi thửa
     đều “đã tồn tại” → không lưu đơn, ⏸ cho bạn xem (hồ sơ đã như vậy từ bước 2 thì vẫn “Không giải quyết”). Đã thấy pháp lý xong thì không nhập lại.
  2) “Không thể cập nhật dữ liệu pháp lý … không có thời hạn sử dụng” → mở “Nhập đăng ký”, kiểm Điều kiện cấp giấy + Đăng ký lần đầu, điền Thời hạn SD (“50 năm kể từ ngày cấp Giấy chứng nhận”) cho
     các thửa trang nêu tên mà ô đang trống, Lưu, Hoàn tất, làm lại pháp lý một lần (phần điền chép từ tiện ích 1.22.35–1.22.36).
  Mã trang thật (AddDonDangKy): mở từ “Xử lý tác vụ” thì “Lưu thông tin đăng ký” chỉ ghi tạm trong trang, chỉ “Hoàn tất” mới gửi lên máy chủ, “Đóng” bỏ hết → bước 4 có nhập / bổ sung gì thì bấm “Hoàn tất”.
  Mọi thửa “đã tồn tại” khi nhập lại đơn → ⏸ ngay (cần bạn xem), app không tự thử lại. Mới thử trên trang giả lập.
  3) Nút “Khôi phục tiến độ từ bản sao lưu” (mục 1 Dữ liệu, chỉ khi không chạy): chọn một bản app tự giữ (10 phút một bản, bản giữ riêng, bản “trước lần khôi phục”),
     xem trước số TB sẽ đổi, bấm Khôi phục. Chỉ TB của đợt đang nạp. TB bản sao còn ở Bước 1 mà bây giờ đã qua tiếp nhận → giữ nguyên (khỏi tiếp nhận trùng).
     Ô “Không lùi TB nào” (mặc định bật): chỉ lấy TB mà bản sao đi xa hơn bây giờ. Tiến độ trước khi khôi phục giữ thành bản riêng để quay lại; trang VBDLIS
     của các luồng đang mở được tải lại để lấy đúng tiến độ mới. Thử trên bản app thử với bản 21:32: 113 TB về ✓, quay lại được như cũ.
- 03.12-14: bước 4 Bắc Lũng (trang thật 22:44, TB 4072 – hồ sơ nhận theo tên người nộp, ô “Đã xử lý” của Kết ISO đã tích sẵn): bấm “Thực thi” chuyển bước 5 mà
  trang báo “Hồ sơ chưa được KẾT ISO” → app hiểu là CHƯA chuyển: bỏ dấu “đã bấm Thực thi”, đóng cửa sổ chọn người, Kết ISO (dù ô đã tích; không làm lại đơn /
  giấy tờ / lưu kho), rồi chuyển lại. Mỗi hồ sơ một lần; vẫn bị từ chối thì ⏸ như cũ. Chưa thử được trường hợp này trên giả lập (giả lập không có ô Kết ISO tích sẵn).
- 03.12-15: bước 4 Bắc Lũng (trang thật 23:01, TB 175): Lưu kho không có đơn mà lần làm lại trước do bản cũ làm (bản cũ coi đơn trống = pháp lý xong, không mở
  cửa sổ pháp lý) → làm lại thêm một lần, lần này mở cửa sổ pháp lý: hộp “Không tìm thấy dữ liệu biến động” → nhập đơn như bước 2 (luật 03.12-13). Chưa thử trên giả lập.
- 03.12-16: bước 4 Bắc Lũng, hai việc:
  1. (bạn 03/12 23:06) nhập lại đơn như bước 2 mà **mọi thửa “đã tồn tại”** → không ⏸ nữa: Kết ISO **“Không giải quyết”**, Ghi chú ghi lý do (hồ sơ chưa có
     dữ liệu biến động; nhập lại như bước 2 thì VBDLIS báo cả N thửa đã tồn tại), chuyển tiếp rồi Trả hồ sơ. Đơn không lưu.
  2. (trang thật 23:08, TB 175) đơn mở ra trống, cửa sổ pháp lý không báo gì → app cũ coi là pháp lý xong, Lưu kho cứ 0 đơn. Nay lần làm lại sau Lưu kho 0 đơn
     app **bấm “Thực hiện” pháp lý thật**; trang báo không có dữ liệu biến động → nhập đơn như bước 2; thiếu thời hạn → điền; xong thì Lưu kho.
  Đã thử trên giả lập (ca mới 9408 giống TB 175, ca 9407 mọi thửa đã tồn tại, ca 9401 thường).
- 03.12-17: bước 4 Bắc Lũng (trang thật 23:13, TB 3700): Lưu kho có **2 đơn** mà chưa đơn nào được chọn → nút “+” ẩn mãi (mã trang VBDLIS chỉ tự chọn
  khi có đúng 1 đơn). Nay app bấm chọn đơn: Mã đơn đúng số biên nhận, không phải đơn lịch sử / chuyển đổi thế chấp, ngày đăng ký mới nhất; đơn đó đã có hồ sơ
  quét thì thử đơn kế tiếp; đơn nào cũng đã có thì dừng cho bạn xem (như cũ). Dòng báo ghi rõ đã chọn đơn nào. Đã thử trên giả lập (ca 9409); 03.12-16 chạy
  đúng trên trang thật (TB 175: 23:25 bấm “Thực hiện” pháp lý → trang báo không có dữ liệu biến động → nhập đơn như bước 2 → 23:28 ✓ Xong).
  Thêm (bạn 23:31 “sao không tìm số biên nhận mà lật trang”): TB chờ nhận hồ sơ ở bước 4 mà app chưa biết số → trước khi lật trang Danh sách hồ sơ thụ lý,
  gõ số theo mẫu KH 2959.07498.<tờ>.<thửa>-… của từng TB vào ô tìm (không thấy thì thử số của thửa đầu); dòng tìm ra ghi đúng tên người nộp thì nhận như cũ.
  Mỗi TB tìm một lần mỗi 30 phút; tìm hết mà chưa thấy mới lật trang như cũ. Phần tìm này chưa thử trên giả lập.
- 03.12-18: bước 4 Bắc Lũng (trang thật 23:26 + ảnh bạn 23:37, TB 3700: 2 đơn cùng Mã đơn, thửa nằm ở đơn trên): Kết ISO báo “… Thửa đất số …
  CHƯA LƯU KHO HỒ SƠ QUÉT” → app bấm Đồng ý, đóng Kết ISO, về Lưu kho chọn đơn còn thiếu hồ sơ quét, thêm vào, rồi Kết ISO lại (tối đa 2 lần; trang vẫn
  báo thì dừng cho bạn xem). Chọn đơn: ngang nhau thì **đơn trên cùng trước** (bạn: “bấm vào cái trên rồi nhập vào”); bấm chọn đơn xong chờ trang đổi danh sách
  hồ sơ quét rồi mới đếm. Đã thử trên giả lập (ca 9410, 9409). Thêm: nhận hồ sơ bước 4 cho TB chưa có số khi dòng có số biên nhận trùng đủ dãy tờ.thửa theo mẫu
  của đúng một TB (tên trên dòng có thể khác dữ liệu; mở ra vẫn đối chiếu thửa như cũ) – chưa thử trên giả lập.
- 03.12-19: TB chờ nhận hồ sơ ở bước 4 (chưa có số): sau khi tìm theo số mẫu, app gõ thử **tên người nộp / chủ** vào ô tìm của Danh sách hồ sơ thụ lý (mã trang
  gửi chữ ô tìm lên máy chủ dưới tên “query” chung, không riêng số biên nhận); ra dòng bước 4 ghi đúng tên thì nhận như cũ (mở ra vẫn đối chiếu thửa), không
  ra mới lật trang. Chưa thử trên giả lập; máy chủ có tìm theo tên hay không thì xem ở lần chạy thật.
- 04.12-1 (đoạn chat khác): nhận cả số biên nhận gõ sai ngay trên VBDLIS (KH259.07498…, KH2959.077498…, KH2929…).
- 04.12-2 (bạn 04/12): (1) **File đã tải lên chưa – xem ngay trên app**: mỗi lần tải một file lên VBDLIS (bước 1 Giấy tờ, bước 4 Giấy tờ đính kèm,
  Lưu kho kiểu KH) app ghi tên file, dòng, giờ; khung TB (bấm vào dòng TB) mục **File** ghi từng file “✓ đã tải lên VBDLIS lúc …, đã lưu – dòng …” /
  “↑ đã tải lên, chưa lưu” / “○ chưa tải lên”; TB bản cũ mà Giấy tờ đính kèm đã xong thì ghi “✓ đã đính”. Cột File của bảng dữ liệu ghi “đã tải / tổng”.
  (2) **Bước 4 vướng mãi → Kết ISO “Không giải quyết” + lý do** (“nếu không được thì cứ kết iso không giải quyết và ghi lí do”): lỗi chưa dạy ở một tác vụ
  bước 4 (Nhập đăng ký, pháp lý, Giấy tờ đính kèm, Lưu kho) – lần 1, 2 app vẫn tự làm lại; lần 3 thay cho ⏸: Kết ISO “Không giải quyết”, Ghi chú = câu lỗi,
  chuyển tiếp, Trả hồ sơ. Không làm vậy khi: captcha, chờ file, lỗi mạng / phiên đăng nhập / trang tải lại, không đọc được đúng số biên nhận của hồ sơ
  đang mở, 5 hồ sơ liền đều “Không giải quyết” (có thể lỗi chung) → ⏸ như cũ. (3) **Bước 4 tìm 5 lần không thấy → ✓ Xong** (“tìm tối đa 5 lần”): TB đang
  ở Bước 4 mà tìm ở Danh sách hồ sơ thụ lý không thấy để làm – TB có số: 5 lần tìm không ra; TB chưa có số: 5 lần gõ số / tên (mỗi 5 phút) mà chưa nhận
  được hồ sơ → ✓ Xong, ghi “✓ ở Bước 4 mà tìm 5 lần không thấy hồ sơ”. TB Bước 3 (đang ở lãnh đạo) không tính; bạn đổi lại trạng thái thì app không tự ✓
  TB đó nữa. (4) **Bấm “Thực thi” mà chưa rõ đã chuyển chưa** (trang thật 00:30, TB 3259: hộp “Thông báo” trống, 60 giây cửa sổ chọn người chưa đóng → trước
  đây ⏸ chờ bạn bấm nút): trang còn “Đang xử lý…” thì chờ thêm tới 3 phút; vẫn vậy → app đóng cửa sổ chọn người + Quy trình (không lưu gì thêm), làm TB
  khác, lát nữa mở lại hồ sơ: Quy trình đã sang bước mới → ghi đã chuyển; vẫn bước cũ → chuyển lại. TB đang ⏸ vì lỗi này được app tự làm lại.
  Đã thử trên giả lập (ca 9401, 9411, 9412; 9401 có lần Thực thi kẹt).
- 04.12-3: (trang thật 00:41, TB 242) bộ đếm “vướng 3 lần thì ⏸” của bộ máy còn giữ 2 lần từ bản trước nên TB vẫn bị ⏸ thay vì Kết ISO “Không giải
  quyết” → nay lần nào bộ máy sắp ⏸ (đủ 3 lần ở chỗ đó, tính cả lần của bản trước) thì Kết ISO “Không giải quyết” + lý do luôn.
- 04.12-4: (trang thật 00:47, TB 242, 338, 344) pháp lý bị từ chối “không có thời hạn sử dụng” cả khi các thửa của hồ sơ đã có Thời hạn SD (VBDLIS
  còn nêu thêm thửa không có trong dữ liệu TB) → vẫn Kết ISO “Không giải quyết” sau 3 lần, nhưng Ghi chú gửi lên VBDLIS nay gọn: “hệ thống VBDLIS
  không cho cập nhật dữ liệu pháp lý – báo “…”; đã mở lại đơn, N thửa của hồ sơ đã có Thời hạn sử dụng mà vẫn bị từ chối; đã thử 3 lần không được”
  (bỏ phần chẩn đoán “tiện ích đã mở … thửa” – phần đó chỉ hiện trong app). Đã thử trên giả lập (ca 9413).
- 04.12-5: (trang thật 01:07, TB 2776, 2787) dòng “ĐƠN ĐĂNG KÝ” của Giấy tờ đính kèm có sẵn bản CHƯA ký số (đính từ trước) → Lưu kho bị từ chối
  “chưa được ký số”, mà Kết ISO “Không giải quyết” cũng bị chặn (“CHƯA LƯU KHO HỒ SƠ QUÉT”). Nay như tiện ích 1.22.32 (bạn chọn 03/12 “Xóa tệp cũ, tải bản
  ký”): app bấm “Xóa tệp” ở dòng đó (chỉ dòng của TB, trang ghi chưa ký số, bản đã ký có trong thư mục TB, mỗi dòng một lần), tải bản đã ký lên, Lưu kho
  lại. Lưu kho bị từ chối vì chưa ký số → mở lại Giấy tờ đính kèm thay dòng đó một lần; nếu trước đó đã lỡ chốt “Không giải quyết” vì chính lỗi này thì bỏ
  chốt, làm tiếp bình thường. Đã thử trên giả lập (ca 9414).
- 04.12-6: (trang thật 01:18–01:27, TB 2711, 2776, 2780, 2787, 2789, 2790, 2810, 3609) sửa lỗi của 04.12-5 trên trang thật:
  • file đã ký bị bỏ khỏi hàng chờ (đã đính) → app đưa lại file của TB vào hàng chờ rồi mới thay dòng chưa ký số (trước đây bỏ qua, ⏸);
  • bấm “Xóa tệp” mà VBDLIS không xóa → đọc ngay câu VBDLIS báo (“Xóa tập tin không thành công” …) hoặc ghi rõ đã thấy hộp hỏi / đã bấm Đồng ý hay chưa,
    lần sau nói đúng lần trước ra sao – không xóa lần nữa, ⏸ để bạn thay bản đã ký trên VBDLIS;
  • đang Kết ISO “Không giải quyết” mà VBDLIS báo “CHƯA LƯU KHO HỒ SƠ QUÉT”: trước đây app ghi nhầm “đã Kết ISO” rồi lặp “quay lại Lưu kho” (luồng
    “Không giải quyết” không Lưu kho) → nay báo rõ VBDLIS chặn Kết ISO khi chưa Lưu kho, kèm lý do định ghi; chốt “Không giải quyết” vì chính lỗi Lưu kho
    thì bỏ chốt một lần để Lưu kho lại; dấu “đã bấm Kết ISO” được bỏ khi trang đã từ chối (không còn ⏸ “chưa rõ” 30 phút).
- 04.12-7: (trang thật 02:01, TB 3858 – chuyển bước 5) bảng chọn người nhận cho chọn NHIỀU (bấm một dòng = bật / tắt) và trang chọn sẵn một tài
  khoản khác → app bấm dòng mình thành 2 người được chọn, lần chạy lại bấm nữa thành bỏ chọn dòng mình, ⏸. Nay: dòng người khác đang được chọn → bấm
  dòng đó để bỏ chọn trước, rồi mới chọn đúng tài khoản; vẫn chỉ bấm “Thực thi” khi CHỈ dòng đúng có dấu chọn. Câu “VBDLIS không cho Kết ISO Không giải
  quyết khi chưa Lưu kho” nay dùng cho mọi kiểu “Không giải quyết” (cả “mọi thửa đã tồn tại”). Đã thử trên giả lập (ca 9401, bảng chọn nhiều).
  Trang thật 02:27: TB 3858 chuyển bước 5, Trả hồ sơ xong.
- 04.12-8: TB ⏸ vì VBDLIS chặn mà chỉ bạn sửa được (“Xóa tập tin không thành công” – tệp chưa ký số đính từ trước; “VBDLIS không cho Kết ISO Không giải
  quyết khi chưa Lưu kho”) không còn được tự bỏ tạm hoãn sau mỗi lần cập nhật bản, cũng không “thử lại một lần” lúc hết việc – trước đây mỗi lần như vậy
  8 TB chạy lại vô ích rồi app nghỉ 2 phút vì “5 TB liên tiếp ⏸”. Bạn sửa trên VBDLIS rồi đổi TB sang Bước 4 là app làm tiếp.
- 04.12-9: sửa 04.12-8 – câu chi tiết của ⏸ nằm ở ô “loi” của dấu tạm hoãn (không phải “lyDo”), nên 04.12-8 vẫn bỏ tạm hoãn 5 TB đó; nay xét cả hai.
- 04.12-10: (trang thật 03:18 – hồ sơ cũ 24xx liền nhau đều có tệp đơn chưa ký số) bộ ngắt “5 TB liên tiếp ⏸ → tắt 🤖, nghỉ 2 phút” không còn đếm TB
  tạm hoãn vì VBDLIS chặn có câu báo rõ (“Xóa tập tin không thành công”, “VBDLIS không cho Kết ISO …”) – bộ ngắt chỉ để bắt trang đổi / mạng lỗi.
- 04.12-11: (bạn 04/12: “2397 đã đính hồ sơ quét đâu”) ngăn xem TB, phần file: file chưa tải lên vì dòng giấy tờ trên VBDLIS có sẵn bản cũ chưa ký số
  mà VBDLIS không cho “Xóa tệp” nay ghi rõ lý do ngay ở file (dòng nào, lúc nào bấm “Xóa tệp”, VBDLIS báo gì; các file khác chưa tải vì app dừng ở dòng đó).
- 04.12-12: (bạn 04/12: “Cho xóa cả dòng” – “bấm xoá xong ghi lại chứ không phải bấm xoá tệp tin”) dòng giấy tờ có sẵn bản CHƯA ký số: app không bấm
  “Xóa tệp” nữa mà bấm “Xóa” của cả dòng (trang hỏi “Bạn có thật sự muốn xóa thành phần hồ sơ này hay không?” → Đồng ý, VBDLIS xóa ngay), rồi ghi lại dòng
  cùng tên (gõ tên → “+”), tải bản đã ký, Cập nhật, Lưu kho như thường. Chỉ dòng của TB, trang ghi chưa ký số, bản đã ký có trong thư mục TB, mỗi dòng một
  lần. VBDLIS không xóa dòng → báo rõ, làm như lỗi không sửa được (Kết ISO “Không giải quyết” + lý do; VBDLIS đòi Lưu kho thì ⏸). Bạn đổi tay TB sang Bước 4
  → bỏ cả dấu lần xóa hỏng trước. Đã thử trên giả lập (ca 9414: xóa được / máy chủ không xóa).
- 04.12-13: (trang thật 07:07, TB 2432 / 2448 – chọn người nhận khi chuyển bước 5) bảng người nhận của VBDLIS làm dòng đang có CHUỘT nằm trên trông y như
  dòng đã chọn (ẩn số thứ tự, hiện ✓) → app tưởng 2 người được chọn, không bấm Thực thi, tạm hoãn TB. Nay ở bảng này app chỉ tin lớp “selectUser” (đúng chỗ
  nút Thực thi của trang đọc người nhận), không tính hiệu ứng rê chuột. Đã thử trên giả lập (bảng giống trang thật, chuột nằm trên dòng người khác).
- 04.12-14: (bạn 04/12: “không được kết iso (không giải quyết) khi đã có hướng giải quyết” – “giờ kết iso không giải quyết chỉ được cho thửa đất đã tồn
  tại hết thôi, còn đâu cho vào tạm hoãn hết”; trang thật 07:10, TB 2574 bị Kết ISO “Không giải quyết” theo chốt cũ vì “Xóa tệp”) Kết ISO “Không giải quyết”
  chỉ còn khi MỌI thửa của hồ sơ đều “Thửa đất đã tồn tại”. Mọi lỗi khác (vướng 3 lần, pháp lý từ chối, thiếu thời hạn, giấy tờ, tải file…) → ⏸ như mọi
  lỗi, không Kết ISO. Chốt “Không giải quyết” cũ còn treo (chưa bấm Kết ISO) mà không phải lý do đó → bỏ chốt, làm lại bình thường. Thay luật 04.12-2
  (“làm không được thì Kết ISO Không giải quyết + lý do”). Đã thử trên giả lập (9407 vẫn Không giải quyết; 9411, 9413, 9414 → ⏸).
- 04.12-15: (bạn 04/12: “2574 nó có lịch sử làm rồi nên tool không chạy – có cách nào xoá cái lịch sử làm đi không”, “2574 nó không vào nhập đăng ký
  để nhập thông tin thì sao mà qua được”, “tôi muốn đổi được trạng thái khi vẫn đang chạy”) Menu trạng thái của TB có thêm “Bước 4 – làm lại”: xóa mọi dấu
  bước 4 (Kết ISO, Không giải quyết, lỗi, lần xóa dòng…), giữ Số biên nhận và phần bước 1–3, mở lại “Nhập đăng ký” (không bỏ qua vì “đơn đã lưu ở bước 2”)
  rồi làm lại cả 5 tác vụ. Đổi trạng thái được cả lúc đang chạy: TB đã giao cho luồng mà luồng chưa làm → đổi ngay; luồng đang làm đúng TB đó → bộ máy dừng
  TB này ở chỗ kiểm tra kế tiếp (như ■ Dừng, chỉ TB này), app đổi giữa hai lượt rồi chạy tiếp. Bộ đếm “vướng 3 lần” của lần trước cũng đếm lại khi bạn đổi
  tay sang Bước 4. Mục 2 Cửa sổ Chrome: mỗi phiên có nút “Tắt” / “Tiếp tục” (bạn: “tôi muốn có nút tắt phiên – bấm vào thì phiên đó dừng lại hoặc
  tiếp tục”): tắt = luồng đó dừng ở thao tác kế tiếp (giữ TB đang làm, luồng khác chạy bình thường), lượt chạy sau không dùng phiên đó; “Tiếp tục” = chạy
  tiếp (đang chạy thì vào làm cùng ngay). App nhớ phiên nào đang tắt. Tìm hồ sơ bước 4 theo tên (bạn gửi video: đọc cột Người nộp của Danh sách hồ sơ
  thụ lý rồi mở hồ sơ xem Nhập đăng ký; trang thật 08:00: 16 TB chờ tìm, gõ số + gõ tên hết một vòng mất ~4,7 phút nên không bao giờ tới lượt lật trang
  đọc tên, mỗi lần gõ lại tính một lần tìm → sắp ✓ nhầm): mỗi TB gõ tìm một lần rồi phải lật HẾT danh sách (trang 1 → trang cuối, đọc tên từng dòng) mới
  gõ lại → “tìm 5 lần” = 5 lượt gõ + lật hết danh sách. Đã thử trên giả lập (trừ phần tìm theo tên).
- 04.12-16: (bạn gửi video 08:02: “nãy tôi gửi nhầm cái này mới là tìm theo tên”) Tìm hồ sơ bước 4 của TB chưa có số theo đúng cách của trang:
  Danh sách hồ sơ thụ lý → nút phễu “Tìm nâng cao” cạnh ô Số biên nhận → khung “Tìm kiếm nâng cao” → Họ tên → “Tìm kiếm”. Tìm theo số không ra thì app
  điền Họ tên người nộp / chủ của TB; không ra thì Số giấy tờ (CCCD của TB), rồi Số tờ + Số thửa của thửa đầu. Ra dòng bước 4 đúng tên, hoặc đúng 1 dòng
  bước 4 chưa thuộc TB nào → mở hồ sơ, đối chiếu thửa / CCCD / tên như cũ rồi mới nhận (không khớp thì bỏ). Tìm xong app đóng khung và bấm 🔍 ô tìm nhanh
  để danh sách thôi lọc (trang giữ bộ lọc của khung cả khi lật trang). Không bấm “Khởi tạo” (xóa cả ô Tỉnh bắt buộc). Trang không có khung này thì gõ tên
  vào ô tìm nhanh như trước. Đã thử trên giả lập (khung làm theo mã trang thật trong bộ nhớ đệm của Chrome); chưa thử trên trang thật.
- 04.12-17: (bạn: “sao tìm tên xong lại tìm gì nữa” → “Chỉ tìm tên”) Khung Tìm kiếm nâng cao chỉ tìm theo Họ tên người nộp / chủ của TB; bỏ phần
  tìm thêm theo Số giấy tờ (CCCD) và Số tờ + Số thửa của 04.12-16. Đã thử trên giả lập.
- 04.12-18: (bạn gửi ảnh: Tìm nâng cao theo tên “<họ tên chủ>” ra 1 hồ sơ ở “2. Chuyên viên” – “ra đây nhưng nó lại bỏ đi”) Bắc Lũng nhận cả
  hồ sơ đang ở bước 1 hoặc 2 cho TB chờ nhận hồ sơ (trước chỉ nhận dòng bước 4): chọn dòng, đọc khung “Thông tin hồ sơ” bên phải (thửa / tên file /
  CCCD / tên người nộp chỉ 1 người trong dữ liệu); đúng một TB thì ghi số biên nhận cho TB đó, đổi TB về đúng bước trên trang rồi làm tiếp như thường
  (bước 2: nhập đơn → chuyển lãnh đạo; bước 1: chuyển bước 2 trước). Tên gần giống / thửa lạ → không nhận. TB Bước 2 chưa có số (nếu có) cũng được tìm
  như vậy, tìm 5 lần không thấy → ⏸ (không ✓). Đã thử trên giả lập.
- 04.12-19: (bạn: “Đưa về Bước 4” 8 TB đã ✓ vì “tìm 5 lần” khi app chưa nhận hồ sơ bước 1–2) Lệnh đổi trạng thái thêm kiểu “b4dem”: về Bước 4, đếm
  lại số lần tìm từ 0 mà không ghi dấu “bạn đã đổi lại ✓ → không tự ✓ nữa” – tìm đủ 5 lần vẫn không thấy thì ✓ lại. TB đã có dấu đó từ trước giữ nguyên.
  Chỉ dùng qua lệnh (chưa có nút trên bảng). Đã thử trên app thử nghiệm.
- 04.12-20: (bạn: “sửa phần chọn thư mục đợt nó to, nó rõ, và nó dễ dàng”) Bước 1 thành thẻ “Đợt đang làm” to: tên đợt đầy đủ, số TB,
  file dữ liệu / dinh-file; bấm vào là hộp “Chọn thư mục đợt” liệt kê các đợt có sẵn (D:\data, Downloads\data, nơi chứa đợt đang làm) mỗi đợt
  một ô to có ngày và số TB – bấm một lần là nạp; đợt tên “ĐÃ CÓ trên VBDLIS” thì hỏi lại trước. “Tìm thư mục khác trên máy…” mở hộp chọn thư mục
  KIỂU MỚI của Windows (to, có thanh địa chỉ, nét theo màn hình, mở sẵn ở thư mục chứa các đợt; trước là hộp cây thư mục kiểu cũ). Chọn nhầm thư mục
  con của đợt (dinh-file, TB xxxx) → dùng thư mục đợt chứa nó. Nút “Mở thư mục”; chọn riêng file / thư mục TB gọn vào một dòng mở ra được.
  Cùng bản (trang thật 04/12, TB 11697 ⏸ “đã bấm Lưu nhưng cửa sổ thửa chưa đóng”): “Làm tiếp” bỏ bộ đếm “đã bấm Lưu mục này n lần” của lượt
  trước (trước đó lượt làm tiếp ⏸ ngay mà không bấm Lưu lần nào); cửa sổ chủ / thửa không đóng → lý do ⏸ ghi câu thông báo nổi của trang
  (“Cảnh báo – …” góc màn hình); bộ điền lên bản 45 của tiện ích 1.22.31 (chờ ô chọn select2 dựng lại xong rồi mới chọn).
  Đã thử khung mới trên app thử nghiệm.
- 04.12-21: (bạn gửi ảnh: “cái cửa sổ chrome quản lý bé này thì quản lý kiểu gì” – thẻ đợt to ép khung Cửa sổ Chrome, 5 luồng chỉ thấy
  1 dòng) danh sách luồng luôn cao đủ tối đa 5 dòng (nhiều hơn thì cuộn trong khung), bàn điều khiển bên trái cuộn khi màn hình thấp; đang chạy thì
  thẻ đợt thu gọn (ẩn nút “Đổi đợt…”, “Khôi phục tiến độ”, “Chọn riêng file…” – lúc chạy đều không bấm được). Chỉ đổi giao diện: bấm F5 ở cửa sổ app
  là thấy, không phải dừng lượt chạy. Đã thử trên app thử nghiệm (5 luồng, khung 1500 × 900).
- 04.12-22: (trang thật 04/12, đợt “7 thôn”: ~20 TB ⏸ “đã bấm Lưu nhưng cửa sổ thửa chưa đóng”, không có thông báo nổi nào) nghe mạng + đọc mã
  trang: bấm Lưu thửa → trang hỏi máy chủ thửa này có chưa (TaiSanAjax/CheckExistThuaDat); có rồi → hộp “Thông báo – Thửa đất đã tồn tại” (một nút
  Đồng ý), không lưu, cửa sổ thửa vẫn mở. Bảng điền xem hộp này ở đầu vòng chờ; hộp hiện chậm vài phần giây thì bộ “đồng ý hết” bấm mất mà không đọc chữ
  → tưởng lần lưu bị mất, điền lại 3 lần → ⏸. Nay hộp “thửa đã tồn tại” luôn được nhận ra: bấm Đồng ý, đóng cửa sổ thửa, bỏ qua thửa đó (như bạn dặn
  03/12), làm tiếp thửa sau – ở cửa sổ đơn và cửa sổ Thêm thửa đất lúc tiếp nhận. TB mà mọi thửa đều bị bỏ qua (đơn 0 thửa) → ⏸ ngay, lý do “mọi thửa
  của TB đều bị bỏ qua – VBDLIS báo Thửa đất đã tồn tại…”, không bấm “Lưu thông tin đăng ký” rồi chờ 90 giây × 3 lần nữa. Bảng mới vào luồng khi trang
  VBDLIS của luồng tải lại.
- 04.12-23: (bạn 04/12 11:1x: “hồ sơ mà có 5 thửa mà 5 thửa đều trùng hết thì hãy đóng và chuyển tiếp cho lãnh đạo xong đánh dấu số biên nhận đó và kết
  iso không giải quyết / nếu mà 5 thửa mà trùng mỗi 1 thửa thì bỏ qua thửa đó và nhập 4 thửa còn lại”) TB Bắc Lũng làm như Việt Yên mà MỌI thửa VBDLIS báo
  “Thửa đất đã tồn tại” → app giao TB đó cho cách Bắc Lũng cũ, cách đã có sẵn đúng luật này (1.22.28, trang thật 03/12 TB 52 đi hết tới ✓): bước 2 không mở
  đơn, tích hết “Đã xử lý”, chuyển lãnh đạo, ghi dấu “cả N thửa đã tồn tại” cho số biên nhận đó; về bước 4: Lưu kho, Kết ISO “Không giải quyết” + Ghi chú
  lý do, chuyển tiếp, Trả hồ sơ. Làm ngay lúc bảng điền ⏸ TB vì đơn 0 thửa, và đầu mỗi lượt cho các TB đã ⏸ như vậy từ trước (luật xét “mọi thửa” sửa
  lại ở 04.12-24 trước khi bản này kịp chạy – không TB nào bị giao theo luật cũ). Luồng làm các TB này khi hết việc kiểu Việt Yên. Chỉ trùng một vài thửa:
  bản 04.12-22 đã bỏ qua thửa trùng, nhập các thửa còn lại. Đầu lượt: TB ⏸ “cửa sổ thửa chưa đóng” / “bấm Lưu mục này 3 lần” trước bản 04.12-22 (bảng điền
  tưởng lưu hỏng khi VBDLIS báo thửa đã tồn tại) → bỏ ⏸, xóa bộ đếm điền lại, làm lại một lần bằng bản đã sửa. Đã thử trên bản sao tiến độ thật (không ghi vào
  app); chưa thử trên trang giả lập (hai trang giả lập Việt Yên / Bắc Lũng cũ không chung hồ sơ).
- 04.12-24: (bạn 04/12 11:1x: “chỉ được kết đơn đó có số thửa trùng hết thôi / phải chạy hết tất cả thửa chứ không phải chạy 1 thửa đầu xong đã kết
  luận kết iso đâu”) bảng điền ghi dấu riêng “thửa đã tồn tại” cho thửa nó đã THỬ và VBDLIS hiện hộp “Thửa đất đã tồn tại”; app chỉ giao TB cho cách cũ
  (chuyển lãnh đạo, về bước 4 Kết ISO “Không giải quyết”) khi TỪNG thửa của TB đều có dấu này. Thửa chỉ nằm trong danh sách bỏ qua (cửa sổ đóng không lưu,
  bỏ qua từ lượt trước…) không tính. TB chỉ trùng một vài thửa: bỏ qua thửa trùng, nhập các thửa còn lại (04.12-22). Phần app của luật này chạy từ 11:18
  (trước khi bản 23 kịp đổi TB nào); đầu lượt, TB ⏸ trước 12:00 mà mọi thửa nằm trong danh sách bỏ qua nhưng chưa đủ dấu → bỏ ⏸, bỏ các thửa chưa chắc khỏi
  danh sách bỏ qua, bảng điền thử lại hết (11:18: 11789, 11791, 11795, 11805, 11807, 11814, 11842, 11844, 11853). Bảng điền mới vào luồng sau lần khởi động
  lại của bản này (app đọc bảng điền một lần lúc khởi động).
- 04.12-25: (trang thật 04/12 11:27–11:33: TB 11792, 11787, 11790, 11785, 11793, 11789, 11791) bảng điền ⏸ TB trùng hết thửa, app giao TB đó cho cách
  cũ → TB rời khỏi bảng điền của luồng → bảng tưởng bạn đã bỏ ⏸, thôi đóng cửa sổ “Nhập đơn đăng ký” → luồng đứng 4 phút tới khi app tự tải lại trang.
  Nay: TB trùng hết thửa → bảng điền đóng cửa sổ của TB đó ngay (không chờ 20 giây), làm TB khác, kể cả khi TB đã sang cách cũ; TB vừa ⏸ mà đã rời khỏi
  bảng điền (giao cách khác / luồng khác) cũng vẫn được đóng cửa sổ. TB trùng hết thửa không đếm vào bộ ngắt “5 TB liền ⏸ → tắt 🤖” (đó không phải lỗi
  của trang). Hộp “Thông báo: Thửa đất đã tồn tại” bảng điền vẫn bấm “Đồng ý” như trước.
- 04.12-26: (trang thật 04/12 11:37, TB 11794: thửa 250/62 nằm trong danh sách bỏ qua từ lần cửa sổ thửa kẹt lúc 10:25, lần chạy lại bảng điền không thử
  thửa đó → ⏸ dù chưa chắc thửa đó đã tồn tại; đầu lượt 11:38 app bỏ ⏸, thử lại, VBDLIS báo đã tồn tại → sang cách cũ đúng luật) luật “mọi thửa bị bỏ qua
  nhưng chưa đủ dấu thửa đã tồn tại → bỏ ⏸, thử lại các thửa chưa chắc” (04.12-24) không còn mốc giờ 12:00: áp cho mọi TB như vậy, tối đa 2 lần mỗi TB
  (lần thứ 3 thì TB giữ ⏸ chờ bạn). Thử trên bản sao tiến độ thật: lần 1, 2 bỏ ⏸ + chỉ giữ thửa có dấu; lần 3 giữ ⏸; đủ dấu → sang cách cũ.
- 04.12-27: (bạn 04/12 11:47, video: hồ sơ trùng hết thửa → đóng đơn trống không lưu, mở Quy trình, tích “Đã xử lý” cả hai dòng, Chuyển tiếp, chọn
  tài khoản lãnh đạo, Thực thi) TB vừa giao cho cách cũ vì MỌI thửa đã tồn tại → luồng làm NGAY bằng cách cũ (bước 2: không mở đơn, tích hết “Đã xử lý”,
  chuyển lãnh đạo – đúng các bước trong video; cách này có từ 1.22.28, trang thật 03/12 TB 52), xong quay lại kiểu Việt Yên; trước đây các TB này chờ tới
  khi luồng hết việc kiểu Việt Yên. Về bước 4 vẫn Kết ISO “Không giải quyết”, Trả hồ sơ. Lúc ra bản: 29 TB khớp. Luồng mới vào (khởi động lại app…) mà
  bảng điền chưa chạy được bước nào, trang còn cửa sổ của TB không thuộc luồng → 30 giây là tải lại trang (trước 4 phút: 11:44–11:48 L2–L5 đứng yên, chỉ L1
  làm TB bước 1). So bảng điền với tiện ích 1.22.40: phần điền thửa Việt Yên không khác (bỏ qua thửa “đã tồn tại”, điền thửa sau).
  Thêm (bạn 04/12 11:57: “sao tôi thấy nó trùng thửa đầu xong nó đứng im luôn không nhập mấy thửa sau nữa”; trang thật L4 thửa 108/217, TB 11883, 11873,
  11874): bấm Lưu thửa → hộp “Thông báo” hiện mà CHƯA có chữ (VBDLIS chậm) → bảng không nhận ra hộp “Thửa đất đã tồn tại”, “đồng ý hết” bấm Đồng ý như hộp
  thường → cửa sổ thửa không đóng, thửa không bị bỏ qua → đứng chờ, bấm Lưu lại tới 3 lần rồi ⏸. Nay hộp “Thông báo” chưa có chữ → chờ tới ~7 giây cho chữ
  hiện rồi mới xét (như tiện ích 1.22.33), cả cửa sổ thửa của đơn và của Tiếp nhận. Đầu lượt: TB ⏸ ở cửa sổ thửa trước 12:15 (“cửa sổ thửa chưa đóng”,
  “bấm Lưu mục này / thửa này 3 lần”) → bỏ ⏸, làm lại một lần (lúc ra bản: 11828, 11873, 11874, 11883).
- 04.12-28: (trang thật 04/12 12:14–12:30, L3) luồng đổi sang cách cũ lúc trang đang ở màn hình “Cập nhật hồ sơ” của Tiếp nhận → app chỉ tải lại đúng
  trang đó, cách cũ không đọc được tài khoản đang đăng nhập → “🤖 chờ, không làm gì”, 5 phút tải lại một lần mãi. Nay đổi sang cách cũ (hoặc cách cũ đứng
  yên) ở màn hình đó → mở thẳng “Danh sách hồ sơ thụ lý”. Thêm (12:3x–12:4x, VBDLIS chậm, “CDP quá thời gian”: TB 11922, 11928 ⏸ vì bấm “Lưu” mà cửa sổ
  thửa / chủ chưa đóng, tự làm tiếp 2 lần không xong): TB làm như Việt Yên bị 🤖 ⏸ vì cửa sổ thửa / chủ chưa đóng → 10 phút sau app tự bỏ ⏸, làm tiếp từ
  chỗ dở MỘT lần (như bấm “làm tiếp”); lần sau vẫn vướng thì để ⏸. Không đụng: bạn ⏸ / đổi tay, việc hỏi bạn (Thực thi chưa rõ…), cửa sổ chọn người.
  Thử trên bản sao tiến độ thật: 11878, 11922, 11928 được làm lại, gọi lần 2 không làm lại nữa.
- 04.12-29: (trang thật 04/12 13:05, TB 11778: cả 5 thửa “đã tồn tại” ở bước 2 và lại bị từ chối ở bước 4, đã thử 9 lần, mà cách cũ không Kết ISO vì
  “5 hồ sơ vừa rồi đều đã Không giải quyết, có thể lỗi chung của trang” → ⏸; trước đó 11784 cũng vậy) đợt này nhiều TB trùng hết thửa liền nhau là thật
  (bạn: hồ sơ trùng hết thửa thì Kết ISO “Không giải quyết”). Lỗi “Thửa đất đã tồn tại” với TỪNG thửa của hồ sơ là bằng chứng của chính hồ sơ đó → không
  xét bộ ngắt “5 hồ sơ liền” nữa (bộ ngắt chỉ còn cho Lưu kho đơn trống, phần này vẫn tắt). TB đã ⏸ vì bộ ngắt được bỏ ⏸ lúc cập nhật (luật cũ: 🤖 tự
  hoãn vì vướng trong 3 giờ → làm lại một lần bằng bản mới).
  Trang thật: 11778 Kết ISO “Không giải quyết” 13:11 (bản 29 vừa chạy).
- 04.12-30: (trang thật 04/12 13:08, TB 11779: Kết ISO “Không giải quyết”, chuyển bước 5, bấm “Thực hiện”, “Đồng ý” Trả hồ sơ mà 1 phút cửa sổ chưa đóng –
  VBDLIS chậm, 13:09 mất mạng → ⏸ chờ bạn bấm “Đã trả” / “Chưa trả – làm lại”) TB cách cũ ⏸ vì Trả hồ sơ chưa rõ → 10 phút sau app tự bỏ ⏸ và dấu “đang
  Trả hồ sơ”, MỘT lần: mở lại hồ sơ – dòng Trả hồ sơ đã tích → ✓; chưa tích → Trả hồ sơ lại; không còn ở Danh sách hồ sơ thụ lý → tìm 2 lần cách nhau 10
  phút rồi ✓ (luật có sẵn từ 1.22.18). Lần sau vẫn chưa rõ thì để ⏸ chờ bạn. Bản 28 đã chạy thật: 11878, 11922, 11928 (⏸ vì cửa sổ chưa đóng) tự làm lại,
  nhập đơn xong 13:05–13:12.
- 04.12-31: (trang thật 04/12 13:16, TB 11840 bước 4: bấm “Thực hiện”, “Đồng ý” pháp lý mà 90 giây chưa thấy “Cập nhật dữ liệu pháp lý thành công” →
  🤖 đứng ở cửa sổ pháp lý, ⏸; trước đó 11905 đứng ở cửa sổ “Chọn người xử lý tác vụ tiếp theo”) luật tự làm tiếp sau 10 phút của bản 28 thêm hai cửa
  sổ này. Mỗi loại cửa sổ (thửa / chủ, pháp lý, chọn người) một lần cho mỗi TB. Pháp lý đã vào từ lần trước thì bảng điền gặp “không có gì cập nhật” →
  tích Đã xử lý, làm tiếp (luật 1.21.33); đã bấm Thực thi mà chưa rõ thì vẫn hỏi bạn như cũ. Thử trên bản sao tiến độ thật: 11905 được làm lại, 11840
  đợi đủ 10 phút. Trang thật 13:13–13:17: 11784, 11785, 11791 (bị bộ ngắt chặn trước bản 29) Kết ISO “Không giải quyết”, Trả hồ sơ ✓.
  Trang thật: 11905 nhập đơn 13:30, 11840 Trả hồ sơ ✓ 13:31, 11779 tìm 2 lần không còn ở danh sách → ✓ 13:31.
- 04.12-32: (trang thật 04/12 13:19–13:36: captcha ở nút Cập nhật của Lưu kho hiện lúc có lúc không – đa số Lưu kho vẫn qua; L5 TB 11841, L1 TB 11727 chờ
  bạn xác nhận “không phải người máy” quá 10 phút → ⏸) TB làm như Việt Yên ⏸ vì chờ captcha quá 10 phút → 10 phút sau app tự làm lại Lưu kho MỘT lần. App
  KHÔNG giải captcha: hiện lại thì vẫn chờ bạn như cũ (quá 10 phút lại ⏸). Thử trên bản sao tiến độ thật: 11727, 11841 được làm lại khi đủ 10 phút.
  Trang thật: 13:48 bỏ ⏸ 11727, 11841 → cả hai Lưu kho (không gặp lại captcha) và Trả hồ sơ ✓ 13:50–13:51.
- 04.12-33: (trang thật 04/12 13:52, TB 11879: lãnh đạo trả về, pháp lý + Lưu kho xong mà dòng “Giấy tờ đính kèm” chưa tích “Đã xử lý” → bảng điền dừng
  “Bạn xem các tác vụ chưa tích”, không Kết ISO → 🤖 đứng ở Quy trình, ⏸) bước 4: Giấy tờ đính kèm / Nhập đăng ký còn chưa tích → 🤖 tích (việc của bước 2,
  đã xong – như video của bạn: tích cả hai “Đã xử lý”) rồi Kết ISO như thường. Luật tự làm lại sau 10 phút thêm: bấm “Xử lý hồ sơ” / “Chuyển tiếp” mà chưa
  thấy cửa sổ Quy trình / chọn người (13:53 TB 11871; 12:00 TB 11876), đứng ở cửa sổ Quy trình (11879) – một lần; chưa bấm Thực thi nên không chuyển trùng.
  Thử trên bản sao tiến độ thật: 11871, 11876, 11879 được làm lại.
  Trang thật: 11879 Trả hồ sơ ✓ 14:10, 11876 chuyển lãnh đạo 13:57, 11739 / 11742 (⏸ vì captcha) Trả hồ sơ ✓ 13:59 / 14:21.
- 04.12-34: (trang thật 04/12 14:14: trang của L1 treo → luồng dừng vì lỗi, TB của L1 trả về hàng chờ, các luồng khác nhận hết – L2 giữ 52 TB chờ lãnh
  đạo; L1 vào lại 14:14:49 nhưng hàng chờ trống → đứng không) luồng rảnh mà hàng chờ trống → lấy bớt TB đang chờ lãnh đạo của luồng giữ nhiều nhất, tới
  phần chia đều. Chỉ cụm (cùng người) nằm trọn trong nhóm luồng đó, mọi TB đang chờ lãnh đạo, không lấy TB luồng đó đang làm; cụm đã chuyển ghi chủ là luồng
  rảnh (luồng kia không nhận lại). Thử trên bản sao tiến độ thật: L1 nhận 27 trong 53 TB của L2.
- 04.12-35: (trang thật 04/12 14:38, TB 11769: bảng điền tự ⏸ “90 giây chưa thấy Cập nhật dữ liệu pháp lý thành công” – câu khác với lúc 🤖 đứng ở
  cửa sổ pháp lý của bản 31) luật tự làm lại sau 10 phút thêm câu này (loại pháp lý, một lần). Thử trên bản sao tiến độ thật: 11769 được làm lại.
- 04.12-36: (trang thật 04/12 13:10, TB 11834: bảng điền lấy file DDK + TBXN để tải lên Lưu kho, nút “Cập nhật” chưa lưu được, app tải lại trang → hai
  file bị coi là “đã gửi”, TB “📎 chờ file” suốt 2 giờ dù file vẫn ở thư mục, “Nạp lại” không giúp) bảng điền báo chờ file mà mọi file của TB đều “đã gửi”
  → app bỏ dấu, đưa lại file vào hàng chờ (tối đa 2 lần mỗi TB). Bảng điền mở Lưu kho trước: hồ sơ đã có đủ hồ sơ quét thì không tải thêm, chỉ tích “Đã xử
  lý”. Lúc ra bản chỉ 11834 ở tình trạng này.
- 04.12-37: (bạn 04/12 16:28, TB 11891: “giải rồi mà không chạy tiếp”, phải F5) mã trang VBDLIS đặt ô reCAPTCHA / thanh kéo NGAY TRONG hộp “Xác thực người
  dùng”; xác nhận xong trang tự đóng hộp và tự gửi lại lệnh lưu, nút “Đóng” của hộp là bỏ không lưu. Bảng điền cũ chờ “bạn bấm trên trang” – cú bấm trong ô
  reCAPTCHA không tới trang nên chờ mãi (tới 10 phút rồi ⏸). Nay: hộp đóng, không còn ô xác thực chưa xác nhận đang hiện → làm tiếp; chờ tới 15 giây xem trang
  đã lưu chưa (câu “Cập nhật thành công” / cửa sổ Hồ sơ quét đóng) rồi mới bấm “Cập nhật” lại (không lưu hai lần); khung thử thách reCAPTCHA còn trong trang
  sau khi giải không còn bị tính là ô chưa xác nhận. Câu nhắc: tích ô trong hộp, đừng bấm Đóng. ⏸ “đứng ở cửa sổ Kết ISO” (TB 11921: 60 giây cửa sổ chưa
  đóng) làm lại một lần sau 10 phút như các cửa sổ khác. Chưa thử trên trang giả lập (trang giả lập vẽ ô xác thực kiểu cũ).
- 04.12-38: (bạn 04/12 17:2x: “tôi chuột phải vào 1 cái này mà nó đổi cho cả 7 cái”) bàn điều khiển: bấm phải / nút ⋯ trên một TB nay chỉ đổi đúng
  TB đó, kể cả khi đang tích nhiều TB. Đổi cả loạt TB đã tích là mục riêng “Đổi cả N TB đã tích…” ở cuối menu, mở menu thứ hai rồi mới đổi. Chỉ sửa
  giao diện (giao-dien/app.js) – tải lại cửa sổ bàn điều khiển là có.
- 04.12-39: (bạn 04/12 17:3x, TB 4072: “Nhập đăng ký mà không có gì thì nhập thông tin vào cho tôi … bất cứ tb nào mà cập nhật pháp lý gặp cái này … hồ sơ
  quét cái này lại có 3 cái bạn hãy điền cả ba cái”) Bắc Lũng bước 4 (bộ máy cũ): mã trang VBDLIS chỉ hiện hộp “Không tìm thấy dữ liệu biến động của hồ
  sơ” SAU khi bấm “Thực hiện” pháp lý – trước đây đơn mở ra trống thì app chỉ mở cửa sổ pháp lý ra xem, không thấy hộp nên coi pháp lý đã xong. Nay đơn
  trống mà ô pháp lý chưa tích → bấm “Thực hiện” thật; trang báo hộp đó → mở Nhập đăng ký, nhập như bước 2, Lưu, Hoàn tất rồi pháp lý lại (mọi thửa “đã tồn
  tại” thì vẫn Kết ISO “Không giải quyết” như luật cũ). Lưu kho có nhiều đơn cùng Mã đơn (số biên nhận, không phải đơn lịch sử): lưu xong hồ sơ quét cho
  một đơn thì chọn lần lượt từng đơn còn lại, thêm hồ sơ quét y như vậy, rồi mới đóng Lưu kho (trước đây chỉ một đơn, đợi Kết ISO báo “chưa lưu kho” mới
  thêm đơn kế tiếp). Bảng điền dùng chung (Việt Yên, Bắc Lũng cách Việt Yên) chưa đổi.
- 04.12-40: (bạn 04/12 tối: “bỏ … tích ô ngay trong hộp “Xác thực người dùng”, đừng bấm Đóng … đi”) câu chờ captcha của bảng điền chỉ còn “Cần bạn xác
  nhận “không phải người máy” (cửa sổ Hồ sơ quét) – xác nhận xong 🤖 tự làm tiếp”, không còn câu nhắc cách giải. Cách chạy không đổi.
- 04.12-41: (bạn 04/12 tối: “làm tôi 1 2 3” + “tôi mở giao diện nào trên vbdlis thì app tự nhận diện đang ở giao diện nào và tự điền tiếp”; rà nhật ký
  đợt 7 thôn) (1) TB làm như Việt Yên ⏸ vì “đã bấm Thực thi / Chuyển tiếp / Kết ISO / Trả hồ sơ mà chưa rõ kết quả” (TB 11882 nằm 4 tiếng, 11909 3 tiếng 20
  phút chờ bạn) → 10 phút sau app tự làm như bạn bấm “làm tiếp”, mỗi loại một lần: bảng điền mở lại hồ sơ, theo màn hình VBDLIS (đã qua → bước sau, chưa
  qua → làm lại); vẫn chưa rõ thì để ⏸. Không tự làm: Lưu hồ sơ chưa rõ số, Lưu đơn. (2) Captcha: chờ bạn 3 phút (trước 10, có thông báo Windows), quá thì
  ⏸ TB đó, luồng làm TB khác; 10 phút sau tự làm lại, tối đa 3 lần (trước 1). Bạn giải trong 3 phút thì chạy tiếp ngay như cũ. (3) Bấm “Xử lý hồ sơ” mà cửa
  sổ Quy trình mở ra với bảng tác vụ “Không có dữ liệu” (hồ sơ còn ở lãnh đạo / người khác – TB 11871 bị ⏸ rồi thử lại suốt 3 tiếng) → đủ 5 giây thì
  đóng Quy trình, không tính là vướng, lượt tìm 10 phút sau mới mở lại hồ sơ đó, làm TB khác; vừa bấm Thực thi chuyển lãnh đạo mà chưa rõ → ghi đã chuyển
  lãnh đạo. (4) Bạn tự mở màn hình của một hồ sơ trên VBDLIS (Quy trình, Nhập đơn, Lưu kho, Hồ sơ quét, pháp lý, Kết ISO, màn hình hồ sơ…) ở cửa sổ của một
  luồng: bảng điền đọc số biên nhận của hồ sơ đang mở; TB đó chưa thuộc luồng này → app giao TB cho luồng này (bỏ khỏi luồng khác / hàng chờ); TB đó đang
  ⏸ và bạn đã bấm trên trang sau lúc ⏸ → bỏ ⏸ như “làm tiếp”; rồi 🤖 làm tiếp theo màn hình đang mở (bạn ngưng tay khoảng 30 giây). Không nhận: TB đã ✓,
  TB luồng khác đang làm, số biên nhận không khớp đúng một TB, TB làm cách khác loại luồng đang chạy (báo một dòng, 10 phút báo lại).
- 04.12-42: (trang thật 05/12 14:06, luồng L6 Lãnh đạo) hồ sơ KH 2959.07498.224.235 (TB 12006): VBDLIS ghi ô bước nhận là “5. Trả kết quả (Tiếp
  theo)” → luồng Lãnh đạo đúng luật không chuyển, để hồ sơ lại; nhưng cửa sổ “Chọn người xử lý tác vụ tiếp theo” còn mở trên Danh sách hồ sơ thụ lý nên bấm
  “Xử lý công việc” (cùng địa chỉ) không chuyển trang → dừng chờ bạn, 🤖 tự chạy lại, lặp mỗi ~50 giây không hết. (1) Luồng Lãnh đạo: hồ sơ lỗi mà trang
  vẫn là danh sách, chỉ còn cửa sổ chọn người / Quy trình che lên → đóng cửa sổ đó (Đóng / × – không lưu, không bấm Thực thi) rồi làm hồ sơ khác; hồ sơ lỗi
  thử lại sau, tối đa 3 lần như cũ. (2) Mọi luồng: bảng điền dừng chờ bạn, tự chạy lại rồi dừng đúng câu cũ – mỗi lần chạy lại làm bộ chống đứng tính giờ từ
  đầu nên không bao giờ tự tải lại trang; nay cùng một câu lần thứ 3 trong 10 phút → app tải lại trang (F5) ngay (cùng TB 3 lần như thế → ⏸ TB đó như cũ).
  (3) Nút “Xuất Excel” (bạn gửi mẫu “Danh sách không có GCN.xlsx”: “phải giống mẫu này”, “ở cuối cùng thì có tổng số thửa nữa”): hai trang đầu của file
  ket-qua-chay … .xlsx theo đúng mẫu – BanGiaoKeKhai (tiêu đề “Danh sách bàn giao Kê khai đăng ký đất đai theo KH 2959 (Kèm theo biên bản bàn giao ngày
  <hôm xuất> của xã / phường …)”, 11 cột y tên cột mẫu, Times New Roman 12, viền, cột Người thực hiện tô vàng; một dòng một thửa: STT, mã xã 07498 / 07777,
  họ tên chủ, tờ, thửa, diện tích, loại đất; Số biên nhận / Ngày tiếp nhận / Ngày thông báo / Người thực hiện để trống như mẫu; dòng cuối “Tổng số thửa”)
  và Hướng dẫn (chép nguyên mẫu). Chỉ ghi thửa của TB đã Xong; bỏ TB Kết ISO “Không giải quyết” và thửa đã tồn tại trên VBDLIS (app không nhập) – số TB /
  thửa đã ghi có ở trang Tổng hợp. Các trang cũ (Tổng hợp, Theo thôn, Danh sách TB, …) nằm sau. Cột H rộng bằng cột G để đọc đủ tên cột.
- 04.12-43: (bạn chọn “TB đã nhập lên”) trang BanGiaoKeKhai ghi thửa của MỌI TB đã có hồ sơ trên VBDLIS (đã Lưu hồ sơ tiếp nhận – từ bước 2 trở đi,
  cả TB Xong, đang chờ lãnh đạo, đang ⏸ sau tiếp nhận), không chỉ TB đã Xong như 04.12-42 (đợt 11935-12116 lúc 14:36 ra trang trống vì 174 TB mới ở
  bước chờ lãnh đạo). Vẫn bỏ TB Kết ISO “Không giải quyết”, TB thửa trùng hết và thửa đã tồn tại trên VBDLIS; TB chưa tiếp nhận không ghi.
- 04.12-44: (trang thật 05/12 14:47–15:28, TB 11937, hồ sơ KH 2959.07498.31.114) bấm “Thực hiện” Kết ISO lúc 14:47 – VBDLIS đã ghi kết ISO (dòng hồ
  sơ ghi “Trạng thái: Đã kết ISO”) nhưng tác vụ Kết ISO trong Quy trình chưa tích “Đã xử lý”; mỗi lần làm lại bảng điền mở cửa sổ Kết ISO (hiện trống), bấm
  Thực hiện, cửa sổ không đóng → ⏸ hoặc hỏi “đã bấm mà chưa rõ”. Nay trước khi Kết ISO bảng điền đọc dòng hồ sơ trong danh sách: ghi “Đã kết ISO” → không
  Kết ISO lại, chỉ tích “Đã xử lý” của Kết ISO rồi làm tiếp (Chuyển tiếp Trả kết quả / Trả hồ sơ). Không đọc được dòng hồ sơ → như cũ.
- 04.12-45: (bạn: “đặt tên file exel báo cáo phải là Bắc Lũng - danh sách bàn giao kê khai (ngày bao nhiêu)”) nút Xuất Excel ghi file
  “Bắc Lũng - danh sách bàn giao kê khai (dd.mm).xlsx” (ngày xuất; Việt Yên: “Việt Yên - …”), không còn “ket-qua-chay <ngày giờ>”; xuất lần nữa trong ngày →
  “… (dd.mm) (2).xlsx” (không đè file đang mở). Chọn thư mục đợt bỏ qua file có chữ “danh sách bàn giao kê khai” (không nhận nhầm là file dữ liệu).
- 04.12-46: (bạn: “bỏ các sheet này đi”, “xuất ra lại không có Số biên nhận, Ngày tiếp nhận, Ngày thông báo”) file Xuất Excel chỉ còn trang
  BanGiaoKeKhai (bỏ Hướng dẫn, Tổng hợp, Theo thôn, Danh sách TB, Cần xem, Thửa đã tồn tại, Không giải quyết). Điền cột Số biên nhận (số của hồ sơ, lặp ở
  mọi thửa; số dài xuống dòng), Ngày tiếp nhận (ngày app Lưu hồ sơ tiếp nhận) và Ngày thông báo (ngày “…, ngày … tháng … năm …” đọc từ lớp chữ của file
  TBXN / TB của thửa – lib/doc-pdf.js, không cần gói ngoài; file không đọc được → ô trống). Tên file theo kiểu bạn tự đặt: “Bắc Lũng - danh sách bàn
  giao kê khai 5-12.xlsx” (không còn “(05.12)”).
- 04.12-47: (bạn gửi file “… 5-12 (trình bày lại).xlsx”: “làm theo mẫu này”; “chỉnh cho tôi phần xuất báo cáo của Việt Yên cũng như thế”) file
  Xuất Excel trình bày y file đó: Times New Roman 11, viền xám mảnh, dòng tên cột nền xanh nhạt kẻ đậm, mỗi TB một màu nền xen kẽ (TB đầu xám), dòng đầu
  mỗi TB kẻ trên màu đen, Số biên nhận / Họ tên căn trái, Diện tích “#,##0.0” căn phải, mỗi thửa một dòng (không xuống dòng), dòng “TỔNG CỘNG: … hồ sơ –
  … thửa” + tổng diện tích (công thức SUM) + “m²”, hai dòng ký tên trống, chân trang “Trang x / y”, in ngang giữa trang. Sửa lỗi: thửa VBDLIS báo “Thửa
  đất đã tồn tại” lúc thêm vào đơn (TB làm kiểu Việt Yên) trước đây vẫn bị ghi – nay bỏ (đợt TB 11935-12116: 615 → 516 thửa). Việt Yên: cùng file, mã xã
  07777; file TBXN Việt Yên là ảnh quét (app không đọc được ngày, OCR thử không tin được: ngày viết tay) → file dữ liệu có thể thêm cột “Ngày thông báo”
  (ghi một lần ở hàng đầu TB, dạng 14/11/2026) – app lấy cột này trước, cả Bắc Lũng.
- 06.12-02: (trang thật 05/12 17:51, TB 12232b: địa chỉ chủ “Trung Lan, xã Bắc Lũng, Bắc Ninh” – thiếu chữ “Thôn”, app không lấy được thôn →
  “dữ liệu chưa đủ cho bước nhập đơn”, ⏸) lúc nạp dữ liệu, địa chỉ **người nộp / chủ** Bắc Lũng mà đoạn đầu chỉ là tên riêng (chữ, 1–4 tiếng) ngay trước
  “xã Bắc Lũng” → app thêm “Thôn ” (“Thôn Trung Lan, xã Bắc Lũng”), báo ở trang Dữ liệu mã **P46** (chuẩn hoá). Địa chỉ thửa không đụng (thường là
  tên xứ đồng, vd. “Cửa Nghè”); tên thôn vẫn đối chiếu danh mục Tổ dân phố của VBDLIS. Thử trên 5 đợt Bắc Lũng (715 TB): chỉ TB 12232b đổi. Giữ
  nguyên mọi phần của bản 06.12-01 (CAPTCHA kéo của bạn).
- 06.12-03: bảng điều khiển đổi giao diện tối giản kiểu macOS, hiệu ứng **Liquid Glass**: nền dải màu loang nhẹ, các khung là kính mờ (trong,
  nhoè nền, viền sáng phản chiếu, bóng mềm), nút / thẻ trang / chọn Xã–Phường dạng viên thuốc, màu trạng thái theo bảng màu Apple (xanh dương = các bước,
  tím = chờ lãnh đạo, xanh lá = xong, cam = cần bạn / tạm hoãn, đỏ = lỗi), hộp hỏi và menu chuột phải làm mờ nền phía sau. Sáng / tối theo Windows;
  tắt “Transparency effects” của Windows → khung đặc, không kính. Chỉ đổi `giao-dien/app.css` (mọi nút, chữ, chức năng giữ nguyên, kể cả công tắc CAPTCHA
  của bạn).
- 06.12-04: chỉnh giao diện theo 2 mẫu bạn gửi (skill SwiftUI “liquid-glass” và mô tả MockFlow “Apple Liquid Glass”): kính chỉ cho lớp điều
  khiển (thanh trên thành thanh kính trắng, cột điều khiển, menu, hộp hỏi); số liệu / bảng / nhật ký nằm trên tấm gần trắng cho dễ đọc; không chồng kính
  lên kính (thẻ trang, Xã/Phường là nút phân đoạn đặc); nền bạc #F2F2F7 dải màu nhẹ hơn; thẻ bo 20 px, nút bo 12 px bóng trên → dưới, biểu tượng xanh;
  tiêu đề đậm đen, chữ thường #3C3C43; ô nhập lõm nhẹ; thêm chế độ tăng tương phản của Windows. Vẫn chỉ đổi `giao-dien/app.css`.
- 06.12-05: nền trắng trơn (bạn chọn “nền trắng cho đơn giản basic”), kính lỏng rõ hơn: hộp hỏi, menu chuột phải và ngăn TB (khi cửa sổ hẹp
  nó nằm đè lên bảng) là kính thật – giữa nhoè mờ, mép bẻ cong hình phía sau như thấu kính (bộ lọc SVG riêng theo kích thước từng khối, do
  `giao-dien/kinh.js` tạo). Rê chuột: vầng sáng chạy theo con trỏ trên khối kính và mép kính gần con trỏ sáng lên; nút nổi lên, bóng sâu hơn, ánh
  sáng trên nút theo con trỏ; giọt kính chọn trang trượt sang trang mới; hàng bảng sáng xanh nhạt. Tắt “Transparency effects” của Windows → khung
  đặc, không bẻ cong. Đổi `giao-dien/app.css`, thêm `giao-dien/kinh.js` + một dòng nạp nó trong `index.html`; không đụng `app.js` và CAPTCHA.
- 06.12-06: sửa vầng sáng theo chuột bị lệch khỏi khối khi cuộn cột trái bằng con lăn (chuột đứng yên): giờ nó đi theo khối khi cuộn,
  khi cửa sổ đổi cỡ và khi bảng tự đổi, và chỉ vẽ trong phần khối đang thấy (không tràn lên thanh trên). Chỉ đổi `giao-dien/kinh.js`.
- 06.12-07: dọn bảng điều khiển (bạn chọn “bỏ trùng + dọn ít dùng”): bỏ số TB ở tiêu đề bước 1 (đã có trong thẻ đợt và số to), bỏ dòng
  “lỗi cứng / cảnh báo / chuẩn hoá” ở bước 1 (số cảnh báo vẫn hiện trên trang Dữ liệu), bỏ ô Nhật ký dưới bảng TB (còn trang Nhật ký), bỏ ô màu
  các TB phía trên bảng (bảng TB và nút lọc đã có), chữ “đã nối” chỉ hiện khi mất kết nối. Chuyển vào khối “Ít dùng” ở trang Cài đặt: công tắc
  Chạy có xác nhận, Khôi phục tiến độ từ bản sao lưu, Nạp tiến độ từ tiện ích (Việt Yên), Chọn riêng file dữ liệu / thư mục TB. Không đổi cách chạy;
  không đụng CAPTCHA.
- 06.12-08: dọn tiếp (bạn chọn “bỏ hết 1–5”): bỏ nút Kiểm phiên (app tự kiểm cửa sổ nào đã đăng nhập 15 giây một lần, 6 giây khi đang chạy),
  bỏ nút Thử thông báo trong Cài đặt, bỏ dòng gợi ý “Muốn thử vài TB trước…” ở bước 3, bỏ kiểu chữ `.phu` và biểu tượng ổ khoá không còn dùng.
  `phien-ban.json` → `noiDung` từ nay chỉ ghi điều mới của bản đó (trước cộng dồn mọi bản, ~1.500 chữ hiện ở Cài đặt và thanh “Có bản app mới”);
  lịch sử đầy đủ ở README này. Lệnh `kiemPhien` / `thuBao` phía app vẫn giữ (app tự gọi kiemPhien), chỉ bỏ nút.
- 06.12-09: bước 2 “Cửa sổ Chrome” có nút × cuối mỗi luồng đang mở (đóng hẳn Chrome của luồng đó) và nút “Đóng tất cả” cạnh “Mở tất cả”
  (hỏi lại trước khi đóng) – dùng trước khi tắt máy cho đỡ phải đóng từng cửa sổ. Luồng đang chạy không đóng được (bấm Tắt ở luồng đó / Dừng an toàn
  trước); “Đóng tất cả” khoá khi đang chạy. Lệnh mới `dongChrome` (ten rỗng = mọi luồng) dùng `_dongLuong` như cũ. Thoát app vẫn để Chrome mở.
- 06.12-10 (bạn chọn “làm 1, 2, 3”):
  1. Bước 3 có ô “Xong việc thì: để nguyên / đóng Chrome / đóng Chrome và tắt máy” (đổi được cả lúc đang chạy). Xong việc = lượt tự hết như cũ; có luồng
     Lãnh đạo (luồng này không tự dừng) thì = mọi luồng chuyên viên đã ra, hàng chờ trống, 15 phút liền như vậy mà Lãnh đạo không ký thêm hồ sơ nào (TB ⏸
     app tự thử lại sau 10 phút rơi vào khoảng này → đếm lại) → dừng an toàn → đóng Chrome. Tắt máy: đếm ngược 60 giây, thanh đỏ “Huỷ tắt máy” (chưa mở bảng
     điều khiển thì app mở), thông báo Windows; `shutdown /s /t 0` không /f (phần mềm khác chưa lưu thì Windows hỏi); chế độ Thử không tắt thật; tắt máy chỉ
     một lần – xong ô tự về “đóng Chrome”. App không tự cập nhật giữa lúc đếm ngược. TB chờ file / chờ bạn thì chưa phải xong việc.
  2. “Đóng tất cả” bấm được cả lúc đang chạy: hỏi lại, dừng an toàn, các luồng dừng hẳn thì đóng (không tắt máy). Nút × từng luồng vẫn khoá khi luồng chạy.
  3. Lọc “Tạm hoãn” → hàng nhóm theo lý do (Cửa sổ VBDLIS chậm / Vướng ở một bước / Chờ “không phải người máy” – có nút “Làm tiếp N TB” = Làm tiếp như
     menu từng TB; Đã bấm mà chưa rõ / VBDLIS chặn – cần bạn sửa / Thửa đã tồn tại / Bạn tạm hoãn / Lý do khác – không có nút, chỉ ghi phải làm gì).
     Bấm tên nhóm = bảng chỉ hiện nhóm đó. Luồng Lãnh đạo báo số hồ sơ đã ký hôm nay về app (`ctx.ldDem`, lib/quy-trinh/bang-dien.js).
- 06.12-11 (bạn: “web nó hay đăng xuất tài khoản của tôi ra tôi muốn là app tự điền tài khoản mật khẩu”): Cài đặt → “Tự đăng nhập lại” có ô mật khẩu
  chuyên viên / lãnh đạo (nút Lưu / Xoá riêng, lưu được cả lúc đang chạy, không đi theo “Lưu cài đặt”). Mật khẩu mã hoá bằng Windows DPAPI theo tài khoản
  Windows đang dùng (lib/mat-khau.js, qua stdin của PowerShell) → cai-dat.json chỉ có chuỗi mã hoá `dv.<đơn vị>.mk.{cv,ld}`; không ghi nhật ký, bảng
  điều khiển chỉ nhận đã lưu / chưa. Cửa sổ luồng ở trang đăng nhập (luồng rảnh: `kiemPhien`; luồng đang chạy: `ctx.dangNhapLai` trong bang-dien.js và
  bac-lung.js) và đúng host authen.mplis.gov.vn → chọn ô, gõ bằng CDP `Input.insertText` (tên ở Cài đặt + mật khẩu), tích “Ghi nhớ đăng nhập”, bấm
  Đăng nhập, chờ ≤ 25 giây rời trang. Một tài khoản mỗi lúc một luồng, mỗi luồng ≥ 45 giây một lần. VBDLIS báo sai mật khẩu / tài khoản bị khoá → thôi hẳn
  tài khoản đó tới khi lưu lại mật khẩu; 3 lần liền không vào được → thôi + báo, rồi 1 giờ thử 1 lần (tránh bị khoá tài khoản). Bảng chọn ảnh của
  reCAPTCHA hiện → không làm, đưa cửa sổ lên + báo bạn. Chế độ Thử không dùng. Thử trên trang đăng nhập giả 127.0.0.1 (36 phép thử), chưa thử trên VBDLIS.
- 06.12-12 (bạn: “app hẳn như các app khác có được không”): “VBDLIS Tự Động.exe” là cửa sổ riêng của app (tên + biểu tượng riêng trên thanh tác vụ,
  ghim được, lối tắt ở Start + màn hình nền), hiện bảng điều khiển bằng WebView2 (lõi Edge có sẵn trong Windows 11). Tệp WebView2 ở tu-dong\webview2:
  gói Microsoft.Web.WebView2 1.0.4370.26 của Microsoft (nuget.org, mã băm khớp, chữ ký Microsoft; giấy phép LICENSE.txt cho phép đi kèm). Mã exe:
  tu-dong\khoi-dong.cs, biên dịch tu-dong\tao-exe.ps1 (đóng cửa sổ app trước). Exe chạy app ẩn (`main.js --khong-mo-bang`), đọc cổng + mã ở
  may-chu.json (đổi cổng khi khởi động lại → tự sang). Biểu tượng ở khay đồng hồ: bấm X lúc app đang chạy → cửa sổ xuống khay, app chạy tiếp (chuột
  phải → Thoát app); không chạy → đóng hẳn (app tự thoát sau 5 phút như cũ). Mở exe lần hai → đưa cửa sổ đang mở lên. Bảng báo cửa sổ qua
  `chrome.webview.postMessage` ('chay:1' / 'chay:0' / 'thoat'). App cần hiện bảng (`moBang`, đếm ngược tắt máy kể cả khi cửa sổ ở khay) → gọi exe
  `--hien`; 3 lần / 30 giây hoặc exe báo máy không dùng được WebView2 (lệnh `moBang` `chrome: true`) → Chrome `--app` như cũ. Nhớ vị trí cửa sổ
  (VBDLIS-App\tu-dong\cua-so-app.txt), nhật ký cửa sổ VBDLIS-App\tu-dong\cua-so-app.log, dữ liệu WebView2 VBDLIS-App\cua-so-app.
- 06.12-13 (VBDLIS thật 06/12 17:58: tự đăng nhập điền đúng mật khẩu, VBDLIS hỏi tiếp “Xác thực hai bước” – mã Google Authenticator – app đếm nhầm
  thành 3 lần hỏng và thôi): `DN_DOC` nhận màn hình mã (không còn ô mật khẩu + chữ “Xác thực hai bước / Google Authenticator / mã xác thực”) → không
  tính là hỏng, bỏ đếm hỏng cũ, báo bạn nhập mã trong cửa sổ luồng (10 phút một lần mỗi tài khoản) + đưa cửa sổ lên, ghi chú luồng “VBDLIS hỏi mã xác
  thực hai bước”. App không nhập mã. Tích “Ghi nhớ thiết bị trong 24 giờ” → 24 giờ đó VBDLIS không hỏi mã, app tự đăng nhập lại được. Đọc trang tối đa
  5 giây / lần mỗi luồng; khoá “mỗi tài khoản một luồng” giờ chỉ giữ lúc gõ (06.12-12: luồng ở màn hình mã giữ khoá lúc đọc trang → L4–L6 không được
  thử). Kiểm trên trang thật (chỉ đọc): L1/L2 màn hình mã, L4/L5 trang đăng nhập.
- 06.12-14 (bạn: “thế tôi cập nhật máy họ cũng cập nhật thì cần cái gì” → “qua GitHub”): máy khác tự cập nhật qua GitHub
  (tu-dong\lib\cap-nhat-github.js). 10 phút một lần (lần đầu 1 phút sau khi mở) đọc tu-dong/phien-ban.json trên kho công khai
  HOANGGLEEE/ThucTap nhánh main (raw.githubusercontent.com). Số bản trên GitHub MỚI HƠN máy (so “ngày.tháng-số”, qua năm vẫn đúng; GitHub cũ
  hơn = bạn chưa push → giữ bản trên máy) → 3 lần gọi API GitHub (commit mới nhất → cây gốc → cây vbdlis-app) → tải tệp nào khác máy (so mã git
  từng tệp, tệp chỉ khác CRLF/LF không tải) theo đúng mã commit, kiểm mã từng tệp tải về, chép bản trên máy + tệp mới ra
  VBDLIS-App\cap-nhat\thu rồi chạy `main.js --kiem-ma`. Được → lúc app rảnh (như tự cập nhật cũ: không chạy, không thao tác 20 giây, không
  đếm ngược tắt máy; bấm “Cập nhật ngay” thì dừng an toàn rồi thay luôn) thay tệp, cất bản cũ ở VBDLIS-App\cap-nhat\cu-<bản> (giữ 3 bản),
  phien-ban.json ghi sau cùng → phần tự cập nhật cũ khởi động lại app. Thay hỏng giữa chừng → trả lại mọi tệp đã thay. Tệp đang chạy (exe, dll)
  → đổi tên bản cũ thành …cu-<giờ>, lần mở sau xoá (exe mới có hiệu lực lần mở cửa sổ app sau). Không xoá tệp máy khách có mà GitHub không có.
  Lỗi mạng / tệp sai mã / mã hỏng → báo ở Cài đặt + nhật ký (mỗi lỗi một lần), cùng bản đó 30 phút sau thử lại; GitHub chặn (60 lần / giờ mỗi
  mạng) → chờ tới giờ GitHub mở. Máy nguồn (thư mục cha của vbdlis-app có .git – máy này) không tải gì, Cài đặt ghi “máy nguồn”. Cài đặt: mục
  “Tự cập nhật qua GitHub” + nút “Kiểm tra bản mới trên GitHub” (lệnh `kiemGithub`). HUONG-DAN-CAI-DAT.txt: cách cài trên máy khác (Node.js
  LTS, giải nén, chạy exe). Thử: GitHub giả trên máy (45 + 15 phép thử, captcha.js giả – không chạy mã captcha của bạn) + đọc GitHub thật
  (chỉ đọc, không thay tệp).
- 06.12-15 (bạn chọn “Gói kèm Node.js để máy họ khỏi phải cài Node”): exe tìm Node trong thư mục `node\node.exe` cạnh nó TRƯỚC, không có mới
  tìm Node đã cài (Program Files, PATH); ghi “Mở app bằng Node: …” vào VBDLIS-App\tu-dong\cua-so-app.log. App tự khởi động lại / chạy thử bản mới
  bằng `process.execPath` nên cứ dùng Node đi kèm. Thư mục node KHÔNG đưa lên git (.gitignore: node/, *.cu-*, *.tai-moi) – chỉ có trong gói ZIP
  (node.exe 24.19.0 của máy này, chữ ký OpenJS Foundation, giấy phép MIT ở node\LICENSE.txt); tự cập nhật qua GitHub không đụng tới nó. Máy nguồn
  cũng dọn tệp …cu-<giờ> / .tai-moi lúc mở (exe đang mở bị đổi tên lúc phát hành). HUONG-DAN-CAI-DAT.txt: không cần cài Node. Thử trên bản sao
  (bỏ Node khỏi PATH): exe mở app bằng node\node.exe, bảng điều khiển hiện, lệnh thoát đóng cả hai.
- 06.12-16 (bạn: “mở VBDLIS Tự Động.exe thì nó phải chạy hết kể cả máy kia chưa cài nodejs”): exe không thấy Node (thư mục node cạnh exe,
  VBDLIS-App\node, Node đã cài) → tự tải Node.js chính thức từ nodejs.org: bản cố định v24.19.0 (bản đã thử với app), win-x64 hoặc win-arm64 theo
  máy (Windows 32-bit → báo không chạy được), gói node-v24.19.0-win-<loại>.zip (~36 MB). Kiểm SHA-256 theo SHASUMS256.txt của nodejs.org, node.exe
  phải có chữ ký OpenJS Foundation, giải nén node.exe + LICENSE vào thư mục node cạnh exe (không ghi được → VBDLIS-App\node), rồi mở app như
  thường. Cửa sổ “Đang tải Node.js” có thanh tiến độ, số MB, nút Huỷ (bấm X cũng huỷ). Lỗi (mạng, tường lửa, mã sai, bạn huỷ) → hộp báo lý do,
  không mở app; mở lại exe là tải lại. Proxy của Windows được dùng (kèm tài khoản Windows), TLS 1.2. Chỉ tìm Node khi exe phải mở app (không ở
  `--hien`), sau khoá một cửa sổ (mở exe hai lần lúc đang tải không tải hai lần). tao-exe.ps1 thêm System.IO.Compression. Thử với nodejs.org giả
  trên máy (15 phép thử: mã sai, tải đúng, mở lại không tải lại, mất mạng; huỷ giữa chừng) + nodejs.org thật chỉ đọc: SHASUMS256.txt đúng dạng,
  tệp zip có (35,6 MB); node.exe đi kèm gói trùng mã win-x64/node.exe chính thức. Tải thật 06/12 20:16 trên bản sao (coi như chưa cài Node): 16 giây, đúng mã + chữ ký, app mở bằng Node vừa tải.

**Bước 4 của Bắc Lũng file cách cũ, ngang tiện ích 1.22.25 + 1.22.27** (03.12-5; mới thử trên trang giả lập, chưa chạy thật):

- Lưu kho đang mở mà đơn / pháp lý / giấy tờ chưa xong → đóng (không lưu), về Quy trình làm đúng thứ tự.
- Lỗi của **chính hồ sơ** (trang nói rõ thửa / đơn / giấy chứng nhận đã tồn tại, bị trùng, thế chấp, tranh chấp, ngăn chặn; mọi thửa đã tồn tại) lặp lại đủ 3 lần → tích “Đã xử lý”, Kết ISO **“Không giải quyết”**,
  tích “Bỏ qua kiểm tra cập nhật pháp lý”, Ghi chú ghi lỗi → Chuyển tiếp → Trả hồ sơ. Bảng và file xuất ghi “ĐÃ KẾT ISO “KHÔNG GIẢI QUYẾT” – lỗi”.
- Không làm vậy khi: lỗi hệ thống / mạng / thiếu file / câu không rõ, pháp lý đã cập nhật xong, không đọc được đúng Số biên nhận, 5 hồ sơ liền đều “Không giải quyết” → Tạm hoãn. Đổi tay sang Bước 4 = đếm lại.
- “Chạy có xác nhận”: app hỏi trước khi bấm Thực hiện Kết ISO “Không giải quyết”.

Cùng bản: trang “Đang xử lý…” lâu lúc lưu cửa sổ cá nhân / thửa thì không báo nhầm “cửa sổ chưa đóng” (TB 1928); các TB còn lại đều chờ lãnh đạo hoặc ở bước 4 mà trang còn cửa sổ của TB ngoài lượt → tự tải lại trang.

**Ngang tiện ích 1.22.24** (03/12): `bang-dien.js` tạo lại từ `panel.js` 1.22.24; `filler.js` (VERSION 44), `page-setter.js`, `bl-buoc2.js`, `bl-buoc4.js` và bộ máy Bắc Lũng (`bo-may-bl.js`)
ghép tay phần 1.22.18–1.22.24: Bắc Lũng cách cũ Trả hồ sơ ở bước 5 rồi mới ✓, làm xong tác vụ mới tích “Đã xử lý”, “Thửa đất đã tồn tại” → bỏ qua thửa đó (mọi thửa đều vậy thì Tạm hoãn), file giấy tờ riêng `…-GT_signed.pdf`, Tổ dân phố đọc lại danh mục của trang,
mốc theo Quy trình đang mở. Không có trong app: nút 📋 quét bước 4, nút làm cả loạt ở danh sách. Đã thử trên trang giả lập của tiện ích, dữ liệu bịa:

- Trạng thái theo màn hình: mọi bài chạy trọn đều đi đúng Bước 1 → 2 → 3 → 4 → 5 → Xong. Đổi tay rồi chạy, cả hai cách làm: đặt Bước 2 / 4 / 5 thì làm thẳng bước đó, không tiếp nhận lại;
  đặt sai (đặt 2 mà VBDLIS ở 4, đặt 4 mà VBDLIS ở 2, đặt 3 mà đã trả về 4) thì theo VBDLIS rồi làm tới Xong. Đổi cả loạt, Tạm hoãn, Làm tiếp, về Bước 1: đúng.
- Hồ sơ tồn đọng (2 TB ở bước 2, 2 TB ở bước 4): ✓ 4/4, cả bốn bấm Trả hồ sơ, không còn bẫy “tích Đã xử lý khi chưa làm”.
- File cũ từ bước 1: ✓ 4/4 (có chọn 2 TB trước, tắt ngang app, hỏng file tiến độ). File KH: ✓ 4/4. Đợt lẫn hai loại: ✓ 4/4. Việt Yên + Lãnh đạo: ✓ 4/4. Lãnh đạo Bắc Lũng: ký 3/3.
- “Thửa đất đã tồn tại”: TB 2 thửa bị 1 thửa → bỏ thửa đó, tới ✓; TB mọi thửa đều bị → Tạm hoãn ở Bước 2, không lưu đơn, không chuyển lãnh đạo (1.22.23).
- File giấy tờ riêng `…-GT_signed.pdf` → dòng GIẤY TỜ (1.22.24); từng có file đó mà giờ thiếu → chờ file. Danh mục Tổ dân phố bị rỗng giữa chừng → tự nạp lại, chọn tiếp.
- Bấm chuột thật trên bảng điều khiển: mọi điểm kiểm đều đúng. Giả lập Việt Yên không báo kịp “Trả hồ sơ thành công” khi trang tự tải lại: app tìm lại vài lần rồi mới ✓ (khoảng 1–2 phút).

**Phần 1.22.16**: `filler.js`, `bl-buoc2.js` chép từ 1.22.16; `bl-buoc4.js` và bộ máy Bắc Lũng (`bo-may-bl.js`) ghép tay phần 1.22.16 (nút “+” Chủ hộ, chờ trang
đổ lại ô, đơn trống, tải file chậm, số biên nhận cũ, Tiến độ “Bước 2”); `bang-dien.js` tạo lại từ `panel.js` 1.22.16, tắt “nhịp riêng khi tab bị che” vì Chrome của app mở với cờ không bóp
hẹn giờ. Không có trong app: nút 📋 quét bước 4. Đã thử trên trang giả lập 1.22.16, dữ liệu bịa:

- Bắc Lũng, file cũ: 4 TB từ bước 1 (✓ 4/4, có tắt ngang app). File KH: 4 TB (✓ 4/4, bộ kiểm hồ sơ của trang giả lập báo đúng cả 4).
- Hồ sơ tồn đọng: 2 TB ở bước 2 với số cũ, 1 TB bước 4 đơn trống, 1 TB bước 4 thiếu thửa (✓ 4/4, không tạo thêm hồ sơ nào).
- Việt Yên 4 TB với 2 Chrome + Lãnh đạo; luồng Lãnh đạo Bắc Lũng ký 3/3. Không bài nào có bẫy ngoài dự kiến.
