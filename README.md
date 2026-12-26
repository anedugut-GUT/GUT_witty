# Sổ khách chung · Nhóm 2

Demo cho công ty môi giới bất động sản. Cả nhóm mở một link, cùng thấy một cuốn sổ.

🟠 **Toàn bộ 50 khách là số liệu GIẢ ĐỊNH của khóa học.** Đừng nhập khách thật: ai có link đều xem và ghi được.

```
Điện thoại  ──►  Trang web (GitHub Pages)  ──►  Cầu nối (Apps Script)  ──►  Google Sheet
   xem ◄──────────── tự tải lại mỗi 30 giây ◄────────────────────────────────────┘
```

| File | Để làm gì |
|---|---|
| `index.html` | Trang web, 3 vai: Chủ công ty, Trưởng nhóm, Nhân viên sale |
| `config.js` | Chỗ dán link cầu nối |
| `apps-script/Code.gs` | Cầu nối, dán vào Google Sheet |


## Bản 8 (trang riêng)

| Trang | Link | Dữ liệu |
|---|---|---|
| Trang chính (V02) | https://anedugut-gut.github.io/GUT_witty/ | Sheet nhóm |
| Bản 8 | https://anedugut-gut.github.io/GUT_witty/ban-8/ | Chưa nối Sheet: tải lại trang là mất chữ vừa ghi |

Muốn nối bản 8: dán `apps-script/Code-ban-8.gs` vào Sheet riêng của bản 8, triển khai, rồi điền link `/exec` vào dòng `var CAU_NOI=''` ở đầu `ban-8/index.html`. Mọi khách, căn nhà và số tiền là **số liệu giả định**.

## 🟢 Việc 1. Gắn cầu nối vào Sheet (chủ Sheet làm, một lần)

1. Mở Google Sheet **Sổ khách chung · Nhóm 2** trên máy tính.
2. Bấm **Tiện ích mở rộng → Apps Script**.
3. Xoá hết chữ có sẵn. Dán toàn bộ nội dung file [`Code.gs`](apps-script/Code.gs). Bấm 💾 **Lưu**.
4. Bấm **Triển khai** (Deploy) → **Tùy chọn triển khai mới** (New deployment).
5. Bấm bánh răng ⚙️ → chọn **Ứng dụng web** (Web app).
6. Chọn đúng 2 ô:
   - **Thực thi với tư cách** (Execute as): **Tôi**
   - **Quyền truy cập** (Who has access): **Bất kỳ ai** (Anyone)
7. Bấm **Triển khai** → **Cấp quyền truy cập** → chọn tài khoản của bạn.
   - 🟠 Google có thể báo "chưa xác minh ứng dụng này" vì đây là mã tự viết. Bấm **Nâng cao → Đi tới … → Cho phép**.
   - Mã chỉ xin quyền trên đúng Sheet này, không đụng file khác.
8. Sao chép link **Ứng dụng web**, đuôi là `/exec`.

✅ Thử nhanh: mở link `/exec` trong trình duyệt. Thấy một trang chữ bắt đầu bằng `{"ok":true` là được.

## 🟢 Việc 2. Dán link vào trang web

1. Mở file [`config.js`](config.js) trên GitHub, bấm ✏️.
2. Dán link vào giữa hai dấu nháy: `window.CAU_NOI = 'https://script.google.com/macros/s/…/exec';`
3. Bấm **Commit changes**. Đợi vài phút rồi mở lại trang.

## 🟢 Việc 3. Bật link điện thoại (GitHub Pages, một lần)

**Settings → Pages → Branch:** chọn `main`, thư mục `/ (root)` → **Save**. Đợi vài phút là link chạy.

## 🟠 Khi sửa Code.gs về sau

Sửa xong phải vào **Triển khai → Quản lý các tùy chọn triển khai → ✏️ → Phiên bản mới → Triển khai**. Làm vậy thì link `/exec` giữ nguyên. Nếu tạo triển khai mới, link sẽ đổi và phải dán lại vào `config.js`.

## Kiểm tra là xong

- [ ] Vai Chủ công ty, tab Khách hàng: 5 mắt xích 50 / 32 / 16 / 8 / 2 khách (giả định), khớp tab Tổng quan.
- [ ] Vai Sale ghi 1 lần chăm: trong 5 giây tab Lần chăm có dòng mới, cột Tên khách tự hiện.
- [ ] Vai Trưởng nhóm giao 1 khách: cột E tab Khách đổi mã, tab Sale đổi số.
- [ ] Mở trên máy thứ hai: thấy đúng thay đổi vừa làm.
- [ ] Không ô nào bị `#REF!` hay `#ERROR!`.

## Đã đổi gì so với Demo V02

**Mới có**
- Đọc và ghi Google Sheet thay cho lưu riêng trên từng máy.
- Thanh trên cùng: "Đang tải…", "Đang lưu…", "Đã lưu", báo lỗi, và nút **Làm mới**. Tự tải lại mỗi 30 giây.
- Rớt mạng khi lưu: chữ đã nhập vẫn còn, bấm "Thử lưu lại". Gửi lại không tạo dòng trùng.
- Ngày hôm nay lấy theo giờ Việt Nam, không còn cố định 21/12.

**Bỏ**
- Nút "Làm lại bản thử từ đầu".
- 50 khách viết cứng trong file HTML.

**Chạy khác trước**
- "Số ngày im" lấy từ Sheet, nên chỉ về 0 khi khách **lên bước**. Gọi mà khách chưa lên bước thì số này vẫn tăng, nhưng khách được xếp xuống dưới trong ngày hôm đó.
- Khách "Không còn nhu cầu" được ghi bước **Mất**, lý do nằm ở cột Ghi chú của tab Lần chăm.
- Câu "Cần nhà khi nào" và "Vay được" ghi vào cột O và P của tab Khách.
- Nút **Nhắc** chép sẵn lời nhắc để dán vào Zalo (bản cũ chỉ hiện thông báo, không gửi thật).
- Lời dặn ở phần **Gặp riêng** chỉ lưu trên máy của trưởng nhóm, vì Sheet chưa có chỗ chứa.
- Việc giao khách không hiện trong lịch sử, vì Sheet chỉ đổi mã sale.
