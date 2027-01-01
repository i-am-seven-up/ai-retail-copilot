# AI Retail Copilot

Bản demo web tĩnh của AI Retail Copilot (giao diện tiếng Việt), viết bằng React 19, Vite và TypeScript.
Toàn bộ là dữ liệu mẫu, không có backend. Các thay đổi bạn thực hiện được lưu trong trình duyệt (localStorage).

## Yêu cầu

- Node 22
- Google Chrome (để chạy test)

## Lệnh

```bash
npm install        # cài thư viện
npm run dev        # chạy tại http://localhost:5173
npm run build      # kiểm tra kiểu và build ra thư mục dist/
npm run test:e2e   # chạy test Playwright (tự build và mở preview ở cổng 4173)
```

## Đổi vai trò

Dùng thanh công cụ demo ở góc dưới bên phải, bấm **Đổi vai trò** rồi chọn một người.
Trên cùng thanh này còn có **Thử tình huống** (giả lập tình huống lỗi) và **Đặt lại demo** (khôi phục dữ liệu mẫu).

| Tên     | Vai trò             |
| ------- | ------------------- |
| Tuấn    | Chủ cửa hàng        |
| Mai     | Quản lý cửa hàng    |
| Hưng    | Giám đốc chuỗi      |
| Khánh   | Điều phối vận hành  |
| Chị Lan | Chủ cửa hàng        |

## Cấu trúc thư mục

```
src/app/         khung ứng dụng, router, thanh công cụ demo
src/components/  thành phần giao diện dùng chung
src/features/    các màn hình, chia theo nhóm chức năng
src/data/        kiểu dữ liệu, dữ liệu mẫu, selector
src/design/      token giao diện và font
src/store/       trạng thái demo (Zustand)
tests/           test end-to-end (Playwright)
```

## Đóng góp

Ai cũng có thể fork, chỉnh sửa và mở pull request.

## Giấy phép

MIT, xem file [LICENSE](LICENSE).
