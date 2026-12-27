# Bất động sản · Trang web

Trang web "Sổ khách chung" cho công ty môi giới. Hai màn: **Chủ công ty** và **Sale**.

- Link khách xem: https://bat-dong-san.hoangkim02-nlt.workers.dev
- Máy chủ: [bat-dong-san-backend](https://github.com/tkz-11/bat-dong-san-backend)

50 khách và mọi số tiền là giả định. **Đừng nhập khách thật**: ai có link đều xem và ghi được.

## Sửa trang web cùng Claude

1. Lần đầu, mở Claude Code và nhắn: *"Kéo repo `anedugut-GUT/GUT_witty` về máy và chạy thử giúp tôi"*.
2. Mỗi lần làm việc mới, nhắn: *"Lấy bản mới nhất rồi tạo nhánh mới"*.
3. Nói điều muốn sửa. Xem thử trên máy, thấy ổn thì nhắn: *"Mở PR giúp tôi"*.
4. PR có dấu xanh thì bấm **Merge**. Vài phút sau link khách xem tự đổi.

Chạy trên máy thì trang dùng số liệu mẫu và **không lưu**. Cứ thử thoải mái, không đụng sổ khách đang xem.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
corepack enable
pnpm install
pnpm dev
```

| Lệnh | Để làm gì |
|---|---|
| `pnpm dev` | Mở thử trên máy, sửa là thấy ngay |
| `pnpm lint` | Soát lỗi mã |
| `pnpm format` | Tự sắp lại mã cho gọn |
| `pnpm check:english` | Soát tên trong mã đã là tiếng Anh chưa |
| `pnpm test` | Kiểm luật: chia hoa hồng, giao khách, nhắc gọi lại |
| `pnpm build` | Đóng gói vào `dist/` |

Muốn thử cả phần lưu: chạy backend trên máy, rồi `VITE_API_URL=http://localhost:8787 pnpm dev`.

## Muốn sửa gì thì mở đâu

| Muốn sửa | Mở |
|---|---|
| Màn đầu, chọn vai | `index.html`, `src/modules/shell/` |
| Màn của chủ công ty | `src/modules/owner/screens/` |
| Màn của sale | `src/modules/sale/screens/` |
| Trang "Nhà mình mua được tầm nào" (`/afford`), cách tính | `src/modules/afford/` |
| Trang của khách mới: chọn nhà, chọn giờ, link `/start` | `start.html`, `src/modules/start/` |
| Trang riêng của khách khi mở bằng link `/customer#link=...` | Người mua, người thuê: `src/modules/customer/customer-page.js`. Sau khi cọc: `after-deposit.js`. Chủ nhà: `owner-page.js`. Màu, chữ, khung: `look.css` |
| Tấm trượt lên của sale (ghi lần chăm, nhắn khách, ghi căn) | `src/modules/sale/sheets/` |
| Cỡ chữ, giao diện sáng hay tối | `src/shared/display-settings.js`, màu tối ở `src/modules/owner/theme.css` |
| Bấm nút thì làm gì | `events.js` trong `owner/` hoặc `sale/` |
| Luật của sổ: bước, việc tiếp theo, hoa hồng, điểm sale | `src/shared/book/` |
| Màu, cỡ chữ | tệp `.css` cạnh mỗi phần, phần chung ở `src/shared/shared.css` |
| Ảnh nhà giả định và nguồn ảnh | `src/shared/book/stand-in-photos.js`, tệp ảnh ở `src/shared/home-photos/` |
| Số liệu mẫu trên máy | `src/shared/book/records.js`, `sample.js` |
| Lưu và đồng bộ các máy | `src/modules/shell/sync.js` |

## Lên web

PR gộp vào `main` thì GitHub tự kiểm thử, đóng gói rồi đưa lên Cloudflare (`.github/workflows/web.yml`). Kiểm thử đỏ thì không đưa lên, link khách vẫn là bản cũ.

Cần một mã Cloudflare trong **Settings → Secrets and variables → Actions**, tên `CLOUDFLARE_API_TOKEN`, quyền **Edit Cloudflare Workers**. Mã này do người giữ tài khoản Cloudflare tạo, không dán vào tệp hay tin nhắn.

Bản hỏng thì vào Cloudflare → Workers → `bat-dong-san` → **Deployments** → chọn bản trước → **Rollback**.

## Bản cũ

V02, bản 8 dạng một tệp HTML và cầu nối Google Sheet nằm trong lịch sử repo, ở commit `d842c9d`. Giao diện hiện tại tách ra từ bản 8, giữ nguyên.
